import test, { mock } from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import app from '../src/app.js';
import { env } from '../src/config/env.js';
import CareerProfile from '../src/models/CareerProfile.js';
import CareerRole from '../src/models/CareerRole.js';
import CompetencyRecord from '../src/models/CompetencyRecord.js';
import LearningLesson from '../src/models/LearningLesson.js';
import LearningProgress from '../src/models/LearningProgress.js';
import LearningTopic from '../src/models/LearningTopic.js';
import {
  buildLearningProgressSummary,
  evaluateOptionalKnowledgeCheck,
  getOrCreateSyllabus,
  getOrGenerateLesson,
  resolveSkillNameFromSlug,
  toSkillSlug,
} from '../src/services/learning.service.js';

const signToken = (id) => jwt.sign({ id }, env.jwtSecret, { expiresIn: '1h' });

test('toSkillSlug and resolveSkillNameFromSlug handle direct route reloads cleanly', () => {
  assert.equal(toSkillSlug('Python'), 'python');
  assert.equal(toSkillSlug('Data Structures & Algorithms'), 'data-structures-and-algorithms');
  assert.equal(toSkillSlug('REST APIs'), 'rest-apis');

  assert.equal(resolveSkillNameFromSlug('python'), 'Python');
  assert.equal(resolveSkillNameFromSlug('data-structures-and-algorithms'), 'Data Structures & Algorithms');
  assert.equal(resolveSkillNameFromSlug('machine-learning'), 'Machine Learning');
});

test('getOrCreateSyllabus returns ordered 13-topic Python syllabus adapted to target level', async () => {
  const syllabus = await getOrCreateSyllabus('Python', 4, false);
  assert.equal(syllabus.length, 13);
  assert.equal(syllabus[0].title, 'Python Fundamentals');
  assert.ok(syllabus.some((t) => t.title === 'Object-Oriented Programming'));
  assert.ok(syllabus.some((t) => t.title === 'Exception Handling'));
  assert.ok(syllabus.some((t) => t.title === 'File Handling'));
  assert.ok(syllabus.some((t) => t.title === 'Iterators and Generators'));
  assert.equal(syllabus[12].title, 'Advanced Python');
});

test('getOrGenerateLesson provides all 12 educational sections with distinct Beginner/Intermediate/Advanced depth', async () => {
  const syllabus = await getOrCreateSyllabus('Python', 4, false);
  const fnTopic = syllabus.find((t) => t.topicSlug === 'functions');

  const beginnerLesson = await getOrGenerateLesson({ skillName: 'Python', topic: fnTopic, level: 'Beginner', persistDb: false });
  const advancedLesson = await getOrGenerateLesson({ skillName: 'Python', topic: fnTopic, level: 'Advanced', persistDb: false });

  assert.notEqual(beginnerLesson.detailedExplanation, advancedLesson.detailedExplanation);
  for (const lesson of [beginnerLesson, advancedLesson]) {
    assert.ok(lesson.introduction.length > 20);
    assert.ok(lesson.definition.length > 15);
    assert.ok(lesson.detailedExplanation.length > 50);
    assert.ok(lesson.whyItMatters.length > 15);
    assert.ok(lesson.internalMechanics.length > 15);
    assert.ok(lesson.syntax.length > 5);
    assert.ok(lesson.codeExamples.length >= 1);
    assert.ok(lesson.walkthrough.length >= 2);
    assert.ok(lesson.realWorldApplications.length >= 1);
    assert.ok(lesson.commonMistakes.length >= 1);
    assert.ok(lesson.bestPractices.length >= 1);
    assert.ok(lesson.summary.length > 15);
    assert.ok(lesson.practicalExercise?.instructions);
    assert.ok(lesson.knowledgeCheck?.mcqs?.length >= 1);
  }
});

test('evaluateOptionalKnowledgeCheck scores MCQs honestly without altering verified proficiency', async () => {
  const syllabus = await getOrCreateSyllabus('Python', 3, false);
  const fnTopic = syllabus.find((t) => t.topicSlug === 'functions');
  const lesson = await getOrGenerateLesson({ skillName: 'Python', topic: fnTopic, level: 'Beginner', persistDb: false });

  const mcq = lesson.knowledgeCheck.mcqs[0];
  const res = evaluateOptionalKnowledgeCheck({
    lesson,
    answers: [{ questionId: mcq.id, selectedOption: mcq.correctIndex }],
    conceptualResponse: 'Pure functions take explicit parameters and return outputs without hidden global side effects so tests remain deterministic.',
  });

  assert.ok(res.scorePercent >= 50);
  assert.equal(res.verifiedProficiencyChanged, false);
  assert.ok(res.conceptualFeedback.includes('17 words') || res.conceptualFeedback.includes('recorded'));
});

