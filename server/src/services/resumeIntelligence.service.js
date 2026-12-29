import mammoth from 'mammoth';
import { PDFParse } from 'pdf-parse';
import { CAREER_ROLES_SEED } from '../data/careerRoles.seed.js';
import { AppError } from '../utils/AppError.js';
import { canonicalizeSkill } from './careerDna.service.js';
import { extractJobRequirements } from './jobMarket.service.js';

export const RESUME_SCORING_DISCLAIMER =
  'Scores use an internal heuristic rubric (section structure, keyword coverage, project evidence, impact verbs, and portfolio completeness). They are NOT proprietary commercial ATS vendor scores.';

const WEAK_BULLET_PATTERNS = [
  /^(responsible for|worked on|helped with|assisted in|participated in|did|made|handled)\b/i,
];

const STRONG_ACTION_VERBS =
  /^(built|designed|implemented|engineered|architected|developed|optimized|reduced|increased|automated|deployed|tested|created|led|migrated|integrated|evaluated|analyzed|modeled)\b/i;

const INFLATED_CLAIMS_PATTERN = /\b(expert in|mastered|world[- ]class|guru|ninja|10x|guaranteed)\b/i;

/**
 * Extracts plain text from uploaded PDF, DOCX, or TXT buffers with magic-byte verification.
 */
export const extractTextFromUploadedFile = async (file) => {
  if (!file || !file.buffer) {
    throw new AppError('No resume file buffer received.', 400, 'FILE_MISSING');
  }

  const nameLower = (file.originalname || '').toLowerCase();
  const mime = (file.mimetype || '').toLowerCase();
  const buf = file.buffer;

  // PDF extraction
  if (mime === 'application/pdf' || nameLower.endsWith('.pdf')) {
    if (buf.subarray(0, 4).toString('ascii') !== '%PDF') {
      throw new AppError('Uploaded PDF file is invalid or corrupted (missing %PDF signature).', 400, 'INVALID_PDF');
    }
    const parser = new PDFParse({ data: buf });
    try {
      const result = await parser.getText();
      const extracted = String(result?.text || '').trim();
      if (extracted.length < 30) {
        throw new AppError(
          'Could not extract sufficient selectable text from this PDF (it may be scanned/image-only). Upload a text-based PDF/DOCX or paste resume text.',
          400,
          'EMPTY_PDF_TEXT'
        );
      }
      return { text: extracted, extractionMethod: 'pdf-parse' };
    } finally {
      await parser.destroy().catch(() => {});
    }
  }

  // DOCX extraction
  if (
    mime === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    nameLower.endsWith('.docx')
  ) {
    if (buf.subarray(0, 2).toString('ascii') !== 'PK') {
      throw new AppError('Uploaded DOCX file is invalid or corrupted.', 400, 'INVALID_DOCX');
    }
    const result = await mammoth.extractRawText({ buffer: buf });
    const extracted = String(result?.value || '').trim();
    if (extracted.length < 30) {
      throw new AppError('Could not extract sufficient text from this DOCX file.', 400, 'EMPTY_DOCX_TEXT');
    }
    return { text: extracted, extractionMethod: 'mammoth-docx' };
  }

  // Plain text extraction
  if (mime === 'text/plain' || nameLower.endsWith('.txt')) {
    const extracted = buf.toString('utf8').trim();
    if (extracted.length < 30) {
      throw new AppError('Resume text file is too short to analyze.', 400, 'EMPTY_TEXT');
    }
    return { text: extracted, extractionMethod: 'plain-text' };
  }

  throw new AppError('Unsupported file format. Please upload a .pdf, .docx, or .txt resume.', 400, 'UNSUPPORTED_FILE_TYPE');
};

const detectSections = (text) => {
  const sections = {
    summary: /\b(summary|objective|profile|about)\b/i.test(text),
    education: /\b(education|university|college|b\.?tech|bachelor|master|gpa|cgpa)\b/i.test(text),
    experience: /\b(experience|internship|employment|work history)\b/i.test(text),
    projects: /\b(projects|academic projects|personal projects)\b/i.test(text),
    skills: /\b(skills|technical skills|technologies|core competencies)\b/i.test(text),
  };
  return sections;
};

const extractBulletLines = (text) => {
  return String(text || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => /^[-*•▪●]/.test(l) || (l.length >= 25 && l.length <= 220 && STRONG_ACTION_VERBS.test(l) || WEAK_BULLET_PATTERNS.some((p) => p.test(l))))
    .map((l) => l.replace(/^[-*•▪●]\s*/, '').trim());
};

/**
 * Evaluates extracted resume text against a target CareerRole, optional JobDescription, and user's Career DNA.
 * Never fabricates experience, metrics, or certifications.
 */
