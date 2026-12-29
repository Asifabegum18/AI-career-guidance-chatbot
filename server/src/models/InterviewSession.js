import mongoose from 'mongoose';

const InterviewQuestionSchema = new mongoose.Schema({
  question: { type: String, required: true },
  userAnswer: { type: String },
  feedback: { type: String },
  score: { type: Number }, // 1-10
});

const InterviewSessionSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  career: { type: String, required: true },
  difficulty: {
    type: String,
    enum: ['Entry', 'Intermediate', 'Senior'],
    required: true,
  },
  type: {
    type: String,
    enum: ['Technical', 'Behavioral', 'HR', 'Mixed'],
    required: true,
  },
  questions: [InterviewQuestionSchema],
  currentQuestionIndex: { type: Number, default: 0 },
  status: {
    type: String,
    enum: ['ongoing', 'completed'],
    default: 'ongoing',
  },
  finalReport: {
    overallScore: { type: Number },
    strengths: [{ type: String }],
    improvements: [{ type: String }],
    suggestions: [{ type: String }],
  },
}, { timestamps: true });

InterviewSessionSchema.index({ user: 1, createdAt: -1 });

export default mongoose.model('InterviewSession', InterviewSessionSchema);
