import { z } from 'zod';
import LearningLesson from '../models/LearningLesson.js';
import LearningProgress from '../models/LearningProgress.js';
import LearningTopic from '../models/LearningTopic.js';
import {
  CURATED_LESSONS,
  LEARNING_SYLLABI,
  buildFallbackLesson,
} from '../data/learningCatalog.js';
import { CAREER_ROLES_SEED } from '../data/careerRoles.seed.js';
import { canonicalizeSkill } from './careerDna.service.js';
import { executeStructuredAI, sanitizeUntrustedText } from './ai.service.js';

export const LEARNING_LEVELS = ['Beginner', 'Intermediate', 'Advanced'];

export const toSkillSlug = (name = '') =>
  String(name)
    .trim()
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

export const resolveSkillNameFromSlug = (rawSlug = '', matrixRows = []) => {
  const normalizedSlug = toSkillSlug(rawSlug);
  const directRow = (matrixRows || []).find(
    (r) => toSkillSlug(r.skillName) === normalizedSlug || toSkillSlug(r.canonicalKey) === normalizedSlug
  );
  if (directRow) return directRow.skillName;

  for (const role of CAREER_ROLES_SEED) {
    for (const c of [...(role.coreCompetencies || []), ...(role.supportingCompetencies || [])]) {
      if (toSkillSlug(c.skillName) === normalizedSlug || toSkillSlug(c.canonicalKey) === normalizedSlug) {
        return c.skillName;
      }
    }
  }

  // Known friendly aliases
  const slugOverrides = {
    'python': 'Python',
    'sql': 'SQL',
    'javascript': 'JavaScript',
    'react': 'React',
    'rest-apis': 'REST APIs',
    'machine-learning': 'Machine Learning',
    'large-language-models': 'Large Language Models',
    'llms': 'Large Language Models',
    'data-structures-and-algorithms': 'Data Structures & Algorithms',
    'dsa': 'Data Structures & Algorithms',
  };
  if (slugOverrides[normalizedSlug]) return slugOverrides[normalizedSlug];

  // Title-case fallback for any arbitrary skill slug in URL
  return normalizedSlug
    .split('-')
    .filter(Boolean)
    .map((part) => (part === 'and' ? '&' : part.charAt(0).toUpperCase() + part.slice(1)))
    .join(' ');
};

export const recommendLearningLevel = (currentProficiency = 0) => {
  if (currentProficiency >= 4) return 'Advanced';
  if (currentProficiency >= 2) return 'Intermediate';
  return 'Beginner';
};

const syllabusSchema = z.object({
  topics: z.array(z.object({
    order: z.number().int().min(1),
    topicSlug: z.string().min(2),
    title: z.string().min(3),
    summary: z.string().min(10),
    subtopics: z.array(z.string()).min(2),
    recommendedForLevel: z.number().int().min(1).max(5),
    estimatedMinutes: z.number().int().min(5).max(90),
  })).min(4).max(15),
});

const lessonSchema = z.object({
  introduction: z.string().min(20),
  definition: z.string().min(15),
  detailedExplanation: z.string().min(60),
  whyItMatters: z.string().min(20),
  internalMechanics: z.string().min(15),
  syntax: z.string().min(5),
  codeExamples: z.array(z.object({
    title: z.string().min(3),
    language: z.string().min(1),
    code: z.string().min(10),
    output: z.string().default(''),
    explanation: z.string().min(10),
  })).min(2),
  walkthrough: z.array(z.string()).min(2),
  realWorldApplications: z.array(z.string()).min(2),
  commonMistakes: z.array(z.string()).min(2),
  bestPractices: z.array(z.string()).min(2),
  summary: z.string().min(20),
  keyTakeaways: z.array(z.string()).min(2),
  relatedConcepts: z.array(z.string()).min(1),
  importantNotes: z.array(z.string()).default([]),
  practicalExercise: z.object({
    title: z.string().min(3),
    instructions: z.string().min(10),
    starterHint: z.string().default(''),
    expectedOutcome: z.string().default(''),
  }),
  knowledgeCheck: z.object({
    mcqs: z.array(z.object({
      id: z.string().min(1),
      prompt: z.string().min(10),
      options: z.array(z.string()).min(2).max(5),
      correctIndex: z.number().int().min(0).max(4),
      explanation: z.string().min(5),
    })).min(1),
    conceptualPrompt: z.string().min(10),
    conceptualHint: z.string().default(''),
  }),
});