export const analyzeResumeContent = ({
  resumeText,
  dna = null,
  targetRoleSlug = '',
  jobDescription = null,
}) => {
  const text = String(resumeText || '').trim();
  const sections = detectSections(text);
  const extractedFromResume = extractJobRequirements(text, {});
  const resumeSkillsSet = new Set(extractedFromResume.toolsAndTechnologies.map(canonicalizeSkill));

  // Determine target keywords from JobDescription and/or Target Role
  const targetRole =
    CAREER_ROLES_SEED.find((r) => r.slug === targetRoleSlug) ||
    CAREER_ROLES_SEED.find((r) => r.title.toLowerCase() === (dna?.careerGoal || '').toLowerCase()) ||
    CAREER_ROLES_SEED[0];

  const roleExpectedSkills = [
    ...targetRole.coreCompetencies.map((c) => c.skillName),
    ...targetRole.supportingCompetencies.map((c) => c.skillName),
  ];

  const benchmarkSkills = jobDescription?.extracted?.requiredSkills?.length
    ? [...new Set([...jobDescription.extracted.requiredSkills, ...roleExpectedSkills])]
    : roleExpectedSkills;

  const matchedKeywords = [];
  const missingKeywords = [];
  for (const skill of benchmarkSkills) {
    if (resumeSkillsSet.has(canonicalizeSkill(skill))) {
      matchedKeywords.push(skill);
    } else {
      missingKeywords.push(skill);
    }
  }

  const keywordCoveragePercent = benchmarkSkills.length > 0
    ? Math.round((matchedKeywords.length / benchmarkSkills.length) * 100)
    : 0;

  // Bullet & Impact analysis
  const bullets = extractBulletLines(text);
  const weakBulletPoints = [];
  let quantifiedBullets = 0;
  let actionVerbBullets = 0;

  for (const b of bullets) {
    const hasMetric = /\d+%|\d+x|\$\d+|\d+\s*(ms|s|sec|users|requests|rows|queries|hours|days)/i.test(b);
    if (hasMetric) quantifiedBullets += 1;
    if (STRONG_ACTION_VERBS.test(b)) actionVerbBullets += 1;

    if (WEAK_BULLET_PATTERNS.some((p) => p.test(b))) {
      weakBulletPoints.push(
        `"${b.slice(0, 110)}${b.length > 110 ? '...' : ''}" — Uses passive phrasing. Rewrite starting with a concrete action verb and include [your verified outcome/metric] without inventing numbers.`
      );
    } else if (!hasMetric && b.length < 95 && weakBulletPoints.length < 4) {
      weakBulletPoints.push(
        `"${b.slice(0, 110)}${b.length > 110 ? '...' : ''}" — Lacks measurable scope or outcome. Clarify scale, tests, latency, or deliverable impact if applicable.`
      );
    }
  }

  // Unsupported or unclear claims detection
  const unsupportedClaims = [];
  if (INFLATED_CLAIMS_PATTERN.test(text)) {
    unsupportedClaims.push({
      claim: 'Self-asserted superlative claim (e.g., "expert", "mastered", "world-class")',
      reason: 'Replace subjective labels with specific deliverables, scope, tests, or verified project results.',
    });
  }

  // Check if skills appear in text but not inside experience/project context, or contradict empty DNA evidence
  const experienceAndProjectLines = text
    .split(/\r?\n/)
    .filter((l) => l.length > 45 && !/^skills\s*:/i.test(l.trim()))
    .join('\n')
    .toLowerCase();

  for (const skill of extractedFromResume.toolsAndTechnologies.slice(0, 12)) {
    const token = skill.toLowerCase().split(' ')[0];
    if (token.length >= 3 && !experienceAndProjectLines.includes(token)) {
      unsupportedClaims.push({
        claim: `"${skill}" listed in skills/header`,
        reason: `"${skill}" does not appear in any project or experience description bullet. Add concrete usage context where you actually applied it.`,
      });
    }
  }

  // Portfolio Completeness
  const hasGithub = /github\.com\/[a-zA-Z0-9_-]+/i.test(text) || Boolean(dna?.githubProfile?.url);
  const hasLinkedinOrSite = /(linkedin\.com\/in\/|portfolio|vercel\.app|netlify\.app|herokuapp\.com)/i.test(text) || (dna?.portfolioLinks?.length || 0) > 0;
  const hasEmail = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(text);
  const hasTestingMention = /\b(unit test|integration test|pytest|jest|junit|ci\/cd|github actions)\b/i.test(text);

  const portfolioChecks = [
    { item: 'Contact Email', present: hasEmail, detail: hasEmail ? 'Email detected in resume.' : 'Add a clean professional email address.' },
    { item: 'GitHub Repository Link', present: hasGithub, detail: hasGithub ? 'GitHub profile/repo link found.' : 'Include your GitHub URL so reviewers can inspect code quality.' },
    { item: 'LinkedIn / Live Portfolio', present: hasLinkedinOrSite, detail: hasLinkedinOrSite ? 'LinkedIn or deployed portfolio link detected.' : 'Add LinkedIn or deployed project demo links.' },
    { item: 'Testing / Verification Evidence', present: hasTestingMention, detail: hasTestingMention ? 'Testing or CI verification mentioned.' : 'Highlight automated tests or evaluation benchmarks in your projects.' },
  ];
  const portfolioScore = Math.round((portfolioChecks.filter((c) => c.present).length / portfolioChecks.length) * 100);

  // Heuristic category scores (0-100)
  const sectionCount = Object.values(sections).filter(Boolean).length;
  const atsCompatibility = Math.min(100, Math.round((sectionCount / 5) * 60 + (hasEmail ? 15 : 0) + (text.length >= 600 ? 25 : 10)));
  const formatting = Math.min(100, Math.round((sectionCount / 5) * 50 + (bullets.length >= 4 ? 30 : bullets.length * 6) + (text.length <= 9000 ? 20 : 10)));
  const skillsScore = keywordCoveragePercent;
  const experienceScore = sections.experience ? Math.min(100, 45 + actionVerbBullets * 8 + (extractedFromResume.experienceRequirement.minYears ? 15 : 0)) : 25;
  const projectsScore = sections.projects ? Math.min(100, 40 + (hasGithub ? 20 : 0) + (hasTestingMention ? 20 : 0) + Math.min(20, quantifiedBullets * 5)) : 20;
  const educationScore = sections.education ? 85 : 30;
  const impactScore = bullets.length > 0
    ? Math.min(100, Math.round((quantifiedBullets / bullets.length) * 60 + (actionVerbBullets / bullets.length) * 40))
    : 25;
  const roleRelevance = Math.round(skillsScore * 0.6 + projectsScore * 0.25 + experienceScore * 0.15);

  const overallScore = Math.round(
    atsCompatibility * 0.15 +
    skillsScore * 0.25 +
    experienceScore * 0.15 +
    projectsScore * 0.15 +
    educationScore * 0.05 +
    formatting * 0.10 +
    impactScore * 0.15
  );

  // Project presentation & improvement suggestions
  const projectPresentationSuggestions = [];
  if (!sections.projects) {
    projectPresentationSuggestions.push('Add a dedicated Projects section featuring 2–3 technical builds relevant to your target role.');
  }
  if (!hasGithub) {
    projectPresentationSuggestions.push('Attach direct GitHub repository or live demo links next to each project title.');
  }
  if (!hasTestingMention) {
    projectPresentationSuggestions.push('State how each project was tested or evaluated (unit tests, CI checks, or benchmark accuracy).');
  }
  if (quantifiedBullets < 2) {
    projectPresentationSuggestions.push('Add verifiable scope/metrics where true (e.g., dataset size, test count, endpoint latency) without fabricating numbers.');
  }

  const improvementSuggestions = [];
  if (missingKeywords.length > 0) {
    improvementSuggestions.push(`Address missing ${targetRole.title} keywords (${missingKeywords.slice(0, 5).join(', ')}) by building/documenting real experience with them before adding to your resume.`);
  }
  if (!sections.summary) {
    improvementSuggestions.push(`Add a concise 2-line summary aligned with ${targetRole.title} focusing on verified strengths.`);
  }
  if (weakBulletPoints.length > 0) {
    improvementSuggestions.push('Replace passive "Responsible for / Worked on" phrasing with concrete engineering verbs and observable outcomes.');
  }
  if (unsupportedClaims.length > 0) {
    improvementSuggestions.push('Back every listed skill with at least one specific project or experience bullet explaining how you used it.');
  }

  return {
    targetRoleSlug: targetRole.slug,
    targetRoleTitle: targetRole.title,
    score: overallScore,
    scoreType: 'INTERNAL_HEURISTIC_RUBRIC',
    scoringDisclaimer: RESUME_SCORING_DISCLAIMER,
    categories: {
      atsCompatibility,
      skills: skillsScore,
      experience: experienceScore,
      projects: projectsScore,
      education: educationScore,
      formatting,
      impact: impactScore,
      roleRelevance,
    },
    keywordAnalysis: {
      matchedKeywords,
      missingKeywords,
      coveragePercent: keywordCoveragePercent,
    },
    unsupportedClaims: unsupportedClaims.slice(0, 8),
    projectPresentationSuggestions,
    portfolioCompleteness: {
      score: portfolioScore,
      checks: portfolioChecks,
    },
    recommendations: {
      weakBulletPoints: weakBulletPoints.slice(0, 6),
      missingKeywords: missingKeywords.slice(0, 10),
      skillGaps: missingKeywords.slice(0, 6),
      improvementSuggestions,
    },
  };
};
