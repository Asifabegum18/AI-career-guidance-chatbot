import test, { mock } from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import app from '../src/app.js';
import { env } from '../src/config/env.js';
import Assessment from '../src/models/Assessment.js';
import AssessmentAttempt from '../src/models/AssessmentAttempt.js';
import AssessmentQuestion from '../src/models/AssessmentQuestion.js';
import AssessmentResult from '../src/models/AssessmentResult.js';
import CareerProfile from '../src/models/CareerProfile.js';
import CompetencyEvidence from '../src/models/CompetencyEvidence.js';
import CompetencyRecord from '../src/models/CompetencyRecord.js';
import ProgressSnapshot from '../src/models/ProgressSnapshot.js';
import SkillAssessment from '../src/models/SkillAssessment.js';
import {
  computeCompetencyLevelUpdate,
  gradeCodingAttempt,
  gradeConceptualAttempt,
  gradeQuizAttempt,
  recommendDifficulty,
  runIsolatedJsTestCases,
  runSampleTestsForQuestion,
  sanitizeQuestionForClient,
  selectAssessmentQuestions,
} from '../src/services/assessmentEngine.service.js';

const signToken = (id) => jwt.sign({ id }, env.jwtSecret, { expiresIn: '1h' });

test('selectAssessmentQuestions & sanitizeQuestionForClient strip answer keys and hidden tests', () => {
  const rawQuiz = selectAssessmentQuestions('Python', 'quiz', 'Beginner');
  assert.ok(rawQuiz.length >= 4);
  assert.equal(rawQuiz[0].difficulty, 'Beginner');

  const sanitized = sanitizeQuestionForClient(rawQuiz[0], 'quiz');
  assert.equal(sanitized.correctIndex, undefined);
  assert.equal(sanitized.correctIndices, undefined);

  const rawCode = selectAssessmentQuestions('JavaScript', 'coding', 'Intermediate')[0];
  const sanitizedCode = sanitizeQuestionForClient(rawCode, 'coding');
  assert.equal(sanitizedCode.testCases, undefined);
  assert.equal(sanitizedCode.hasHiddenTests, true);
  assert.ok(sanitizedCode.sampleTests.every((st) => st.name && st.inputPreview));
});

test('gradeQuizAttempt scores single-choice and multi-select with documented weighted breakdown', () => {
  const qs = selectAssessmentQuestions('Python', 'quiz', 'Intermediate');
  const answers = qs.map((q) => ({
    questionId: q.id,
    selectedOption: q.correctIndices?.[0] ?? 0,
    selectedOptions: q.correctIndices || [0],
  }));

  const full = gradeQuizAttempt(qs, answers);
  assert.equal(full.scorePercent, 100);
  assert.equal(full.passed, true);
  assert.equal(full.scoringBreakdown.components.length, 3);
  assert.ok(full.scoringBreakdown.formula.includes('0.70'));

  // Partial credit check on multi-select when extra wrong option chosen, and 0 on entirely wrong option
  const multiQ = qs.find((q) => q.id === 'py-q4') || qs.find((q) => q.questionFormat === 'multi_select');
  assert.ok(multiQ);
  const wrongMulti = gradeQuizAttempt([multiQ], [{
    questionId: multiQ.id,
    selectedOptions: [1, 3], // neither of [0, 2]
  }]);
  assert.equal(wrongMulti.scorePercent, 0);
});

test('gradeConceptualAttempt rejects repetitive length padding and rewards genuine engineering depth', async () => {
  const [pyConcept] = selectAssessmentQuestions('Python', 'conceptual', 'Intermediate');

  const verbosePadding = await gradeConceptualAttempt({
    skillName: 'Python',
    question: pyConcept,
    responseText: Array(60).fill('python is great and fast and easy to use in code').join(' '),
    difficulty: 'Intermediate',
  });
  assert.ok(verbosePadding.scorePercent < 35, `Expected padding score < 35, got ${verbosePadding.scorePercent}`);
  assert.equal(verbosePadding.passed, false);

  const strongAnswer = await gradeConceptualAttempt({
    skillName: 'Python',
    question: pyConcept,
    responseText: 'Virtual environments provide package isolation with pinned versions in lockfiles so dependencies match across machines. For example, asyncio handles high-concurrency I/O tasks in one event loop, whereas multiprocessing spawns separate processes to bypass the GIL for CPU-bound pipelines.',
    difficulty: 'Intermediate',
  });
  assert.ok(strongAnswer.scorePercent >= 75, `Expected strong conceptual >= 75, got ${strongAnswer.scorePercent}`);
  assert.equal(strongAnswer.passed, true);
  assert.equal(strongAnswer.scoringBreakdown.components.length, 4);
});