test('Learning API endpoints persist user syllabus progress & knowledge checks without altering verified level', async () => {
  mock.restoreAll();
  const userId = '65f1a2b3c4d5e6f7a8b9c099';
  const token = signToken(userId);

  const persistedProgress = {
    user: userId,
    canonicalKey: 'python',
    skillName: 'Python',
    lastTopicSlug: '',
    lastLevel: 'Beginner',
    totalTimeSpentSeconds: 0,
    completedTopics: [],
    visitedTopicSlugs: [],
    knowledgeCheckAttempts: [],
    practicalExerciseAttempts: [],
    toObject() { return this; },
    async save() { return this; },
  };

  let verifiedCompetencyMutated = false;

  mock.method(CareerRole, 'countDocuments', async () => 1);
  mock.method(CareerRole, 'bulkWrite', async () => ({}));
  mock.method(CareerRole, 'find', () => ({
    sort: () => ({
      lean: async () => [{ slug: 'ai-engineer', title: 'AI Engineer', coreCompetencies: [{ skillName: 'Python', canonicalKey: 'python', targetLevel: 4 }], supportingCompetencies: [] }],
    }),
  }));
  mock.method(CareerProfile, 'findOne', () => ({
    lean: async () => ({
      user: userId,
      careerGoal: 'AI Engineer',
      technicalCapabilities: {
        programmingLanguages: [{ name: 'Python', canonicalKey: 'python', selfReportedLevel: 2, verifiedLevel: null }],
      },
    }),
  }));
  mock.method(CompetencyRecord, 'find', () => ({
    lean: async () => [{ user: userId, canonicalKey: 'python', selfReportedLevel: 2, verifiedLevel: null, effectiveLevel: 2 }],
  }));
  mock.method(CompetencyRecord, 'findOneAndUpdate', async () => {
    verifiedCompetencyMutated = true;
    return {};
  });
  mock.method(LearningTopic, 'find', () => ({ sort: () => ({ lean: async () => [] }) }));
  mock.method(LearningTopic, 'findOneAndUpdate', async (f, u) => u.$set);
  mock.method(LearningLesson, 'findOne', () => ({ lean: async () => null }));
  mock.method(LearningLesson, 'findOneAndUpdate', async (f, u) => u.$set);
  mock.method(LearningProgress, 'findOne', (q) => {
    const chain = {
      lean: async () => (String(q.user) === userId ? persistedProgress : null),
      ...persistedProgress,
    };
    return chain;
  });
  mock.method(LearningProgress, 'findOneAndUpdate', async (f, update) => {
    if (update.$push?.knowledgeCheckAttempts) {
      persistedProgress.knowledgeCheckAttempts.push(update.$push.knowledgeCheckAttempts);
    }
    return persistedProgress;
  });

  let server;
  let baseUrl;
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      baseUrl = `http://127.0.0.1:${server.address().port}`;
      resolve();
    });
  });

  try {
    // 1. Fetch syllabus directly via URL skillId slug
    const sylRes = await fetch(`${baseUrl}/api/competencies/learn/python/syllabus?roleSlug=ai-engineer`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const sylBody = await sylRes.json();
    assert.equal(sylRes.status, 200);
    assert.equal(sylBody.skillName, 'Python');
    assert.equal(sylBody.syllabus.length, 13);

    // 2. Fetch topic lesson -> verifies answer key is stripped
    const lessonRes = await fetch(`${baseUrl}/api/competencies/learn/python/topics/functions?level=Intermediate`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const lessonBody = await lessonRes.json();
    assert.equal(lessonRes.status, 200);
    assert.equal(lessonBody.level, 'Intermediate');
    assert.equal(lessonBody.lesson.knowledgeCheck.mcqs[0].correctIndex, undefined);
    assert.ok(persistedProgress.visitedTopicSlugs.includes('functions'));

    // 3. Mark topic completed & save time spent -> verified level MUST remain unchanged
    const progRes = await fetch(`${baseUrl}/api/competencies/learn/python/topics/functions/progress`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ level: 'Intermediate', timeSpentSeconds: 180, markCompleted: true, exerciseNotes: 'Built retry wrapper' }),
    });
    const progBody = await progRes.json();
    assert.equal(progRes.status, 200);
    assert.equal(progBody.verifiedProficiencyChanged, false);
    assert.equal(progBody.progress.completedCount, 1);
    assert.equal(progBody.progress.totalTimeSpentSeconds, 180);

    // 4. Submit optional knowledge check -> returns immediate feedback without inflating verified proficiency
    const kcRes = await fetch(`${baseUrl}/api/competencies/learn/python/topics/functions/knowledge-check`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        level: 'Intermediate',
        answers: [{ questionId: lessonBody.lesson.knowledgeCheck.mcqs[0].id, selectedOption: 1 }],
        conceptualResponse: 'Closures bind variables by reference; default args fix late binding.',
      }),
    });
    const kcBody = await kcRes.json();
    assert.equal(kcRes.status, 200);
    assert.equal(kcBody.evaluation.scorePercent, 100);
    assert.equal(kcBody.evaluation.verifiedProficiencyChanged, false);
    assert.equal(verifiedCompetencyMutated, false);

    // Verify summary reflects completed topics
    const summary = buildLearningProgressSummary(persistedProgress, sylBody.syllabus);
    assert.equal(summary.completedCount, 1);
    assert.equal(summary.knowledgeCheckAttempts.length, 1);
  } finally {
    await new Promise((resolve) => server.close(resolve));
    mock.restoreAll();
  }
});
