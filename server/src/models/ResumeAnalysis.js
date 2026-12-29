import mongoose from 'mongoose';

const ResumeAnalysisSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  fileName: { type: String, default: 'Pasted Resume Text' },
  mimeType: { type: String, default: 'text/plain' },
  extractionMethod: {
    type: String,
    enum: ['pdf-parse', 'mammoth-docx', 'plain-text'],
    default: 'plain-text',
  },
  extractedCharCount: { type: Number, default: 0 },
  targetRoleSlug: { type: String, default: '' },
  targetRoleTitle: { type: String, default: 'General Software / Tech' },
  jobDescription: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'JobDescription',
    default: null,
  },
  score: { type: Number, required: true, min: 0, max: 100 },
  scoreType: { type: String, default: 'INTERNAL_HEURISTIC_RUBRIC' },
  scoringDisclaimer: {
    type: String,
    default: 'Internal heuristic rubric evaluating section structure, keyword coverage, project evidence, and impact clarity. Not a proprietary commercial ATS vendor score.',
  },
  categories: {
    atsCompatibility: { type: Number, required: true },
    skills: { type: Number, required: true },
    experience: { type: Number, required: true },
    projects: { type: Number, required: true },
    education: { type: Number, required: true },
    formatting: { type: Number, required: true },
    impact: { type: Number, required: true },
    roleRelevance: { type: Number, default: 0 },
  },
  keywordAnalysis: {
    matchedKeywords: [{ type: String }],
    missingKeywords: [{ type: String }],
    coveragePercent: { type: Number, default: 0 },
  },
  unsupportedClaims: [{
    claim: { type: String },
    reason: { type: String },
  }],
  projectPresentationSuggestions: [{ type: String }],
  portfolioCompleteness: {
    score: { type: Number, default: 0 },
    checks: [{
      item: { type: String },
      present: { type: Boolean },
      detail: { type: String },
    }],
  },
  recommendations: {
    weakBulletPoints: [{ type: String }],
    missingKeywords: [{ type: String }],
    skillGaps: [{ type: String }],
    improvementSuggestions: [{ type: String }],
  },
}, { timestamps: true });

ResumeAnalysisSchema.index({ user: 1, createdAt: -1 });

export default mongoose.model('ResumeAnalysis', ResumeAnalysisSchema);
