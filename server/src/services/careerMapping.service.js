import { CAREER_ROLES_SEED } from '../data/careerRoles.seed.js';
import CareerRole from '../models/CareerRole.js';
import { CAPABILITY_DOMAINS, canonicalizeSkill } from './careerDna.service.js';

export const DEFAULT_MAPPING_WEIGHTS = {
  interestFit: 0.20,
  technicalCompetencyFit: 0.35,
  evidenceStrength: 0.25,
  entryLevelReadiness: 0.20,
};

export const FORMULA_DOCUMENTATION = {
  formulaText:
    'Overall Alignment = (Interest Fit * w_interest) + (Technical Competency Fit * w_technical) + (Evidence Strength * w_evidence) + (Entry-Level Readiness * w_readiness). Default weights: 0.20 / 0.35 / 0.25 / 0.20.',
  disclaimer:
    'Scores are transparent, internal decision-support heuristics derived from your Career DNA and verified evidence. They do not represent a scientifically validated probability of getting hired or guaranteed career outcomes.',
};

export const validateAndNormalizeWeights = (rawWeights) => {
  if (!rawWeights) return { ...DEFAULT_MAPPING_WEIGHTS };
  const keys = ['interestFit', 'technicalCompetencyFit', 'evidenceStrength', 'entryLevelReadiness'];
  const parsed = {};
  let sum = 0;

  for (const key of keys) {
    const val = Number(rawWeights[key] ?? DEFAULT_MAPPING_WEIGHTS[key]);
    if (!Number.isFinite(val) || val < 0) {
      throw new Error(`Invalid weight for ${key}`);
    }
    parsed[key] = val;
    sum += val;
  }

  if (sum <= 0) {
    throw new Error('At least one mapping weight must be greater than zero');
  }

  const normalized = {};
  for (const key of keys) {
    normalized[key] = Number((parsed[key] / sum).toFixed(4));
  }
  return normalized;
};

const toPlain = (doc) => (doc && typeof doc.toObject === 'function' ? doc.toObject() : doc);

/**
 * Ensures the 12 canonical career roles exist in MongoDB.
 */
export const ensureRolesSeeded = async () => {
  const existingCount = await CareerRole.countDocuments();
  if (existingCount >= CAREER_ROLES_SEED.length) {
    return CareerRole.find().sort({ title: 1 }).lean();
  }

  const ops = CAREER_ROLES_SEED.map((role) => ({
    updateOne: {
      filter: { slug: role.slug },
      update: { $set: role },
      upsert: true,
    },
  }));
  await CareerRole.bulkWrite(ops);
  return CareerRole.find().sort({ title: 1 }).lean();
};

/**
 * Merges Career DNA capabilities and verified CompetencyRecords into a canonical lookup map.
 */
export const buildCandidateSkillMap = (dna, competencyRecords = []) => {
  const skillMap = new Map();

  for (const domain of CAPABILITY_DOMAINS) {
    for (const entry of dna?.technicalCapabilities?.[domain] || []) {
      const key = entry.canonicalKey || canonicalizeSkill(entry.name);
      const isDemonstrated = entry.evidenceStatus && entry.evidenceStatus !== 'self_reported_only';
      const effectiveLevel = entry.verifiedLevel !== null && entry.verifiedLevel !== undefined
        ? entry.verifiedLevel
        : isDemonstrated
          ? Math.min(3.5, Math.max(1, entry.selfReportedLevel || 1))
          : Math.min(2, entry.selfReportedLevel || 1);

      skillMap.set(key, {
        skillName: entry.name,
        canonicalKey: key,
        selfReportedLevel: entry.selfReportedLevel ?? 1,
        verifiedLevel: entry.verifiedLevel ?? null,
        effectiveLevel,
        evidenceStatus: entry.evidenceStatus || 'self_reported_only',
        confidence: entry.confidence || 'low',
      });
    }
  }

  for (const flatSkill of dna?.skills || []) {
    const key = canonicalizeSkill(flatSkill);
    if (!skillMap.has(key)) {
      skillMap.set(key, {
        skillName: flatSkill,
        canonicalKey: key,
        selfReportedLevel: 1,
        verifiedLevel: null,
        effectiveLevel: 1,
        evidenceStatus: 'self_reported_only',
        confidence: 'low',
      });
    }
  }

  for (const rec of competencyRecords || []) {
    const key = rec.canonicalKey || canonicalizeSkill(rec.skillName);
    const prev = skillMap.get(key);
    const verified = rec.verifiedLevel ?? prev?.verifiedLevel ?? null;
    const effective = verified !== null ? verified : (rec.effectiveLevel ?? prev?.effectiveLevel ?? 0);
    const status = verified !== null
      ? 'assessment_verified'
      : (prev?.evidenceStatus || 'self_reported_only');

    skillMap.set(key, {
      skillName: rec.skillName || prev?.skillName || key,
      canonicalKey: key,
      selfReportedLevel: rec.selfReportedLevel ?? prev?.selfReportedLevel ?? 0,
      verifiedLevel: verified,
      effectiveLevel: effective,
      evidenceStatus: status,
      confidence: rec.confidence || prev?.confidence || 'low',
    });
  }

  return skillMap;
};

