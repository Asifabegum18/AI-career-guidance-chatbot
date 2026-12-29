import CareerProfile from '../models/CareerProfile.js';
import CompetencyRecord from '../models/CompetencyRecord.js';
import CareerMatchReport from '../models/CareerMatchReport.js';
import ProgressSnapshot from '../models/ProgressSnapshot.js';
import {
  compareCareerRoles,
  computeCareerMappingReport,
  ensureRolesSeeded,
  simulateWhatIfCareer,
} from '../services/careerMapping.service.js';
import { asyncHandler } from '../utils/apiResponse.js';
import { AppError } from '../utils/AppError.js';

const loadCandidateContext = async (userId) => {
  const profile = await CareerProfile.findOne({ user: userId }).lean();
  if (!profile) {
    throw new AppError('Career DNA profile must be completed first.', 400, 'PROFILE_REQUIRED');
  }
  const [competencies, roles] = await Promise.all([
    CompetencyRecord.find({ user: userId }).lean(),
    ensureRolesSeeded(),
  ]);
  return { profile, competencies, roles };
};

export const listCareerRoles = asyncHandler(async (req, res) => {
  const roles = await ensureRolesSeeded();
  return res.json({ roles });
});

export const runCareerMapping = asyncHandler(async (req, res) => {
  const { profile, competencies, roles } = await loadCandidateContext(req.user.id);
  const reportData = computeCareerMappingReport(profile, competencies, roles, req.body?.weights);

  const savedReport = await CareerMatchReport.create({
    user: req.user.id,
    profileSnapshotVersion: profile.dnaVersion || 2,
    ...reportData,
  });

  await ProgressSnapshot.create({
    user: req.user.id,
    targetRole: reportData.primaryMatch.title,
    dnaCompleteness: profile.dnaCompleteness?.overallScore || 0,
    careerAlignmentScore: reportData.primaryMatch.scores.overallAlignment,
    evidenceCompleteness: reportData.primaryMatch.evidenceCompleteness,
    trigger: 'manual',
  });

  return res.json({ report: savedReport });
});

export const getLatestCareerReport = asyncHandler(async (req, res) => {
  const { profile, competencies, roles } = await loadCandidateContext(req.user.id);

  let latest = await CareerMatchReport.findOne({ user: req.user.id }).sort({ createdAt: -1 }).lean();
  if (
    !latest ||
    !latest.primaryMatch?.scores ||
    !Array.isArray(latest.primaryMatch?.missingCompetencies) ||
    latest.profileSnapshotVersion !== (profile.dnaVersion || 2)
  ) {
    const reportData = computeCareerMappingReport(profile, competencies, roles);
    latest = await CareerMatchReport.create({
      user: req.user.id,
      profileSnapshotVersion: profile.dnaVersion || 2,
      ...reportData,
    });
  }

  return res.json({ report: latest });
});

export const compareCareers = asyncHandler(async (req, res) => {
  const { profile, competencies, roles } = await loadCandidateContext(req.user.id);
  const comparisons = compareCareerRoles(profile, competencies, roles, req.body.roleSlugs);
  if (comparisons.length < 2) {
    throw new AppError('At least 2 valid roles are required for comparison.', 400, 'INVALID_ROLES');
  }
  return res.json({ comparisons });
});

export const simulateCareer = asyncHandler(async (req, res) => {
  const { profile, competencies, roles } = await loadCandidateContext(req.user.id);
  const { targetRoleSlug, hypotheticalSkills, weeklyLearningTimeOverride } = req.body;
  const simulation = simulateWhatIfCareer(profile, competencies, roles, targetRoleSlug, {
    hypotheticalSkills,
    weeklyLearningTimeOverride,
  });
  return res.json({ simulation });
});

// Deterministic skill-gap preview (backward-compatible /analyze endpoint)
export const analyzeSkillGap = asyncHandler(async (req, res) => {
  const { profile, competencies, roles } = await loadCandidateContext(req.user.id);
  const report = computeCareerMappingReport(profile, competencies, roles);
  const target =
    report.allRankedRoles.find((r) => r.title.toLowerCase() === profile.careerGoal?.toLowerCase()) ||
    report.primaryMatch;

  const skillsAnalysis = [
    ...target.strengths.map((s) => ({ name: s, status: 'Strong', priority: 'Low' })),
    ...target.missingCompetencies.map((m) => ({
      name: m.skillName,
      status: m.currentLevel > 0 ? 'Developing' : 'Missing',
      priority: m.importance === 'Core' ? 'High' : 'Medium',
      currentLevel: m.currentLevel,
      targetLevel: m.targetLevel,
    })),
  ];

  const learningRecommendations = target.missingCompetencies
    .slice(0, 5)
    .map((m) => `Raise ${m.skillName} (${m.importance}) from Level ${m.currentLevel} to Level ${m.targetLevel} with practical projects or assessments.`);

  return res.json({
    targetRole: target.title,
    skillsAnalysis,
    insufficientEvidence: target.insufficientEvidenceCompetencies,
    learningRecommendations,
  });
});

// Backward-compatible /recommend endpoint powered by deterministic Career Mapping Engine
export const recommendCareers = asyncHandler(async (req, res) => {
  const { profile, competencies, roles } = await loadCandidateContext(req.user.id);
  const report = computeCareerMappingReport(profile, competencies, roles);

  const legacyCompatible = report.allRankedRoles.slice(0, 4).map((match) => {
    const roleDef = roles.find((r) => r.slug === match.slug);
    return {
      slug: match.slug,
      careerName: match.title,
      whyItFits: match.whyItMatches.join(' '),
      requiredSkills: (roleDef?.coreCompetencies || []).map((c) => c.skillName),
      currentSkillMatch: match.scores.overallAlignment,
      scores: match.scores,
      evidenceCompleteness: match.evidenceCompleteness,
      confidenceLabel: match.confidenceLabel,
      missingSkills: match.missingCompetencies.map((m) => m.skillName),
      difficulty: match.estimatedPrepHours > 160 ? 'Hard' : match.estimatedPrepHours > 80 ? 'Medium' : 'Easy',
      typicalResponsibilities: roleDef?.commonResponsibilities || [],
    };
  });

  return res.json(legacyCompatible);
});
