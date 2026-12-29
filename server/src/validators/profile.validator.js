import { z } from 'zod';

export const CANONICAL_CAREER_STAGES = [
  'College Student',
  'Recent Graduate / Fresher',
  'Working Professional',
  'Career Switcher',
  'Self-Taught / Independent Learner',
];

const ACCEPTED_CAREER_STAGES = [
  ...CANONICAL_CAREER_STAGES,
  'High School',
  'Undergraduate',
  'Graduate',
  'Fresher',
  'Early Career',
];

const capabilityEntrySchema = z.object({
  name: z.string().trim().min(1).max(80),
  selfReportedLevel: z.number().min(0).max(5).optional().default(1),
  monthsPracticed: z.number().min(0).max(600).optional().default(0),
});

const certificationSchema = z.object({
  name: z.string().trim().min(1).max(160),
  issuer: z.string().trim().max(120).optional().default(''),
  year: z.number().int().min(1980).max(2035).optional(),
  credentialUrl: z.string().trim().max(500).optional().default(''),
  verified: z.boolean().optional().default(false),
});

const experienceEntrySchema = z.object({
  role: z.string().trim().min(1).max(120),
  organization: z.string().trim().max(120).optional().default(''),
  durationMonths: z.number().min(0).max(600).optional().default(0),
  isCurrent: z.boolean().optional().default(false),
  domain: z.string().trim().max(120).optional().default(''),
  responsibilities: z.array(z.string().trim().max(300)).optional().default([]),
  achievements: z.array(z.string().trim().max(300)).optional().default([]),
  technologies: z.array(z.string().trim().max(80)).optional().default([]),
});

const projectSchema = z.object({
  title: z.string().trim().min(1).max(160),
  description: z.string().trim().max(1500).optional().default(''),
  problemSolved: z.string().trim().max(1000).optional().default(''),
  complexity: z.enum(['Beginner', 'Intermediate', 'Advanced', 'Production']).optional().default('Intermediate'),
  role: z.string().trim().max(120).optional().default('Sole Developer'),
  technologies: z.array(z.string().trim().max(80)).optional().default([]),
  githubUrl: z.string().trim().max(500).optional().default(''),
  liveUrl: z.string().trim().max(500).optional().default(''),
  outcomes: z.array(z.string().trim().max(300)).optional().default([]),
  tested: z.boolean().optional().default(false),
  deployed: z.boolean().optional().default(false),
});

const portfolioLinkSchema = z.object({
  label: z.string().trim().max(80).optional().default(''),
  url: z.string().trim().min(1).max(500),
  type: z.enum(['GitHub', 'Portfolio', 'Kaggle', 'HuggingFace', 'LinkedIn', 'Blog', 'Other']).optional().default('Other'),
});

const achievementSchema = z.object({
  title: z.string().trim().min(1).max(160),
  category: z.enum(['Hackathon', 'Open Source', 'Competition', 'Publication', 'Leadership', 'Award', 'Other']).optional().default('Other'),
  description: z.string().trim().max(500).optional().default(''),
  year: z.number().int().min(1980).max(2035).optional(),
  metricOrOutcome: z.string().trim().max(240).optional().default(''),
});