const computeInterestFit = (dna, role) => {
  const userInterests = (dna?.interests || []).map((i) => i.toLowerCase());
  const roleInterests = (role.matchingInterests || []).map((i) => i.toLowerCase());

  // 1. Interest overlap (45 pts)
  let interestOverlapScore = 15; // neutral baseline if user hasn't picked interests yet
  if (userInterests.length > 0 && roleInterests.length > 0) {
    const matches = roleInterests.filter((ri) =>
      userInterests.some((ui) => ui.includes(ri) || ri.includes(ui))
    ).length;
    interestOverlapScore = Math.round((matches / roleInterests.length) * 45);
  }

  // 2. Work-style fit (35 pts)
  const wp = dna?.workPreferences || {};
  const rw = role.workStyleProfile || {};
  const diffs = [
    Math.abs((wp.researchVsProduct ?? 3) - (rw.researchVsProduct ?? 3)),
    Math.abs((wp.individualVsCollaborative ?? 3) - (rw.individualVsCollaborative ?? 3)),
    Math.abs((wp.analyticalVsCreative ?? 3) - (rw.analyticalVsCreative ?? 3)),
  ];
  const avgDiff = diffs.reduce((a, b) => a + b, 0) / 3; // 0..4
  let workStyleScore = Math.round(((4 - avgDiff) / 4) * 25);
  if (rw.preferredProblemSolvingStyles?.includes(wp.problemSolvingStyle)) {
    workStyleScore += 10;
  } else if (wp.problemSolvingStyle === 'Balanced') {
    workStyleScore += 6;
  }

  // 3. Explicit role & constraint preference alignment (20 pts)
  let preferenceScore = 5;
  const preferredRoles = [
    dna?.careerGoal,
    ...(dna?.careerPreferences?.preferredRoles || []),
  ].filter(Boolean).map((r) => r.toLowerCase());

  if (preferredRoles.some((pr) => pr === role.title.toLowerCase() || pr.includes(role.title.toLowerCase()))) {
    preferenceScore += 10;
  }
  const userWorkMode = dna?.careerPreferences?.workMode || 'Flexible';
  if (userWorkMode === 'Flexible' || (role.typicalWorkModes || []).includes(userWorkMode)) {
    preferenceScore += 5;
  }

  return Math.min(100, Math.max(0, interestOverlapScore + workStyleScore + preferenceScore));
};