const buildFallbackSyllabus = (skillName) => [
  { order: 1, topicSlug: 'foundations-and-core-syntax', title: `${skillName} Foundations & Mental Models`, summary: `Understand core concepts, architecture, and idiomatic syntax for ${skillName}.`, subtopics: ['Core terminology', 'Setup & tooling', 'Basic workflows'], recommendedForLevel: 1, estimatedMinutes: 15 },
  { order: 2, topicSlug: 'core-patterns-and-data-flow', title: `Core Patterns & Data Flow in ${skillName}`, summary: `Apply standard data structures, control constructs, and modular interfaces in ${skillName}.`, subtopics: ['Data modeling', 'Modular functions/components', 'Input validation'], recommendedForLevel: 2, estimatedMinutes: 20 },
  { order: 3, topicSlug: 'error-handling-and-testing', title: `Error Handling, Edge Cases & Testing`, summary: `Guard failure boundaries and verify ${skillName} reliability with automated tests.`, subtopics: ['Boundary conditions', 'Exception handling', 'Unit & integration tests'], recommendedForLevel: 3, estimatedMinutes: 22 },
  { order: 4, topicSlug: 'performance-and-production-architecture', title: `Optimization & Production Best Practices`, summary: `Scale, monitor, and maintain ${skillName} implementations under production constraints.`, subtopics: ['Latency & memory trade-offs', 'Observability', 'Security hygiene'], recommendedForLevel: 4, estimatedMinutes: 25 },
];

export const getOrCreateSyllabus = async (skillName, targetLevel = 3, persistDb = true) => {
  const canonicalKey = canonicalizeSkill(skillName);
  let topics = [];

  if (persistDb) {
    try {
      topics = await LearningTopic.find({ canonicalKey }).sort({ order: 1 }).lean();
    } catch {
      topics = [];
    }
  }

  if (topics.length === 0) {
    if (LEARNING_SYLLABI[canonicalKey]?.length) {
      topics = LEARNING_SYLLABI[canonicalKey].map((t) => ({ ...t, canonicalKey, skillName, isAiGenerated: false }));
    } else {
      // Optionally ask Gemini to build a structured syllabus for custom skills
      const aiRes = await executeStructuredAI({
        prompt: `Create a logically ordered 6-to-10 topic learning syllabus for competency "${skillName}" targeting proficiency level L${targetLevel}/5 (L1 foundational -> L5 production). Return strictly JSON matching schema.`,
        systemInstruction: 'You are a principal curriculum designer creating structured technical syllabi.',
        type: 'learning-syllabus',
        promptVersion: 'v2.0',
        schema: syllabusSchema,
      });

      const rawList = aiRes.data?.topics?.length ? aiRes.data.topics : buildFallbackSyllabus(skillName);
      topics = rawList.map((t, idx) => ({
        order: t.order || idx + 1,
        topicSlug: toSkillSlug(t.topicSlug || t.title),
        title: t.title,
        summary: t.summary,
        subtopics: t.subtopics || [],
        recommendedForLevel: Math.min(5, Math.max(1, Number(t.recommendedForLevel) || idx + 1)),
        estimatedMinutes: t.estimatedMinutes || 18,
        canonicalKey,
        skillName,
        isAiGenerated: Boolean(aiRes.data?.topics?.length),
      }));
    }

    if (persistDb) {
      for (const topic of topics) {
        try {
          await LearningTopic.findOneAndUpdate(
            { canonicalKey, topicSlug: topic.topicSlug },
            { $set: topic },
            { upsert: true, new: true }
          );
        } catch {
          // Ignore write failures in stateless test mocks
        }
      }
    }
  }

  // Mark which topics directly match target proficiency
  return topics
    .sort((a, b) => a.order - b.order)
    .map((t) => ({
      ...t,
      priorityForTarget: (t.recommendedForLevel || 2) <= targetLevel ? 'Core for Target' : 'Stretch Mastery',
    }));
};

