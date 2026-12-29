import mongoose from 'mongoose';

const EvidenceRecordSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  evidenceType: {
    type: String,
    enum: ['project', 'github_repo', 'internship', 'work_experience', 'certification', 'assessment', 'portfolio'],
    required: true,
  },
  title: { type: String, required: true, trim: true },
  description: { type: String, trim: true, default: '' },
  url: { type: String, trim: true, default: '' },
  skillsClaimed: [{ type: String, trim: true }],
  verifiedSkills: [{ type: String, trim: true }],
  verificationStatus: {
    type: String,
    enum: ['unverified', 'evaluated', 'verified'],
    default: 'unverified',
  },
  evaluation: {
    overallScore: { type: Number, min: 0, max: 100, default: null },
    rubric: {
      technicalComplexity: { type: Number, min: 0, max: 10, default: null },
      problemSolving: { type: Number, min: 0, max: 10, default: null },
      codeQuality: { type: Number, min: 0, max: 10, default: null },
      architecture: { type: Number, min: 0, max: 10, default: null },
      testing: { type: Number, min: 0, max: 10, default: null },
      documentation: { type: Number, min: 0, max: 10, default: null },
      deployment: { type: Number, min: 0, max: 10, default: null },
      measurableResults: { type: Number, min: 0, max: 10, default: null },
    },
    strengths: [{ type: String }],
    gaps: [{ type: String }],
    evaluatedAt: { type: Date, default: null },
  },
}, { timestamps: true });

EvidenceRecordSchema.index({ user: 1, createdAt: -1 });

export default mongoose.model('EvidenceRecord', EvidenceRecordSchema);
