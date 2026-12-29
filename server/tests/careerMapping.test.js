import test from 'node:test';
import assert from 'node:assert/strict';
import { CAREER_ROLES_SEED } from '../src/data/careerRoles.seed.js';
import { normalizeCareerDnaInput } from '../src/services/careerDna.service.js';
import {
  compareCareerRoles,
  computeCareerMappingReport,
  simulateWhatIfCareer,
  validateAndNormalizeWeights,
} from '../src/services/careerMapping.service.js';

test('CAREER_ROLES_SEED defines all 12 required roles with complete competency attributes', () => {
  const expectedSlugs = [
    'ai-engineer',
    'applied-ai-engineer',
    'machine-learning-engineer',
    'data-scientist',
    'data-analyst',
    'data-engineer',
    'software-engineer',
    'backend-developer',
    'full-stack-developer',
    'cloud-engineer',
    'mlops-engineer',
    'business-intelligence-analyst',
  ];

  assert.equal(CAREER_ROLES_SEED.length, 12);
  for (const slug of expectedSlugs) {
    const role = CAREER_ROLES_SEED.find((r) => r.slug === slug);
    assert.ok(role, `Missing role ${slug}`);
    assert.ok(role.coreCompetencies.length >= 4);
    assert.ok(role.supportingCompetencies.length >= 2);
    assert.ok(role.requiredLanguages.length >= 1);
    assert.ok(role.frameworksAndTools.length >= 1);
    assert.ok(role.mathAndAnalyticalFoundations.length >= 1);
    assert.ok(role.educationExpectations?.preferredFields?.length >= 1);
    assert.ok(role.typicalExperienceExpectations?.entryLevel);
    assert.ok(role.projectExpectations?.expectations?.length >= 1);
    assert.ok(role.portfolioRequirements.length >= 1);
    assert.ok(role.interviewCompetencies.length >= 1);
    assert.ok(role.levelExpectations?.entryLevel?.length >= 1);
    assert.ok(role.commonResponsibilities.length >= 1);
    assert.ok(role.progressionPath.length >= 4);
  }
});

test('validateAndNormalizeWeights normalizes custom weights and rejects invalid sums', () => {
  const normalized = validateAndNormalizeWeights({
    interestFit: 1,
    technicalCompetencyFit: 2,
    evidenceStrength: 1,
    entryLevelReadiness: 1,
  });
  const sum = Object.values(normalized).reduce((a, b) => a + b, 0);
  assert.ok(Math.abs(sum - 1) < 0.01);
  assert.equal(normalized.technicalCompetencyFit, 0.4);

  assert.throws(() => validateAndNormalizeWeights({
    interestFit: 0,
    technicalCompetencyFit: 0,
    evidenceStrength: 0,
    entryLevelReadiness: 0,
  }));
});

test('Sparse student profile surfaces Insufficient Data confidence and separates self-reported skills', () => {
  const dna = normalizeCareerDnaInput({
    education: { degree: 'B.Tech', department: 'CS', college: 'ABC', graduationYear: 2028 },
    skills: ['Python'],
    interests: ['Artificial Intelligence'],
    careerGoal: 'AI Engineer',
    experienceLevel: 'Student',
    weeklyLearningTime: 5,
  });

  const report = computeCareerMappingReport(dna, []);
  assert.equal(report.primaryMatch.confidenceLabel, 'Insufficient Data');
  assert.ok(report.primaryMatch.scores.evidenceStrength < 30);
  assert.ok(report.allRankedRoles.length === 12);
});

test('Full-stack candidate with verified projects ranks Full Stack / Backend above ML Engineer', () => {
  const dna = normalizeCareerDnaInput({
    education: { degree: 'B.Tech', department: 'Computer Science', college: 'State Univ', graduationYear: 2025 },
    technicalCapabilities: {
      programmingLanguages: [
        { name: 'JavaScript', selfReportedLevel: 4 },
        { name: 'SQL', selfReportedLevel: 3 },
      ],
      frameworks: [
        { name: 'React', selfReportedLevel: 4 },
        { name: 'Node.js', selfReportedLevel: 4 },
      ],
      softwareEngineering: [
        { name: 'REST APIs', selfReportedLevel: 4 },
        { name: 'Unit Testing', selfReportedLevel: 3 },
      ],
      toolsAndPlatforms: [{ name: 'Git', selfReportedLevel: 4 }],
    },
    projects: [
      {
        title: 'Team Task Platform',
        problemSolved: 'Real-time project board with auth',
        complexity: 'Advanced',
        technologies: ['JavaScript', 'React', 'Node.js', 'REST APIs', 'SQL'],
        githubUrl: 'https://github.com/example/task',
        tested: true,
        deployed: true,
      },
      {
        title: 'API Rate Limiter Service',
        problemSolved: 'Distributed throttling microservice',
        complexity: 'Intermediate',
        technologies: ['Node.js', 'REST APIs', 'Git', 'Unit Testing'],
        githubUrl: 'https://github.com/example/limiter',
        tested: true,
      },
    ],
    githubProfile: { username: 'devuser', url: 'https://github.com/devuser' },
    interests: ['Full Stack Web', 'Product Engineering'],
    careerGoal: 'Full Stack Developer',
    experienceLevel: 'Fresher',
    weeklyLearningTime: 12,
  });

  const report = computeCareerMappingReport(dna, []);
  assert.equal(report.primaryMatch.slug, 'full-stack-developer');
  assert.ok(report.primaryMatch.scores.overallAlignment >= 65);
  assert.equal(report.alternativeMatches.length, 2);

  const mlEval = report.allRankedRoles.find((r) => r.slug === 'machine-learning-engineer');
  assert.ok(report.primaryMatch.scores.overallAlignment > mlEval.scores.overallAlignment);
});

