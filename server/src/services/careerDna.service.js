export const CANONICAL_CAREER_STAGES = [
  'College Student',
  'Recent Graduate / Fresher',
  'Working Professional',
  'Career Switcher',
  'Self-Taught / Independent Learner',
];

export const resolveCanonicalCareerStage = (rawStage = '', experienceLevel = '') => {
  const s = String(rawStage || '').trim();
  if (['College Student', 'Undergraduate', 'Graduate', 'High School'].includes(s)) return 'College Student';
  if (['Recent Graduate / Fresher', 'Fresher'].includes(s)) return 'Recent Graduate / Fresher';
  if (['Working Professional', 'Early Career'].includes(s)) return 'Working Professional';
  if (s === 'Career Switcher') return 'Career Switcher';
  if (s === 'Self-Taught / Independent Learner') return 'Self-Taught / Independent Learner';

  if (experienceLevel === 'Fresher') return 'Recent Graduate / Fresher';
  if (experienceLevel === 'Experienced' || experienceLevel === 'Intermediate') return 'Working Professional';
  if (experienceLevel === 'Career Switcher') return 'Career Switcher';
  return 'College Student';
};

const defaultExperienceLevelForStage = (stage) => {
  if (stage === 'College Student') return 'Student';
  if (stage === 'Recent Graduate / Fresher') return 'Fresher';
  if (stage === 'Working Professional') return 'Experienced';
  if (stage === 'Career Switcher') return 'Career Switcher';
  return 'Beginner';
};

export const CAPABILITY_DOMAINS = [
  'programmingLanguages',
  'frameworks',
  'databases',
  'dataStructuresAndAlgorithms',
  'aiAndMachineLearning',
  'cloudAndDevOps',
  'softwareEngineering',
  'toolsAndPlatforms',
];

const SKILL_ALIASES = {
  js: 'javascript',
  'javascript (es6+)': 'javascript',
  ts: 'typescript',
  py: 'python',
  python3: 'python',
  reactjs: 'react',
  'react.js': 'react',
  nextjs: 'next.js',
  nodejs: 'node.js',
  'node js': 'node.js',
  expressjs: 'express',
  postgres: 'postgresql',
  mongo: 'mongodb',
  'scikit learn': 'scikit-learn',
  sklearn: 'scikit-learn',
  tf: 'tensorflow',
  k8s: 'kubernetes',
  dsa: 'data structures & algorithms',
  'data structures and algorithms': 'data structures & algorithms',
  ml: 'machine learning',
  dl: 'deep learning',
  nlp: 'natural language processing',
  llm: 'large language models',
  llms: 'large language models',
  cicd: 'ci/cd',
  'ci cd': 'ci/cd',
  powerbi: 'power bi',
  rest: 'rest apis',
  'rest api': 'rest apis',
};

const SKILL_DOMAIN_HINTS = {
  python: 'programmingLanguages',
  javascript: 'programmingLanguages',
  typescript: 'programmingLanguages',
  java: 'programmingLanguages',
  'c++': 'programmingLanguages',
  c: 'programmingLanguages',
  go: 'programmingLanguages',
  rust: 'programmingLanguages',
  sql: 'databases',
  r: 'programmingLanguages',
  react: 'frameworks',
  'next.js': 'frameworks',
  'node.js': 'frameworks',
  express: 'frameworks',
  fastapi: 'frameworks',
  django: 'frameworks',
  flask: 'frameworks',
  spring: 'frameworks',
  'spring boot': 'frameworks',
  tailwindcss: 'frameworks',
  postgresql: 'databases',
  mysql: 'databases',
  mongodb: 'databases',
  redis: 'databases',
  sqlite: 'databases',
  pinecone: 'databases',
  'data structures & algorithms': 'dataStructuresAndAlgorithms',
  'dynamic programming': 'dataStructuresAndAlgorithms',
  'graphs & trees': 'dataStructuresAndAlgorithms',
  'machine learning': 'aiAndMachineLearning',
  'deep learning': 'aiAndMachineLearning',
  pytorch: 'aiAndMachineLearning',
  tensorflow: 'aiAndMachineLearning',
  'scikit-learn': 'aiAndMachineLearning',
  'natural language processing': 'aiAndMachineLearning',
  'large language models': 'aiAndMachineLearning',
  rag: 'aiAndMachineLearning',
  pandas: 'aiAndMachineLearning',
  numpy: 'aiAndMachineLearning',
  aws: 'cloudAndDevOps',
  gcp: 'cloudAndDevOps',
  azure: 'cloudAndDevOps',
  docker: 'cloudAndDevOps',
  kubernetes: 'cloudAndDevOps',
  'ci/cd': 'cloudAndDevOps',
  terraform: 'cloudAndDevOps',
  linux: 'cloudAndDevOps',
  'rest apis': 'softwareEngineering',
  'system design': 'softwareEngineering',
  'unit testing': 'softwareEngineering',
  microservices: 'softwareEngineering',
  'object-oriented design': 'softwareEngineering',
  git: 'toolsAndPlatforms',
  github: 'toolsAndPlatforms',
  tableau: 'toolsAndPlatforms',
  'power bi': 'toolsAndPlatforms',
  excel: 'toolsAndPlatforms',
};

