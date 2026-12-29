import mongoose from 'mongoose';

const CodeExampleSchema = new mongoose.Schema({
  title: { type: String, required: true },
  language: { type: String, default: 'python' },
  code: { type: String, required: true },
  output: { type: String, default: '' },
  explanation: { type: String, default: '' },
}, { _id: false });

const KnowledgeCheckQuestionSchema = new mongoose.Schema({
  id: { type: String, required: true },
  prompt: { type: String, required: true },
  options: [{ type: String }],
  correctIndex: { type: Number, required: true },
  explanation: { type: String, default: '' },
}, { _id: false });

const LearningLessonSchema = new mongoose.Schema({
  canonicalKey: { type: String, required: true, trim: true, lowercase: true },
  skillName: { type: String, required: true, trim: true },
  topicSlug: { type: String, required: true, trim: true, lowercase: true },
  topicTitle: { type: String, required: true, trim: true },
  level: {
    type: String,
    enum: ['Beginner', 'Intermediate', 'Advanced'],
    default: 'Beginner',
  },
  introduction: { type: String, required: true },
  definition: { type: String, required: true },
  detailedExplanation: { type: String, required: true },
  whyItMatters: { type: String, required: true },
  internalMechanics: { type: String, default: '' },
  syntax: { type: String, default: '' },
  codeExamples: [CodeExampleSchema],
  walkthrough: [{ type: String }],
  realWorldApplications: [{ type: String }],
  commonMistakes: [{ type: String }],
  bestPractices: [{ type: String }],
  summary: { type: String, required: true },
  keyTakeaways: [{ type: String }],
  relatedConcepts: [{ type: String }],
  importantNotes: [{ type: String }],
  practicalExercise: {
    title: { type: String, default: '' },
    instructions: { type: String, default: '' },
    starterHint: { type: String, default: '' },
    expectedOutcome: { type: String, default: '' },
  },
  knowledgeCheck: {
    mcqs: [KnowledgeCheckQuestionSchema],
    conceptualPrompt: { type: String, default: '' },
    conceptualHint: { type: String, default: '' },
  },
  source: {
    type: String,
    enum: ['curated', 'gemini', 'structured_fallback'],
    default: 'curated',
  },
}, { timestamps: true });

LearningLessonSchema.index({ canonicalKey: 1, topicSlug: 1, level: 1 }, { unique: true });

export default mongoose.model('LearningLesson', LearningLessonSchema);
