import CareerProfile from '../models/CareerProfile.js';
import CompetencyRecord from '../models/CompetencyRecord.js';
import EvidenceRecord from '../models/EvidenceRecord.js';
import JobDescription from '../models/JobDescription.js';
import ProgressSnapshot from '../models/ProgressSnapshot.js';
import Roadmap from '../models/Roadmap.js';
import { canonicalizeSkill } from '../services/careerDna.service.js';
import { computeJdSkillFrequencies } from '../services/jobMarket.service.js';
import { evaluateProjectSubmission, recommendGapClosingProjects } from '../services/projectIntelligence.service.js';
import { adaptExistingRoadmap, buildAdaptiveRoadmap } from '../services/roadmap.service.js';
import { asyncHandler, assertValidObjectId } from '../utils/apiResponse.js';
import { AppError } from '../utils/AppError.js';

export const generateRoadmap = asyncHandler(async (req, res) => {
  const { targetCareer, availableHours, duration } = req.body;
  const [profile, competencies, savedJds] = await Promise.all([
    CareerProfile.findOne({ user: req.user.id }).lean(),
    CompetencyRecord.find({ user: req.user.id }).lean(),
    JobDescription.find({ user: req.user.id }).sort({ createdAt: -1 }).limit(25).lean(),
  ]);

  if (!profile) {
    throw new AppError('Career DNA profile must be completed first.', 400, 'PROFILE_REQUIRED');
  }

  const jdFrequencies = computeJdSkillFrequencies(savedJds);
  const generated = buildAdaptiveRoadmap({
    dna: profile,
    competencyRecords: competencies,
    targetCareer,
    availableHours,
    duration,
    jdFrequencies,
  });

  const roadmap = await Roadmap.create({
    user: req.user.id,
    ...generated,
  });

  return res.status(201).json(roadmap);
});

export const getRoadmaps = asyncHandler(async (req, res) => {
  const roadmaps = await Roadmap.find({ user: req.user.id }).sort({ createdAt: -1 });
  return res.json(roadmaps);
});

export const updateMilestoneProgress = asyncHandler(async (req, res) => {
  const { roadmapId, milestoneId, completed, loggedHoursDelta, evidenceSummary, artifactUrl } = req.body;
  assertValidObjectId(roadmapId, 'Roadmap ID');

  const roadmap = await Roadmap.findOne({ _id: roadmapId, user: req.user.id });
  if (!roadmap) {
    throw new AppError('Roadmap not found.', 404, 'ROADMAP_NOT_FOUND');
  }

  const milestone = roadmap.milestones.id(milestoneId);
  if (!milestone) {
    throw new AppError('Milestone not found.', 404, 'MILESTONE_NOT_FOUND');
  }

  if (typeof completed === 'boolean') {
    milestone.completed = completed;
    milestone.completedAt = completed ? new Date() : null;
  }

  if (typeof loggedHoursDelta === 'number' && loggedHoursDelta > 0) {
    milestone.loggedHours = (milestone.loggedHours || 0) + loggedHoursDelta;
  }

  if (evidenceSummary || artifactUrl) {
    milestone.evidenceOfMastery = {
      summary: evidenceSummary || milestone.evidenceOfMastery?.summary || '',
      artifactUrl: artifactUrl || milestone.evidenceOfMastery?.artifactUrl || '',
      verifiedByAssessment: milestone.evidenceOfMastery?.verifiedByAssessment || false,
      submittedAt: new Date(),
    };
  }

  roadmap.totalLoggedHours = roadmap.milestones.reduce((sum, m) => sum + (m.loggedHours || 0), 0);
  await roadmap.save();

  const completedCount = roadmap.milestones.filter((m) => m.completed).length;
  const roadmapCompletion = roadmap.milestones.length > 0
    ? Math.round((completedCount / roadmap.milestones.length) * 100)
    : 0;

  await ProgressSnapshot.create({
    user: req.user.id,
    targetRole: roadmap.targetCareer,
    roadmapCompletion,
    trigger: 'roadmap_progress',
  });

  return res.json(roadmap);
});

