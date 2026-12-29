import vm from 'node:vm';
import { isDeepStrictEqual } from 'node:util';
import {
  ASSESSMENT_BANK,
  PROFICIENCY_FRAMEWORK,
  buildFallbackAssessment,
} from '../data/assessmentBank.js';
import { CAREER_ROLES_SEED } from '../data/careerRoles.seed.js';
import { canonicalizeSkill } from './careerDna.service.js';
import { buildCandidateSkillMap } from './careerMapping.service.js';

export { PROFICIENCY_FRAMEWORK };

/**
 * Generates sanitized assessment questions without leaking answer keys to the client.
 */
export const prepareAssessmentForClient = (skillName, assessmentType) => {
  const key = canonicalizeSkill(skillName);
  const bankEntry = ASSESSMENT_BANK[key];
  const rawQuestions = bankEntry?.[assessmentType]?.length
    ? bankEntry[assessmentType]
    : buildFallbackAssessment(skillName, assessmentType);

  const clientQuestions = rawQuestions.map((q) => ({
    id: q.id,
    kind: assessmentType,
    level: q.level || 3,
    prompt: q.prompt,
    options: q.options || undefined,
    language: q.language || undefined,
    starterCode: q.starterCode || undefined,
  }));

  return {
    skillName,
    canonicalKey: key,
    assessmentType,
    questions: clientQuestions,
  };
};

const scoreToAwardedLevel = (scorePercent, maxAwardable = 4) => {
  if (scorePercent >= 90) return Math.min(5, maxAwardable);
  if (scorePercent >= 75) return Math.min(4, maxAwardable);
  if (scorePercent >= 55) return 2;
  if (scorePercent >= 30) return 1;
  return 0;
};

