import mongoose from 'mongoose';

const DraftResponseSchema = new mongoose.Schema({
  questionId: { type: String, required: true },
  selectedOption: { type: Number, default: null },
  selectedOptions: [{ type: Number }],
  responseText: { type: String, default: '' },
  language: { type: String, default: '' },
}, { _id: false });

const AssessmentAttemptSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  assessment: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Assessment',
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
  selectedLanguage: { type: String, default: 'javascript' },
  status: {
    type: String,
    enum: ['in_progress', 'paused', 'submitted'],
    default: 'in_progress',
  },
  currentQuestionIndex: { type: Number, min: 0, default: 0 },
  elapsedSeconds: { type: Number, min: 0, default: 0 },
  timeLimitSeconds: { type: Number, default: 900 },
  questionsSnapshot: [{ type: mongoose.Schema.Types.Mixed }],
  draftResponses: [DraftResponseSchema],
  startedAt: { type: Date, default: Date.now },
  lastSavedAt: { type: Date, default: Date.now },
  submittedAt: { type: Date, default: null },
}, { timestamps: true });

AssessmentAttemptSchema.index({ user: 1, canonicalKey: 1, status: 1, updatedAt: -1 });

export default mongoose.model('AssessmentAttempt', AssessmentAttemptSchema);
