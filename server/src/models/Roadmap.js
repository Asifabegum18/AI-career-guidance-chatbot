import mongoose from 'mongoose';

const MilestoneCompetencySchema = new mongoose.Schema({
  skillName: { type: String, required: true },
  canonicalKey: { type: String, required: true },
  currentLevel: { type: Number, default: 0 },
  targetLevel: { type: Number, default: 3 },
}, { _id: false });

const ResourceSchema = new mongoose.Schema({
  title: { type: String, required: true },
  type: { type: String, enum: ['documentation', 'practice', 'reading', 'project_guide'], default: 'documentation' },
  focus: { type: String, default: '' },
}, { _id: false });

const MilestoneSchema = new mongoose.Schema({
  phaseNumber: { type: Number, default: 1 },
  topic: { type: String, required: true },
  requiredCompetencies: [MilestoneCompetencySchema],
  prerequisitesSatisfied: { type: Boolean, default: true },
  learningObjectives: [{ type: String }],
  recommendedResources: [ResourceSchema],
  practicalExercises: [{ type: String }],
  recommendedPractice: { type: String },
  project: { type: String },
  assessmentCriteria: [{ type: String }],
  estimatedHours: { type: Number, default: 20 },
  loggedHours: { type: Number, default: 0, min: 0 },
  estimatedTime: { type: String },
  completionRequirements: [{ type: String }],
  evidenceOfMastery: {
    summary: { type: String, default: '' },
    artifactUrl: { type: String, default: '' },
    verifiedByAssessment: { type: Boolean, default: false },
    submittedAt: { type: Date, default: null },
  },
  completed: { type: Boolean, default: false },
  completedAt: { type: Date, default: null },
});

const RoadmapSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  targetCareer: { type: String, required: true },
  roleSlug: { type: String, default: '' },
  currentSkillLevel: { type: String, required: true },
  availableHours: { type: Number, required: true },
  duration: { type: String, required: true },
  totalEstimatedHours: { type: Number, default: 0 },
  totalLoggedHours: { type: Number, default: 0 },
  adaptationCount: { type: Number, default: 0 },
  lastAdaptedAt: { type: Date, default: null },
  milestones: [MilestoneSchema],
}, { timestamps: true });

RoadmapSchema.index({ user: 1, createdAt: -1 });

export default mongoose.model('Roadmap', RoadmapSchema);
