import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeCareerDnaInput } from '../src/services/careerDna.service.js';
import { adaptExistingRoadmap, buildAdaptiveRoadmap } from '../src/services/roadmap.service.js';
import { evaluateProjectSubmission, recommendGapClosingProjects } from '../src/services/projectIntelligence.service.js';

test('buildAdaptiveRoadmap orders prerequisites before dependent LLM/ML phases', () => {
  const dna = normalizeCareerDnaInput({
    education: { degree: 'B.Tech', department: 'CS', college: 'ABC', graduationYear: 2026 },
    skills: [],
    careerGoal: 'AI Engineer',
    experienceLevel: 'Student',
    weeklyLearningTime: 10,
  });

  const roadmap = buildAdaptiveRoadmap({
    dna,
    competencyRecords: [],
    targetCareer: 'AI Engineer',
    availableHours: 10,
    duration: '3 Months',
  });

  assert.equal(roadmap.targetCareer, 'AI Engineer');
  assert.ok(roadmap.milestones.length >= 2);

  const flatOrder = roadmap.milestones.flatMap((m) => m.requiredCompetencies.map((c) => c.canonicalKey));
  const pyIdx = flatOrder.indexOf('python');
  const mlIdx = flatOrder.indexOf('machine learning');
  const llmIdx = flatOrder.indexOf('large language models');

  assert.ok(pyIdx >= 0 && mlIdx > pyIdx);
  assert.ok(llmIdx > pyIdx);
});

test('adaptExistingRoadmap preserves completed milestones and regenerates future phases', () => {
  const dna = normalizeCareerDnaInput({
    education: { degree: 'B.Tech', department: 'CS', college: 'ABC', graduationYear: 2026 },
    skills: [],
    careerGoal: 'AI Engineer',
    experienceLevel: 'Student',
    weeklyLearningTime: 10,
  });

  const initial = buildAdaptiveRoadmap({
    dna,
    competencyRecords: [],
    targetCareer: 'AI Engineer',
    availableHours: 10,
  });

  // Mark Phase 1 complete
  initial.milestones[0].completed = true;
  initial.milestones[0].loggedHours = 18;

  const adapted = adaptExistingRoadmap({
    existingRoadmap: initial,
    dna,
    competencyRecords: [
      { canonicalKey: 'python', skillName: 'Python', verifiedLevel: 4, effectiveLevel: 4, confidence: 'high' },
    ],
  });

  assert.equal(adapted.milestones[0].completed, true);
  assert.equal(adapted.milestones[0].loggedHours, 18);
  assert.equal(adapted.adaptationCount, 1);
  assert.ok(adapted.milestones.slice(1).every((m) => !m.completed));
});

test('recommendGapClosingProjects returns gap-targeted blueprints with all 12 attributes', () => {
  const dna = normalizeCareerDnaInput({
    education: { degree: 'B.Tech', department: 'CS', college: 'ABC', graduationYear: 2026 },
    skills: ['Python'],
    careerGoal: 'AI Engineer',
    experienceLevel: 'Student',
    weeklyLearningTime: 10,
  });

  const projects = recommendGapClosingProjects(dna, [], 'AI Engineer');
  assert.equal(projects.length, 3);
  for (const p of projects) {
    assert.ok(p.problemStatement);
    assert.ok(p.whyItMatters);
    assert.ok(p.architecture);
    assert.ok(p.technologies.length >= 3);
    assert.ok(p.requiredCompetencies.length >= 1);
    assert.ok(p.developmentPhases.length >= 3);
    assert.ok(p.expectedDeliverables.length >= 2);
    assert.ok(p.testingStrategy);
    assert.ok(p.evaluationMetrics.length >= 1);
    assert.ok(p.deploymentRequirements);
    assert.ok(p.githubDocumentation);
    assert.ok(p.resumePresentation);
  }
});

test('evaluateProjectSubmission scores 8 engineering dimensions without rewarding title-only claims', () => {
  const weak = evaluateProjectSubmission({
    title: 'AI Engineer PyTorch Docker Kubernetes Expert App',
    problemStatement: 'Made an app.',
    technologies: ['Python'],
  });
  assert.ok(weak.overallScore < 50);
  assert.equal(weak.verificationStatus, 'unverified');

  const strong = evaluateProjectSubmission({
    title: 'Grounded Docs Q&A API',
    problemStatement: 'Engineers lose significant onboarding time locating architecture answers across scattered repositories and docs.',
    architectureNotes: 'FastAPI REST gateway with Zod/Pydantic validation, hybrid BM25+vector retrieval, and Docker Compose healthchecks.',
    technologies: ['Python', 'FastAPI', 'Docker', 'PyTest'],
    githubUrl: 'https://github.com/example/grounded-qa',
    liveUrl: 'https://grounded-qa.example.com',
    testingNotes: '24 unit and integration tests running in GitHub Actions CI covering schema validation and failure modes.',
    documentationNotes: 'Comprehensive README with architecture diagram, setup instructions, and eval benchmark methodology.',
    measurableResults: '89% citation precision across 25 benchmark questions with 180ms median API latency.',
  });
  assert.ok(strong.overallScore >= 85);
  assert.equal(strong.verificationStatus, 'evaluated');
  assert.equal(Object.keys(strong.rubric).length, 8);
});
