import { canonicalizeSkill } from './careerDna.service.js';
import { buildCandidateSkillMap } from './careerMapping.service.js';

const KNOWN_SKILLS_LEXICON = [
  'Python', 'JavaScript', 'TypeScript', 'Java', 'C++', 'Go', 'Rust', 'SQL', 'R', 'Bash',
  'React', 'Next.js', 'Node.js', 'Express', 'FastAPI', 'Django', 'Flask', 'Spring Boot', 'Tailwind CSS',
  'PostgreSQL', 'MySQL', 'MongoDB', 'Redis', 'Pinecone', 'Snowflake', 'BigQuery',
  'Data Structures & Algorithms', 'Object-Oriented Design', 'System Design', 'REST APIs', 'GraphQL', 'Unit Testing', 'Microservices',
  'Machine Learning', 'Deep Learning', 'PyTorch', 'TensorFlow', 'Scikit-learn', 'Pandas', 'NumPy',
  'Natural Language Processing', 'Large Language Models', 'RAG', 'LangChain', 'Prompt Engineering',
  'AWS', 'GCP', 'Azure', 'Docker', 'Kubernetes', 'Terraform', 'CI/CD', 'Linux', 'Git',
  'Tableau', 'Power BI', 'Excel', 'Apache Spark', 'Airflow', 'dbt', 'MLflow',
];

const SKILL_MATCH_PATTERNS = [
  { label: 'Python', regex: /\bpython\b/i },
  { label: 'JavaScript', regex: /\b(javascript|js|es6)\b/i },
  { label: 'TypeScript', regex: /\b(typescript|ts)\b/i },
  { label: 'Java', regex: /\bjava\b(?!script)/i },
  { label: 'C++', regex: /\bc\+\+\b/i },
  { label: 'Go', regex: /\b(golang|go language)\b/i },
  { label: 'SQL', regex: /\bsql\b/i },
  { label: 'React', regex: /\breact(\.js|js)?\b/i },
  { label: 'Next.js', regex: /\bnext(\.js|js)\b/i },
  { label: 'Node.js', regex: /\bnode(\.js|js)?\b/i },
  { label: 'Express', regex: /\bexpress(\.js|js)?\b/i },
  { label: 'FastAPI', regex: /\bfastapi\b/i },
  { label: 'Django', regex: /\bdjango\b/i },
  { label: 'Flask', regex: /\bflask\b/i },
  { label: 'Spring Boot', regex: /\bspring\s*boot\b/i },
  { label: 'PostgreSQL', regex: /\bpostgres(ql)?\b/i },
  { label: 'MySQL', regex: /\bmysql\b/i },
  { label: 'MongoDB', regex: /\bmongo(db)?\b/i },
  { label: 'Redis', regex: /\bredis\b/i },
  { label: 'Data Structures & Algorithms', regex: /\b(data structures|algorithms|dsa)\b/i },
  { label: 'Object-Oriented Design', regex: /\b(oop|object-oriented|object oriented)\b/i },
  { label: 'System Design', regex: /\bsystem design\b/i },
  { label: 'REST APIs', regex: /\b(rest\s*api|restful)\b/i },
  { label: 'GraphQL', regex: /\bgraphql\b/i },
  { label: 'Unit Testing', regex: /\b(unit test|pytest|jest|junit|automated testing)\b/i },
  { label: 'Microservices', regex: /\bmicroservices?\b/i },
  { label: 'Machine Learning', regex: /\bmachine learning\b/i },
  { label: 'Deep Learning', regex: /\bdeep learning\b/i },
  { label: 'PyTorch', regex: /\bpytorch\b/i },
  { label: 'TensorFlow', regex: /\btensorflow\b/i },
  { label: 'Scikit-learn', regex: /\b(scikit-learn|sklearn)\b/i },
  { label: 'Pandas', regex: /\bpandas\b/i },
  { label: 'NumPy', regex: /\bnumpy\b/i },
  { label: 'Natural Language Processing', regex: /\b(nlp|natural language processing)\b/i },
  { label: 'Large Language Models', regex: /\b(llm|llms|large language model)\b/i },
  { label: 'RAG', regex: /\b(rag|retrieval[- ]augmented)\b/i },
  { label: 'AWS', regex: /\b(aws|amazon web services)\b/i },
  { label: 'GCP', regex: /\b(gcp|google cloud)\b/i },
  { label: 'Azure', regex: /\bazure\b/i },
  { label: 'Docker', regex: /\bdocker\b/i },
  { label: 'Kubernetes', regex: /\b(kubernetes|k8s)\b/i },
  { label: 'Terraform', regex: /\bterraform\b/i },
  { label: 'CI/CD', regex: /\b(ci\/cd|github actions|jenkins|gitlab ci)\b/i },
  { label: 'Linux', regex: /\blinux\b/i },
  { label: 'Git', regex: /\bgit\b(?!hub)/i },
  { label: 'Tableau', regex: /\btableau\b/i },
  { label: 'Power BI', regex: /\bpower\s*bi\b/i },
  { label: 'Excel', regex: /\bexcel\b/i },
  { label: 'Apache Spark', regex: /\b(spark|pyspark)\b/i },
  { label: 'Airflow', regex: /\bairflow\b/i },
  { label: 'dbt', regex: /\bdbt\b/i },
];

