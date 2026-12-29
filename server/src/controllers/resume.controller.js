import CareerProfile from '../models/CareerProfile.js';
import JobDescription from '../models/JobDescription.js';
import ProgressSnapshot from '../models/ProgressSnapshot.js';
import ResumeAnalysis from '../models/ResumeAnalysis.js';
import {
  analyzeResumeContent,
  extractTextFromUploadedFile,
} from '../services/resumeIntelligence.service.js';
import { asyncHandler, assertValidObjectId } from '../utils/apiResponse.js';
import { AppError } from '../utils/AppError.js';

export const analyzeResume = asyncHandler(async (req, res) => {
  let resumeText = req.body.text ? String(req.body.text).trim() : '';
  let fileName = 'Pasted Resume Text';
  let mimeType = 'text/plain';
  let extractionMethod = 'plain-text';

  if (req.file) {
    const extracted = await extractTextFromUploadedFile(req.file);
    resumeText = extracted.text;
    fileName = req.file.originalname;
    mimeType = req.file.mimetype;
    extractionMethod = extracted.extractionMethod;
  }

  if (!resumeText || resumeText.length < 30) {
    throw new AppError('Please upload a valid PDF/DOCX/TXT resume or paste at least 30 characters of resume text.', 400, 'RESUME_TEXT_REQUIRED');
  }

  const targetRoleSlug = req.body.targetRoleSlug ? String(req.body.targetRoleSlug).trim() : '';
  const jobDescriptionId = req.body.jobDescriptionId ? String(req.body.jobDescriptionId).trim() : '';

  const profile = await CareerProfile.findOne({ user: req.user.id });
  let jobDescription = null;
  if (jobDescriptionId) {
    assertValidObjectId(jobDescriptionId, 'Job Description ID');
    jobDescription = await JobDescription.findOne({ _id: jobDescriptionId, user: req.user.id });
    if (!jobDescription) {
      throw new AppError('Selected job description not found.', 404, 'JOB_NOT_FOUND');
    }
  }

  const analysis = analyzeResumeContent({
    resumeText,
    dna: profile,
    targetRoleSlug,
    jobDescription,
  });

  const savedAnalysis = await ResumeAnalysis.create({
    user: req.user.id,
    fileName,
    mimeType,
    extractionMethod,
    extractedCharCount: resumeText.length,
    jobDescription: jobDescription?._id || null,
    ...analysis,
  });

  await ProgressSnapshot.create({
    user: req.user.id,
    targetRole: analysis.targetRoleTitle,
    resumeAlignment: analysis.score,
    trigger: 'resume_scan',
  });

  return res.status(201).json(savedAnalysis);
});

export const getResumeHistory = asyncHandler(async (req, res) => {
  const analyses = await ResumeAnalysis.find({ user: req.user.id }).sort({ createdAt: -1 }).limit(15);
  return res.json(analyses);
});

export const deleteResumeAnalysis = asyncHandler(async (req, res) => {
  assertValidObjectId(req.params.id, 'Resume Analysis ID');
  const result = await ResumeAnalysis.deleteOne({ _id: req.params.id, user: req.user.id });
  if (result.deletedCount === 0) {
    throw new AppError('Resume analysis not found.', 404, 'RESUME_ANALYSIS_NOT_FOUND');
  }
  return res.json({ message: 'Resume analysis deleted.' });
});
