import test from 'node:test';
import assert from 'node:assert/strict';
import { CAREER_ROLES_SEED } from '../src/data/careerRoles.seed.js';
import { normalizeCareerDnaInput } from '../src/services/careerDna.service.js';
import { computeCareerMappingReport, simulateWhatIfCareer } from '../src/services/careerMapping.service.js';
import { computeSkillGapMatrix } from '../src/services/competency.service.js';
import { buildAdaptiveRoadmap } from '../src/services/roadmap.service.js';
import { computeDashboardAnalytics } from '../src/services/analytics.service.js';

test('Scenario 1: Student with limited technical skills receives realistic confidence and foundational roadmap', () => {
  const dna = normalizeCareerDnaInput({
    education: { degree: 'B.Sc', department: 'Computer Applications', college: 'City College', graduationYear: 2028 },
    skills: ['Python'],
    interests: ['Artificial Intelligence'],
    careerGoal: 'AI Engineer',
    experienceLevel: 'Student',
    weeklyLearningTime: 6,
  });

  const report = computeCareerMappingReport(dna, []);
  assert.equal(report.primaryMatch.confidenceLabel, 'Insufficient Data');
  assert.ok(report.primaryMatch.scores.evidenceStrength < 25);

  const roadmap = buildAdaptiveRoadmap({ dna, competencyRecords: [], targetCareer: 'AI Engineer', availableHours: 6 });
  assert.ok(roadmap.milestones[0].requiredCompetencies.some((c) => c.canonicalKey === 'python' || c.canonicalKey === 'sql'));
});

test('Scenario 2: Student with strong programming skills (Python/DSA/OOP) aligns higher with Software Engineer than unbacked ML Engineer', () => {
  const dna = normalizeCareerDnaInput({
    education: { degree: 'B.Tech', department: 'Computer Science', college: 'NIT', graduationYear: 2026 },
    technicalCapabilities: {
      programmingLanguages: [{ name: 'Python', selfReportedLevel: 4 }, { name: 'Java', selfReportedLevel: 4 }],
      dataStructuresAndAlgorithms: [{ name: 'Data Structures & Algorithms', selfReportedLevel: 4 }],
      softwareEngineering: [{ name: 'Object-Oriented Design', selfReportedLevel: 4 }, { name: 'Unit Testing', selfReportedLevel: 3 }],
      toolsAndPlatforms: [{ name: 'Git', selfReportedLevel: 4 }],
    },
    projects: [
      { title: 'CLI Graph Solver', problemSolved: 'Shortest path visualization', complexity: 'Intermediate', technologies: ['Python', 'Data Structures & Algorithms', 'Object-Oriented Design', 'Unit Testing', 'Git'], tested: true },
    ],
    interests: ['Backend Systems'],
    careerGoal: 'Software Engineer',
    experienceLevel: 'Student',
    weeklyLearningTime: 10,
  });

  const competencies = [
    { canonicalKey: 'data structures & algorithms', skillName: 'Data Structures & Algorithms', verifiedLevel: 4, effectiveLevel: 4, confidence: 'high' },
    { canonicalKey: 'python', skillName: 'Python', verifiedLevel: 4, effectiveLevel: 4, confidence: 'high' },
  ];

  const report = computeCareerMappingReport(dna, competencies);
  const swe = report.allRankedRoles.find((r) => r.slug === 'software-engineer');
  const mle = report.allRankedRoles.find((r) => r.slug === 'machine-learning-engineer');
  assert.ok(swe.scores.overallAlignment > mle.scores.overallAlignment);
  assert.ok(swe.scores.technicalCompetencyFit >= 60);
});

test('Scenario 3: Fresher with internship experience receives experience-backed confidence and higher Entry-Level Readiness', () => {
  const baseProfile = {
    education: { degree: 'B.Tech', department: 'Information Technology', college: 'State Univ', graduationYear: 2025 },
    technicalCapabilities: {
      programmingLanguages: [{ name: 'Python', selfReportedLevel: 4 }],
      databases: [{ name: 'SQL', selfReportedLevel: 4 }, { name: 'PostgreSQL', selfReportedLevel: 3 }],
      softwareEngineering: [{ name: 'REST APIs', selfReportedLevel: 4 }, { name: 'Unit Testing', selfReportedLevel: 3 }],
    },
    projects: [
      { title: 'Billing API', problemSolved: 'Invoice REST backend', complexity: 'Intermediate', technologies: ['Python', 'PostgreSQL', 'REST APIs'], tested: true },
      { title: 'Metrics Aggregator', problemSolved: 'Scheduled SQL ETL', complexity: 'Intermediate', technologies: ['Python', 'SQL'], tested: true },
    ],
    githubProfile: { username: 'fresherdev', url: 'https://github.com/fresherdev' },
    interests: ['Backend Systems'],
    careerGoal: 'Backend Developer',
    experienceLevel: 'Fresher',
    weeklyLearningTime: 15,
  };

  const withoutIntern = normalizeCareerDnaInput(baseProfile);
  const withIntern = normalizeCareerDnaInput({
    ...baseProfile,
    internships: [
      { role: 'Backend Engineering Intern', organization: 'CloudFin', durationMonths: 6, technologies: ['Python', 'PostgreSQL', 'REST APIs'] },
    ],
  });

  const rNo = computeCareerMappingReport(withoutIntern, []).allRankedRoles.find((r) => r.slug === 'backend-developer');
  const rYes = computeCareerMappingReport(withIntern, []).allRankedRoles.find((r) => r.slug === 'backend-developer');

  assert.ok(rYes.scores.evidenceStrength > rNo.scores.evidenceStrength);
  assert.ok(rYes.scores.entryLevelReadiness > rNo.scores.entryLevelReadiness);
  assert.ok(withIntern.technicalCapabilities.databases.find((s) => s.canonicalKey === 'postgresql').evidenceStatus === 'experience_backed');
});