const computeEvidenceStrength = (dna, role, roleSkillKeys) => {
  const projects = dna?.projects || [];
  const experiences = [...(dna?.internships || []), ...(dna?.workExperience || [])];
  const certs = dna?.certifications || [];

  // 1. Project evidence aligned with role stack (50 pts)
  let projectPoints = 0;
  let matchingProjectsCount = 0;
  const complexityBonus = { Beginner: 0.6, Intermediate: 1.0, Advanced: 1.25, Production: 1.4 };

  for (const proj of projects) {
    const techKeys = (proj.technologies || []).map(canonicalizeSkill);
    const overlap = techKeys.filter((k) => roleSkillKeys.has(k)).length;
    const isRelevant = overlap > 0;
    if (isRelevant) matchingProjectsCount += 1;

    const mult = complexityBonus[proj.complexity] || 1.0;
    const base = isRelevant ? 18 : 6;
    const qualityExtras = (proj.tested ? 4 : 0) + (proj.deployed ? 4 : 0) + (proj.githubUrl ? 3 : 0);
    projectPoints += (base * mult) + qualityExtras;
  }
  projectPoints = Math.min(50, Math.round(projectPoints));

  // 2. Relevant internship / work experience / professional track (25 pts)
  let expPoints = 0;
  let relevantExpCount = 0;
  for (const exp of experiences) {
    const techKeys = (exp.technologies || []).map(canonicalizeSkill);
    const overlap = techKeys.filter((k) => roleSkillKeys.has(k)).length;
    const roleMatches = exp.role?.toLowerCase().includes(role.title.toLowerCase().split(' ')[0]);
    if (overlap > 0 || roleMatches) {
      relevantExpCount += 1;
      expPoints += Math.min(25, 12 + (Number(exp.durationMonths) || 1) * 2);
    } else {
      expPoints += 6;
    }
  }
  if (dna?.professionalContext?.currentRole) {
    const yrs = Number(dna.professionalContext.yearsOfExperience) || 0;
    const profRoleMatches = dna.professionalContext.currentRole.toLowerCase().includes(role.title.toLowerCase().split(' ')[0]);
    if (profRoleMatches) relevantExpCount += 1;
    expPoints = Math.max(expPoints, Math.min(25, (profRoleMatches ? 14 : 9) + Math.min(4, yrs) * 3));
  }
  expPoints = Math.min(25, expPoints);

  // 3. Portfolio, GitHub, Achievements & Certifications (25 pts)
  let portfolioPoints = 0;
  if (dna?.githubProfile?.url || dna?.githubProfile?.username) portfolioPoints += 10;
  if ((dna?.portfolioLinks?.length || 0) > 0) portfolioPoints += 5;
  if ((dna?.practicalAchievements?.length || 0) > 0 || (dna?.professionalContext?.notableAchievements?.length || 0) > 0) portfolioPoints += 5;
  if (certs.length > 0 || (dna?.learningHistory?.completedCoursesOrTracks?.length || 0) > 0) portfolioPoints += 5;

  return {
    score: Math.min(100, projectPoints + expPoints + portfolioPoints),
    matchingProjectsCount,
    relevantExpCount,
  };
};

const computeEntryReadiness = (dna, role, coreStats, evidenceStats) => {
  const careerStage = dna?.careerStage || '';
  const isNonCollegePersona = ['Working Professional', 'Career Switcher', 'Self-Taught / Independent Learner'].includes(careerStage)
    || ['Experienced', 'Career Switcher'].includes(dna?.experienceLevel);

  // 1. Educational / Background foundation alignment (25 pts)
  const fieldText = `${dna?.education?.degree || ''} ${dna?.education?.department || ''} ${dna?.education?.specialization || ''}`.toLowerCase();
  const preferredFields = (role.educationExpectations?.preferredFields || []).map((f) => f.toLowerCase());
  const eduMatched = preferredFields.some((pf) => fieldText.includes(pf) || pf.split(' ').some((tok) => tok.length > 3 && fieldText.includes(tok)));
  let eduScore = eduMatched ? 25 : (fieldText.trim() ? 14 : 5);
  if (!eduMatched && isNonCollegePersona && !fieldText.trim()) {
    const profYrs = Number(dna?.professionalContext?.yearsOfExperience) || 0;
    const hasTransferable = (dna?.transitionContext?.transferableSkills?.length || 0) > 0;
    const hasSelfTaughtEvidence = (dna?.projects?.length || 0) > 0
      || (dna?.certifications?.length || 0) > 0
      || (dna?.learningHistory?.completedCoursesOrTracks?.length || 0) > 0;

    if (careerStage === 'Working Professional' && (profYrs >= 1 || (dna?.workExperience?.length || 0) > 0)) {
      eduScore = 20;
    } else if (careerStage === 'Career Switcher' && (dna?.transitionContext?.previousProfession || hasTransferable)) {
      eduScore = 17;
    } else if (hasSelfTaughtEvidence) {
      eduScore = 18;
    } else {
      eduScore = 12;
    }
  }

  // 2. Core competency threshold met (35 pts)
  const coreReadyScore = role.coreCompetencies.length > 0
    ? Math.round((coreStats.readyCount / role.coreCompetencies.length) * 35)
    : 20;

  // 3. Project & practical experience readiness (25 pts)
  const minProj = role.projectExpectations?.minimumCount || 2;
  const projRatio = Math.min(1, (dna?.projects?.length || 0) / minProj);
  let expReadiness = Math.round(projRatio * 15);
  if (!role.typicalExperienceExpectations?.internshipRecommended || evidenceStats.relevantExpCount > 0) {
    expReadiness += 10;
  } else if ((dna?.internships?.length || 0) + (dna?.workExperience?.length || 0) > 0 || (dna?.professionalContext?.yearsOfExperience || 0) > 0) {
    expReadiness += 7;
  } else if (isNonCollegePersona && (dna?.projects?.length || 0) >= minProj) {
    expReadiness += 6;
  }

  // 4. Learning commitment & experience level eligibility (15 pts)
  let commitmentScore = 5;
  if ((dna?.weeklyLearningTime || 0) >= 8) commitmentScore += 5;
  if (['Fresher', 'Beginner', 'Intermediate', 'Experienced', 'Career Switcher'].includes(dna?.experienceLevel)) commitmentScore += 5;
  else if (dna?.experienceLevel === 'Student') commitmentScore += 3;

  return {
    score: Math.min(100, eduScore + coreReadyScore + expReadiness + commitmentScore),
    eduMatched,
  };
};