export const canonicalizeSkill = (rawName = '') => {
  const cleaned = String(rawName).trim().toLowerCase().replace(/\s+/g, ' ');
  return SKILL_ALIASES[cleaned] || cleaned;
};

export const inferCapabilityDomain = (skillName) => {
  const canonical = canonicalizeSkill(skillName);
  return SKILL_DOMAIN_HINTS[canonical] || 'toolsAndPlatforms';
};

const extractDemonstratedTokens = (dna) => {
  const projectTokens = new Set();
  const experienceTokens = new Set();

  for (const project of dna.projects || []) {
    for (const tech of project.technologies || []) {
      projectTokens.add(canonicalizeSkill(tech));
    }
  }

  for (const exp of [...(dna.internships || []), ...(dna.workExperience || [])]) {
    for (const tech of exp.technologies || []) {
      experienceTokens.add(canonicalizeSkill(tech));
    }
  }

  return { projectTokens, experienceTokens };
};

const buildExistingCapabilityMap = (existingProfile) => {
  const map = new Map();
  if (!existingProfile?.technicalCapabilities) return map;

  for (const domain of CAPABILITY_DOMAINS) {
    const entries = existingProfile.technicalCapabilities[domain] || [];
    for (const entry of entries) {
      if (entry?.canonicalKey) {
        map.set(entry.canonicalKey, entry);
      }
    }
  }
  return map;
};

const toPlain = (doc) => (doc && typeof doc.toObject === 'function' ? doc.toObject() : doc);

/**
 * Normalizes multi-persona Career DNA payloads and legacy onboarding payloads into
 * a shared CareerProfile document structure without inflating unverified proficiency
 * and while preserving all existing evidence across career-stage updates.
 */
