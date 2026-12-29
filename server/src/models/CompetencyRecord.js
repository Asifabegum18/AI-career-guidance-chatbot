import mongoose from 'mongoose';

const CompetencyRecordSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  skillName: { type: String, required: true, trim: true },
  canonicalKey: { type: String, required: true, trim: true, lowercase: true },
  domain: {
    type: String,
    enum: [
      'programmingLanguages',
      'frameworks',
      'databases',
      'dataStructuresAndAlgorithms',
      'aiAndMachineLearning',
      'cloudAndDevOps',
      'softwareEngineering',
      'toolsAndPlatforms',
      'other',
    ],
    default: 'other',
  },
  selfReportedLevel: { type: Number, min: 0, max: 5, default: 0 },
  verifiedLevel: { type: Number, min: 0, max: 5, default: null },
  effectiveLevel: { type: Number, min: 0, max: 5, default: 0 },
  confidence: {
    type: String,
    enum: ['none', 'low', 'medium', 'high'],
    default: 'none',
  },
  evidenceSources: [{
    sourceType: {
      type: String,
      enum: ['self_report', 'project', 'internship', 'work_experience', 'certification', 'quiz', 'coding_assessment', 'conceptual_assessment'],
      required: true,
    },
    referenceId: { type: String, default: '' },
    label: { type: String, default: '' },
    awardedLevel: { type: Number, min: 0, max: 5, default: null },
    recordedAt: { type: Date, default: Date.now },
  }],
  lastAssessedAt: { type: Date, default: null },
}, { timestamps: true });

CompetencyRecordSchema.index({ user: 1, canonicalKey: 1 }, { unique: true });

export default mongoose.model('CompetencyRecord', CompetencyRecordSchema);