test('Node VM execution sandbox isolates runtime globals and executes public & hidden boundary cases', () => {
  const [jsQ] = selectAssessmentQuestions('JavaScript', 'coding', 'Intermediate');

  // Attempt to access Node process/require inside submitted code must fail safely in sandbox
  const malicious = runIsolatedJsTestCases(
    'function groupBy() { return process.env; }',
    jsQ.testCases
  );
  assert.equal(malicious.passedCount, 0);
  assert.ok(malicious.error.includes('process is not defined'));

  const passingCode = `function groupBy(items, key) {
    const out = {};
    for (const item of items) {
      const k = item[key];
      if (!out[k]) out[k] = [];
      out[k].push(item);
    }
    return out;
  }`;

  const sampleOnly = runSampleTestsForQuestion(jsQ, passingCode, 'javascript');
  assert.equal(sampleOnly.executionVerified, true);
  assert.equal(sampleOnly.passedCount, sampleOnly.totalCount);

  const fullCoding = gradeCodingAttempt({ question: jsQ, codeText: passingCode, selectedLanguage: 'javascript' });
  assert.equal(fullCoding.scorePercent, 100);
  assert.equal(fullCoding.evaluationMeta.executionVerified, true);
  assert.equal(fullCoding.outcomes[0].testResults.length, jsQ.testCases.length);

  // Non-VM language NEVER claims tests passed
  const [pyCodeQ] = selectAssessmentQuestions('Python', 'coding', 'Intermediate');
  const pythonStatic = gradeCodingAttempt({
    question: pyCodeQ,
    codeText: 'from collections import Counter\ndef top_k_frequent(nums, k):\n    return [n for n, _ in Counter(nums).most_common(k)]',
    selectedLanguage: 'python',
  });
  assert.equal(pythonStatic.evaluationMeta.executionVerified, false);
  assert.ok(pythonStatic.scorePercent <= 85);
});

test('L0-L5 threshold engine enforces evidence caps, multi-modal L5 requirement, and difficulty adaptation', () => {
  assert.equal(recommendDifficulty({ targetLevel: 4, priorResults: [] }), 'Advanced');
  assert.equal(recommendDifficulty({ targetLevel: 2, priorResults: [{ scorePercent: 90, difficulty: 'Beginner' }] }), 'Intermediate');

  // Beginner quiz 100% capped at L2
  const beginnerQuiz = computeCompetencyLevelUpdate({
    previousVerifiedLevel: null,
    assessmentType: 'quiz',
    difficulty: 'Beginner',
    scorePercent: 100,
    executionVerified: false,
  });
  assert.equal(beginnerQuiz.awardedLevel, 2);
  assert.equal(beginnerQuiz.newVerifiedLevel, 2);

  // Single Advanced VM Coding >= 85% unlocks L4, NOT L5 without second modality
  const singleCoding = computeCompetencyLevelUpdate({
    previousVerifiedLevel: 2,
    existingEvidenceSources: [],
    assessmentType: 'coding',
    difficulty: 'Advanced',
    scorePercent: 95,
    executionVerified: true,
  });
  assert.equal(singleCoding.newVerifiedLevel, 4);

  // Adding Advanced Conceptual >= 85% as second modality unlocks L5!
  const multiModalL5 = computeCompetencyLevelUpdate({
    previousVerifiedLevel: 4,
    existingEvidenceSources: [{ sourceType: 'coding_assessment', awardedLevel: 4 }],
    assessmentType: 'conceptual',
    difficulty: 'Advanced',
    scorePercent: 90,
    executionVerified: false,
  });
  assert.equal(multiModalL5.newVerifiedLevel, 5);
});