const splitSections = (rawText) => {
  const lines = String(rawText || '').split(/\r?\n/);
  const preferredLines = [];
  const requiredLines = [];
  const responsibilityLines = [];
  let activeSection = 'required';

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    if (/^(preferred|nice to have|bonus|good to have|optional)/i.test(trimmed)) {
      activeSection = 'preferred';
      continue;
    }
    if (/^(required|requirements|must have|qualifications|minimum qualifications|what you bring|skills)/i.test(trimmed)) {
      activeSection = 'required';
      continue;
    }
    if (/^(responsibilities|what you will do|role overview|key duties)/i.test(trimmed)) {
      activeSection = 'responsibilities';
      continue;
    }

    if (activeSection === 'preferred') preferredLines.push(trimmed);
    else if (activeSection === 'responsibilities') {
      responsibilityLines.push(trimmed.replace(/^[-*•]\s*/, ''));
      requiredLines.push(trimmed);
    } else {
      requiredLines.push(trimmed);
    }
  }

  return {
    requiredBlock: requiredLines.join('\n'),
    preferredBlock: preferredLines.join('\n'),
    responsibilityLines: responsibilityLines.slice(0, 8),
  };
};

const extractSkillsFromText = (text) => {
  const found = [];
  const seen = new Set();
  for (const entry of SKILL_MATCH_PATTERNS) {
    if (entry.regex.test(text)) {
      const ck = canonicalizeSkill(entry.label);
      if (!seen.has(ck)) {
        seen.add(ck);
        found.push(entry.label);
      }
    }
  }
  return found;
};

/**
 * Deterministically extracts structured requirements from a Job Description without inventing facts.
 */
export const extractJobRequirements = (rawText = '', meta = {}) => {
  const text = String(rawText || '');
  const { requiredBlock, preferredBlock, responsibilityLines } = splitSections(text);

  const requiredSkills = extractSkillsFromText(requiredBlock || text);
  const requiredSet = new Set(requiredSkills.map(canonicalizeSkill));
  const preferredSkills = extractSkillsFromText(preferredBlock).filter(
    (s) => !requiredSet.has(canonicalizeSkill(s))
  );
  const toolsAndTechnologies = [...new Set([...requiredSkills, ...preferredSkills])];

  // Experience years extraction (e.g., "0-2 years", "2+ years")
  let minYears = null;
  let maxYears = null;
  let expSummary = 'Not specified';
  const rangeMatch = text.match(/(\d+)\s*[-–to]+\s*(\d+)\s*\+?\s*years?/i);
  const plusMatch = text.match(/(\d+)\s*\+\s*years?/i);
  if (rangeMatch) {
    minYears = Number(rangeMatch[1]);
    maxYears = Number(rangeMatch[2]);
    expSummary = `${minYears}-${maxYears} years`;
  } else if (plusMatch) {
    minYears = Number(plusMatch[1]);
    expSummary = `${minYears}+ years`;
  } else if (/\b(fresher|entry[- ]level|new grad|intern(ship)?|0 years)\b/i.test(text)) {
    minYears = 0;
    expSummary = 'Entry-level / 0+ years';
  }

  // Education extraction
  let educationRequirement = 'Not specified';
  if (/\b(b\.?tech|bachelor|bs|b\.sc|undergraduate)\b/i.test(text)) {
    educationRequirement = "Bachelor's degree in Computer Science, Engineering, or related field";
  } else if (/\b(master|ms|m\.tech|phd)\b/i.test(text)) {
    educationRequirement = "Master's or advanced degree mentioned";
  }

  // Work mode & location
  let workMode = 'Unspecified';
  if (/\bremote\b/i.test(text)) workMode = 'Remote';
  else if (/\bhybrid\b/i.test(text)) workMode = 'Hybrid';
  else if (/\b(on-?site|in-?office)\b/i.test(text)) workMode = 'Onsite';

  const locationMatch = text.match(/location\s*:\s*([^\n,;]+)/i);
  const location = meta.location?.trim() || (locationMatch ? locationMatch[1].trim() : 'Not specified');

  // Job level
  const titleAndText = `${meta.title || ''} ${text.slice(0, 600)}`;
  let jobLevel = 'Unspecified';
  if (/\bintern\b/i.test(titleAndText)) jobLevel = 'Intern';
  else if (/\b(entry[- ]level|fresher|graduate|new grad)\b/i.test(titleAndText)) jobLevel = 'Entry-Level';
  else if (/\bjunior\b/i.test(titleAndText)) jobLevel = 'Junior';
  else if (/\bsenior|staff|principal\b/i.test(titleAndText)) jobLevel = 'Senior';
  else if (minYears !== null && minYears >= 2) jobLevel = 'Mid-Level';

  const keywords = [...new Set([
    ...toolsAndTechnologies,
    ...(jobLevel !== 'Unspecified' ? [jobLevel] : []),
    ...(workMode !== 'Unspecified' ? [workMode] : []),
  ])];

  return {
    requiredSkills,
    preferredSkills,
    toolsAndTechnologies,
    experienceRequirement: { minYears, maxYears, summary: expSummary },
    educationRequirement,
    responsibilities: responsibilityLines,
    location,
    workMode,
    jobLevel,
    keywords,
  };
};

