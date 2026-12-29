import mongoose from 'mongoose';

const QuestionOutcomeSchema = new mongoose.Schema({
  questionId: { type: String, required: true },
  questionFormat: { type: String, default: 'mcq' },
  prompt: { type: String, required: true },
  concepts: [{ type: String }],
  selectedOption: { type: Number, default: null },
  selectedOptions: [{ type: Number }],
  correctIndices: [{ type: Number }],
  options: [{ type: String }],
  responseText: { type: String, default: '' },
  isCorrect: { type: Boolean, default: false },
  score: { type: Number, default: 0 },
  maxScore: { type: Number, default: 10 },
  explanation: { type: String, default: '' },
  testResults: [{
    name: String,
    passed: Boolean,
    isBoundary: Boolean,
    inputPreview: String,
    expectedPreview: String,
    actualPreview: String,
    error: String,
  }],
}, { _id: false });

const AssessmentResultSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  attempt: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'AssessmentAttempt',
    default: null,
  },
  skillAssessment: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'SkillAssessment',
    default: null,
  },
  skillName: { type: String, required: true, trim: true },
  canonicalKey: { type: String, required: true, trim: true, lowercase: true },
  assessmentType: {
    type: String,
    enum: ['quiz', 'conceptual', 'coding'],
    required: true,
  },
  difficulty: {
    type: String,
    enum: ['Beginner', 'Intermediate', 'Advanced'],
    default: 'Intermediate',
  },
  scorePercent: { type: Number, min: 0, max: 100, required: true },
  passed: { type: Boolean, required: true },
  scoringBreakdown: {
    formula: { type: String, default: '' },
    components: [{
      label: String,
      weightPercent: Number,
      scorePercent: Number,
      contribution: Number,
      detail: String,
    }],
    note: { type: String, default: '' },
  },
  evaluationMeta: {
    source: { type: String, default: 'deterministic' },
    model: { type: String, default: 'rubric-engine' },
    executionVerified: { type: Boolean, default: false },
    language: { type: String, default: '' },
  },
  questionOutcomes: [QuestionOutcomeSchema],
  strengths: [{ type: String }],
  weaknesses: [{ type: String }],
  misconceptions: [{ type: String }],
  feedback: { type: String, default: '' },
  recommendedNextAction: { type: String, default: '' },
  previousVerifiedLevel: { type: Number, min: 0, max: 5, default: null },
  newVerifiedLevel: { type: Number, min: 0, max: 5, required: true },
  awardedLevel: { type: Number, min: 0, max: 5, required: true },
  confidenceAwarded: {
    type: String,
    enum: ['none', 'low', 'medium', 'high'],
    default: 'low',
  },
  thresholdExplanation: { type: String, default: '' },
  durationSeconds: { type: Number, default: 0 },
}, { timestamps: true });

AssessmentResultSchema.index({ user: 1, canonicalKey: 1, createdAt: -1 });
AssessmentResultSchema.index({ user: 1, createdAt: -1 });

export default mongoose.model('AssessmentResult', AssessmentResultSchema);