export const normalizeCareerDnaInput = (payload = {}, rawExistingProfile = null) => {
  const existingProfile = toPlain(rawExistingProfile);
  const existingMap = buildExistingCapabilityMap(existingProfile);

  const canonicalStage = resolveCanonicalCareerStage(
    payload.careerStage ?? existingProfile?.careerStage,
    payload.experienceLevel ?? existingProfile?.experienceLevel
  );

  const educationInput = payload.education !== undefined
    ? { ...(existingProfile?.education || {}), ...payload.education }
    : (existingProfile?.education || {});
  const department = educationInput.department ?? educationInput.specialization ?? '';
  const specialization = educationInput.specialization ?? educationInput.department ?? '';
  const rawGradYear = educationInput.graduationYear;
  const graduationYear = rawGradYear !== undefined && rawGradYear !== null && rawGradYear !== ''
    ? Number(rawGradYear)
    : null;

  const profInput = payload.professionalContext !== undefined
    ? { ...(existingProfile?.professionalContext || {}), ...payload.professionalContext }
    : (existingProfile?.professionalContext || {});

  const transInput = payload.transitionContext !== undefined
    ? { ...(existingProfile?.transitionContext || {}), ...payload.transitionContext }
    : (existingProfile?.transitionContext || {});

  const learnInput = payload.learningHistory !== undefined
    ? { ...(existingProfile?.learningHistory || {}), ...payload.learningHistory }
    : (existingProfile?.learningHistory || {});

  const normalized = {
    careerStage: canonicalStage,
    education: {
      degree: String(educationInput.degree || '').trim(),
      department: String(department).trim(),
      specialization: String(specialization).trim(),
      college: String(educationInput.college || '').trim(),
      graduationYear: Number.isFinite(graduationYear) ? graduationYear : null,
      academicPerformance: {
        scale: educationInput.academicPerformance?.scale || existingProfile?.education?.academicPerformance?.scale || 'Not Disclosed',
        value: educationInput.academicPerformance?.value ?? existingProfile?.education?.academicPerformance?.value ?? null,
        honors: String(educationInput.academicPerformance?.honors ?? existingProfile?.education?.academicPerformance?.honors ?? '').trim(),
      },
    },
    professionalContext: {
      currentRole: String(profInput.currentRole || '').trim(),
      currentCompany: String(profInput.currentCompany || '').trim(),
      currentIndustry: String(profInput.currentIndustry || '').trim(),
      yearsOfExperience: profInput.yearsOfExperience !== undefined && profInput.yearsOfExperience !== null && profInput.yearsOfExperience !== ''
        ? Number(profInput.yearsOfExperience)
        : null,
      keyResponsibilities: Array.isArray(profInput.keyResponsibilities) ? profInput.keyResponsibilities.map((s) => String(s).trim()).filter(Boolean) : [],
      notableAchievements: Array.isArray(profInput.notableAchievements) ? profInput.notableAchievements.map((s) => String(s).trim()).filter(Boolean) : [],
    },
    transitionContext: {
      previousProfession: String(transInput.previousProfession || '').trim(),
      previousIndustry: String(transInput.previousIndustry || '').trim(),
      yearsInPreviousField: transInput.yearsInPreviousField !== undefined && transInput.yearsInPreviousField !== null && transInput.yearsInPreviousField !== ''
        ? Number(transInput.yearsInPreviousField)
        : null,
      transferableSkills: Array.isArray(transInput.transferableSkills) ? transInput.transferableSkills.map((s) => String(s).trim()).filter(Boolean) : [],
      targetIndustry: String(transInput.targetIndustry || '').trim(),
      transitionReason: String(transInput.transitionReason || '').trim(),
    },
    learningHistory: {
      learningSources: Array.isArray(learnInput.learningSources) ? learnInput.learningSources.map((s) => String(s).trim()).filter(Boolean) : [],
      learningDurationMonths: learnInput.learningDurationMonths !== undefined && learnInput.learningDurationMonths !== null && learnInput.learningDurationMonths !== ''
        ? Number(learnInput.learningDurationMonths)
        : null,
      selfTaughtFocus: String(learnInput.selfTaughtFocus || '').trim(),
      completedCoursesOrTracks: Array.isArray(learnInput.completedCoursesOrTracks) ? learnInput.completedCoursesOrTracks.map((s) => String(s).trim()).filter(Boolean) : [],
    },
    certifications: Array.isArray(payload.certifications)
      ? payload.certifications
      : (existingProfile?.certifications || []),
    internships: Array.isArray(payload.internships)
      ? payload.internships
      : (existingProfile?.internships || []),
    workExperience: Array.isArray(payload.workExperience)
      ? payload.workExperience
      : (existingProfile?.workExperience || []),
    projects: Array.isArray(payload.projects)
      ? payload.projects
      : (existingProfile?.projects || []),
    githubProfile: {
      username: String(payload.githubProfile?.username ?? existingProfile?.githubProfile?.username ?? '').trim(),
      url: String(payload.githubProfile?.url ?? existingProfile?.githubProfile?.url ?? '').trim(),
      publicReposCount: payload.githubProfile?.publicReposCount ?? existingProfile?.githubProfile?.publicReposCount ?? null,
      highlightedRepos: Array.isArray(payload.githubProfile?.highlightedRepos)
        ? payload.githubProfile.highlightedRepos
        : (existingProfile?.githubProfile?.highlightedRepos || []),
    },
    portfolioLinks: Array.isArray(payload.portfolioLinks)
      ? payload.portfolioLinks
      : (existingProfile?.portfolioLinks || []),
    practicalAchievements: Array.isArray(payload.practicalAchievements)
      ? payload.practicalAchievements
      : (existingProfile?.practicalAchievements || []),
    demonstratedResponsibilities: Array.isArray(payload.demonstratedResponsibilities)
      ? payload.demonstratedResponsibilities
      : (existingProfile?.demonstratedResponsibilities || []),
    careerGoal: String(payload.careerGoal || existingProfile?.careerGoal || '').trim(),
    experienceLevel: payload.experienceLevel || existingProfile?.experienceLevel || defaultExperienceLevelForStage(canonicalStage),
    weeklyLearningTime: Number(
      payload.weeklyLearningTime ??
      payload.careerPreferences?.weeklyLearningTime ??
      existingProfile?.weeklyLearningTime ??
      5
    ),
    careerPreferences: {
      preferredRoles: Array.isArray(payload.careerPreferences?.preferredRoles)
        ? payload.careerPreferences.preferredRoles
        : (existingProfile?.careerPreferences?.preferredRoles?.length
          ? existingProfile.careerPreferences.preferredRoles
          : (payload.careerGoal ? [payload.careerGoal] : [])),
      industries: Array.isArray(payload.careerPreferences?.industries)
        ? payload.careerPreferences.industries
        : (transInput.targetIndustry ? [transInput.targetIndustry] : (existingProfile?.careerPreferences?.industries || [])),
      preferredLocations: Array.isArray(payload.careerPreferences?.preferredLocations)
        ? payload.careerPreferences.preferredLocations
        : (existingProfile?.careerPreferences?.preferredLocations || []),
      workMode: payload.careerPreferences?.workMode || existingProfile?.careerPreferences?.workMode || 'Flexible',
      salaryExpectation: {
        currency: payload.careerPreferences?.salaryExpectation?.currency || existingProfile?.careerPreferences?.salaryExpectation?.currency || 'USD',
        minAnnual: payload.careerPreferences?.salaryExpectation?.minAnnual ?? existingProfile?.careerPreferences?.salaryExpectation?.minAnnual ?? null,
        maxAnnual: payload.careerPreferences?.salaryExpectation?.maxAnnual ?? existingProfile?.careerPreferences?.salaryExpectation?.maxAnnual ?? null,
        flexibility: payload.careerPreferences?.salaryExpectation?.flexibility || existingProfile?.careerPreferences?.salaryExpectation?.flexibility || 'Open',
      },
      shortTermGoal: String(payload.careerPreferences?.shortTermGoal ?? existingProfile?.careerPreferences?.shortTermGoal ?? '').trim(),
      longTermGoal: String(payload.careerPreferences?.longTermGoal ?? existingProfile?.careerPreferences?.longTermGoal ?? '').trim(),
    },
    interests: Array.isArray(payload.interests)
      ? payload.interests.map((i) => String(i).trim()).filter(Boolean)
      : (existingProfile?.interests || []),
    workPreferences: {
      problemSolvingStyle: payload.workPreferences?.problemSolvingStyle || existingProfile?.workPreferences?.problemSolvingStyle || 'Balanced',
      researchVsProduct: Number(payload.workPreferences?.researchVsProduct ?? existingProfile?.workPreferences?.researchVsProduct ?? 3),
      individualVsCollaborative: Number(payload.workPreferences?.individualVsCollaborative ?? existingProfile?.workPreferences?.individualVsCollaborative ?? 3),
      analyticalVsCreative: Number(payload.workPreferences?.analyticalVsCreative ?? existingProfile?.workPreferences?.analyticalVsCreative ?? 3),
      preferredEnvironments: Array.isArray(payload.workPreferences?.preferredEnvironments)
        ? payload.workPreferences.preferredEnvironments
        : (existingProfile?.workPreferences?.preferredEnvironments || []),
    },
  };

  const { projectTokens, experienceTokens } = extractDemonstratedTokens(normalized);

  // Build technicalCapabilities across all 8 domains
  const capabilities = {};
  for (const domain of CAPABILITY_DOMAINS) {
    capabilities[domain] = [];
  }

  const seenKeys = new Set();
  const upsertEntry = (domain, rawEntry) => {
    const name = String(typeof rawEntry === 'string' ? rawEntry : rawEntry?.name || '').trim();
    if (!name) return;
    const canonicalKey = canonicalizeSkill(name);
    if (seenKeys.has(canonicalKey)) return;
    seenKeys.add(canonicalKey);

    const prev = existingMap.get(canonicalKey);
    const selfReportedLevel = typeof rawEntry === 'object' && rawEntry.selfReportedLevel !== undefined
      ? Math.max(0, Math.min(5, Number(rawEntry.selfReportedLevel)))
      : (prev?.selfReportedLevel ?? 1);

    const verifiedLevel = prev?.verifiedLevel ?? null;
    let evidenceStatus = 'self_reported_only';
    let confidence = 'low';

    if (verifiedLevel !== null) {
      evidenceStatus = 'assessment_verified';
      confidence = 'high';
    } else if (experienceTokens.has(canonicalKey)) {
      evidenceStatus = 'experience_backed';
      confidence = 'medium';
    } else if (projectTokens.has(canonicalKey)) {
      evidenceStatus = 'project_backed';
      confidence = 'medium';
    }

    const targetDomain = CAPABILITY_DOMAINS.includes(domain) ? domain : inferCapabilityDomain(name);
    capabilities[targetDomain].push({
      name,
      canonicalKey,
      selfReportedLevel,
      verifiedLevel,
      evidenceStatus,
      confidence,
      monthsPracticed: typeof rawEntry === 'object' && rawEntry.monthsPracticed !== undefined
        ? Math.max(0, Number(rawEntry.monthsPracticed))
        : (prev?.monthsPracticed ?? 0),
    });
  };

  if (payload.technicalCapabilities && typeof payload.technicalCapabilities === 'object') {
    for (const domain of CAPABILITY_DOMAINS) {
      const list = payload.technicalCapabilities[domain] || [];
      for (const item of list) {
        upsertEntry(domain, item);
      }
    }
  } else if (existingProfile?.technicalCapabilities && !Array.isArray(payload.skills)) {
    for (const domain of CAPABILITY_DOMAINS) {
      const list = existingProfile.technicalCapabilities[domain] || [];
      for (const item of list) {
        upsertEntry(domain, item);
      }
    }
  }

  // Also absorb flat skills array and career-switcher transferable skills (self-reported until backed)
  const flatInputSkills = [
    ...(Array.isArray(payload.skills) ? payload.skills : []),
    ...(normalized.transitionContext?.transferableSkills || []),
  ];
  for (const skillName of flatInputSkills) {
    upsertEntry(inferCapabilityDomain(skillName), skillName);
  }

  normalized.technicalCapabilities = capabilities;

  // Synchronize flat skills array for downstream compatibility
  const flatSkills = [];
  for (const domain of CAPABILITY_DOMAINS) {
    for (const entry of capabilities[domain]) {
      flatSkills.push(entry.name);
    }
  }
  normalized.skills = flatSkills;

  // Compute deterministic completeness and targeted follow-up questions
  normalized.dnaCompleteness = computeDnaCompleteness(normalized);

  return normalized;
};