export const evaluateRoleForCandidate = (rawDna, skillMap, rawRole, weights) => {
  const dna = toPlain(rawDna);
  const role = toPlain(rawRole);
  const allRoleReqs = [
    ...(role.coreCompetencies || []).map((c) => {
      const plain = toPlain(c);
      return { ...plain, importance: 'Core', roleWeight: (plain.weight || 1) * 1.5 };
    }),
    ...(role.supportingCompetencies || []).map((c) => {
      const plain = toPlain(c);
      return { ...plain, importance: 'Supporting', roleWeight: (plain.weight || 1) * 0.75 };
    }),
  ];
  const roleSkillKeys = new Set(allRoleReqs.map((r) => r.canonicalKey));

  let weightedAchieved = 0;
  let totalWeight = 0;
  let evidencedReqsCount = 0;
  let coreReadyCount = 0;
  let estimatedPrepHours = 0;

  const missingCompetencies = [];
  const insufficientEvidenceCompetencies = [];
  const matchedStrengths = [];

  for (const req of allRoleReqs) {
    totalWeight += req.roleWeight;
    const candidateSkill = skillMap.get(req.canonicalKey);

    if (!candidateSkill) {
      missingCompetencies.push({
        skillName: req.skillName,
        canonicalKey: req.canonicalKey,
        importance: req.importance,
        currentLevel: 0,
        targetLevel: req.targetLevel,
        gap: req.targetLevel,
        evidenceStatus: 'missing',
      });
      estimatedPrepHours += req.targetLevel * (req.estimatedHoursPerLevel || 15);
      continue;
    }

    const isVerifiedOrBacked = candidateSkill.evidenceStatus !== 'self_reported_only';
    if (isVerifiedOrBacked) {
      evidencedReqsCount += 1;
    } else {
      insufficientEvidenceCompetencies.push({
        skillName: req.skillName,
        canonicalKey: req.canonicalKey,
        importance: req.importance,
        selfReportedLevel: candidateSkill.selfReportedLevel,
        targetLevel: req.targetLevel,
        reason: 'Self-reported only; no project, experience, or assessment verification yet.',
      });
    }

    // Partial credit for self-reported vs full credit for evidenced skills
    const effective = candidateSkill.effectiveLevel;
    const ratio = isVerifiedOrBacked
      ? Math.min(1, effective / req.targetLevel)
      : Math.min(0.55, (candidateSkill.selfReportedLevel * 0.5) / req.targetLevel);

    weightedAchieved += ratio * req.roleWeight;

    if (req.importance === 'Core' && effective >= Math.max(1, req.targetLevel - 1) && isVerifiedOrBacked) {
      coreReadyCount += 1;
    } else if (req.importance === 'Core' && candidateSkill.selfReportedLevel >= req.targetLevel) {
      coreReadyCount += 0.4; // partial unverified credit
    }

    if (effective >= req.targetLevel && isVerifiedOrBacked) {
      matchedStrengths.push(`${req.skillName} (L${effective}/${req.targetLevel}, ${candidateSkill.evidenceStatus})`);
    } else if (effective < req.targetLevel) {
      const gap = Number((req.targetLevel - effective).toFixed(1));
      missingCompetencies.push({
        skillName: req.skillName,
        canonicalKey: req.canonicalKey,
        importance: req.importance,
        currentLevel: effective,
        targetLevel: req.targetLevel,
        gap,
        evidenceStatus: candidateSkill.evidenceStatus,
      });
      estimatedPrepHours += Math.ceil(gap * (req.estimatedHoursPerLevel || 15));
    }
  }

  const technicalCompetencyFit = totalWeight > 0 ? Math.round((weightedAchieved / totalWeight) * 100) : 0;
  const interestFit = computeInterestFit(dna, role);
  const evidenceStats = computeEvidenceStrength(dna, role, roleSkillKeys);
  const readinessStats = computeEntryReadiness(dna, role, { readyCount: coreReadyCount }, evidenceStats);

  const overallAlignment = Math.round(
    interestFit * weights.interestFit +
    technicalCompetencyFit * weights.technicalCompetencyFit +
    evidenceStats.score * weights.evidenceStrength +
    readinessStats.score * weights.entryLevelReadiness
  );

  const evidenceCompleteness = allRoleReqs.length > 0
    ? Math.round((evidencedReqsCount / allRoleReqs.length) * 100)
    : 0;

  let confidenceLabel = 'Moderate';
  if (skillMap.size < 2 && (dna?.projects?.length || 0) === 0) {
    confidenceLabel = 'Insufficient Data';
  } else if (evidenceCompleteness < 30) {
    confidenceLabel = 'Low';
  } else if (evidenceCompleteness >= 65) {
    confidenceLabel = 'High';
  }

  const whyItMatches = [];
  if (interestFit >= 65) whyItMatches.push(`Strong interest and work-style alignment (${interestFit}/100).`);
  if (technicalCompetencyFit >= 55) whyItMatches.push(`Core competency overlap (${technicalCompetencyFit}/100) across ${role.title} requirements.`);
  if (evidenceStats.matchingProjectsCount > 0) {
    whyItMatches.push(`${evidenceStats.matchingProjectsCount} project(s) directly demonstrate relevant ${role.title} technologies.`);
  }
  if (readinessStats.eduMatched) {
    whyItMatches.push(`Educational background (${dna?.education?.department || dna?.education?.degree}) aligns with preferred fields.`);
  }
  if (whyItMatches.length === 0) {
    whyItMatches.push(`Entry path accessible via structured upskilling (~${estimatedPrepHours}h estimated to close core gaps).`);
  }

  const supportingEvidence = [];
  if (evidenceStats.matchingProjectsCount > 0) supportingEvidence.push(`${evidenceStats.matchingProjectsCount} aligned project(s) in Career DNA`);
  if (evidenceStats.relevantExpCount > 0) supportingEvidence.push(`${evidenceStats.relevantExpCount} relevant internship/experience entry(ies)`);
  if (dna?.githubProfile?.url || dna?.githubProfile?.username) supportingEvidence.push('GitHub profile linked for verification');
  if (matchedStrengths.length > 0) supportingEvidence.push(`Verified/backed skills: ${matchedStrengths.slice(0, 4).join(', ')}`);
  if (supportingEvidence.length === 0) supportingEvidence.push('No role-specific verified project or assessment evidence recorded yet.');

  const limitations = [];
  const coreGaps = missingCompetencies.filter((m) => m.importance === 'Core');
  if (coreGaps.length > 0) {
    limitations.push(`${coreGaps.length} core competency gap(s): ${coreGaps.slice(0, 3).map((g) => g.skillName).join(', ')}.`);
  }
  if (insufficientEvidenceCompetencies.length > 0) {
    limitations.push(`${insufficientEvidenceCompetencies.length} listed skill(s) remain self-reported without project or assessment proof.`);
  }
  if ((dna?.projects?.length || 0) < (role.projectExpectations?.minimumCount || 2)) {
    limitations.push(`Project portfolio (${dna?.projects?.length || 0}) is below typical entry expectation (${role.projectExpectations?.minimumCount || 2}).`);
  }

  return {
    slug: role.slug,
    title: role.title,
    category: role.category,
    scores: {
      interestFit,
      technicalCompetencyFit,
      evidenceStrength: evidenceStats.score,
      entryLevelReadiness: readinessStats.score,
      overallAlignment,
    },
    factorContributions: {
      interestContribution: Number((interestFit * weights.interestFit).toFixed(1)),
      technicalContribution: Number((technicalCompetencyFit * weights.technicalCompetencyFit).toFixed(1)),
      evidenceContribution: Number((evidenceStats.score * weights.evidenceStrength).toFixed(1)),
      readinessContribution: Number((readinessStats.score * weights.entryLevelReadiness).toFixed(1)),
    },
    evidenceCompleteness,
    confidenceLabel,
    whyItMatches,
    supportingEvidence,
    strengths: matchedStrengths.length > 0 ? matchedStrengths : ['Foundational academic & learning commitment'],
    limitations,
    missingCompetencies: missingCompetencies.sort((a, b) => (a.importance === 'Core' ? -1 : 1) - (b.importance === 'Core' ? -1 : 1) || b.gap - a.gap),
    insufficientEvidenceCompetencies,
    estimatedPrepHours,
  };
};

