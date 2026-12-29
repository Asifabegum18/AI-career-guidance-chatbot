import mongoose from 'mongoose';

const AssessmentSchema = new mongoose.Schema({
  slug: { type: String, required: true, trim: true, lowercase: true },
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
  title: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  estimatedMinutes: { type: Number, default: 10 },
  questionRefs: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'AssessmentQuestion',
  }],
  questionKeys: [{ type: String }],
  isAiGenerated: { type: Boolean, default: false },
  rubricVersion: { type: String, default: 'v2.0' },
}, { timestamps: true });

AssessmentSchema.index({ canonicalKey: 1, assessmentType: 1, difficulty: 1 });
AssessmentSchema.index({ slug: 1 }, { unique: true });

export default mongoose.model('Assessment', AssessmentSchema);