test('Scenario 4: Candidate switching from web development to AI sees transferable skills and prerequisite AI transition plan', () => {
  const dna = normalizeCareerDnaInput({
    education: { degree: 'B.Tech', department: 'Computer Science', college: 'Tech Univ', graduationYear: 2024 },
    technicalCapabilities: {
      programmingLanguages: [{ name: 'JavaScript', selfReportedLevel: 4 }, { name: 'Python', selfReportedLevel: 2 }],
      frameworks: [{ name: 'React', selfReportedLevel: 4 }, { name: 'Node.js', selfReportedLevel: 4 }],
      softwareEngineering: [{ name: 'REST APIs', selfReportedLevel: 4 }],
      toolsAndPlatforms: [{ name: 'Git', selfReportedLevel: 4 }],
    },
    projects: [
      { title: 'SaaS Dashboard', problemSolved: 'Team workflow app', complexity: 'Advanced', technologies: ['JavaScript', 'React', 'Node.js', 'REST APIs', 'Git'], deployed: true, tested: true },
    ],
    interests: ['Full Stack Web', 'Artificial Intelligence'],
    careerGoal: 'Full Stack Developer',
    experienceLevel: 'Beginner',
    weeklyLearningTime: 12,
  });

  const sim = simulateWhatIfCareer(dna, [], CAREER_ROLES_SEED, 'ai-engineer');
  assert.ok(sim.transferableSkills.some((s) => s.skillName === 'REST APIs'));
  assert.ok(sim.transferableSkills.some((s) => s.skillName === 'Python'));
  assert.ok(sim.additionalSkillsNeeded.some((s) => s.skillName === 'Machine Learning'));
  assert.ok(sim.additionalSkillsNeeded.some((s) => s.skillName === 'Large Language Models'));
  assert.ok(sim.estimatedTimeline.estimatedWeeks > 0);
});

test('Scenario 5: Candidate with strong applied projects but weak DSA gets DSA flagged high-priority on SWE/ML while Applied AI stays accessible', () => {
  const dna = normalizeCareerDnaInput({
    education: { degree: 'B.Tech', department: 'AI & Data Science', college: 'Tech Univ', graduationYear: 2025 },
    technicalCapabilities: {
      programmingLanguages: [{ name: 'Python', selfReportedLevel: 4 }, { name: 'JavaScript', selfReportedLevel: 3 }],
      aiAndMachineLearning: [{ name: 'Large Language Models', selfReportedLevel: 4 }, { name: 'RAG', selfReportedLevel: 4 }],
      softwareEngineering: [{ name: 'REST APIs', selfReportedLevel: 4 }],
      dataStructuresAndAlgorithms: [{ name: 'Data Structures & Algorithms', selfReportedLevel: 1 }],
    },
    projects: [
      { title: 'RAG Assistant', problemSolved: 'Enterprise search', complexity: 'Advanced', technologies: ['Python', 'Large Language Models', 'RAG', 'REST APIs'], tested: true, deployed: true },
      { title: 'Agentic Workflow UI', problemSolved: 'Task automation', complexity: 'Intermediate', technologies: ['JavaScript', 'REST APIs', 'Large Language Models'], deployed: true },
    ],
    githubProfile: { username: 'appliedbuilder', url: 'https://github.com/appliedbuilder' },
    interests: ['Artificial Intelligence', 'Product Engineering'],
    careerGoal: 'Applied AI Engineer',
    experienceLevel: 'Fresher',
    weeklyLearningTime: 10,
  });

  const sweRole = CAREER_ROLES_SEED.find((r) => r.slug === 'software-engineer');
  const sweGap = computeSkillGapMatrix(dna, [], sweRole);
  const dsaRow = sweGap.matrix.find((m) => m.canonicalKey === 'data structures & algorithms');
  assert.ok(dsaRow.gap >= 2);
  assert.ok(['Critical', 'High'].includes(dsaRow.priorityTier));

  const report = computeCareerMappingReport(dna, []);
  const appliedMatch = report.allRankedRoles.find((r) => r.slug === 'applied-ai-engineer');
  assert.ok(appliedMatch.scores.evidenceStrength >= 60);
});

test('Scenario 6: Candidate with incomplete profile gets targeted follow-ups and honest unmeasured dashboard state', () => {
  const sparseDna = normalizeCareerDnaInput({
    education: { degree: 'B.Tech', department: 'ECE', college: 'ABC', graduationYear: 2027 },
    skills: ['Python', 'Machine Learning', 'SQL'],
    careerGoal: 'Data Scientist',
    experienceLevel: 'Student',
    weeklyLearningTime: 5,
  });

  assert.ok(sparseDna.dnaCompleteness.missingFields.length >= 4);
  assert.equal(sparseDna.dnaCompleteness.evidenceCoverageRatio, 0);

  const report = computeCareerMappingReport(sparseDna, []);
  const dsMatch = report.allRankedRoles.find((r) => r.slug === 'data-scientist');
  assert.ok(dsMatch.insufficientEvidenceCompetencies.length >= 2);
  assert.equal(dsMatch.confidenceLabel, 'Low');

  const analytics = computeDashboardAnalytics({ profile: sparseDna });
  assert.equal(analytics.resumeAlignment, null);
  assert.equal(analytics.learningProgress, null);
  assert.equal(analytics.recommendedNextAction.route, '/profile');
});