const baseCareerDnaObject = z.object({
  careerStage: z.enum(ACCEPTED_CAREER_STAGES).optional().default('College Student'),
  education: z.object({
    degree: z.string().trim().max(120).optional().default(''),
    department: z.string().trim().max(120).optional().default(''),
    specialization: z.string().trim().max(120).optional().default(''),
    college: z.string().trim().max(160).optional().default(''),
    graduationYear: z.number().int().min(1970).max(2035).nullable().optional(),
    academicPerformance: z.object({
      scale: z.enum(['CGPA_10', 'GPA_4', 'Percentage', 'Not Disclosed']).optional(),
      value: z.number().min(0).max(100).nullable().optional(),
      honors: z.string().trim().max(120).optional(),
    }).optional(),
  }).optional(),
  professionalContext: z.object({
    currentRole: z.string().trim().max(120).optional().default(''),
    currentCompany: z.string().trim().max(120).optional().default(''),
    currentIndustry: z.string().trim().max(120).optional().default(''),
    yearsOfExperience: z.number().min(0).max(60).nullable().optional(),
    keyResponsibilities: z.array(z.string().trim().max(300)).optional().default([]),
    notableAchievements: z.array(z.string().trim().max(300)).optional().default([]),
  }).optional(),
  transitionContext: z.object({
    previousProfession: z.string().trim().max(120).optional().default(''),
    previousIndustry: z.string().trim().max(120).optional().default(''),
    yearsInPreviousField: z.number().min(0).max(60).nullable().optional(),
    transferableSkills: z.array(z.string().trim().max(80)).optional().default([]),
    targetIndustry: z.string().trim().max(120).optional().default(''),
    transitionReason: z.string().trim().max(500).optional().default(''),
  }).optional(),
  learningHistory: z.object({
    learningSources: z.array(z.string().trim().max(120)).optional().default([]),
    learningDurationMonths: z.number().min(0).max(600).nullable().optional(),
    selfTaughtFocus: z.string().trim().max(240).optional().default(''),
    completedCoursesOrTracks: z.array(z.string().trim().max(160)).optional().default([]),
  }).optional(),
  certifications: z.array(certificationSchema).optional(),
  internships: z.array(experienceEntrySchema).optional(),
  workExperience: z.array(experienceEntrySchema).optional(),
  technicalCapabilities: z.object({
    programmingLanguages: z.array(capabilityEntrySchema).optional(),
    frameworks: z.array(capabilityEntrySchema).optional(),
    databases: z.array(capabilityEntrySchema).optional(),
    dataStructuresAndAlgorithms: z.array(capabilityEntrySchema).optional(),
    aiAndMachineLearning: z.array(capabilityEntrySchema).optional(),
    cloudAndDevOps: z.array(capabilityEntrySchema).optional(),
    softwareEngineering: z.array(capabilityEntrySchema).optional(),
    toolsAndPlatforms: z.array(capabilityEntrySchema).optional(),
  }).optional(),
  skills: z.array(z.string().trim().max(80)).optional(),
  projects: z.array(projectSchema).optional(),
  githubProfile: z.object({
    username: z.string().trim().max(80).optional(),
    url: z.string().trim().max(500).optional(),
    publicReposCount: z.number().int().min(0).max(10000).nullable().optional(),
    highlightedRepos: z.array(z.string().trim().max(120)).optional(),
  }).optional(),
  portfolioLinks: z.array(portfolioLinkSchema).optional(),
  practicalAchievements: z.array(achievementSchema).optional(),
  demonstratedResponsibilities: z.array(z.string().trim().max(240)).optional(),
  careerGoal: z.string().trim().min(1, 'Primary career goal is required').max(120),
  experienceLevel: z.enum(['Student', 'Fresher', 'Beginner', 'Intermediate', 'Experienced', 'Career Switcher']).optional(),
  weeklyLearningTime: z.number().min(1).max(100),
  careerPreferences: z.object({
    preferredRoles: z.array(z.string().trim().max(120)).optional(),
    industries: z.array(z.string().trim().max(120)).optional(),
    preferredLocations: z.array(z.string().trim().max(120)).optional(),
    workMode: z.enum(['Remote', 'Hybrid', 'Onsite', 'Flexible']).optional(),
    salaryExpectation: z.object({
      currency: z.string().trim().max(10).optional(),
      minAnnual: z.number().min(0).nullable().optional(),
      maxAnnual: z.number().min(0).nullable().optional(),
      flexibility: z.enum(['Strict', 'Negotiable', 'Open']).optional(),
    }).optional(),
    shortTermGoal: z.string().trim().max(300).optional(),
    longTermGoal: z.string().trim().max(300).optional(),
  }).optional(),
  interests: z.array(z.string().trim().max(80)).optional(),
  workPreferences: z.object({
    problemSolvingStyle: z.enum(['Systems & Architecture', 'Data & Modeling', 'Product & UX', 'Debugging & Optimization', 'Balanced']).optional(),
    researchVsProduct: z.number().min(1).max(5).optional(),
    individualVsCollaborative: z.number().min(1).max(5).optional(),
    analyticalVsCreative: z.number().min(1).max(5).optional(),
    preferredEnvironments: z.array(z.string().trim().max(120)).optional(),
  }).optional(),
});

