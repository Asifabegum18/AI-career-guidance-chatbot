import test from 'node:test';
import assert from 'node:assert/strict';
import { CAREER_ROLES_SEED } from '../src/data/careerRoles.seed.js';
import { normalizeCareerDnaInput } from '../src/services/careerDna.service.js';
import {
  computeSkillGapMatrix,
  evaluateAssessmentSubmission,
  evaluateSubmittedEvidence,
  prepareAssessmentForClient,
} from '../src/services/competency.service.js';

test('computeSkillGapMatrix orders prerequisites before dependent skills and incorporates JD frequency', () => {
  const dna = normalizeCareerDnaInput({
    education: { degree: 'B.Tech', department: 'CS', college: 'ABC', graduationYear: 2026 },
    skills: [],
    careerGoal: 'AI Engineer',
    experienceLevel: 'Student',
    weeklyLearningTime: 10,
  });

  const aiRole = CAREER_ROLES_SEED.find((r) => r.slug === 'ai-engineer');
  const result = computeSkillGapMatrix(dna, [], aiRole, { sql: 0.9 });

  const pyRow = result.matrix.find((r) => r.canonicalKey === 'python');
  const mlRow = result.matrix.find((r) => r.canonicalKey === 'machine learning');

  assert.ok(pyRow.priorityScore > mlRow.priorityScore);
  assert.ok(mlRow.unmetPrerequisites.includes('python'));
  assert.equal(result.learnFirst[0].canonicalKey, 'python');
  assert.ok(result.learnFirst.some((item) => item.canonicalKey === 'sql' && item.reason.includes('90%')));
});

test('prepareAssessmentForClient omits answer keys and expected test outputs', () => {
  const quiz = prepareAssessmentForClient('Python', 'quiz');
  assert.ok(quiz.questions.length >= 2);
  for (const q of quiz.questions) {
    assert.equal(q.correctIndex, undefined);
  }

  const coding = prepareAssessmentForClient('JavaScript', 'coding');
  assert.equal(coding.questions[0].testCases, undefined);
});

test('evaluateAssessmentSubmission grades quiz, conceptual, and sandboxed JS coding accurately', () => {
  // Quiz
  const quizPass = evaluateAssessmentSubmission('Python', 'quiz', [
    { questionId: 'py-q1', selectedOption: 1 },
    { questionId: 'py-q2', selectedOption: 1 },
    { questionId: 'py-q3', selectedOption: 0 },
  ]);
  assert.equal(quizPass.scorePercent, 100);
  assert.equal(quizPass.awardedLevel, 3);
  assert.equal(quizPass.passed, true);

  // Conceptual
  const conceptPass = evaluateAssessmentSubmission('Python', 'conceptual', [
    {
      questionId: 'py-c1',
      responseText:
        'Virtual environments provide strict dependency isolation by locking exact package versions per project. For I/O bound workloads like HTTP APIs, asyncio handles concurrency efficiently, whereas CPU-bound tasks bypass the Python GIL using multiprocessing across cores.',
    },
  ]);
  assert.ok(conceptPass.scorePercent >= 75);
  assert.ok(conceptPass.awardedLevel >= 4);

  // Sandboxed JS coding - passing
  const jsPass = evaluateAssessmentSubmission('JavaScript', 'coding', [
    {
      questionId: 'js-code1',
      responseText: `function groupBy(items, key) {
        const out = {};
        for (const item of items) {
          const k = item[key];
          if (!out[k]) out[k] = [];
          out[k].push(item);
        }
        return out;
      }`,
    },
  ]);
  assert.equal(jsPass.scorePercent, 100);
  assert.equal(jsPass.awardedLevel, 4);

  // Sandboxed JS coding - failing non-empty & boundary cases (passes only empty array case)
  const jsFail = evaluateAssessmentSubmission('JavaScript', 'coding', [
    { questionId: 'js-code1', responseText: 'function groupBy() { return {}; }' },
  ]);
  assert.ok(jsFail.scorePercent > 0 && jsFail.scorePercent < 60);
  assert.equal(jsFail.passed, false);
});

test('evaluateSubmittedEvidence does not award verification from title keywords alone', () => {
  const shallow = evaluateSubmittedEvidence({
    title: 'PyTorch Machine Learning Deep Learning Masterpiece',
    description: 'Built an AI app.',
    url: '',
    hasTests: false,
    hasDeployment: false,
    hasMeasurableOutcome: false,
  });
  assert.ok(shallow.overallScore < 65);
  assert.equal(shallow.verificationStatus, 'unverified');

  const thorough = evaluateSubmittedEvidence({
    title: 'Document Retrieval Service',
    description: 'Implemented hybrid BM25 + dense vector retrieval with FastAPI, Pydantic schema checks, and automated pytest regression benchmarks.',
    url: 'https://github.com/example/doc-retrieval',
    hasTests: true,
    hasDeployment: true,
    hasMeasurableOutcome: true,
  });
  assert.ok(thorough.overallScore >= 85);
  assert.equal(thorough.verificationStatus, 'evaluated');
});
