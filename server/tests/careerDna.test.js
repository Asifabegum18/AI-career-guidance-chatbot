import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSkillEvidenceSummary,
  canonicalizeSkill,
  computeDnaCompleteness,
  normalizeCareerDnaInput,
  resolveCanonicalCareerStage,
} from '../src/services/careerDna.service.js';
import { registerSchema, loginSchema } from '../src/validators/auth.validator.js';
import { saveCareerDnaSchema, patchCareerDnaSchema } from '../src/validators/profile.validator.js';

test('canonicalizeSkill normalizes common aliases consistently', () => {
  assert.equal(canonicalizeSkill('PyTorch'), 'pytorch');
  assert.equal(canonicalizeSkill('NodeJS'), 'node.js');
  assert.equal(canonicalizeSkill('Scikit Learn'), 'scikit-learn');
  assert.equal(canonicalizeSkill('DSA'), 'data structures & algorithms');
  assert.equal(canonicalizeSkill('K8s'), 'kubernetes');
});

test('normalizeCareerDnaInput never treats self-reported flat skills as verified proficiency', () => {
  const dna = normalizeCareerDnaInput({
    education: { degree: 'B.Tech', department: 'CS', college: 'ABC Univ', graduationYear: 2026 },
    skills: ['Python', 'Machine Learning', 'Docker'],
    interests: ['Artificial Intelligence'],
    careerGoal: 'AI Engineer',
    experienceLevel: 'Student',
    weeklyLearningTime: 10,
  });

  assert.deepEqual(dna.skills.sort(), ['Docker', 'Machine Learning', 'Python']);
  const summary = buildSkillEvidenceSummary(dna);
  assert.equal(summary.totalSkills, 3);
  assert.equal(summary.selfReportedOnlyCount, 3);
  assert.equal(summary.demonstratedCount, 0);
  for (const skill of summary.unverifiedSkills) {
    assert.equal(skill.verifiedLevel, null);
    assert.equal(skill.confidence, 'low');
    assert.equal(skill.evidenceStatus, 'self_reported_only');
  }
});

test('normalizeCareerDnaInput distinguishes project-backed and experience-backed skills', () => {
  const dna = normalizeCareerDnaInput({
    education: { degree: 'B.Tech', department: 'CS', college: 'ABC Univ', graduationYear: 2026 },
    technicalCapabilities: {
      programmingLanguages: [{ name: 'Python', selfReportedLevel: 4 }],
      frameworks: [{ name: 'FastAPI', selfReportedLevel: 3 }],
      aiAndMachineLearning: [{ name: 'PyTorch', selfReportedLevel: 3 }],
    },
    projects: [
      {
        title: 'Document Q&A Engine',
        problemSolved: 'Semantic search over engineering docs',
        complexity: 'Advanced',
        technologies: ['Python', 'FastAPI'],
        githubUrl: 'https://github.com/example/rag',
      },
    ],
    internships: [
      {
        role: 'Backend Intern',
        organization: 'Acme Corp',
        durationMonths: 3,
        technologies: ['Python'],
      },
    ],
    careerGoal: 'AI Engineer',
    experienceLevel: 'Fresher',
    weeklyLearningTime: 12,
  });

  const py = dna.technicalCapabilities.programmingLanguages.find((s) => s.canonicalKey === 'python');
  const fastapi = dna.technicalCapabilities.frameworks.find((s) => s.canonicalKey === 'fastapi');
  const pytorch = dna.technicalCapabilities.aiAndMachineLearning.find((s) => s.canonicalKey === 'pytorch');

  assert.equal(py.evidenceStatus, 'experience_backed');
  assert.equal(py.confidence, 'medium');
  assert.equal(fastapi.evidenceStatus, 'project_backed');
  assert.equal(fastapi.confidence, 'medium');
  assert.equal(pytorch.evidenceStatus, 'self_reported_only');
  assert.equal(pytorch.confidence, 'low');
});