export const getOrGenerateLesson = async ({ skillName, topic, level = 'Beginner', persistDb = true }) => {
  const canonicalKey = canonicalizeSkill(skillName);
  const safeLevel = LEARNING_LEVELS.includes(level) ? level : 'Beginner';
  const topicSlug = topic.topicSlug;

  if (persistDb) {
    try {
      const cached = await LearningLesson.findOne({ canonicalKey, topicSlug, level: safeLevel }).lean();
      if (cached) return cached;
    } catch {
      // Continue cleanly without DB cache
    }
  }

  const curatedKey = `${canonicalKey}::${topicSlug}`;
  const curated = CURATED_LESSONS[curatedKey]?.[safeLevel];
  let lessonData = null;

  if (curated) {
    lessonData = { ...curated, source: 'curated' };
  } else {
    const aiRes = await executeStructuredAI({
      prompt: `Teach the topic "${topic.title}" for skill "${skillName}" at the **${safeLevel}** learning level.
Subtopics to cover: ${(topic.subtopics || []).join(', ')}.
Requirements:
- Teach thoroughly BEFORE asking any optional knowledge check questions.
- Include ALL 12 sections in valid JSON: introduction, definition, detailedExplanation, whyItMatters, internalMechanics, syntax, at least 2 runnable codeExamples with exact outputs, step-by-step walkthrough, realWorldApplications, commonMistakes, bestPractices, summary, keyTakeaways, relatedConcepts, practicalExercise, and an optional post-lesson knowledgeCheck (mcqs + conceptualPrompt).
- Make ${safeLevel} depth distinct: Beginner = foundational intuition; Intermediate = idiomatic patterns & failure handling; Advanced = internals, concurrency/memory/scaling trade-offs.`,
      systemInstruction: 'You are a principal engineer and technical educator creating accurate, code-first lessons.',
      type: 'learning-lesson',
      promptVersion: 'v2.0',
      schema: lessonSchema,
    });

    if (aiRes.data && typeof aiRes.data === 'object' && aiRes.data.introduction) {
      lessonData = { ...aiRes.data, source: 'gemini' };
    } else {
      lessonData = buildFallbackLesson({ skillName, topic, level: safeLevel });
    }
  }

  const fullDoc = {
    canonicalKey,
    skillName,
    topicSlug,
    topicTitle: topic.title,
    level: safeLevel,
    ...lessonData,
  };

  if (persistDb) {
    try {
      await LearningLesson.findOneAndUpdate(
        { canonicalKey, topicSlug, level: safeLevel },
        { $set: fullDoc },
        { upsert: true, new: true }
      );
    } catch {
      // Ignore cache failure if mocked
    }
  }

  return fullDoc;
};

/**
 * Evaluates optional post-lesson knowledge check for learner self-feedback ONLY.
 * Intentionally does NOT alter verified competency levels.
 */
export const evaluateOptionalKnowledgeCheck = ({ lesson, answers = [], conceptualResponse = '' }) => {
  const mcqs = lesson?.knowledgeCheck?.mcqs || [];
  const answerMap = new Map(answers.map((a) => [a.questionId, a.selectedOption]));
  let correctCount = 0;

  const mcqOutcomes = mcqs.map((q) => {
    const selectedOption = answerMap.has(q.id) ? answerMap.get(q.id) : null;
    const isCorrect = selectedOption === q.correctIndex;
    if (isCorrect) correctCount += 1;
    return {
      questionId: q.id,
      prompt: q.prompt,
      options: q.options,
      selectedOption,
      correctIndex: q.correctIndex,
      isCorrect,
      explanation: q.explanation,
    };
  });

  const scorePercent = mcqs.length > 0 ? Math.round((correctCount / mcqs.length) * 100) : 100;
  const trimmedConcept = String(conceptualResponse || '').trim();
  let conceptualFeedback = '';
  if (trimmedConcept) {
    const safeConcept = sanitizeUntrustedText(trimmedConcept, 2000);
    const words = trimmedConcept.split(/\s+/).filter(Boolean).length;
    const uniqueWords = new Set(trimmedConcept.toLowerCase().match(/[a-z0-9_]+/g) || []).size;
    const looksSubstantive = words >= 10 && uniqueWords / Math.max(1, words) >= 0.4;
    conceptualFeedback = looksSubstantive
      ? `Reflection recorded (${words} words). Key hint to compare against: ${lesson?.knowledgeCheck?.conceptualHint || lesson.summary}`
      : `Your reflection looks brief or repetitive (${words} words). Compare your note against: ${lesson?.knowledgeCheck?.conceptualHint || lesson.summary}`;
    void safeConcept;
  }

  return {
    correctCount,
    totalQuestions: mcqs.length,
    scorePercent,
    mcqOutcomes,
    conceptualFeedback,
    verifiedProficiencyChanged: false,
    note: 'Knowledge check is for self-assessment practice. Verified L0–L5 competency updates only when you pass a Quiz or Practical Coding Assessment.',
  };
};

