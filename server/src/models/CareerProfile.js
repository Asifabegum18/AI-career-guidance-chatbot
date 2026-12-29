import mongoose from 'mongoose';

const CapabilityEntrySchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  canonicalKey: { type: String, required: true, trim: true, lowercase: true },
  selfReportedLevel: { type: Number, min: 0, max: 5, default: 1 },
  verifiedLevel: { type: Number, min: 0, max: 5, default: null },
  evidenceStatus: {
    type: String,
    enum: ['self_reported_only', 'project_backed', 'experience_backed', 'assessment_verified'],
    default: 'self_reported_only',
  },
  confidence: {
    type: String,
    enum: ['none', 'low', 'medium', 'high'],
    default: 'low',
  },
  monthsPracticed: { type: Number, min: 0, default: 0 },
}, { _id: false });

const CertificationSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  issuer: { type: String, trim: true, default: '' },
  year: { type: Number },
  credentialUrl: { type: String, trim: true, default: '' },
  verified: { type: Boolean, default: false },
}, { _id: true });

const ExperienceEntrySchema = new mongoose.Schema({
  role: { type: String, required: true, trim: true },
  organization: { type: String, trim: true, default: '' },
  durationMonths: { type: Number, min: 0, default: 0 },
  isCurrent: { type: Boolean, default: false },
  domain: { type: String, trim: true, default: '' },
  responsibilities: [{ type: String, trim: true }],
  achievements: [{ type: String, trim: true }],
  technologies: [{ type: String, trim: true }],
}, { _id: true });

const ProjectEvidenceSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  description: { type: String, trim: true, default: '' },
  problemSolved: { type: String, trim: true, default: '' },
  complexity: {
    type: String,
    enum: ['Beginner', 'Intermediate', 'Advanced', 'Production'],
    default: 'Intermediate',
  },
  role: { type: String, trim: true, default: 'Sole Developer' },
  technologies: [{ type: String, trim: true }],
  githubUrl: { type: String, trim: true, default: '' },
  liveUrl: { type: String, trim: true, default: '' },
  outcomes: [{ type: String, trim: true }],
  tested: { type: Boolean, default: false },
  deployed: { type: Boolean, default: false },
  evaluationScore: { type: Number, min: 0, max: 100, default: null },
}, { _id: true });

const PortfolioLinkSchema = new mongoose.Schema({
  label: { type: String, trim: true, default: '' },
  url: { type: String, required: true, trim: true },
  type: {
    type: String,
    enum: ['GitHub', 'Portfolio', 'Kaggle', 'HuggingFace', 'LinkedIn', 'Blog', 'Other'],
    default: 'Other',
  },
}, { _id: true });

const AchievementSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  category: {
    type: String,
    enum: ['Hackathon', 'Open Source', 'Competition', 'Publication', 'Leadership', 'Award', 'Other'],
    default: 'Other',
  },
  description: { type: String, trim: true, default: '' },
  year: { type: Number },
  metricOrOutcome: { type: String, trim: true, default: '' },
}, { _id: true });

const MissingFieldSchema = new mongoose.Schema({
  section: { type: String, required: true },
  field: { type: String, required: true },
  priority: { type: String, enum: ['high', 'medium', 'low'], default: 'medium' },
  question: { type: String, required: true },
}, { _id: false });

const CareerProfileSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true,
  },
  careerStage: {
    type: String,
    enum: [
      'College Student',
      'Recent Graduate / Fresher',
      'Working Professional',
      'Career Switcher',
      'Self-Taught / Independent Learner',
      // Legacy values retained for backward-compatible DB reads/migrations
      'High School',
      'Undergraduate',
      'Graduate',
      'Fresher',
      'Early Career',
    ],
    default: 'College Student',
  },
  // Personal & Academic Background (conditional by careerStage)
  education: {
    degree: { type: String, trim: true, default: '' },
    department: { type: String, trim: true, default: '' },
    specialization: { type: String, trim: true, default: '' },
    college: { type: String, trim: true, default: '' },
    graduationYear: { type: Number, default: null },
    academicPerformance: {
      scale: { type: String, enum: ['CGPA_10', 'GPA_4', 'Percentage', 'Not Disclosed'], default: 'Not Disclosed' },
      value: { type: Number, min: 0, max: 100, default: null },
      honors: { type: String, trim: true, default: '' },
    },
  },
  // Working Professional Context
  professionalContext: {
    currentRole: { type: String, trim: true, default: '' },
    currentCompany: { type: String, trim: true, default: '' },
    currentIndustry: { type: String, trim: true, default: '' },
    yearsOfExperience: { type: Number, min: 0, max: 60, default: null },
    keyResponsibilities: [{ type: String, trim: true }],
    notableAchievements: [{ type: String, trim: true }],
  },
  // Career Switcher Context
  transitionContext: {
    previousProfession: { type: String, trim: true, default: '' },
    previousIndustry: { type: String, trim: true, default: '' },
    yearsInPreviousField: { type: Number, min: 0, max: 60, default: null },
    transferableSkills: [{ type: String, trim: true }],
    targetIndustry: { type: String, trim: true, default: '' },
    transitionReason: { type: String, trim: true, default: '' },
  },
  // Self-Taught / Independent Learner Context
  learningHistory: {
    learningSources: [{ type: String, trim: true }],
    learningDurationMonths: { type: Number, min: 0, max: 600, default: null },
    selfTaughtFocus: { type: String, trim: true, default: '' },
    completedCoursesOrTracks: [{ type: String, trim: true }],
  },
  certifications: [CertificationSchema],
  internships: [ExperienceEntrySchema],
  workExperience: [ExperienceEntrySchema],

  // Technical Capabilities by Domain (distinguishing self-reported vs demonstrated)
  technicalCapabilities: {
    programmingLanguages: [CapabilityEntrySchema],
    frameworks: [CapabilityEntrySchema],
    databases: [CapabilityEntrySchema],
    dataStructuresAndAlgorithms: [CapabilityEntrySchema],
    aiAndMachineLearning: [CapabilityEntrySchema],
    cloudAndDevOps: [CapabilityEntrySchema],
    softwareEngineering: [CapabilityEntrySchema],
    toolsAndPlatforms: [CapabilityEntrySchema],
  },

  // Flat skills list kept synchronized for backward compatibility
  skills: [{ type: String, trim: true }],

  // Professional Evidence
  projects: [ProjectEvidenceSchema],
  githubProfile: {
    username: { type: String, trim: true, default: '' },
    url: { type: String, trim: true, default: '' },
    publicReposCount: { type: Number, min: 0, default: null },
    highlightedRepos: [{ type: String, trim: true }],
  },
  portfolioLinks: [PortfolioLinkSchema],
  practicalAchievements: [AchievementSchema],
  demonstratedResponsibilities: [{ type: String, trim: true }],

  // Career Preferences
  careerGoal: { type: String, required: true, trim: true },
  experienceLevel: {
    type: String,
    enum: ['Student', 'Fresher', 'Beginner', 'Intermediate', 'Experienced', 'Career Switcher'],
    default: 'Student',
  },
  weeklyLearningTime: { type: Number, required: true, min: 1, max: 100 },
  careerPreferences: {
    preferredRoles: [{ type: String, trim: true }],
    industries: [{ type: String, trim: true }],
    preferredLocations: [{ type: String, trim: true }],
    workMode: {
      type: String,
      enum: ['Remote', 'Hybrid', 'Onsite', 'Flexible'],
      default: 'Flexible',
    },
    salaryExpectation: {
      currency: { type: String, trim: true, default: 'USD' },
      minAnnual: { type: Number, min: 0, default: null },
      maxAnnual: { type: Number, min: 0, default: null },
      flexibility: { type: String, enum: ['Strict', 'Negotiable', 'Open'], default: 'Open' },
    },
    shortTermGoal: { type: String, trim: true, default: '' },
    longTermGoal: { type: String, trim: true, default: '' },
  },

  // Interests & Work Preferences
  interests: [{ type: String, trim: true }],
  workPreferences: {
    problemSolvingStyle: {
      type: String,
      enum: ['Systems & Architecture', 'Data & Modeling', 'Product & UX', 'Debugging & Optimization', 'Balanced'],
      default: 'Balanced',
    },
    researchVsProduct: { type: Number, min: 1, max: 5, default: 3 },
    individualVsCollaborative: { type: Number, min: 1, max: 5, default: 3 },
    analyticalVsCreative: { type: Number, min: 1, max: 5, default: 3 },
    preferredEnvironments: [{ type: String, trim: true }],
  },

  // Deterministic Career DNA Completeness & Follow-up Metadata
  dnaCompleteness: {
    overallScore: { type: Number, min: 0, max: 100, default: 0 },
    sectionScores: {
      background: { type: Number, min: 0, max: 100, default: 0 },
      technical: { type: Number, min: 0, max: 100, default: 0 },
      evidence: { type: Number, min: 0, max: 100, default: 0 },
      preferences: { type: Number, min: 0, max: 100, default: 0 },
      workStyle: { type: Number, min: 0, max: 100, default: 0 },
    },
    evidenceCoverageRatio: { type: Number, min: 0, max: 100, default: 0 },
    missingFields: [MissingFieldSchema],
  },
  dnaVersion: { type: Number, default: 3 },
}, { timestamps: true });

export default mongoose.model('CareerProfile', CareerProfileSchema);
