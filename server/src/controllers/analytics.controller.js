import CareerMatchReport from '../models/CareerMatchReport.js';
import CareerProfile from '../models/CareerProfile.js';
import CompetencyRecord from '../models/CompetencyRecord.js';
import Conversation from '../models/Conversation.js';
import EvidenceRecord from '../models/EvidenceRecord.js';
import InterviewSession from '../models/InterviewSession.js';
import JobCompatibilityReport from '../models/JobCompatibilityReport.js';
import ProgressSnapshot from '../models/ProgressSnapshot.js';
import ResumeAnalysis from '../models/ResumeAnalysis.js';
import Roadmap from '../models/Roadmap.js';
import { ensureRolesSeeded } from '../services/careerMapping.service.js';
import { computeDashboardAnalytics } from '../services/analytics.service.js';
import { asyncHandler } from '../utils/apiResponse.js';

const loadAnalyticsInputs = async (userId) => {
  const [
    profile,
    competencyRecords,
    matchReport,
    roadmaps,
    assessments,
    evidenceRecords,
    resumes,
    jobReports,
    snapshots,
    conversations,
    interviews,
    roles,
  ] = await Promise.all([
    CareerProfile.findOne({ user: userId }).lean(),
    CompetencyRecord.find({ user: userId }).lean(),
    CareerMatchReport.findOne({ user: userId }).sort({ createdAt: -1 }).lean(),
    Roadmap.find({ user: userId }).sort({ createdAt: -1 }).limit(5).lean(),
    (await import('../models/SkillAssessment.js')).default.find({ user: userId }).sort({ createdAt: -1 }).limit(10).lean(),
    EvidenceRecord.find({ user: userId }).sort({ createdAt: -1 }).limit(15).lean(),
    ResumeAnalysis.find({ user: userId }).sort({ createdAt: -1 }).limit(5).lean(),
    JobCompatibilityReport.find({ user: userId }).sort({ createdAt: -1 }).limit(5).lean(),
    ProgressSnapshot.find({ user: userId }).sort({ createdAt: -1 }).limit(20).lean(),
    Conversation.find({ user: userId }).select('title updatedAt').sort({ updatedAt: -1 }).limit(5).lean(),
    InterviewSession.find({ user: userId }).sort({ createdAt: -1 }).limit(10).lean(),
    ensureRolesSeeded(),
  ]);

  return {
    profile,
    competencyRecords,
    matchReport,
    roadmaps,
    assessments,
    evidenceRecords,
    resumes,
    jobReports,
    snapshots,
    conversations,
    interviews,
    roles,
  };
};

export const getDashboardAnalytics = asyncHandler(async (req, res) => {
  const inputs = await loadAnalyticsInputs(req.user.id);
  const analytics = computeDashboardAnalytics(inputs);
  return res.json(analytics);
});

export const recordReadinessSnapshot = asyncHandler(async (req, res) => {
  const inputs = await loadAnalyticsInputs(req.user.id);
  const analytics = computeDashboardAnalytics(inputs);

  if (!analytics.hasProfile) {
    return res.status(400).json({ message: 'Complete Career DNA before recording a snapshot.' });
  }

  const snapshot = await ProgressSnapshot.create({
    user: req.user.id,
    targetRole: analytics.targetRole.title,
    dnaCompleteness: analytics.dnaCompleteness?.overallScore || 0,
    careerAlignmentScore: analytics.careerAlignment?.overallAlignment || 0,
    competencyCoverage: analytics.competencyCoverage?.percent || 0,
    evidenceCompleteness: analytics.evidenceCompleteness?.percent || 0,
    readinessIndex: analytics.readinessIndex?.score || 0,
    roadmapCompletion: analytics.learningProgress?.completionPercent ?? null,
    resumeAlignment: analytics.resumeAlignment?.score ?? null,
    trigger: 'manual',
  });

  return res.status(201).json({ snapshot, readinessIndex: analytics.readinessIndex.score });
});