const resolveCanonicalStage = (stage = '') => {
  if (['High School', 'Undergraduate', 'Graduate', 'College Student'].includes(stage)) return 'College Student';
  if (['Fresher', 'Recent Graduate / Fresher'].includes(stage)) return 'Recent Graduate / Fresher';
  if (['Early Career', 'Working Professional'].includes(stage)) return 'Working Professional';
  if (stage === 'Career Switcher') return 'Career Switcher';
  if (stage === 'Self-Taught / Independent Learner') return 'Self-Taught / Independent Learner';
  return 'College Student';
};

export const saveCareerDnaSchema = baseCareerDnaObject.superRefine((data, ctx) => {
  const stage = resolveCanonicalStage(data.careerStage);

  if (stage === 'College Student') {
    if (!data.education?.degree?.trim()) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['education', 'degree'], message: 'Degree is required for College Students.' });
    }
    if (!data.education?.department?.trim() && !data.education?.specialization?.trim()) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['education', 'department'], message: 'Department or specialization is required for College Students.' });
    }
    if (!data.education?.college?.trim()) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['education', 'college'], message: 'College or university is required for College Students.' });
    }
    if (!data.education?.graduationYear) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['education', 'graduationYear'], message: 'Expected graduation year is required for College Students.' });
    }
  } else if (stage === 'Recent Graduate / Fresher') {
    if (!data.education?.degree?.trim()) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['education', 'degree'], message: 'Degree is required for Recent Graduates / Freshers.' });
    }
    if (!data.education?.college?.trim()) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['education', 'college'], message: 'College or university is required for Recent Graduates / Freshers.' });
    }
    if (!data.education?.graduationYear) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['education', 'graduationYear'], message: 'Graduation year is required for Recent Graduates / Freshers.' });
    }
  } else if (stage === 'Working Professional') {
    const hasCurrentRole = Boolean(data.professionalContext?.currentRole?.trim());
    const hasWorkExp = (data.workExperience?.length || 0) > 0;
    if (!hasCurrentRole && !hasWorkExp) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['professionalContext', 'currentRole'],
        message: 'Current role or work experience is required for Working Professionals.',
      });
    }
  } else if (stage === 'Career Switcher') {
    if (!data.transitionContext?.previousProfession?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['transitionContext', 'previousProfession'],
        message: 'Previous profession is required for Career Switchers.',
      });
    }
  } else if (stage === 'Self-Taught / Independent Learner') {
    const capCount = Object.values(data.technicalCapabilities || {}).reduce((sum, arr) => sum + (arr?.length || 0), 0);
    const hasFocus = Boolean(data.learningHistory?.selfTaughtFocus?.trim());
    const hasSources = (data.learningHistory?.learningSources?.length || 0) > 0;
    const hasEvidence = (data.projects?.length || 0) > 0 || (data.certifications?.length || 0) > 0;
    const hasSkills = (data.skills?.length || 0) > 0 || capCount > 0;
    if (!hasFocus && !hasSources && !hasEvidence && !hasSkills) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['learningHistory', 'selfTaughtFocus'],
        message: 'Provide your learning focus, learning sources, skills, or projects.',
      });
    }
  }
});

export const patchCareerDnaSchema = baseCareerDnaObject.partial();