export const buildLearningProgressSummary = (progressDoc, syllabus = []) => {
  const totalTopics = syllabus.length;
  const completedSlugs = new Set((progressDoc?.completedTopics || []).map((t) => t.topicSlug));
  const completedCount = syllabus.filter((t) => completedSlugs.has(t.topicSlug)).length;
  const completionPercent = totalTopics > 0 ? Math.round((completedCount / totalTopics) * 100) : 0;

  return {
    totalTopics,
    completedCount,
    completionPercent,
    totalTimeSpentSeconds: progressDoc?.totalTimeSpentSeconds || 0,
    completedTopicSlugs: Array.from(completedSlugs),
    visitedTopicSlugs: progressDoc?.visitedTopicSlugs || [],
    lastTopicSlug: progressDoc?.lastTopicSlug || '',
    lastLevel: progressDoc?.lastLevel || 'Beginner',
    knowledgeCheckAttempts: progressDoc?.knowledgeCheckAttempts || [],
    practicalExerciseAttempts: progressDoc?.practicalExerciseAttempts || [],
  };
};

export const upsertLearningProgress = async ({
  userId,
  canonicalKey,
  skillName,
  topicSlug,
  topicTitle = '',
  level = 'Beginner',
  timeSpentSeconds = 0,
  markCompleted = false,
  exerciseNotes = '',
}) => {
  let doc = await LearningProgress.findOne({ user: userId, canonicalKey });
  if (!doc) {
    doc = new LearningProgress({
      user: userId,
      canonicalKey,
      skillName,
      completedTopics: [],
      visitedTopicSlugs: [],
      knowledgeCheckAttempts: [],
      practicalExerciseAttempts: [],
    });
  }

  doc.lastTopicSlug = topicSlug;
  doc.lastLevel = LEARNING_LEVELS.includes(level) ? level : 'Beginner';
  doc.lastStudiedAt = new Date();
  if (timeSpentSeconds > 0) {
    doc.totalTimeSpentSeconds = (doc.totalTimeSpentSeconds || 0) + Math.min(3600, Number(timeSpentSeconds) || 0);
  }
  if (!doc.visitedTopicSlugs.includes(topicSlug)) {
    doc.visitedTopicSlugs.push(topicSlug);
  }
  if (markCompleted) {
    const existingIdx = doc.completedTopics.findIndex((t) => t.topicSlug === topicSlug);
    if (existingIdx >= 0) {
      doc.completedTopics[existingIdx].levelStudied = doc.lastLevel;
      doc.completedTopics[existingIdx].timeSpentSeconds += Math.min(3600, Number(timeSpentSeconds) || 0);
      doc.completedTopics[existingIdx].completedAt = new Date();
    } else {
      doc.completedTopics.push({
        topicSlug,
        topicTitle,
        levelStudied: doc.lastLevel,
        timeSpentSeconds: Math.min(3600, Number(timeSpentSeconds) || 0),
        completedAt: new Date(),
      });
    }
  }
  if (exerciseNotes && exerciseNotes.trim()) {
    doc.practicalExerciseAttempts.push({
      topicSlug,
      level: doc.lastLevel,
      submissionNotes: exerciseNotes.trim().slice(0, 4000),
      completed: true,
      recordedAt: new Date(),
    });
  }

  await doc.save();
  return doc;
};