test('Persistent Assessment API endpoints enforce ownership, validation, exit/resume, and competency updates', async () => {
  mock.restoreAll();
  const userA = '65f1a2b3c4d5e6f7a8b9c001';
  const userB = '65f1a2b3c4d5e6f7a8b9c002';
  const tokenA = signToken(userA);
  const tokenB = signToken(userB);
  const attemptId = '65f1a2b3c4d5e6f7a8b9d010';
  const resultId = '65f1a2b3c4d5e6f7a8b9e020';

  const storedAttempt = {
    _id: attemptId,
    user: userA,
    skillName: 'JavaScript',
    canonicalKey: 'javascript',
    assessmentType: 'coding',
    difficulty: 'Intermediate',
    selectedLanguage: 'javascript',
    status: 'in_progress',
    currentQuestionIndex: 0,
    elapsedSeconds: 45,
    questionsSnapshot: [sanitizeQuestionForClient(selectAssessmentQuestions('JavaScript', 'coding', 'Intermediate')[0], 'coding')],
    draftResponses: [{ questionId: 'js-code1', responseText: '' }],
    save: async () => storedAttempt,
  };

  mock.method(Assessment, 'findOneAndUpdate', async (f, u) => ({ _id: '65f1a2b3c4d5e6f7a8b9a001', ...u.$set }));
  mock.method(AssessmentQuestion, 'findOneAndUpdate', async (f, u) => ({ _id: '65f1a2b3c4d5e6f7a8b9b001', ...u.$set }));
  mock.method(AssessmentResult, 'find', () => ({ sort: () => ({ limit: () => ({ lean: async () => [] }) }) }));
  mock.method(CompetencyRecord, 'findOne', () => {
    const chain = {
      lean: async () => ({ verifiedLevel: null, selfReportedLevel: 4, evidenceSources: [] }),
      verifiedLevel: null,
      selfReportedLevel: 4,
      evidenceSources: [],
    };
    return chain;
  });
  mock.method(AssessmentAttempt, 'create', async (doc) => ({ _id: attemptId, ...doc }));
  mock.method(AssessmentAttempt, 'findOne', async (query) => {
    if (String(query.user) !== userA) return null;
    return storedAttempt;
  });
  mock.method(CareerProfile, 'findOne', async () => ({
    user: userA,
    careerGoal: 'Full Stack Developer',
    skills: ['JavaScript'],
    technicalCapabilities: {
      programmingLanguages: [{ name: 'JavaScript', canonicalKey: 'javascript', selfReportedLevel: 4, verifiedLevel: null, evidenceStatus: 'self_reported_only', confidence: 'low' }],
    },
    education: { degree: 'B.Tech', department: 'CS', college: 'ABC', graduationYear: 2026 },
    dnaCompleteness: { overallScore: 60, evidenceCoverageRatio: 20 },
    toObject() { return this; },
    save: async () => {},
  }));
  mock.method(AssessmentResult, 'create', async (doc) => ({ _id: resultId, ...doc }));
  mock.method(AssessmentResult, 'findOne', (query) => ({
    lean: async () => (String(query.user) === userA && String(query._id) === resultId ? { _id: resultId, user: userA, scorePercent: 100 } : null),
  }));
  mock.method(SkillAssessment, 'create', async (doc) => ({ _id: 'sa1', ...doc }));
  mock.method(CompetencyEvidence, 'create', async (doc) => ({ _id: 'ce1', ...doc }));
  mock.method(CompetencyRecord, 'findOneAndUpdate', async (f, u) => ({
    ...u.$set,
    selfReportedLevel: 4, // Preserved!
  }));
  mock.method(ProgressSnapshot, 'create', async (doc) => doc);

  // Start ephemeral HTTP server
  let server;
  let baseUrl;
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });

  try {
    // 1. Start persistent assessment
    const startRes = await fetch(`${baseUrl}/api/competencies/assessments/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
      body: JSON.stringify({ skillName: 'JavaScript', assessmentType: 'coding', difficulty: 'Intermediate' }),
    });
    const startBody = await startRes.json();
    assert.equal(startRes.status, 201);
    assert.equal(startBody.attempt._id, attemptId);

    // 2. Ownership isolation: User B cannot access or pause User A's attempt
    const crossAccess = await fetch(`${baseUrl}/api/competencies/assessments/attempts/${attemptId}`, {
      headers: { Authorization: `Bearer ${tokenB}` },
    });
    assert.equal(crossAccess.status, 404);

    // 3. Invalid ObjectId rejected with 400
    const invalidIdRes = await fetch(`${baseUrl}/api/competencies/assessments/attempts/bad-id`, {
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    assert.equal(invalidIdRes.status, 400);

    // 4. Pause & save progress
    const pauseRes = await fetch(`${baseUrl}/api/competencies/assessments/attempts/${attemptId}/progress`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
      body: JSON.stringify({ status: 'paused', elapsedSeconds: 90, draftResponses: [{ questionId: 'js-code1', responseText: 'function groupBy() {}' }] }),
    });
    assert.equal(pauseRes.status, 200);
    assert.equal(storedAttempt.status, 'paused');

    // 5. Submit attempt -> verifies selfReportedLevel is NOT overwritten
    const submitRes = await fetch(`${baseUrl}/api/competencies/assessments/attempts/${attemptId}/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
      body: JSON.stringify({
        selectedLanguage: 'javascript',
        elapsedSeconds: 120,
        answers: [{
          questionId: 'js-code1',
          responseText: `function groupBy(items, key) {
            const out = {};
            for (const x of items) {
              const k = x[key];
              if (!out[k]) out[k] = [];
              out[k].push(x);
            }
            return out;
          }`,
        }],
      }),
    });
    const submitBody = await submitRes.json();
    assert.equal(submitRes.status, 201);
    assert.equal(submitBody.result.scorePercent, 100);
    assert.equal(submitBody.record.selfReportedLevel, 4);
    assert.equal(submitBody.record.verifiedLevel, 4);

    // 6. Double submission rejected
    const doubleSubmit = await fetch(`${baseUrl}/api/competencies/assessments/attempts/${attemptId}/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
      body: JSON.stringify({ answers: [{ questionId: 'js-code1', responseText: 'function groupBy() {}' }] }),
    });
    const doubleBody = await doubleSubmit.json();
    assert.equal(doubleSubmit.status, 400);
    assert.equal(doubleBody.code, 'ALREADY_SUBMITTED');
  } finally {
    await new Promise((resolve) => server.close(resolve));
    mock.restoreAll();
  }
});

test('GET /api/competencies/assessments/results/:resultId retrieves Python Coding & Conceptual reports with ownership & prior comparison', async () => {
  mock.restoreAll();
  const userA = '65f1a2b3c4d5e6f7a8b9c001';
  const userB = '65f1a2b3c4d5e6f7a8b9c002';
  const tokenA = signToken(userA);
  const tokenB = signToken(userB);

  const conceptId = '65f1a2b3c4d5e6f7a8b9f101';
  const codingId = '65f1a2b3c4d5e6f7a8b9f102';
  const legacyId = '65f1a2b3c4d5e6f7a8b9f103';

  const pyConceptResult = {
    _id: conceptId,
    user: userA,
    skillName: 'Python',
    canonicalKey: 'python',
    assessmentType: 'conceptual',
    difficulty: 'Advanced',
    scorePercent: 72,
    passed: true,
    awardedLevel: 3,
    newVerifiedLevel: 3,
    createdAt: new Date('2026-12-10T10:00:00Z'),
  };
  const pyCodingResult = {
    _id: codingId,
    user: userA,
    skillName: 'Python',
    canonicalKey: 'python',
    assessmentType: 'coding',
    difficulty: 'Advanced',
    scorePercent: 90,
    passed: true,
    awardedLevel: 4,
    newVerifiedLevel: 4,
    createdAt: new Date('2026-12-14T10:00:00Z'),
  };

  mock.method(AssessmentResult, 'findOne', (q) => ({
    lean: async () => {
      if (String(q.user) !== userA) return null;
      if (String(q._id) === conceptId) return pyConceptResult;
      if (String(q._id) === codingId) return pyCodingResult;
      return null;
    },
  }));

  mock.method(AssessmentResult, 'find', (q) => ({
    sort: () => ({
      limit: () => ({
        lean: async () => (String(q.user) === userA && q._id?.$ne === codingId ? [pyConceptResult] : []),
      }),
    }),
  }));

  mock.method(SkillAssessment, 'findOne', (q) => ({
    lean: async () => (String(q.user) === userA && String(q._id) === legacyId
      ? { _id: legacyId, user: userA, skillName: 'SQL', canonicalKey: 'sql', assessmentType: 'quiz', scorePercent: 80, awardedLevel: 3, questions: [], completedAt: new Date('2026-12-01T00:00:00Z') }
      : null),
  }));

  let server;
  let baseUrl;
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      baseUrl = `http://127.0.0.1:${server.address().port}`;
      resolve();
    });
  });

  try {
    // 1. Python Coding - Advanced includes previous Python Conceptual comparison (+18% delta)
    const codingRes = await fetch(`${baseUrl}/api/competencies/assessments/results/${codingId}`, {
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    const codingBody = await codingRes.json();
    assert.equal(codingRes.status, 200);
    assert.equal(codingBody.result.assessmentType, 'coding');
    assert.equal(codingBody.result.scorePercent, 90);
    assert.equal(codingBody.previousComparison.previousScorePercent, 72);
    assert.equal(codingBody.previousComparison.scoreDelta, 18);

    // 2. Python Conceptual - Advanced loads cleanly
    const conceptRes = await fetch(`${baseUrl}/api/competencies/assessments/results/${conceptId}`, {
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    const conceptBody = await conceptRes.json();
    assert.equal(conceptRes.status, 200);
    assert.equal(conceptBody.result.assessmentType, 'conceptual');

    // 3. Legacy SkillAssessment ID falls back gracefully without 404
    const legacyRes = await fetch(`${baseUrl}/api/competencies/assessments/results/${legacyId}`, {
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    assert.equal(legacyRes.status, 200);
    const legacyBody = await legacyRes.json();
    assert.equal(legacyBody.result.skillName, 'SQL');

    // 4. Cross-user access blocked with 404
    const unauthorizedRes = await fetch(`${baseUrl}/api/competencies/assessments/results/${codingId}`, {
      headers: { Authorization: `Bearer ${tokenB}` },
    });
    assert.equal(unauthorizedRes.status, 404);

    // 5. Invalid ObjectId returns 400
    const badIdRes = await fetch(`${baseUrl}/api/competencies/assessments/results/not-a-valid-id`, {
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    assert.equal(badIdRes.status, 400);
  } finally {
    await new Promise((resolve) => server.close(resolve));
    mock.restoreAll();
  }
});