const runIsolatedJsTests = (codeText, testCases) => {
  if (!codeText || codeText.trim().length < 10) {
    return { passedCount: 0, total: testCases.length, error: 'Submitted code is empty or too short.' };
  }

  // Extract function name from first test invocation pattern or starter signature
  const fnMatch = codeText.match(/function\s+([a-zA-Z_$][\w$]*)\s*\(/);
  if (!fnMatch) {
    return { passedCount: 0, total: testCases.length, error: 'No named function declaration found.' };
  }
  const fnName = fnMatch[1];

  let passedCount = 0;
  const failures = [];

  for (let i = 0; i < testCases.length; i += 1) {
    const tc = testCases[i];
    try {
      const context = vm.createContext({
        __args: JSON.parse(JSON.stringify(tc.input)),
        __result: undefined,
      });
      const script = new vm.Script(`${codeText}\n;__result = ${fnName}(...__args);`);
      script.runInContext(context, { timeout: 500 });
      const normalizedResult = context.__result === undefined
        ? undefined
        : JSON.parse(JSON.stringify(context.__result));
      if (isDeepStrictEqual(normalizedResult, tc.expected)) {
        passedCount += 1;
      } else {
        failures.push(`Test ${i + 1} output mismatch`);
      }
    } catch (err) {
      failures.push(`Test ${i + 1} error: ${err.message}`);
    }
  }

  return {
    passedCount,
    total: testCases.length,
    error: failures.length > 0 ? failures.join('; ') : null,
  };
};

/**
 * Deterministically grades quiz, conceptual, or coding submissions.
 */
export const evaluateAssessmentSubmission = (skillName, assessmentType, answers = []) => {
  const key = canonicalizeSkill(skillName);
  const bankEntry = ASSESSMENT_BANK[key];
  const rawQuestions = bankEntry?.[assessmentType]?.length
    ? bankEntry[assessmentType]
    : buildFallbackAssessment(skillName, assessmentType);

  const answerMap = new Map(answers.map((a) => [a.questionId, a]));
  const targetedQuestions = rawQuestions.filter((q) => answerMap.has(q.id));
  const questionsToGrade = targetedQuestions.length > 0 ? targetedQuestions : rawQuestions;
  const gradedQuestions = [];
  let totalScore = 0;
  let totalMax = 0;

  for (const q of questionsToGrade) {
    const userAns = answerMap.get(q.id) || {};
    if (assessmentType === 'quiz') {
      const selected = userAns.selectedOption ?? null;
      const isCorrect = selected === q.correctIndex;
      const score = isCorrect ? 1 : 0;
      totalScore += score;
      totalMax += 1;
      gradedQuestions.push({
        questionId: q.id,
        prompt: q.prompt,
        kind: 'quiz',
        selectedOption: selected,
        isCorrect,
        score,
        maxScore: 1,
        explanation: q.explanation,
      });
    } else if (assessmentType === 'conceptual') {
      const text = String(userAns.responseText || '').trim();
      const lower = text.toLowerCase();
      const words = text.split(/\s+/).filter(Boolean).length;
      const matchedConcepts = (q.requiredConcepts || []).filter((c) => lower.includes(c.toLowerCase()));
      const conceptRatio = (q.requiredConcepts?.length || 1) > 0
        ? matchedConcepts.length / q.requiredConcepts.length
        : 0;
      const lengthFactor = Math.min(1, words / Math.max(10, q.minWords || 20));
      const score = Number(((conceptRatio * 0.75 + lengthFactor * 0.25) * 10).toFixed(1));
      totalScore += score;
      totalMax += 10;
      gradedQuestions.push({
        questionId: q.id,
        prompt: q.prompt,
        kind: 'conceptual',
        responseText: text,
        isCorrect: score >= 6,
        score,
        maxScore: 10,
        explanation: `Matched ${matchedConcepts.length}/${q.requiredConcepts?.length || 0} core concepts (${words} words). ${q.explanation}`,
      });
    } else {
      const code = String(userAns.responseText || '').trim();
      if (Array.isArray(q.testCases) && q.testCases.length > 0) {
        const res = runIsolatedJsTests(code, q.testCases);
        const score = Number(((res.passedCount / res.total) * 10).toFixed(1));
        totalScore += score;
        totalMax += 10;
        gradedQuestions.push({
          questionId: q.id,
          prompt: q.prompt,
          kind: 'coding',
          responseText: code,
          isCorrect: res.passedCount === res.total,
          score,
          maxScore: 10,
          explanation: res.error
            ? `Passed ${res.passedCount}/${res.total} unit tests (${res.error}). ${q.explanation}`
            : `Passed all ${res.total}/${res.total} isolated unit tests. ${q.explanation}`,
        });
      } else {
        const required = q.requiredPatterns || [];
        const bonus = q.bonusPatterns || [];
        const matchedReq = required.filter((pat) => new RegExp(pat, 'i').test(code)).length;
        const matchedBonus = bonus.filter((pat) => new RegExp(pat, 'i').test(code)).length;
        const nonEmptyLines = code.split('\n').filter((l) => l.trim() && !l.trim().startsWith('#') && !l.trim().startsWith('//')).length;
        const reqRatio = required.length > 0 ? matchedReq / required.length : 0;
        const bonusRatio = bonus.length > 0 ? matchedBonus / bonus.length : 0;
        const lineBonus = nonEmptyLines >= 3 ? 0.15 : 0;
        const score = Number((Math.min(1, reqRatio * 0.7 + bonusRatio * 0.15 + lineBonus) * 10).toFixed(1));
        totalScore += score;
        totalMax += 10;
        gradedQuestions.push({
          questionId: q.id,
          prompt: q.prompt,
          kind: 'coding',
          responseText: code,
          isCorrect: score >= 6.5,
          score,
          maxScore: 10,
          explanation: `Matched ${matchedReq}/${required.length} required structural patterns across ${nonEmptyLines} implementation lines. ${q.explanation}`,
        });
      }
    }
  }

  const scorePercent = totalMax > 0 ? Math.round((totalScore / totalMax) * 100) : 0;
  const maxAwardable = assessmentType === 'quiz' ? 3 : 4;
  const awardedLevel = scoreToAwardedLevel(scorePercent, maxAwardable);
  const confidenceAwarded = scorePercent >= 70 ? 'high' : scorePercent >= 40 ? 'medium' : 'low';

  return {
    questions: gradedQuestions,
    scorePercent,
    awardedLevel,
    confidenceAwarded,
    passed: scorePercent >= 60,
  };
};

const toPlain = (doc) => (doc && typeof doc.toObject === 'function' ? doc.toObject() : doc);

/**
 * Generates a prioritized Skill-Gap Matrix and prerequisite-aware "What to learn first" plan.
 */
export const computeSkillGapMatrix = (
  rawDna,
  rawCompetencyRecords = [],
  rawTargetRole = CAREER_ROLES_SEED[0],
  jdSkillFrequencies = {}
) => {
  const dna = toPlain(rawDna);
  const competencyRecords = (rawCompetencyRecords || []).map(toPlain);
  const targetRole = toPlain(rawTargetRole);
  const skillMap = buildCandidateSkillMap(dna, competencyRecords);
  const recMap = new Map(competencyRecords.map((r) => [r.canonicalKey, r]));

  const allRoleReqs = [
    ...(targetRole.coreCompetencies || []).map((c) => ({ ...toPlain(c), importance: 'Core' })),
    ...(targetRole.supportingCompetencies || []).map((c) => ({ ...toPlain(c), importance: 'Supporting' })),
  ];

  // Count how many role skills depend on each canonicalKey
  const dependentCount = new Map();
  for (const req of allRoleReqs) {
    for (const prereq of req.prerequisites || []) {
      const pk = canonicalizeSkill(prereq);
      dependentCount.set(pk, (dependentCount.get(pk) || 0) + 1);
    }
  }

  const rawRows = allRoleReqs.map((req) => {
    const candidate = skillMap.get(req.canonicalKey);
    const rec = recMap.get(req.canonicalKey);
    const currentLevel = candidate?.effectiveLevel ?? 0;
    const gap = Math.max(0, Number((req.targetLevel - currentLevel).toFixed(1)));
    const evidenceSource = rec?.evidenceSources?.[rec.evidenceSources.length - 1]?.sourceType ||
      (candidate?.evidenceStatus === 'project_backed'
        ? 'project'
        : candidate?.evidenceStatus === 'experience_backed'
          ? 'internship'
          : candidate ? 'self_report' : 'none');

    const lastAssessment = rec?.lastAssessedAt || null;
    const jdFreq = Number(jdSkillFrequencies[req.canonicalKey] || 0);

    return {
      skillName: req.skillName,
      canonicalKey: req.canonicalKey,
      importance: req.importance,
      currentLevel,
      selfReportedLevel: candidate?.selfReportedLevel ?? 0,
      verifiedLevel: candidate?.verifiedLevel ?? null,
      targetLevel: req.targetLevel,
      gap,
      evidenceSource,
      evidenceStatus: candidate?.evidenceStatus || 'missing',
      confidence: candidate?.confidence || 'none',
      lastAssessedAt: lastAssessment,
      prerequisites: (req.prerequisites || []).map(canonicalizeSkill),
      dependentsCount: dependentCount.get(req.canonicalKey) || 0,
      jdFrequency: jdFreq,
      estimatedHours: Math.ceil(gap * (req.estimatedHoursPerLevel || 15)),
    };
  });

  const levelLookup = new Map(rawRows.map((r) => [r.canonicalKey, r.currentLevel]));

  const matrix = rawRows.map((row) => {
    const unmetPrerequisites = row.prerequisites.filter((pk) => {
      const lvl = levelLookup.get(pk) ?? skillMap.get(pk)?.effectiveLevel ?? 0;
      return lvl < 2;
    });

    let priorityScore = 0;
    if (row.gap > 0) {
      priorityScore += row.importance === 'Core' ? 40 : 20;
      priorityScore += Math.round(row.gap * 12);
      priorityScore += row.dependentsCount * 12; // bottleneck prerequisite boost
      priorityScore += Math.round(row.jdFrequency * 15);
      if (unmetPrerequisites.length > 0) {
        priorityScore -= 12; // sequence after prerequisites
      }
    }

    let priorityTier = 'Met';
    if (row.gap > 0) {
      if (priorityScore >= 70) priorityTier = 'Critical';
      else if (priorityScore >= 50) priorityTier = 'High';
      else if (priorityScore >= 30) priorityTier = 'Medium';
      else priorityTier = 'Low';
    }

    return {
      ...row,
      unmetPrerequisites,
      priorityScore,
      priorityTier,
    };
  }).sort((a, b) => b.priorityScore - a.priorityScore || b.gap - a.gap);

  const learnFirst = matrix
    .filter((row) => row.gap > 0)
    .slice(0, 4)
    .map((row, idx) => {
      const reasons = [];
      reasons.push(`${row.importance} competency with a ${row.gap}-level gap (L${row.currentLevel} → L${row.targetLevel}).`);
      if (row.dependentsCount > 0) reasons.push(`Prerequisite for ${row.dependentsCount} downstream ${targetRole.title} skill(s).`);
      if (row.unmetPrerequisites.length > 0) reasons.push(`Complete foundational prerequisite(s) [${row.unmetPrerequisites.join(', ')}] first.`);
      if (row.evidenceStatus === 'self_reported_only') reasons.push('Currently self-reported only—validate via assessment or project.');
      if (row.jdFrequency > 0) reasons.push(`Appears in ${Math.round(row.jdFrequency * 100)}% of tracked job descriptions.`);
      return {
        rank: idx + 1,
        skillName: row.skillName,
        canonicalKey: row.canonicalKey,
        priorityTier: row.priorityTier,
        estimatedHours: row.estimatedHours,
        reason: reasons.join(' '),
      };
    });

  const metCount = matrix.filter((r) => r.gap === 0).length;
  const unverifiedCount = matrix.filter((r) => r.evidenceStatus === 'self_reported_only').length;
  const coveragePercent = matrix.length > 0
    ? Math.round((matrix.reduce((sum, r) => sum + Math.min(1, r.currentLevel / r.targetLevel), 0) / matrix.length) * 100)
    : 0;

  return {
    targetRole: { slug: targetRole.slug, title: targetRole.title },
    proficiencyFramework: PROFICIENCY_FRAMEWORK,
    matrix,
    learnFirst,
    summary: {
      totalCompetencies: matrix.length,
      metCount,
      gapCount: matrix.length - metCount,
      unverifiedCount,
      coveragePercent,
    },
  };
};

/**
 * Evaluates submitted evidence conservatively without awarding proficiency from titles alone.
 */
export const evaluateSubmittedEvidence = ({
  title = '',
  description = '',
  url = '',
  hasTests = false,
  hasDeployment = false,
  hasMeasurableOutcome = false,
}) => {
  const strengths = [];
  const gaps = [];
  let qualityScore = 20;

  if (url && /^https?:\/\//i.test(url)) {
    qualityScore += 20;
    strengths.push('Includes verifiable external link/repository.');
  } else {
    gaps.push('Provide a public repository or portfolio URL for independent verification.');
  }

  if (description.trim().length >= 60) {
    qualityScore += 20;
    strengths.push('Describes concrete technical scope and problem context.');
  } else {
    gaps.push('Expand description with architecture, trade-offs, and your specific responsibilities.');
  }

  if (hasTests) {
    qualityScore += 15;
    strengths.push('Includes automated testing.');
  } else {
    gaps.push('Add unit/integration tests to strengthen engineering reliability evidence.');
  }

  if (hasDeployment) {
    qualityScore += 10;
    strengths.push('Deployed or reproducible runtime environment provided.');
  }

  if (hasMeasurableOutcome) {
    qualityScore += 15;
    strengths.push('Includes measurable results or evaluation metrics.');
  } else {
    gaps.push('Add measurable outcomes (e.g., latency, accuracy, test coverage, user metrics).');
  }

  return {
    overallScore: Math.min(100, qualityScore),
    verificationStatus: qualityScore >= 65 ? 'evaluated' : 'unverified',
    strengths,
    gaps,
    note: `Evidence "${title}" evaluated on concrete engineering artifacts; skill proficiency levels require passing practical assessments or verified rubric review.`,
  };
};
