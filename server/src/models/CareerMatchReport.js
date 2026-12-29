import mongoose from 'mongoose';

const RoleMatchSchema = new mongoose.Schema({
  slug: { type: String, required: true },
  title: { type: String, required: true },
  category: { type: String, required: true },
  scores: {
    interestFit: { type: Number, min: 0, max: 100, required: true },
    technicalCompetencyFit: { type: Number, min: 0, max: 100, required: true },
    evidenceStrength: { type: Number, min: 0, max: 100, required: true },
    entryLevelReadiness: { type: Number, min: 0, max: 100, required: true },
    overallAlignment: { type: Number, min: 0, max: 100, required: true },
  },
  factorContributions: {
    interestContribution: { type: Number },
    technicalContribution: { type: Number },
    evidenceContribution: { type: Number },
    readinessContribution: { type: Number },
  },
  evidenceCompleteness: { type: Number, min: 0, max: 100, required: true },
  confidenceLabel: {
    type: String,
    enum: ['Insufficient Data', 'Low', 'Moderate', 'High'],
    required: true,
  },
  whyItMatches: [{ type: String }],
  supportingEvidence: [{ type: String }],
  strengths: [{ type: String }],
  limitations: [{ type: String }],
  missingCompetencies: [{
    skillName: String,
    canonicalKey: String,
    importance: String,
    currentLevel: Number,
    targetLevel: Number,
    gap: Number,
    evidenceStatus: String,
  }],
  insufficientEvidenceCompetencies: [{
    skillName: String,
    canonicalKey: String,
    importance: String,
    selfReportedLevel: Number,
    targetLevel: Number,
    reason: String,
  }],
  differenceFromPrimary: { type: String, default: '' },
  estimatedPrepHours: { type: Number, default: 0 },
}, { _id: false });

const CareerMatchReportSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  profileSnapshotVersion: { type: Number, default: 1 },
  weightsUsed: {
    interestFit: { type: Number, required: true },
    technicalCompetencyFit: { type: Number, required: true },
    evidenceStrength: { type: Number, required: true },
    entryLevelReadiness: { type: Number, required: true },
  },
  primaryMatch: RoleMatchSchema,
  alternativeMatches: [RoleMatchSchema],
  adjacentOptions: [RoleMatchSchema],
  allRankedRoles: [RoleMatchSchema],
  formulaDocumentation: {
    formulaText: { type: String },
    disclaimer: { type: String },
  },
}, { timestamps: true });

CareerMatchReportSchema.index({ user: 1, createdAt: -1 });

export default mongoose.model('CareerMatchReport', CareerMatchReportSchema);
