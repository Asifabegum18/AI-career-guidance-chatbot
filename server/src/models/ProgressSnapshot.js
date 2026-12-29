import mongoose from 'mongoose';

const ProgressSnapshotSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  targetRole: { type: String, trim: true, default: '' },
  dnaCompleteness: { type: Number, min: 0, max: 100, default: 0 },
  careerAlignmentScore: { type: Number, min: 0, max: 100, default: null },
  competencyCoverage: { type: Number, min: 0, max: 100, default: null },
  evidenceCompleteness: { type: Number, min: 0, max: 100, default: null },
  readinessIndex: { type: Number, min: 0, max: 100, default: null },
  roadmapCompletion: { type: Number, min: 0, max: 100, default: null },
  resumeAlignment: { type: Number, min: 0, max: 100, default: null },
  trigger: {
    type: String,
    enum: ['dna_update', 'assessment', 'roadmap_progress', 'project_eval', 'resume_scan', 'manual'],
    default: 'dna_update',
  },
}, { timestamps: true });

ProgressSnapshotSchema.index({ user: 1, createdAt: -1 });

export default mongoose.model('ProgressSnapshot', ProgressSnapshotSchema);
