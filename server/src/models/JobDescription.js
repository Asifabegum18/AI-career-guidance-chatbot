import mongoose from 'mongoose';

const JobDescriptionSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  title: { type: String, required: true, trim: true },
  company: { type: String, trim: true, default: 'Unspecified' },
  rawText: { type: String, required: true },
  provenance: {
    sourceType: {
      type: String,
      enum: ['manual_paste', 'live_api', 'historical_saved'],
      required: true,
      default: 'manual_paste',
    },
    sourceName: { type: String, trim: true, default: 'Manual User Input' },
    sourceUrl: { type: String, trim: true, default: '' },
    externalJobId: { type: String, trim: true, default: '' },
    retrievedAt: { type: Date, default: Date.now },
  },
  extracted: {
    requiredSkills: [{ type: String }],
    preferredSkills: [{ type: String }],
    toolsAndTechnologies: [{ type: String }],
    experienceRequirement: {
      minYears: { type: Number, default: null },
      maxYears: { type: Number, default: null },
      summary: { type: String, default: 'Not specified' },
    },
    educationRequirement: { type: String, default: 'Not specified' },
    responsibilities: [{ type: String }],
    location: { type: String, default: 'Not specified' },
    workMode: { type: String, enum: ['Remote', 'Hybrid', 'Onsite', 'Unspecified'], default: 'Unspecified' },
    jobLevel: { type: String, enum: ['Intern', 'Entry-Level', 'Junior', 'Mid-Level', 'Senior', 'Unspecified'], default: 'Unspecified' },
    keywords: [{ type: String }],
  },
}, { timestamps: true });

JobDescriptionSchema.index({ user: 1, createdAt: -1 });

export default mongoose.model('JobDescription', JobDescriptionSchema);
