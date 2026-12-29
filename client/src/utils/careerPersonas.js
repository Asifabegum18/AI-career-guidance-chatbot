export const CANONICAL_CAREER_STAGES = [
  'College Student',
  'Recent Graduate / Fresher',
  'Working Professional',
  'Career Switcher',
  'Self-Taught / Independent Learner',
];

const LEGACY_STAGE_MAP = {
  'High School': 'College Student',
  Undergraduate: 'College Student',
  Graduate: 'College Student',
  Fresher: 'Recent Graduate / Fresher',
  'Early Career': 'Working Professional',
};

export const CAREER_PERSONAS = [
  {
    id: 'College Student',
    title: 'College Student',
    badge: 'Academic Track',
    subtitle: 'Currently enrolled in college, university, or high school',
    collects: 'Degree, department, expected graduation, internships & projects',
    defaultExperienceLevel: 'Student',
    requiresEducation: true,
    showEducationByDefault: true,
  },
  {
    id: 'Recent Graduate / Fresher',
    title: 'Recent Graduate / Fresher',
    badge: 'Entry-Level Track',
    subtitle: 'Graduated recently and targeting first full-time engineering/data roles',
    collects: 'Education, graduation year, internships, capstone projects & job goals',
    defaultExperienceLevel: 'Fresher',
    requiresEducation: true,
    showEducationByDefault: true,
  },
  {
    id: 'Working Professional',
    title: 'Working Professional',
    badge: 'Experience Track',
    subtitle: 'Employed in tech or industry and leveling up or specializing',
    collects: 'Current role, years of experience, work history, achievements & target role',
    defaultExperienceLevel: 'Experienced',
    requiresEducation: false,
    showEducationByDefault: false,
  },
  {
    id: 'Career Switcher',
    title: 'Career Switcher',
    badge: 'Transition Track',
    subtitle: 'Pivoting from another profession or adjacent role into technology',
    collects: 'Previous profession, transferable skills, target industry & transition goals',
    defaultExperienceLevel: 'Career Switcher',
    requiresEducation: false,
    showEducationByDefault: false,
  },
  {
    id: 'Self-Taught / Independent Learner',
    title: 'Self-Taught / Independent Learner',
    badge: 'Skill-First Track',
    subtitle: 'Learning independently via projects, courses, open source, or certifications',
    collects: 'Learning focus, sources, courses, practical projects & certifications',
    defaultExperienceLevel: 'Beginner',
    requiresEducation: false,
    showEducationByDefault: false,
  },
];

export const LEARNING_SOURCE_OPTIONS = [
  'Official Documentation',
  'Online Courses (MOOCs)',
  'Open Source Contributions',
  'Bootcamp',
  'Personal Projects',
  'Books & Technical Blogs',
  'Community / Mentorship',
];

export const resolveCanonicalStage = (rawStage, experienceLevel) => {
  if (rawStage && CANONICAL_CAREER_STAGES.includes(rawStage)) return rawStage;
  if (rawStage && LEGACY_STAGE_MAP[rawStage]) return LEGACY_STAGE_MAP[rawStage];
  if (experienceLevel === 'Fresher') return 'Recent Graduate / Fresher';
  if (experienceLevel === 'Experienced') return 'Working Professional';
  if (experienceLevel === 'Career Switcher') return 'Career Switcher';
  return 'College Student';
};

export const getPersonaMeta = (stage) => {
  const canonical = resolveCanonicalStage(stage);
  return CAREER_PERSONAS.find((p) => p.id === canonical) || CAREER_PERSONAS[0];
};

const countListedSkills = (caps = {}) =>
  Object.values(caps).reduce((sum, arr) => sum + (Array.isArray(arr) ? arr.length : 0), 0);

export const validateCareerDnaByStage = (payload) => {
  const stage = resolveCanonicalStage(payload?.careerStage, payload?.experienceLevel);
  const errors = [];

  if (stage === 'College Student') {
    if (!payload?.education?.degree?.trim()) errors.push('Degree is required for College Students.');
    if (!payload?.education?.department?.trim()) errors.push('Specialization / Department is required for College Students.');
    if (!payload?.education?.college?.trim()) errors.push('College / University is required for College Students.');
    if (!payload?.education?.graduationYear) errors.push('Expected graduation year is required for College Students.');
  } else if (stage === 'Recent Graduate / Fresher') {
    if (!payload?.education?.degree?.trim()) errors.push('Degree is required for Recent Graduates / Freshers.');
    if (!payload?.education?.college?.trim()) errors.push('College / University is required for Recent Graduates / Freshers.');
    if (!payload?.education?.graduationYear) errors.push('Graduation year is required for Recent Graduates / Freshers.');
  } else if (stage === 'Working Professional') {
    const hasCurrentRole = Boolean(payload?.professionalContext?.currentRole?.trim());
    const hasWorkHistory = (payload?.workExperience?.length || 0) > 0;
    if (!hasCurrentRole && !hasWorkHistory) {
      errors.push('Enter your current role (or add at least one work experience entry) in Background.');
    }
  } else if (stage === 'Career Switcher') {
    if (!payload?.transitionContext?.previousProfession?.trim()) {
      errors.push('Previous profession is required for Career Switchers.');
    }
  } else if (stage === 'Self-Taught / Independent Learner') {
    const hasFocus = Boolean(payload?.learningHistory?.selfTaughtFocus?.trim());
    const hasSources = (payload?.learningHistory?.learningSources?.length || 0) > 0;
    const hasEvidence = (payload?.projects?.length || 0) > 0 || (payload?.certifications?.length || 0) > 0;
    const hasSkills = countListedSkills(payload?.technicalCapabilities) > 0;
    if (!hasFocus && !hasSources && !hasEvidence && !hasSkills) {
      errors.push('Provide your learning focus, learning sources, certifications, skills, or at least one project.');
    }
  }

  return {
    valid: errors.length === 0,
    stage,
    errors,
  };
};
