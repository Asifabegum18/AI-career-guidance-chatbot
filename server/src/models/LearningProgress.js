import mongoose from 'mongoose';

const CompletedTopicSchema = new mongoose.Schema({
  topicSlug: { type: String, required: true, trim: true, lowercase: true },
  topicTitle: { type: String, default: '' },
  levelStudied: { type: String, enum: ['Beginner', 'Intermediate', 'Advanced'], default: 'Beginner' },
  timeSpentSeconds: { type: Number, min: 0, default: 0 },
  completedAt: { type: Date, default: Date.now },
}, { _id: false });

const KnowledgeCheckAttemptSchema = new mongoose.Schema({
  topicSlug: { type: String, required: true, trim: true, lowercase: true },
  level: { type: String, enum: ['Beginner', 'Intermediate', 'Advanced'], default: 'Beginner' },
  correctCount: { type: Number, min: 0, default: 0 },
  totalQuestions: { type: Number, min: 0, default: 0 },
  scorePercent: { type: Number, min: 0, max: 100, default: 0 },
  conceptualResponse: { type: String, default: '' },
  feedback: { type: String, default: '' },
  attemptedAt: { type: Date, default: Date.now },
}, { _id: false });

const PracticalExerciseAttemptSchema = new mongoose.Schema({
  topicSlug: { type: String, required: true, trim: true, lowercase: true },
  level: { type: String, enum: ['Beginner', 'Intermediate', 'Advanced'], default: 'Beginner' },
  submissionNotes: { type: String, default: '' },
  completed: { type: Boolean, default: true },
  recordedAt: { type: Date, default: Date.now },
}, { _id: false });

const LearningProgressSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  canonicalKey: { type: String, required: true, trim: true, lowercase: true },
  skillName: { type: String, required: true, trim: true },
  lastTopicSlug: { type: String, default: '' },
  lastLevel: { type: String, enum: ['Beginner', 'Intermediate', 'Advanced'], default: 'Beginner' },
  totalTimeSpentSeconds: { type: Number, min: 0, default: 0 },
  completedTopics: [CompletedTopicSchema],
  visitedTopicSlugs: [{ type: String }],
  knowledgeCheckAttempts: [KnowledgeCheckAttemptSchema],
  practicalExerciseAttempts: [PracticalExerciseAttemptSchema],
  lastStudiedAt: { type: Date, default: Date.now },
}, { timestamps: true });

LearningProgressSchema.index({ user: 1, canonicalKey: 1 }, { unique: true });

export default mongoose.model('LearningProgress', LearningProgressSchema);