export const computeFreshnessLabel = (sourceType, retrievedAt) => {
  if (sourceType === 'manual_paste') return 'User-Supplied JD';
  const ageDays = Math.floor((Date.now() - new Date(retrievedAt).getTime()) / (1000 * 60 * 60 * 24));
  if (ageDays <= 7) return `Live API • Fresh (${ageDays}d old)`;
  if (ageDays <= 30) return `Live API • Aging (${ageDays}d old)`;
  return `Historical (${ageDays}d old)`;
};

/**
 * Compares a structured JobDescription against the candidate's Career DNA, CompetencyRecords, and latest Resume.
 */
export const computeJobCompatibility = (jd, dna, competencyRecords = [], latestResume = null) => {
  const skillMap = buildCandidateSkillMap(dna, competencyRecords);
  const required = jd.extracted?.requiredSkills || [];
  const preferred = jd.extracted?.preferredSkills || [];

  const matchedSkills = [];
  const missingMustHaveSkills = [];
  const missingPreferredSkills = [];
  let weightedMustHaveHits = 0;

  for (const skill of required) {
    const ck = canonicalizeSkill(skill);
    const found = skillMap.get(ck);
    if (found) {
      const isBacked = found.evidenceStatus !== 'self_reported_only';
      weightedMustHaveHits += isBacked ? 1 : 0.6;
      matchedSkills.push({
        skillName: skill,
        canonicalKey: ck,
        requirementType: 'must_have',
        evidenceStatus: found.evidenceStatus,
        confidence: found.confidence,
        supportingEvidence: isBacked
          ? `Backed via ${found.evidenceStatus.replace(/_/g, ' ')} (L${found.effectiveLevel})`
          : `Self-reported only (L${found.selfReportedLevel}) — needs verification`,
      });
    } else {
      missingMustHaveSkills.push(skill);
    }
  }

  let preferredHits = 0;
  for (const skill of preferred) {
    const ck = canonicalizeSkill(skill);
    const found = skillMap.get(ck);
    if (found) {
      preferredHits += found.evidenceStatus !== 'self_reported_only' ? 1 : 0.6;
      matchedSkills.push({
        skillName: skill,
        canonicalKey: ck,
        requirementType: 'preferred',
        evidenceStatus: found.evidenceStatus,
        confidence: found.confidence,
        supportingEvidence: `Present in profile (${found.evidenceStatus.replace(/_/g, ' ')})`,
      });
    } else {
      missingPreferredSkills.push(skill);
    }
  }

  const mustHaveCoveragePercent = required.length > 0
    ? Math.round((weightedMustHaveHits / required.length) * 100)
    : 100;
  const preferredCoveragePercent = preferred.length > 0
    ? Math.round((preferredHits / preferred.length) * 100)
    : 100;

  // Experience mismatch calculation
  const totalExpMonths = [...(dna?.internships || []), ...(dna?.workExperience || [])]
    .reduce((sum, item) => sum + (Number(item.durationMonths) || 0), 0);
  const candidateYears = Number((totalExpMonths / 12).toFixed(1));
  const reqMinYears = jd.extracted?.experienceRequirement?.minYears;
  const hasMismatch = reqMinYears !== null && reqMinYears > 0 && candidateYears < reqMinYears;

  const experienceMismatch = {
    hasMismatch,
    candidateSummary: `${dna?.experienceLevel || 'Student'} (~${candidateYears} yrs / ${totalExpMonths} mo recorded experience)`,
    requiredSummary: jd.extracted?.experienceRequirement?.summary || 'Not specified',
    explanation: hasMismatch
      ? `Role specifies ${jd.extracted.experienceRequirement.summary}, while your recorded internship/work duration is ${totalExpMonths} months.`
      : 'No explicit experience-year gap detected against stated requirements.',
  };

  // Resume alignment check
  let resumeAlignment = {
    hasResumeScan: false,
    resumeKeywordOverlapPercent: null,
    missingFromResume: [],
    note: 'No resume scan found yet. Run the Resume Analyzer to check keyword alignment against this JD.',
  };
  if (latestResume) {
    const missingKeywordsSet = new Set((latestResume.recommendations?.missingKeywords || []).map((k) => canonicalizeSkill(k)));
    const resumeMissing = required.filter((s) => missingKeywordsSet.has(canonicalizeSkill(s)));
    const overlap = required.length > 0
      ? Math.round(((required.length - resumeMissing.length) / required.length) * 100)
      : 100;
    resumeAlignment = {
      hasResumeScan: true,
      resumeKeywordOverlapPercent: overlap,
      missingFromResume: resumeMissing,
      note: `Latest resume scan score: ${latestResume.score}/100. ${resumeMissing.length > 0 ? `${resumeMissing.length} JD skill(s) also flagged as missing keywords.` : 'No flagged keyword conflicts with this JD.'}`,
    };
  }

  const expFactor = hasMismatch ? 50 : 100;
  const overallCompatibilityScore = Math.round(
    mustHaveCoveragePercent * 0.65 +
    preferredCoveragePercent * 0.15 +
    expFactor * 0.20
  );

  const recommendedPreparation = [];
  if (missingMustHaveSkills.length > 0) {
    recommendedPreparation.push(`Close must-have skill gaps first: ${missingMustHaveSkills.join(', ')}.`);
  }
  const unverifiedMatched = matchedSkills.filter((m) => m.evidenceStatus === 'self_reported_only');
  if (unverifiedMatched.length > 0) {
    recommendedPreparation.push(`Verify self-reported matched skills via assessments or projects: ${unverifiedMatched.map((u) => u.skillName).join(', ')}.`);
  }
  if (hasMismatch) {
    recommendedPreparation.push('Compensate for formal experience gap with well-tested, deployed portfolio projects matching the role responsibilities.');
  }
  if (missingPreferredSkills.length > 0) {
    recommendedPreparation.push(`Optional differentiators: ${missingPreferredSkills.slice(0, 4).join(', ')}.`);
  }

  const provenance = jd.provenance || { sourceType: 'manual_paste', sourceName: 'Manual User Input', retrievedAt: new Date() };

  return {
    jobTitle: jd.title,
    company: jd.company,
    sourceType: provenance.sourceType,
    sourceName: provenance.sourceName,
    retrievedAt: provenance.retrievedAt,
    freshnessLabel: computeFreshnessLabel(provenance.sourceType, provenance.retrievedAt),
    mustHaveCoveragePercent,
    preferredCoveragePercent,
    overallCompatibilityScore,
    matchedSkills,
    missingMustHaveSkills,
    missingPreferredSkills,
    experienceMismatch,
    resumeAlignment,
    recommendedPreparation,
    disclaimer: `Compatibility computed from ${provenance.sourceType === 'live_api' ? 'live job API data' : 'user-supplied job description text'}. No vacancy counts or hiring probabilities are inferred.`,
  };
};

/**
 * Aggregates normalized skill frequencies (0..1) across a user's saved JobDescriptions.
 */
export const computeJdSkillFrequencies = (jobDescriptions = []) => {
  if (!jobDescriptions.length) return {};
  const counts = {};
  for (const jd of jobDescriptions) {
    const uniqueKeys = new Set(
      [...(jd.extracted?.requiredSkills || []), ...(jd.extracted?.preferredSkills || [])].map(canonicalizeSkill)
    );
    for (const key of uniqueKeys) {
      counts[key] = (counts[key] || 0) + 1;
    }
  }
  const freqs = {};
  for (const [key, count] of Object.entries(counts)) {
    freqs[key] = Number((count / jobDescriptions.length).toFixed(2));
  }
  return freqs;
};