export const adaptRoadmap = asyncHandler(async (req, res) => {
  assertValidObjectId(req.params.id, 'Roadmap ID');
  const [roadmap, profile, competencies, savedJds] = await Promise.all([
    Roadmap.findOne({ _id: req.params.id, user: req.user.id }),
    CareerProfile.findOne({ user: req.user.id }).lean(),
    CompetencyRecord.find({ user: req.user.id }).lean(),
    JobDescription.find({ user: req.user.id }).sort({ createdAt: -1 }).limit(25).lean(),
  ]);

  if (!roadmap) {
    throw new AppError('Roadmap not found.', 404, 'ROADMAP_NOT_FOUND');
  }
  if (!profile) {
    throw new AppError('Career DNA profile must be completed first.', 400, 'PROFILE_REQUIRED');
  }

  const jdFrequencies = computeJdSkillFrequencies(savedJds);
  const adapted = adaptExistingRoadmap({
    existingRoadmap: roadmap,
    dna: profile,
    competencyRecords: competencies,
    jdFrequencies,
  });

  Object.assign(roadmap, adapted);
  await roadmap.save();

  return res.json(roadmap);
});

export const getRecommendedProjects = asyncHandler(async (req, res) => {
  const [profile, competencies, savedJds] = await Promise.all([
    CareerProfile.findOne({ user: req.user.id }).lean(),
    CompetencyRecord.find({ user: req.user.id }).lean(),
    JobDescription.find({ user: req.user.id }).sort({ createdAt: -1 }).limit(25).lean(),
  ]);

  if (!profile) {
    throw new AppError('Career profile must be completed first.', 400, 'PROFILE_REQUIRED');
  }

  const targetCareer = req.query.targetCareer || profile.careerGoal;
  const jdFrequencies = computeJdSkillFrequencies(savedJds);
  const projects = recommendGapClosingProjects(profile, competencies, targetCareer, jdFrequencies);

  return res.json(projects);
});

export const evaluateProject = asyncHandler(async (req, res) => {
  const profile = await CareerProfile.findOne({ user: req.user.id });
  if (!profile) {
    throw new AppError('Career DNA profile must be completed first.', 400, 'PROFILE_REQUIRED');
  }

  const evaluation = evaluateProjectSubmission(req.body);
  const evidenceRecord = await EvidenceRecord.create({
    user: req.user.id,
    evidenceType: 'project',
    title: req.body.title,
    description: `${req.body.problemStatement}\n\nArchitecture: ${req.body.architectureNotes}`,
    url: req.body.githubUrl || req.body.liveUrl || '',
    skillsClaimed: req.body.technologies,
    verifiedSkills: [],
    verificationStatus: evaluation.verificationStatus,
    evaluation: {
      overallScore: evaluation.overallScore,
      rubric: evaluation.rubric,
      strengths: evaluation.strengths,
      gaps: evaluation.gaps,
      evaluatedAt: new Date(),
    },
  });

  // Update CareerProfile project entry score if title matches, or append if evaluated >= 65
  const existingProj = (profile.projects || []).find(
    (p) => p.title.toLowerCase() === req.body.title.trim().toLowerCase()
  );
  if (existingProj) {
    existingProj.evaluationScore = evaluation.overallScore;
    existingProj.tested = Boolean(req.body.testingNotes);
    existingProj.deployed = Boolean(req.body.liveUrl);
  } else {
    profile.projects.push({
      title: req.body.title.trim(),
      description: req.body.problemStatement.trim(),
      problemSolved: req.body.problemStatement.trim(),
      complexity: evaluation.overallScore >= 80 ? 'Advanced' : 'Intermediate',
      technologies: req.body.technologies,
      githubUrl: req.body.githubUrl || '',
      liveUrl: req.body.liveUrl || '',
      outcomes: req.body.measurableResults ? [req.body.measurableResults] : [],
      tested: Boolean(req.body.testingNotes),
      deployed: Boolean(req.body.liveUrl),
      evaluationScore: evaluation.overallScore,
    });
  }

  // Only upgrade unverified skill confidence to project_backed if project passed artifact threshold >= 65
  if (evaluation.overallScore >= 65) {
    const techSet = new Set(req.body.technologies.map(canonicalizeSkill));
    for (const domainList of Object.values(profile.technicalCapabilities || {})) {
      if (!Array.isArray(domainList)) continue;
      for (const entry of domainList) {
        if (techSet.has(entry.canonicalKey) && entry.evidenceStatus === 'self_reported_only') {
          entry.evidenceStatus = 'project_backed';
          entry.confidence = 'medium';
        }
      }
    }
  }

  profile.dnaVersion = (profile.dnaVersion || 2) + 1;
  await profile.save();

  await ProgressSnapshot.create({
    user: req.user.id,
    targetRole: profile.careerGoal,
    dnaCompleteness: profile.dnaCompleteness?.overallScore || 0,
    evidenceCompleteness: profile.dnaCompleteness?.evidenceCoverageRatio || 0,
    trigger: 'project_eval',
  });

  return res.status(201).json({
    evaluation,
    evidenceRecord,
  });
});