const describeDifference = (primary, alt) => {
  const primaryMissingSet = new Set(primary.missingCompetencies.map((m) => m.canonicalKey));
  const altMissingSet = new Set(alt.missingCompetencies.map((m) => m.canonicalKey));
  const uniqueToAlt = [...altMissingSet].filter((k) => !primaryMissingSet.has(k));
  const delta = primary.scores.overallAlignment - alt.scores.overallAlignment;

  return `${alt.title} trails ${primary.title} by ${delta} pts overall (Technical ${alt.scores.technicalCompetencyFit} vs ${primary.scores.technicalCompetencyFit}; Interest ${alt.scores.interestFit} vs ${primary.scores.interestFit}).${uniqueToAlt.length > 0 ? ` Distinct gaps include ${uniqueToAlt.slice(0, 3).join(', ')}.` : ''}`;
};

/**
 * Runs deterministic Career Mapping across all structured career roles.
 */
export const computeCareerMappingReport = (rawDna, rawCompetencyRecords = [], rawRoles = CAREER_ROLES_SEED, customWeights = null) => {
  const dna = toPlain(rawDna);
  const competencyRecords = (rawCompetencyRecords || []).map(toPlain);
  const roles = (rawRoles || []).map(toPlain);
  const weightsUsed = validateAndNormalizeWeights(customWeights);
  const skillMap = buildCandidateSkillMap(dna, competencyRecords);

  const ranked = roles
    .map((role) => evaluateRoleForCandidate(dna, skillMap, role, weightsUsed))
    .sort((a, b) =>
      b.scores.overallAlignment - a.scores.overallAlignment ||
      b.scores.technicalCompetencyFit - a.scores.technicalCompetencyFit ||
      b.scores.evidenceStrength - a.scores.evidenceStrength
    );

  const primaryMatch = ranked[0];
  const primaryRoleDef = roles.find((r) => r.slug === primaryMatch.slug);

  const alternativeMatches = ranked.slice(1, 3).map((alt) => ({
    ...alt,
    differenceFromPrimary: describeDifference(primaryMatch, alt),
  }));

  const adjacentSlugs = new Set(primaryRoleDef?.adjacentRoles || []);
  const adjacentOptions = ranked
    .filter((r) => adjacentSlugs.has(r.slug) && !alternativeMatches.some((a) => a.slug === r.slug))
    .map((adj) => ({
      ...adj,
      differenceFromPrimary: describeDifference(primaryMatch, adj),
    }));

  return {
    weightsUsed,
    primaryMatch,
    alternativeMatches,
    adjacentOptions,
    allRankedRoles: ranked,
    formulaDocumentation: FORMULA_DOCUMENTATION,
  };
};