test('Unverified self-reported skills are tracked in insufficientEvidenceCompetencies', () => {
  const dna = normalizeCareerDnaInput({
    education: { degree: 'B.Sc', department: 'CS', college: 'XYZ', graduationYear: 2026 },
    technicalCapabilities: {
      programmingLanguages: [{ name: 'Python', selfReportedLevel: 5 }],
      aiAndMachineLearning: [
        { name: 'Machine Learning', selfReportedLevel: 5 },
        { name: 'Large Language Models', selfReportedLevel: 5 },
      ],
    },
    projects: [],
    careerGoal: 'AI Engineer',
    experienceLevel: 'Student',
    weeklyLearningTime: 10,
  });

  const report = computeCareerMappingReport(dna, []);
  const aiMatch = report.allRankedRoles.find((r) => r.slug === 'ai-engineer');
  assert.ok(aiMatch.insufficientEvidenceCompetencies.length >= 3);
  assert.equal(aiMatch.confidenceLabel, 'Low');
  assert.ok(aiMatch.scores.technicalCompetencyFit < 50);
});

test('compareCareerRoles and simulateWhatIfCareer produce explainable comparisons and transition plans', () => {
  const dna = normalizeCareerDnaInput({
    education: { degree: 'B.Tech', department: 'Software Engineering', college: 'Tech Univ', graduationYear: 2025 },
    technicalCapabilities: {
      programmingLanguages: [{ name: 'JavaScript', selfReportedLevel: 4 }, { name: 'Python', selfReportedLevel: 3 }],
      frameworks: [{ name: 'React', selfReportedLevel: 4 }, { name: 'Node.js', selfReportedLevel: 3 }],
      softwareEngineering: [{ name: 'REST APIs', selfReportedLevel: 4 }],
    },
    projects: [
      {
        title: 'Web Analytics Portal',
        problemSolved: 'REST dashboard',
        complexity: 'Intermediate',
        technologies: ['JavaScript', 'React', 'Node.js', 'REST APIs', 'Python'],
        githubUrl: 'https://github.com/example/portal',
      },
    ],
    interests: ['Full Stack Web', 'Artificial Intelligence'],
    careerGoal: 'Full Stack Developer',
    experienceLevel: 'Fresher',
    weeklyLearningTime: 10,
  });

  const comparison = compareCareerRoles(dna, [], CAREER_ROLES_SEED, ['full-stack-developer', 'ai-engineer', 'data-scientist']);
  assert.equal(comparison.length, 3);
  assert.ok(comparison[1].preparationEffort.estimatedHours > 0);

  const sim = simulateWhatIfCareer(dna, [], CAREER_ROLES_SEED, 'ai-engineer', {
    hypotheticalSkills: ['Machine Learning', 'Large Language Models'],
    weeklyLearningTimeOverride: 15,
  });
  assert.ok(sim.simulated.scores.overallAlignment > sim.baseline.scores.overallAlignment);
  assert.ok(sim.transferableSkills.some((s) => s.skillName === 'Python'));
  assert.ok(sim.preparationPlan.length >= 1);
  assert.equal(sim.estimatedTimeline.weeklyHours, 15);
});

test('computeCareerMappingReport handles Mongoose-style documents with toObject() without losing subdocument fields', () => {
  const wrapMongooseStyle = (obj) => {
    const wrapped = { toObject: () => obj, $__: {} };
    for (const key of Object.keys(obj)) {
      Object.defineProperty(wrapped, key, {
        enumerable: false,
        get() {
          if (Array.isArray(obj[key])) {
            return obj[key].map((item) => (typeof item === 'object' && item !== null ? wrapMongooseStyle(item) : item));
          }
          return obj[key];
        },
      });
    }
    return wrapped;
  };

  const dna = normalizeCareerDnaInput({
    education: { degree: 'B.Tech', department: 'CS', college: 'ABC', graduationYear: 2026 },
    skills: ['Python'],
    careerGoal: 'AI Engineer',
    experienceLevel: 'Student',
    weeklyLearningTime: 10,
  });

  const wrappedRoles = CAREER_ROLES_SEED.map(wrapMongooseStyle);
  const report = computeCareerMappingReport(wrapMongooseStyle(dna), [], wrappedRoles);

  assert.ok(report.primaryMatch.slug);
  assert.ok(Number.isFinite(report.primaryMatch.scores.overallAlignment));
  assert.ok(report.primaryMatch.missingCompetencies.every((m) => Boolean(m.skillName) && Boolean(m.canonicalKey) && Number.isFinite(m.gap)));
});
