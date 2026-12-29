import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeCareerDnaInput } from '../src/services/careerDna.service.js';
import { computeDashboardAnalytics } from '../src/services/analytics.service.js';

test('computeDashboardAnalytics returns onboarding prompt when no Career DNA profile exists', () => {
  const result = computeDashboardAnalytics({ profile: null });
  assert.equal(result.hasProfile, false);
  assert.equal(result.readinessIndex.score, 0);
  assert.equal(result.recommendedNextAction.route, '/onboarding');
});

test('computeDashboardAnalytics keeps unmeasured assets at 0 without hardcoded fallback scores', () => {
  const dna = normalizeCareerDnaInput({
    education: { degree: 'B.Tech', department: 'CS', college: 'ABC', graduationYear: 2026 },
    skills: ['Python'],
    careerGoal: 'AI Engineer',
    experienceLevel: 'Student',
    weeklyLearningTime: 10,
  });

  const result = computeDashboardAnalytics({
    profile: dna,
    competencyRecords: [],
    roadmaps: [],
    assessments: [],
    evidenceRecords: [],
    resumes: [],
    jobReports: [],
    snapshots: [],
    conversations: [],
    interviews: [],
  });

  assert.equal(result.hasProfile, true);
  assert.equal(result.resumeAlignment, null);
  assert.equal(result.learningProgress, null);
  const resumeComp = result.readinessIndex.components.find((c) => c.key === 'resumeAlignment');
  const interviewComp = result.readinessIndex.components.find((c) => c.key === 'interviewPerformance');
  assert.equal(resumeComp.score, 0);
  assert.equal(resumeComp.measured, false);
  assert.equal(interviewComp.score, 0);
  assert.equal(interviewComp.measured, false);
  assert.ok(result.criticalSkillGaps.length >= 1);
});

test('computeDashboardAnalytics aggregates real roadmap, project, resume, interview, and snapshot data', () => {
  const dna = normalizeCareerDnaInput({
    education: { degree: 'B.Tech', department: 'Computer Science', college: 'State Univ', graduationYear: 2025 },
    technicalCapabilities: {
      programmingLanguages: [{ name: 'Python', selfReportedLevel: 4 }],
      databases: [{ name: 'SQL', selfReportedLevel: 3 }],
    },
    projects: [
      { title: 'RAG Pipeline', problemSolved: 'Doc search', complexity: 'Advanced', technologies: ['Python', 'SQL'], tested: true },
      { title: 'API Gateway', problemSolved: 'Rate limiter', complexity: 'Intermediate', technologies: ['Python'], tested: true },
    ],
    githubProfile: { username: 'dev', url: 'https://github.com/dev' },
    interests: ['Artificial Intelligence', 'Backend Systems'],
    careerGoal: 'AI Engineer',
    experienceLevel: 'Fresher',
    weeklyLearningTime: 12,
  });

  const result = computeDashboardAnalytics({
    profile: dna,
    competencyRecords: [
      { canonicalKey: 'python', skillName: 'Python', verifiedLevel: 4, effectiveLevel: 4, confidence: 'high' },
      { canonicalKey: 'sql', skillName: 'SQL', verifiedLevel: 3, effectiveLevel: 3, confidence: 'high' },
    ],
    roadmaps: [{
      _id: 'rm1',
      targetCareer: 'AI Engineer',
      totalLoggedHours: 24,
      totalEstimatedHours: 60,
      milestones: [
        { topic: 'Phase 1: Python', completed: true },
        { topic: 'Phase 2: Machine Learning', completed: false },
      ],
    }],
    assessments: [{ _id: 'a1', skillName: 'Python', assessmentType: 'quiz', scorePercent: 100, awardedLevel: 3, completedAt: new Date() }],
    evidenceRecords: [{ _id: 'e1', evidenceType: 'project', evaluation: { overallScore: 88 } }],
    resumes: [{ fileName: 'cv.pdf', score: 82, targetRoleTitle: 'AI Engineer', recommendations: { missingKeywords: ['Docker'] }, unsupportedClaims: [] }],
    jobReports: [{ jobTitle: 'Junior AI Engineer', company: 'Acme', overallCompatibilityScore: 76, mustHaveCoveragePercent: 75, freshnessLabel: 'User-Supplied JD' }],
    snapshots: [
      { createdAt: new Date('2026-12-02'), readinessIndex: 64, trigger: 'manual' },
      { createdAt: new Date('2026-12-01'), readinessIndex: 45, trigger: 'dna_update' },
    ],
    interviews: [{ status: 'completed', type: 'Technical', finalReport: { overallScore: 8.2 } }],
  });

  assert.ok(result.readinessIndex.score >= 35 && result.readinessIndex.score < 65);
  assert.equal(result.readinessIndex.components.every((c) => c.measured), true);
  assert.equal(result.learningProgress.completionPercent, 50);
  assert.equal(result.projectCompletion.averageEvaluationScore, 88);
  assert.equal(result.resumeAlignment.score, 82);
  assert.equal(result.jobCompatibility.overallScore, 76);
  // Progress history returned chronologically (oldest first for chart)
  assert.equal(result.progressHistory[0].readinessIndex, 45);
  assert.equal(result.progressHistory[1].readinessIndex, 64);
});
