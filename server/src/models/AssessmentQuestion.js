import mongoose from 'mongoose';

const ExampleSchema = new mongoose.Schema({
  input: { type: String, default: '' },
  output: { type: String, default: '' },
  explanation: { type: String, default: '' },
}, { _id: false });

const TestCaseSchema = new mongoose.Schema({
  name: { type: String, default: 'Test case' },
  input: { type: [mongoose.Schema.Types.Mixed], default: [] },
  expected: { type: mongoose.Schema.Types.Mixed },
  isBoundary: { type: Boolean, default: false },
  isPublic: { type: Boolean, default: true },
}, { _id: false });

const AssessmentQuestionSchema = new mongoose.Schema({
  questionKey: { type: String, required: true, unique: true, trim: true },
  skillName: { type: String, required: true, trim: true },
  canonicalKey: { type: String, required: true, trim: true, lowercase: true },
  assessmentType: {
    type: String,
    enum: ['quiz', 'conceptual', 'coding'],
    required: true,
  },
  questionFormat: {
    type: String,
    enum: ['mcq', 'multi_select', 'scenario', 'conceptual', 'coding'],
    required: true,
  },
  difficulty: {
    type: String,
    enum: ['Beginner', 'Intermediate', 'Advanced'],
    default: 'Intermediate',
  },
  levelWeight: { type: Number, min: 1, max: 5, default: 3 },
  concepts: [{ type: String }],
  prompt: { type: String, required: true },
  options: [{ type: String }],
  correctIndices: [{ type: Number }],
  requiredConcepts: [{ type: String }],
  antiPatterns: [{ type: String }],
  minWords: { type: Number, default: 25 },
  language: { type: String, default: 'javascript' },
  supportedLanguages: [{ type: String }],
  starterCode: { type: String, default: '' },
  starterCodeByLanguage: { type: mongoose.Schema.Types.Mixed, default: {} },
  constraints: [{ type: String }],
  examples: [ExampleSchema],
  testCases: [TestCaseSchema],
  requiredPatterns: [{ type: String }],
  bonusPatterns: [{ type: String }],
  expectedComplexity: { type: String, default: '' },
  explanation: { type: String, default: '' },
  isAiGenerated: { type: Boolean, default: false },
}, { timestamps: true });

AssessmentQuestionSchema.index({ canonicalKey: 1, assessmentType: 1, difficulty: 1 });

export default mongoose.model('AssessmentQuestion', AssessmentQuestionSchema);
