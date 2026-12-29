import mongoose from 'mongoose';

const JobCompatibilityReportSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  jobDescription: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'JobDescription',
    required: true,
  },
  jobTitle: { type: String, required: true },
  company: { type: String, default: 'Unspecified' },
  sourceType: { type: String, required: true },
  sourceName: { type: String, required: true },
  retrievedAt: { type: Date, required: true },
  freshnessLabel: { type: String, required: true },
  mustHaveCoveragePercent: { type: Number, min: 0, max: 100, required: true },
  preferredCoveragePercent: { type: Number, min: 0, max: 100, required: true },
  overallCompatibilityScore: { type: Number, min: 0, max: 100, required: true },
  matchedSkills: [{
    skillName: String,
    canonicalKey: String,
    requirementType: { type: String, enum: ['must_have', 'preferred'] },
    evidenceStatus: String,
    confidence: String,
    supportingEvidence: String,
  }],
  missingMustHaveSkills: [{ type: String }],
  missingPreferredSkills: [{ type: String }],
  experienceMismatch: {
    hasMismatch: { type: Boolean, default: false },
    candidateSummary: { type: String },
    requiredSummary: { type: String },
    explanation: { type: String },
  },
  resumeAlignment: {
    hasResumeScan: { type: Boolean, default: false },
    resumeKeywordOverlapPercent: { type: Number, default: null },
    missingFromResume: [{ type: String }],
    note: { type: String },
  },
  recommendedPreparation: [{ type: String }],
  disclaimer: { type: String },
}, { timestamps: true });

JobCompatibilityReportSchema.index({ user: 1, createdAt: -1 });

export default mongoose.model('JobCompatibilityReport', JobCompatibilityReportSchema);