/**
 * Compares 2-4 selected roles side-by-side against the candidate's Career DNA.
 */
export const compareCareerRoles = (rawDna, rawCompetencyRecords = [], rawRoles = CAREER_ROLES_SEED, roleSlugs = []) => {
  const dna = toPlain(rawDna);
  const competencyRecords = (rawCompetencyRecords || []).map(toPlain);
  const roles = (rawRoles || []).map(toPlain);
  const weights = DEFAULT_MAPPING_WEIGHTS;
  const skillMap = buildCandidateSkillMap(dna, competencyRecords);
  const weeklyHours = Math.max(1, Number(dna?.weeklyLearningTime || 5));

  const selectedRoles = roles.filter((r) => roleSlugs.includes(r.slug));
  return selectedRoles.map((role) => {
    const evalResult = evaluateRoleForCandidate(dna, skillMap, role, weights);
    return {
      slug: role.slug,
      title: role.title,
      category: role.category,
      scores: evalResult.scores,
      evidenceCompleteness: evalResult.evidenceCompleteness,
      confidenceLabel: evalResult.confidenceLabel,
      currentCompetencies: evalResult.strengths,
      missingCompetencies: evalResult.missingCompetencies,
      insufficientEvidenceCount: evalResult.insufficientEvidenceCompetencies.length,
      preparationEffort: {
        estimatedHours: evalResult.estimatedPrepHours,
        estimatedWeeksAtCurrentPace: Math.ceil(evalResult.estimatedPrepHours / weeklyHours),
        weeklyHoursUsed: weeklyHours,
      },
      projectExpectations: role.projectExpectations,
      entryLevelRequirements: {
        education: role.educationExpectations.minimumDegreeLevel,
        experience: role.typicalExperienceExpectations.entryLevel,
        coreFocus: role.levelExpectations.entryLevel,
      },
      progressionPath: role.progressionPath,
    };
  });
};