test('normalizeCareerDnaInput preserves prior assessment verification across profile updates', () => {
  const existing = {
    technicalCapabilities: {
      programmingLanguages: [
        {
          name: 'Python',
          canonicalKey: 'python',
          selfReportedLevel: 3,
          verifiedLevel: 4,
          evidenceStatus: 'assessment_verified',
          confidence: 'high',
        },
      ],
    },
  };

  const updated = normalizeCareerDnaInput(
    {
      education: { degree: 'B.Tech', department: 'CS', college: 'ABC', graduationYear: 2026 },
      technicalCapabilities: {
        programmingLanguages: [{ name: 'Python', selfReportedLevel: 4 }],
      },
      careerGoal: 'AI Engineer',
      experienceLevel: 'Student',
      weeklyLearningTime: 10,
    },
    existing
  );

  const py = updated.technicalCapabilities.programmingLanguages[0];
  assert.equal(py.verifiedLevel, 4);
  assert.equal(py.evidenceStatus, 'assessment_verified');
  assert.equal(py.confidence, 'high');
});

test('computeDnaCompleteness produces targeted follow-up questions for incomplete profiles', () => {
  const sparse = normalizeCareerDnaInput({
    education: { degree: 'B.Sc', department: 'IT', college: 'XYZ', graduationYear: 2027 },
    skills: ['Python'],
    careerGoal: 'Data Analyst',
    experienceLevel: 'Student',
    weeklyLearningTime: 5,
  });

  const completeness = computeDnaCompleteness(sparse);
  assert.ok(completeness.overallScore < 60);
  assert.equal(completeness.evidenceCoverageRatio, 0);
  assert.ok(completeness.missingFields.some((f) => f.field === 'projects'));
  assert.ok(completeness.missingFields.some((f) => f.field === 'githubProfile.url'));
  assert.ok(completeness.missingFields.some((f) => f.field === 'evidenceCoverage'));
});

test('Auth and Career DNA Zod validators reject invalid inputs and accept valid inputs', () => {
  const badReg = registerSchema.safeParse({
    name: 'A',
    email: 'not-an-email',
    password: 'short',
    confirmPassword: 'different',
  });
  assert.equal(badReg.success, false);

  const goodLogin = loginSchema.safeParse({ email: 'User@Example.com', password: 'Password123' });
  assert.equal(goodLogin.success, true);
  assert.equal(goodLogin.data.email, 'user@example.com');

  const goodDna = saveCareerDnaSchema.safeParse({
    education: { degree: 'B.Tech', department: 'CS', college: 'MIT', graduationYear: 2026 },
    careerGoal: 'AI Engineer',
    experienceLevel: 'Student',
    weeklyLearningTime: 10,
    skills: ['Python', 'SQL'],
  });
  assert.equal(goodDna.success, true);

  const goodPatch = patchCareerDnaSchema.safeParse({
    careerGoal: 'Backend Developer',
    weeklyLearningTime: 15,
  });
  assert.equal(goodPatch.success, true);
});

test('Multi-persona Zod validation enforces stage-conditional fields for all 5 personas', () => {
  // 1. College Student: requires degree, department, college, graduationYear
  assert.equal(
    saveCareerDnaSchema.safeParse({
      careerStage: 'College Student',
      education: { degree: 'B.Tech', college: 'ABC Univ' }, // missing department & graduationYear
      careerGoal: 'Software Engineer',
      weeklyLearningTime: 10,
    }).success,
    false
  );
  assert.equal(
    saveCareerDnaSchema.safeParse({
      careerStage: 'College Student',
      education: { degree: 'B.Tech', department: 'CS', college: 'ABC Univ', graduationYear: 2027 },
      careerGoal: 'Software Engineer',
      weeklyLearningTime: 10,
    }).success,
    true
  );

  // 2. Recent Graduate / Fresher: requires degree, college, graduationYear
  assert.equal(
    saveCareerDnaSchema.safeParse({
      careerStage: 'Recent Graduate / Fresher',
      education: { degree: 'B.Sc', college: 'City College' }, // missing graduationYear
      careerGoal: 'Data Analyst',
      weeklyLearningTime: 15,
    }).success,
    false
  );
  assert.equal(
    saveCareerDnaSchema.safeParse({
      careerStage: 'Recent Graduate / Fresher',
      education: { degree: 'B.Sc', college: 'City College', graduationYear: 2025 },
      careerGoal: 'Data Analyst',
      weeklyLearningTime: 15,
    }).success,
    true
  );

  // 3. Working Professional: college fields optional; requires currentRole or workExperience
  assert.equal(
    saveCareerDnaSchema.safeParse({
      careerStage: 'Working Professional',
      careerGoal: 'MLOps Engineer',
      weeklyLearningTime: 8,
    }).success,
    false
  );
  assert.equal(
    saveCareerDnaSchema.safeParse({
      careerStage: 'Working Professional',
      professionalContext: {
        currentRole: 'Backend Developer',
        yearsOfExperience: 3,
        currentIndustry: 'FinTech',
        notableAchievements: ['Scaled payment APIs to 5k RPS'],
      },
      careerGoal: 'MLOps Engineer',
      weeklyLearningTime: 8,
    }).success,
    true
  );

  // 4. Career Switcher: college fields optional; requires previousProfession
  assert.equal(
    saveCareerDnaSchema.safeParse({
      careerStage: 'Career Switcher',
      transitionContext: { targetIndustry: 'AI/SaaS' },
      careerGoal: 'Applied AI Engineer',
      weeklyLearningTime: 12,
    }).success,
    false
  );
  assert.equal(
    saveCareerDnaSchema.safeParse({
      careerStage: 'Career Switcher',
      transitionContext: {
        previousProfession: 'Mechanical Engineer',
        transferableSkills: ['Python', 'MATLAB'],
        targetIndustry: 'Robotics & AI',
      },
      careerGoal: 'Applied AI Engineer',
      weeklyLearningTime: 12,
    }).success,
    true
  );

  // 5. Self-Taught / Independent Learner: college fields optional; requires learning focus/sources/skills/projects
  assert.equal(
    saveCareerDnaSchema.safeParse({
      careerStage: 'Self-Taught / Independent Learner',
      careerGoal: 'Full Stack Developer',
      weeklyLearningTime: 15,
    }).success,
    false
  );
  assert.equal(
    saveCareerDnaSchema.safeParse({
      careerStage: 'Self-Taught / Independent Learner',
      learningHistory: {
        selfTaughtFocus: 'TypeScript & Node.js Backend Systems',
        learningSources: ['Official Documentation', 'Personal Projects'],
        completedCoursesOrTracks: ['Full Stack Open'],
      },
      careerGoal: 'Full Stack Developer',
      weeklyLearningTime: 15,
    }).success,
    true
  );
});

