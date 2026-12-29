import CareerProfile from '../models/CareerProfile.js';
import CompetencyRecord from '../models/CompetencyRecord.js';
import JobCompatibilityReport from '../models/JobCompatibilityReport.js';
import JobDescription from '../models/JobDescription.js';
import ResumeAnalysis from '../models/ResumeAnalysis.js';
import {
  computeJobCompatibility,
  extractJobRequirements,
} from '../services/jobMarket.service.js';
import {
  getJobProviderStatus,
  searchLiveJobs,
} from '../services/jobMarketProvider.service.js';
import { asyncHandler, assertValidObjectId } from '../utils/apiResponse.js';
import { AppError } from '../utils/AppError.js';

export const getMarketStatus = asyncHandler(async (req, res) => {
  const providerStatus = getJobProviderStatus();
  const [savedJobs, reports] = await Promise.all([
    JobDescription.find({ user: req.user.id }).sort({ createdAt: -1 }).limit(20),
    JobCompatibilityReport.find({ user: req.user.id }).sort({ createdAt: -1 }).limit(20),
  ]);

  return res.json({
    providerStatus,
    savedJobs,
    reports,
  });
});

export const searchLiveMarketJobs = asyncHandler(async (req, res) => {
  const result = await searchLiveJobs(req.body);
  return res.json(result);
});

export const analyzeJobDescription = asyncHandler(async (req, res) => {
  const profile = await CareerProfile.findOne({ user: req.user.id });
  if (!profile) {
    throw new AppError('Career DNA profile must be completed first.', 400, 'PROFILE_REQUIRED');
  }

  const {
    title,
    company,
    location,
    rawText,
    sourceType,
    sourceName,
    sourceUrl,
    externalJobId,
    retrievedAt,
  } = req.body;

  const extracted = extractJobRequirements(rawText, { title, location });
  const jd = await JobDescription.create({
    user: req.user.id,
    title,
    company,
    rawText,
    provenance: {
      sourceType,
      sourceName,
      sourceUrl,
      externalJobId,
      retrievedAt: retrievedAt ? new Date(retrievedAt) : new Date(),
    },
    extracted,
  });

  const [competencies, latestResume] = await Promise.all([
    CompetencyRecord.find({ user: req.user.id }),
    ResumeAnalysis.findOne({ user: req.user.id }).sort({ createdAt: -1 }),
  ]);

  const compatibilityData = computeJobCompatibility(jd, profile, competencies, latestResume);
  const report = await JobCompatibilityReport.create({
    user: req.user.id,
    jobDescription: jd._id,
    ...compatibilityData,
  });

  return res.status(201).json({
    jobDescription: jd,
    report,
  });
});

export const reevaluateSavedJob = asyncHandler(async (req, res) => {
  assertValidObjectId(req.params.id, 'Job Description ID');
  const [jd, profile, competencies, latestResume] = await Promise.all([
    JobDescription.findOne({ _id: req.params.id, user: req.user.id }),
    CareerProfile.findOne({ user: req.user.id }),
    CompetencyRecord.find({ user: req.user.id }),
    ResumeAnalysis.findOne({ user: req.user.id }).sort({ createdAt: -1 }),
  ]);

  if (!jd) {
    throw new AppError('Job description not found.', 404, 'JOB_NOT_FOUND');
  }
  if (!profile) {
    throw new AppError('Career DNA profile must be completed first.', 400, 'PROFILE_REQUIRED');
  }

  const compatibilityData = computeJobCompatibility(jd, profile, competencies, latestResume);
  const report = await JobCompatibilityReport.create({
    user: req.user.id,
    jobDescription: jd._id,
    ...compatibilityData,
  });

  return res.json({ jobDescription: jd, report });
});

export const deleteSavedJob = asyncHandler(async (req, res) => {
  assertValidObjectId(req.params.id, 'Job Description ID');
  const deleted = await JobDescription.deleteOne({ _id: req.params.id, user: req.user.id });
  if (deleted.deletedCount === 0) {
    throw new AppError('Job description not found.', 404, 'JOB_NOT_FOUND');
  }
  await JobCompatibilityReport.deleteMany({ jobDescription: req.params.id, user: req.user.id });
  return res.json({ message: 'Job description deleted.' });
});
