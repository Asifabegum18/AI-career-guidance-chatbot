import mongoose from 'mongoose';

const CompetencyEvidenceSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  skillName: { type: String, required: true, trim: true },
  canonicalKey: { type: String, required: true, trim: true, lowercase: true },
  sourceType: {
    type: String,
    enum: ['quiz', 'conceptual_assessment', 'coding_assessment', 'project', 'internship', 'work_experience', 'certification'],
    required: true,
  },
  assessmentResult: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'AssessmentResult',
    default: null,
  },
  evidenceRecord: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'EvidenceRecord',
    default: null,
  },
  difficulty: {
    type: String,
    enum: ['Beginner', 'Intermediate', 'Advanced', 'N/A'],
    default: 'N/A',
  },
  scorePercent: { type: Number, min: 0, max: 100, default: null },
  awardedLevel: { type: Number, min: 0, max: 5, default: null },
  verifiedLevelAfter: { type: Number, min: 0, max: 5, default: null },
  confidence: {
    type: String,
    enum: ['none', 'low', 'medium', 'high'],
    default: 'low',
  },
  executionVerified: { type: Boolean, default: false },
  summary: { type: String, default: '' },
  recordedAt: { type: Date, default: Date.now },
}, { timestamps: true });

CompetencyEvidenceSchema.index({ user: 1, canonicalKey: 1, recordedAt: -1 });

export default mongoose.model('CompetencyEvidence', CompetencyEvidenceSchema);