test('Legacy career stages migrate cleanly and stage switching preserves verified evidence', () => {
  assert.equal(resolveCanonicalCareerStage('Undergraduate'), 'College Student');
  assert.equal(resolveCanonicalCareerStage('High School'), 'College Student');
  assert.equal(resolveCanonicalCareerStage('Fresher'), 'Recent Graduate / Fresher');
  assert.equal(resolveCanonicalCareerStage('Early Career'), 'Working Professional');

  const existingRecord = normalizeCareerDnaInput({
    careerStage: 'Undergraduate',
    education: { degree: 'B.Tech', department: 'CS', college: 'NIT', graduationYear: 2024 },
    technicalCapabilities: {
      programmingLanguages: [
        { name: 'Python', canonicalKey: 'python', selfReportedLevel: 4 },
      ],
    },
    projects: [
      { title: 'RAG Assistant', complexity: 'Advanced', technologies: ['Python'], tested: true, deployed: true },
    ],
    careerGoal: 'AI Engineer',
    weeklyLearningTime: 12,
  });

  // Simulate an assessment engine verifying Python on the persisted DB profile
  existingRecord.technicalCapabilities.programmingLanguages[0].verifiedLevel = 4;
  existingRecord.technicalCapabilities.programmingLanguages[0].evidenceStatus = 'assessment_verified';
  existingRecord.technicalCapabilities.programmingLanguages[0].confidence = 'high';

  const migratedToPro = normalizeCareerDnaInput(
    {
      careerStage: 'Working Professional',
      professionalContext: {
        currentRole: 'Software Engineer',
        currentIndustry: 'Enterprise SaaS',
        yearsOfExperience: 2,
        notableAchievements: ['Shipped production RAG workflow'],
      },
      projects: existingRecord.projects,
      technicalCapabilities: existingRecord.technicalCapabilities,
      careerGoal: 'AI Engineer',
      weeklyLearningTime: 10,
    },
    existingRecord
  );

  assert.equal(migratedToPro.careerStage, 'Working Professional');
  assert.equal(migratedToPro.projects.length, 1);
  assert.equal(migratedToPro.education.college, 'NIT');
  const py = migratedToPro.technicalCapabilities.programmingLanguages.find((s) => s.canonicalKey === 'python');
  assert.equal(py.verifiedLevel, 4);
  assert.equal(py.evidenceStatus, 'assessment_verified');

  const proCompleteness = computeDnaCompleteness(migratedToPro);
  assert.equal(proCompleteness.sectionScores.background, 100);
});
