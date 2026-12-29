import mongoose from 'mongoose';

const CompetencyRequirementSchema = new mongoose.Schema({
  skillName: { type: String, required: true, trim: true },
  canonicalKey: { type: String, required: true, trim: true, lowercase: true },
  targetLevel: { type: Number, min: 1, max: 5, required: true },
  weight: { type: Number, min: 0.1, max: 5, default: 1 },
  prerequisites: [{ type: String, trim: true }],
  estimatedHoursPerLevel: { type: Number, min: 1, default: 15 },
}, { _id: false });

const CareerRoleSchema = new mongoose.Schema({
  slug: { type: String, required: true, unique: true, trim: true, lowercase: true },
  title: { type: String, required: true, unique: true, trim: true },
  category: { type: String, required: true, trim: true },
  summary: { type: String, required: true },
  coreCompetencies: [CompetencyRequirementSchema],
  supportingCompetencies: [CompetencyRequirementSchema],
  requiredLanguages: [{ type: String }],
  frameworksAndTools: [{ type: String }],
  mathAndAnalyticalFoundations: [{ type: String }],
  educationExpectations: {
    preferredFields: [{ type: String }],
    minimumDegreeLevel: { type: String },
    notes: { type: String },
  },
  typicalExperienceExpectations: {
    entryLevel: { type: String },
    internshipRecommended: { type: Boolean, default: true },
    minimumMonthsPreferred: { type: Number, default: 0 },
  },
  projectExpectations: {
    minimumCount: { type: Number, default: 2 },
    expectedComplexity: { type: String, default: 'Intermediate' },
    expectations: [{ type: String }],
  },
  portfolioRequirements: [{ type: String }],
  interviewCompetencies: [{ type: String }],
  levelExpectations: {
    entryLevel: [{ type: String }],
    advanced: [{ type: String }],
  },
  commonResponsibilities: [{ type: String }],
  progressionPath: [{
    stage: { type: String, required: true },
    typicalScope: { type: String, required: true },
  }],
  matchingInterests: [{ type: String }],
  workStyleProfile: {
    researchVsProduct: { type: Number, min: 1, max: 5, default: 3 },
    individualVsCollaborative: { type: Number, min: 1, max: 5, default: 3 },
    analyticalVsCreative: { type: Number, min: 1, max: 5, default: 3 },
    preferredProblemSolvingStyles: [{ type: String }],
  },
  typicalWorkModes: [{ type: String }],
  adjacentRoles: [{ type: String }],
  version: { type: Number, default: 1 },
}, { timestamps: true });

export default mongoose.model('CareerRole', CareerRoleSchema);