/**
 * What-If Career Simulator: evaluates switching to a chosen target role and optionally
 * adding hypothetical skills or learning pace adjustments.
 */
export const simulateWhatIfCareer = (
  rawDna,
  rawCompetencyRecords = [],
  rawRoles = CAREER_ROLES_SEED,
  targetRoleSlug,
  { hypotheticalSkills = [], weeklyLearningTimeOverride = null } = {}
) => {
  const dna = toPlain(rawDna);
  const competencyRecords = (rawCompetencyRecords || []).map(toPlain);
  const roles = (rawRoles || []).map(toPlain);
  const role = roles.find((r) => r.slug === targetRoleSlug);
  if (!role) {
    throw new Error(`Target role '${targetRoleSlug}' not found`);
  }

  const baseSkillMap = buildCandidateSkillMap(dna, competencyRecords);
  const baselineEval = evaluateRoleForCandidate(dna, baseSkillMap, role, DEFAULT_MAPPING_WEIGHTS);

  // Clone skill map and add hypothetical skills (simulated at Level 3 project-backed)
  const simSkillMap = new Map(baseSkillMap);
  for (const rawSkill of hypotheticalSkills) {
    const key = canonicalizeSkill(rawSkill);
    if (!key) continue;
    simSkillMap.set(key, {
      skillName: rawSkill,
      canonicalKey: key,
      selfReportedLevel: 3,
      verifiedLevel: 3,
      effectiveLevel: 3,
      evidenceStatus: 'project_backed',
      confidence: 'medium',
    });
  }

  const simulatedEval = evaluateRoleForCandidate(dna, simSkillMap, role, DEFAULT_MAPPING_WEIGHTS);
  const weeklyHours = Math.max(1, Number(weeklyLearningTimeOverride || dna?.weeklyLearningTime || 5));

  const allRoleReqs = [...role.coreCompetencies, ...role.supportingCompetencies];
  const transferableSkills = [];
  const additionalSkillsNeeded = [];

  for (const req of allRoleReqs) {
    const isCore = role.coreCompetencies.some((c) => c.canonicalKey === req.canonicalKey);
    const existing = baseSkillMap.get(req.canonicalKey);

    if (existing && existing.effectiveLevel > 0) {
      transferableSkills.push({
        skillName: req.skillName,
        currentLevel: existing.effectiveLevel,
        targetLevel: req.targetLevel,
        evidenceStatus: existing.evidenceStatus,
        transferStatus: existing.effectiveLevel >= req.targetLevel ? 'Fully Transfers' : 'Partial Transfer (Upskill Needed)',
      });
    }

    const gapItem = simulatedEval.missingCompetencies.find((m) => m.canonicalKey === req.canonicalKey);
    if (gapItem) {
      const hours = Math.ceil(gapItem.gap * (req.estimatedHoursPerLevel || 15));
      additionalSkillsNeeded.push({
        skillName: req.skillName,
        importance: isCore ? 'Core' : 'Supporting',
        currentLevel: gapItem.currentLevel,
        targetLevel: gapItem.targetLevel,
        gap: gapItem.gap,
        estimatedHours: hours,
        prerequisites: req.prerequisites || [],
      });
    }
  }

  // Prerequisite-ordered preparation plan
  const coreFirst = additionalSkillsNeeded.filter((s) => s.importance === 'Core');
  const supportingNext = additionalSkillsNeeded.filter((s) => s.importance === 'Supporting');

  const preparationPlan = [
    {
      phase: 'Phase 1: Core Foundations & Prerequisite Competencies',
      focusSkills: coreFirst.filter((s) => s.prerequisites.length === 0).map((s) => s.skillName),
      estimatedHours: coreFirst.filter((s) => s.prerequisites.length === 0).reduce((sum, s) => sum + s.estimatedHours, 0),
    },
    {
      phase: 'Phase 2: Specialized Role Core & Applied Projects',
      focusSkills: coreFirst.filter((s) => s.prerequisites.length > 0).map((s) => s.skillName),
      estimatedHours: coreFirst.filter((s) => s.prerequisites.length > 0).reduce((sum, s) => sum + s.estimatedHours, 0),
    },
    {
      phase: 'Phase 3: Supporting Tooling, Testing & Portfolio Polish',
      focusSkills: supportingNext.map((s) => s.skillName),
      estimatedHours: supportingNext.reduce((sum, s) => sum + s.estimatedHours, 0),
    },
  ].filter((p) => p.focusSkills.length > 0);

  const totalHours = simulatedEval.estimatedPrepHours;
  const totalWeeks = Math.ceil(totalHours / weeklyHours);

  const reasoning = [
    `Baseline alignment for ${role.title} is ${baselineEval.scores.overallAlignment}/100 (Technical ${baselineEval.scores.technicalCompetencyFit}, Evidence ${baselineEval.scores.evidenceStrength}, Readiness ${baselineEval.scores.entryLevelReadiness}).`,
    hypotheticalSkills.length > 0
      ? `Simulating verified Level 3 proficiency in [${hypotheticalSkills.join(', ')}] raises alignment to ${simulatedEval.scores.overallAlignment}/100.`
      : `You already have ${transferableSkills.length} transferable skill(s) relevant to ${role.title}.`,
    `At ${weeklyHours} hrs/week, closing the remaining ${additionalSkillsNeeded.length} competency gap(s) (~${totalHours} hrs) will take roughly ${totalWeeks} week(s), excluding project debugging and interview prep.`,
  ];

  return {
    targetRole: {
      slug: role.slug,
      title: role.title,
      category: role.category,
      summary: role.summary,
      progressionPath: role.progressionPath,
      projectExpectations: role.projectExpectations,
    },
    baseline: baselineEval,
    simulated: simulatedEval,
    transferableSkills,
    additionalSkillsNeeded,
    preparationPlan,
    estimatedTimeline: {
      totalHours,
      weeklyHours,
      estimatedWeeks: totalWeeks,
    },
    reasoning,
    disclaimer: FORMULA_DOCUMENTATION.disclaimer,
  };
};