/**
 * Computes deterministic section completeness, evidence coverage ratio,
 * and persona-aware targeted follow-up questions for missing Career DNA fields.
 */
export const computeDnaCompleteness = (dna) => {
  const missingFields = [];
  const stage = resolveCanonicalCareerStage(dna.careerStage, dna.experienceLevel);

  // 1. Background (20%) — conditional by Career Stage
  let bgPoints = 0;
  if (stage === 'College Student') {
    if (dna.education?.degree) bgPoints += 25;
    if (dna.education?.department || dna.education?.specialization) bgPoints += 20;
    if (dna.education?.college) bgPoints += 15;
    if (dna.education?.graduationYear) bgPoints += 15;
    if (dna.education?.academicPerformance?.scale && dna.education.academicPerformance.scale !== 'Not Disclosed') {
      bgPoints += 10;
    } else {
      missingFields.push({
        section: 'background',
        field: 'education.academicPerformance',
        priority: 'low',
        question: 'What is your current GPA/CGPA or percentage (optional, helps calibrate early-career academic readiness)?',
      });
    }
    if ((dna.internships?.length || 0) > 0 || (dna.certifications?.length || 0) > 0) {
      bgPoints += 15;
    } else {
      missingFields.push({
        section: 'background',
        field: 'internships',
        priority: 'medium',
        question: 'Have you completed any internships, part-time roles, or relevant certifications?',
      });
    }
  } else if (stage === 'Recent Graduate / Fresher') {
    if (dna.education?.degree) bgPoints += 25;
    if (dna.education?.department || dna.education?.specialization) bgPoints += 15;
    if (dna.education?.college) bgPoints += 15;
    if (dna.education?.graduationYear) bgPoints += 15;
    if ((dna.internships?.length || 0) > 0 || (dna.workExperience?.length || 0) > 0) {
      bgPoints += 20;
    } else {
      missingFields.push({
        section: 'background',
        field: 'internships',
        priority: 'medium',
        question: 'Add any internships, capstone roles, or freelance work to strengthen fresher readiness.',
      });
    }
    if ((dna.certifications?.length || 0) > 0 || (dna.education?.academicPerformance?.scale && dna.education.academicPerformance.scale !== 'Not Disclosed')) {
      bgPoints += 10;
    }
  } else if (stage === 'Working Professional') {
    if (dna.professionalContext?.currentRole || (dna.workExperience?.length || 0) > 0) bgPoints += 30;
    if (dna.professionalContext?.currentCompany || dna.professionalContext?.currentIndustry) bgPoints += 15;
    if (dna.professionalContext?.yearsOfExperience !== null && dna.professionalContext?.yearsOfExperience !== undefined) {
      bgPoints += 25;
    } else if ((dna.workExperience?.length || 0) > 0) {
      bgPoints += 25;
    } else {
      missingFields.push({
        section: 'background',
        field: 'professionalContext.yearsOfExperience',
        priority: 'medium',
        question: 'How many years of professional experience do you have in your current/past roles?',
      });
    }
    if ((dna.professionalContext?.notableAchievements?.length || 0) > 0 || (dna.practicalAchievements?.length || 0) > 0 || (dna.workExperience?.some((w) => (w.achievements?.length || 0) > 0))) {
      bgPoints += 20;
    } else {
      missingFields.push({
        section: 'background',
        field: 'professionalContext.notableAchievements',
        priority: 'medium',
        question: 'Add 1–2 measurable workplace achievements or key responsibilities from your role.',
      });
    }
    if (dna.education?.degree || (dna.certifications?.length || 0) > 0) bgPoints += 10;
  } else if (stage === 'Career Switcher') {
    if (dna.transitionContext?.previousProfession) bgPoints += 30;
    if (dna.transitionContext?.previousIndustry || dna.transitionContext?.yearsInPreviousField !== null) bgPoints += 15;
    if ((dna.transitionContext?.transferableSkills?.length || 0) >= 2) {
      bgPoints += 25;
    } else {
      missingFields.push({
        section: 'background',
        field: 'transitionContext.transferableSkills',
        priority: 'high',
        question: 'List at least 2–3 transferable skills from your previous profession (e.g., SQL, analytics, domain knowledge, project delivery).',
      });
    }
    if (dna.transitionContext?.targetIndustry || dna.transitionContext?.transitionReason) {
      bgPoints += 20;
    } else {
      missingFields.push({
        section: 'background',
        field: 'transitionContext.targetIndustry',
        priority: 'medium',
        question: 'Specify your target industry and what motivates your career transition.',
      });
    }
    if ((dna.certifications?.length || 0) > 0 || dna.education?.degree) bgPoints += 10;
  } else {
    // Self-Taught / Independent Learner
    if (dna.learningHistory?.selfTaughtFocus) bgPoints += 30;
    if ((dna.learningHistory?.learningSources?.length || 0) >= 1) {
      bgPoints += 25;
    } else {
      missingFields.push({
        section: 'background',
        field: 'learningHistory.learningSources',
        priority: 'medium',
        question: 'Share your primary learning sources (e.g., official docs, open-source contributions, self-paced courses, bootcamps).',
      });
    }
    if (dna.learningHistory?.learningDurationMonths || (dna.learningHistory?.completedCoursesOrTracks?.length || 0) > 0) {
      bgPoints += 20;
    }
    if ((dna.certifications?.length || 0) > 0 || (dna.projects?.length || 0) >= 1) {
      bgPoints += 25;
    } else {
      missingFields.push({
        section: 'background',
        field: 'certifications',
        priority: 'medium',
        question: 'Add completed certifications, open-source contributions, or independent projects as learning proof.',
      });
    }
  }

  // 2. Technical Capabilities (25%)
  const allEntries = CAPABILITY_DOMAINS.flatMap((d) => dna.technicalCapabilities?.[d] || []);
  const populatedDomains = CAPABILITY_DOMAINS.filter((d) => (dna.technicalCapabilities?.[d]?.length || 0) > 0);
  let techPoints = 0;
  if (allEntries.length >= 1) techPoints += 25;
  if (allEntries.length >= 4) techPoints += 25;
  techPoints += Math.min(50, populatedDomains.length * 10);

  if (allEntries.length < 3) {
    missingFields.push({
      section: 'technical',
      field: 'technicalCapabilities',
      priority: 'high',
      question: 'Add at least 3-5 core programming languages, frameworks, or domain tools with honest self-ratings (0-5).',
    });
  }
  if ((dna.technicalCapabilities?.dataStructuresAndAlgorithms?.length || 0) === 0) {
    missingFields.push({
      section: 'technical',
      field: 'technicalCapabilities.dataStructuresAndAlgorithms',
      priority: 'medium',
      question: 'What is your comfort level with Data Structures & Algorithms (e.g., arrays, trees, graphs, complexity)?',
    });
  }

  // 3. Professional Evidence (25%)
  let evidencePoints = 0;
  const projectCount = dna.projects?.length || 0;
  if (projectCount >= 1) evidencePoints += 30;
  if (projectCount >= 2) evidencePoints += 20;
  const hasDetailedProject = (dna.projects || []).some((p) => p.problemSolved && (p.githubUrl || p.liveUrl || (p.outcomes?.length || 0) > 0));
  if (hasDetailedProject) evidencePoints += 15;
  if (dna.githubProfile?.url || dna.githubProfile?.username || (dna.portfolioLinks?.length || 0) > 0) {
    evidencePoints += 20;
  } else {
    missingFields.push({
      section: 'evidence',
      field: 'githubProfile.url',
      priority: 'high',
      question: 'Add your GitHub or portfolio link so your technical claims can be backed by verifiable work.',
    });
  }
  if ((dna.practicalAchievements?.length || 0) > 0 || (dna.demonstratedResponsibilities?.length || 0) > 0) {
    evidencePoints += 15;
  }

  if (projectCount === 0) {
    missingFields.push({
      section: 'evidence',
      field: 'projects',
      priority: 'high',
      question: 'List at least one real project you built, including the problem solved, tech stack, and outcome.',
    });
  }

  // 4. Career Preferences (15%)
  let prefPoints = 0;
  if (dna.careerGoal) prefPoints += 25;
  if ((dna.careerPreferences?.preferredRoles?.length || 0) > 0) prefPoints += 15;
  if ((dna.careerPreferences?.industries?.length || 0) > 0) prefPoints += 15;
  else {
    missingFields.push({
      section: 'preferences',
      field: 'careerPreferences.industries',
      priority: 'low',
      question: 'Which industries interest you most (e.g., AI/SaaS, FinTech, HealthTech, Developer Tools)?',
    });
  }
  if ((dna.careerPreferences?.preferredLocations?.length || 0) > 0) prefPoints += 15;
  else {
    missingFields.push({
      section: 'preferences',
      field: 'careerPreferences.preferredLocations',
      priority: 'medium',
      question: 'What are your preferred work locations and remote/hybrid/onsite constraints?',
    });
  }
  if (dna.careerPreferences?.workMode) prefPoints += 10;
  if (dna.careerPreferences?.shortTermGoal || dna.careerPreferences?.longTermGoal) prefPoints += 20;
  else {
    missingFields.push({
      section: 'preferences',
      field: 'careerPreferences.shortTermGoal',
      priority: 'medium',
      question: 'What is your 6-12 month short-term career goal (e.g., Summer AI Internship, Junior Backend Role)?',
    });
  }

  // 5. Work Style & Interests (15%)
  let workPoints = 0;
  if ((dna.interests?.length || 0) >= 2) workPoints += 35;
  else {
    missingFields.push({
      section: 'workStyle',
      field: 'interests',
      priority: 'medium',
      question: 'Select at least 2 domain interests to calibrate career discovery.',
    });
  }
  if (dna.workPreferences?.problemSolvingStyle) workPoints += 25;
  if (
    dna.workPreferences?.researchVsProduct &&
    dna.workPreferences?.individualVsCollaborative &&
    dna.workPreferences?.analyticalVsCreative
  ) {
    workPoints += 25;
  }
  if ((dna.workPreferences?.preferredEnvironments?.length || 0) > 0) workPoints += 15;

  const sectionScores = {
    background: Math.min(100, bgPoints),
    technical: Math.min(100, techPoints),
    evidence: Math.min(100, evidencePoints),
    preferences: Math.min(100, prefPoints),
    workStyle: Math.min(100, workPoints),
  };

  const overallScore = Math.round(
    sectionScores.background * 0.20 +
    sectionScores.technical * 0.25 +
    sectionScores.evidence * 0.25 +
    sectionScores.preferences * 0.15 +
    sectionScores.workStyle * 0.15
  );

  const demonstratedCount = allEntries.filter((e) => e.evidenceStatus !== 'self_reported_only').length;
  const evidenceCoverageRatio = allEntries.length > 0
    ? Math.round((demonstratedCount / allEntries.length) * 100)
    : 0;

  if (allEntries.length > 0 && evidenceCoverageRatio < 40) {
    missingFields.unshift({
      section: 'evidence',
      field: 'evidenceCoverage',
      priority: 'high',
      question: `${allEntries.length - demonstratedCount} of your ${allEntries.length} listed skills are currently self-reported only. Link projects, internships, or take skill assessments to verify proficiency.`,
    });
  }

  return {
    overallScore,
    sectionScores,
    evidenceCoverageRatio,
    missingFields,
  };
};

export const buildSkillEvidenceSummary = (dna) => {
  const allEntries = CAPABILITY_DOMAINS.flatMap((domain) =>
    (dna?.technicalCapabilities?.[domain] || []).map((entry) => ({
      domain,
      name: entry.name,
      canonicalKey: entry.canonicalKey,
      selfReportedLevel: entry.selfReportedLevel,
      verifiedLevel: entry.verifiedLevel,
      evidenceStatus: entry.evidenceStatus,
      confidence: entry.confidence,
    }))
  );

  const selfReportedOnly = allEntries.filter((e) => e.evidenceStatus === 'self_reported_only');
  const demonstrated = allEntries.filter((e) => e.evidenceStatus !== 'self_reported_only');
  const assessed = allEntries.filter((e) => e.evidenceStatus === 'assessment_verified');

  return {
    totalSkills: allEntries.length,
    selfReportedOnlyCount: selfReportedOnly.length,
    demonstratedCount: demonstrated.length,
    assessedCount: assessed.length,
    unverifiedSkills: selfReportedOnly,
    demonstratedSkills: demonstrated,
  };
};
