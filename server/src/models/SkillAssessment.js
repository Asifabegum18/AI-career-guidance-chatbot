import mongoose from 'mongoose';

const QuestionAttemptSchema = new mongoose.Schema({
  questionId: { type: String, required: true },
  prompt: { type: String, required: true },
  kind: { type: String, enum: ['quiz', 'conceptual', 'coding'], required: true },
  selectedOption: { type: Number, default: null },
  responseText: { type: String, default: '' },
  isCorrect: { type: Boolean, default: false },
  score: { type: Number, default: 0 },
  maxScore: { type: Number, default: 1 },
  explanation: { type: String, default: '' },
}, { _id: false });

const SkillAssessmentSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  skillName: { type: String, required: true, trim: true },
  canonicalKey: { type: String, required: true, trim: true, lowercase: true },
  assessmentType: {
    type: String,
    enum: ['quiz', 'conceptual', 'coding'],
    required: true,
  },
  status: {
    type: String,
    enum: ['in_progress', 'completed'],
    default: 'in_progress',
  },
  questions: [QuestionAttemptSchema],
  scorePercent: { type: Number, min: 0, max: 100, default: null },
  awardedLevel: { type: Number, min: 0, max: 5, default: null },
  confidenceAwarded: {
    type: String,
    enum: ['none', 'low', 'medium', 'high'],
    default: 'none',
  },
  completedAt: { type: Date, default: null },
}, { timestamps: true });

SkillAssessmentSchema.index({ user: 1, canonicalKey: 1, createdAt: -1 });

export default mongoose.model('SkillAssessment', SkillAssessmentSchema);
