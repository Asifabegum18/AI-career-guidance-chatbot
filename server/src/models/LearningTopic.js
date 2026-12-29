import mongoose from 'mongoose';

const LearningTopicSchema = new mongoose.Schema({
  canonicalKey: { type: String, required: true, trim: true, lowercase: true },
  skillName: { type: String, required: true, trim: true },
  topicSlug: { type: String, required: true, trim: true, lowercase: true },
  order: { type: Number, required: true, min: 1 },
  title: { type: String, required: true, trim: true },
  summary: { type: String, default: '' },
  subtopics: [{ type: String }],
  recommendedForLevel: { type: Number, min: 1, max: 5, default: 2 },
  estimatedMinutes: { type: Number, default: 15 },
  isAiGenerated: { type: Boolean, default: false },
}, { timestamps: true });

LearningTopicSchema.index({ canonicalKey: 1, topicSlug: 1 }, { unique: true });
LearningTopicSchema.index({ canonicalKey: 1, order: 1 });

export default mongoose.model('LearningTopic', LearningTopicSchema);
