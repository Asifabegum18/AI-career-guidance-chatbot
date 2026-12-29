import { CAREER_ROLES_SEED } from '../data/careerRoles.seed.js';
import { canonicalizeSkill } from './careerDna.service.js';
import { computeSkillGapMatrix } from './competency.service.js';

const SKILL_CURRICULUM_CATALOG = {
  python: {
    objectives: ['Master Python data structures, functions, modules, and virtual environments', 'Write clean, testable scripts with error handling and typing'],
    resources: [
      { title: 'Official Python 3 Tutorial & Standard Library Docs', type: 'documentation', focus: 'Core syntax, itertools, pathlib, typing' },
      { title: 'PyTest Getting Started Guide', type: 'documentation', focus: 'Automated unit tests & fixtures' },
    ],
    exercises: ['Solve 15 data-manipulation exercises using comprehensions and collections', 'Write pytest unit tests covering edge cases for a CLI utility'],
    project: 'Build a typed CLI dataset validator with automated pytest suite',
    criteria: ['Passes unit tests with >=80% coverage', 'Demonstrates clean exception handling and modular functions'],
  },
  sql: {
    objectives: ['Write multi-table JOINs, CTEs, aggregations, and window functions', 'Design normalized relational schemas and inspect query plans'],
    resources: [
      { title: 'PostgreSQL Official SQL & Window Functions Reference', type: 'documentation', focus: 'JOINs, CTEs, OVER/PARTITION BY, indexing' },
      { title: 'SQLBolt / Mode SQL Interactive Practice', type: 'practice', focus: 'Analytical queries and grouping' },
    ],
    exercises: ['Write 12 analytical SQL queries using RANK, LAG/LEAD, and CTEs', 'Add composite indexes and compare EXPLAIN outputs'],
    project: 'Design a normalized e-commerce/SaaS analytics schema and 10 KPI queries',
    criteria: ['Queries avoid N+1 or accidental Cartesian joins', 'Can pass Level 3 SQL quiz and query-writing task'],
  },
  javascript: {
    objectives: ['Understand closures, async/await, promises, and immutable state patterns', 'Write modular ES6+ utilities with automated tests'],
    resources: [
      { title: 'MDN JavaScript Guide & Async Programming Docs', type: 'documentation', focus: 'Event loop, promises, array methods' },
    ],
    exercises: ['Implement 10 array/object transformation helpers with Node test runner', 'Build an async fetch client with timeout and retry logic'],
    project: 'Create a tested async API client utility with schema checks',
    criteria: ['Zero unhandled promise rejections', 'Passes isolated JS coding assessment'],
  },
  'data structures & algorithms': {
    objectives: ['Analyze time/space complexity (Big-O) for arrays, hash maps, trees, and graphs', 'Implement BFS, DFS, binary search, and sliding-window patterns'],
    resources: [
      { title: 'Visualgo & NeetCode Core Patterns Roadmap', type: 'practice', focus: 'Two pointers, hash maps, trees, BFS/DFS' },
    ],
    exercises: ['Solve 20 core pattern problems (5 hash/array, 5 two-pointer, 5 trees/BFS, 5 DP/heap)', 'Document complexity analysis for every solution'],
    project: 'Implement a mini in-memory search/index engine using tries or inverted hash maps',
    criteria: ['Explains time/space trade-offs clearly', 'Passes O(n) / O(log n) coding problem'],
  },
  'rest apis': {
    objectives: ['Design resource-oriented REST endpoints with validation, auth, and consistent errors', 'Implement pagination, rate limiting, and integration tests'],
    resources: [
      { title: 'RESTful API Design & HTTP Semantics (MDN + Express/FastAPI Docs)', type: 'documentation', focus: 'Status codes, idempotency, OpenAPI validation' },
    ],
    exercises: ['Build CRUD + auth endpoints with Zod/Pydantic validation', 'Write integration tests verifying 400, 401, 403, and 404 contracts'],
    project: 'Build a validated, rate-limited REST service with OpenAPI documentation',
    criteria: ['All inputs schema-validated', 'Auth ownership checks verified by tests'],
  },
  'machine learning': {
    objectives: ['Understand supervised learning, train/val/test splits, leakage prevention, and evaluation metrics', 'Build reproducible scikit-learn pipelines and compare baselines'],
    resources: [
      { title: 'Scikit-learn User Guide: Pipelines & Cross-Validation', type: 'documentation', focus: 'Leak-free preprocessing, metrics, regularization' },
    ],
    exercises: ['Train and compare 3 baselines on an imbalanced tabular dataset using PR-AUC', 'Perform error analysis on false positives/negatives'],
    project: 'Leak-free end-to-end tabular prediction pipeline with evaluation report',
    criteria: ['Zero preprocessing leakage across CV folds', 'Documents baseline vs tuned metrics'],
  },
  'large language models': {
    objectives: ['Implement structured JSON prompting, schema validation, and retrieval-augmented generation (RAG)', 'Build offline eval suites measuring groundedness, latency, and failure modes'],
    resources: [
      { title: 'Google Gemini API Docs: Structured Outputs & System Instructions', type: 'documentation', focus: 'JSON schemas, safety, token budgeting' },
    ],
    exercises: ['Build an evaluation harness with 15 adversarial + edge-case prompts', 'Implement prompt-injection delimiters and Zod output validation'],
    project: 'Grounded Q&A assistant with citation verification and automated eval script',
    criteria: ['Outputs validated against strict schema with graceful fallback', 'Eval report tracks accuracy & latency'],
  },
  react: {
    objectives: ['Build accessible, responsive component architectures with clean state and effect lifecycle management', 'Handle loading, empty, and error UI states consistently'],
    resources: [
      { title: 'Official React Docs (react.dev)', type: 'documentation', focus: 'State hooks, effects cleanup, composition' },
    ],
    exercises: ['Build a multi-step validated form with accessible keyboard navigation', 'Implement debounced search with AbortController cleanup'],
    project: 'Interactive analytics dashboard consuming validated REST endpoints',
    criteria: ['No stale effect race conditions', 'Accessible labels and responsive layout'],
  },
  docker: {
    objectives: ['Write multi-stage Dockerfiles and Docker Compose stacks for local/prod parity', 'Configure healthchecks, non-root users, and environment variables'],
    resources: [
      { title: 'Docker Official Multi-Stage Build & Compose Docs', type: 'documentation', focus: 'Image size optimization, networking, volumes' },
    ],
    exercises: ['Containerize a Node/Python API + PostgreSQL stack with Compose', 'Reduce image size using multi-stage builds'],
    project: 'Containerized full-stack service with CI build & healthcheck',
    criteria: ['Container starts cleanly from fresh build with zero hardcoded secrets'],
  },
};

const buildCurriculumForCompetency = (row) => {
  const catalog = SKILL_CURRICULUM_CATALOG[row.canonicalKey];
  if (catalog) return catalog;
  return {
    objectives: [
      `Build practical Level ${row.targetLevel} proficiency in ${row.skillName}`,
      `Apply ${row.skillName} inside an end-to-end tested deliverable`,
    ],
    resources: [
      { title: `${row.skillName} Official Documentation & Reference`, type: 'documentation', focus: 'Core architecture, APIs, and best practices' },
    ],
    exercises: [
      `Complete 5–8 scoped hands-on exercises targeting ${row.skillName} fundamentals and edge cases`,
    ],
    project: `Implement a documented mini-project demonstrating ${row.skillName} in context`,
    criteria: [
      `Pass ${row.skillName} practical quiz or conceptual evaluation at Level ${Math.min(3, row.targetLevel)}+`,
    ],
  };
};

/**
 * Topologically orders gap competencies so prerequisites ALWAYS precede dependent skills.
 */
export const orderCompetenciesByPrerequisites = (gapRows) => {
  const byKey = new Map(gapRows.map((r) => [r.canonicalKey, r]));
  const visited = new Set();
  const visiting = new Set();
  const ordered = [];

  const visit = (row) => {
    if (visited.has(row.canonicalKey) || visiting.has(row.canonicalKey)) return;
    visiting.add(row.canonicalKey);

    for (const prereqKey of row.prerequisites || []) {
      const prereqRow = byKey.get(prereqKey);
      if (prereqRow && prereqRow.gap > 0) {
        visit(prereqRow);
      }
    }

    visiting.delete(row.canonicalKey);
    visited.add(row.canonicalKey);
    ordered.push(row);
  };

  // Start with highest priorityScore rows, letting DFS pull prerequisites ahead
  const sorted = [...gapRows].sort((a, b) => b.priorityScore - a.priorityScore);
  for (const row of sorted) {
    visit(row);
  }
  return ordered;
};

const groupIntoPhases = (orderedGaps, weeklyHours) => {
  if (orderedGaps.length === 0) return [];

  // Group into cohesive phases of 1-2 competencies per phase (max ~40-50h per phase)
  const phases = [];
  let bucket = [];
  let bucketHours = 0;

  for (const row of orderedGaps) {
    const hrs = Math.max(12, row.estimatedHours || 20);
    if (bucket.length >= 2 || (bucket.length >= 1 && bucketHours + hrs > 45)) {
      phases.push(bucket);
      bucket = [];
      bucketHours = 0;
    }
    bucket.push({ ...row, hrs });
    bucketHours += hrs;
  }
  if (bucket.length > 0) phases.push(bucket);

  const safeWeekly = Math.max(1, Number(weeklyHours) || 5);
  return phases.map((items, index) => {
    const phaseNumber = index + 1;
    const totalHrs = items.reduce((s, i) => s + i.hrs, 0);
    const weeks = Math.max(1, Math.ceil(totalHrs / safeWeekly));
    const names = items.map((i) => i.skillName);

    const curricula = items.map((i) => buildCurriculumForCompetency(i));
    const learningObjectives = curricula.flatMap((c) => c.objectives);
    const recommendedResources = curricula.flatMap((c) => c.resources);
    const practicalExercises = curricula.flatMap((c) => c.exercises);
    const assessmentCriteria = curricula.flatMap((c) => c.criteria);

    return {
      phaseNumber,
      topic: `Phase ${phaseNumber}: ${names.join(' & ')}`,
      requiredCompetencies: items.map((i) => ({
        skillName: i.skillName,
        canonicalKey: i.canonicalKey,
        currentLevel: i.currentLevel,
        targetLevel: i.targetLevel,
      })),
      prerequisitesSatisfied: true,
      learningObjectives,
      recommendedResources,
      practicalExercises,
      recommendedPractice: practicalExercises.join(' | '),
      project: curricula[curricula.length - 1].project,
      assessmentCriteria,
      estimatedHours: totalHrs,
      loggedHours: 0,
      estimatedTime: `${totalHrs}h (~${weeks} week${weeks > 1 ? 's' : ''} at ${safeWeekly}h/wk)`,
      completionRequirements: [
        ...assessmentCriteria,
        'Submit project link or practical evidence of mastery',
      ],
      completed: false,
    };
  });
};

/**
 * Generates a prerequisite-aware, competency-driven adaptive roadmap for a target role.
 */
export const buildAdaptiveRoadmap = ({
  dna,
  competencyRecords = [],
  targetCareer,
  availableHours,
  duration = '3 Months',
  jdFrequencies = {},
}) => {
  const roles = CAREER_ROLES_SEED;
  const targetRole =
    roles.find((r) => r.title.toLowerCase() === String(targetCareer).toLowerCase() || r.slug === canonicalizeSkill(targetCareer)) ||
    roles[0];

  const gapReport = computeSkillGapMatrix(dna, competencyRecords, targetRole, jdFrequencies);
  const gapRows = gapReport.matrix.filter((r) => r.gap > 0);
  const orderedGaps = orderCompetenciesByPrerequisites(gapRows);

  let milestones = groupIntoPhases(orderedGaps, availableHours || dna?.weeklyLearningTime || 5);

  if (milestones.length === 0) {
    milestones = [
      {
        phaseNumber: 1,
        topic: `Phase 1: ${targetRole.title} Portfolio Hardening & Interview Readiness`,
        requiredCompetencies: targetRole.coreCompetencies.slice(0, 3).map((c) => ({
          skillName: c.skillName,
          canonicalKey: c.canonicalKey,
          currentLevel: c.targetLevel,
          targetLevel: c.targetLevel,
        })),
        prerequisitesSatisfied: true,
        learningObjectives: ['Consolidate production-quality portfolio evidence and interview problem solving'],
        recommendedResources: [{ title: `${targetRole.title} System Design & Evaluation Patterns`, type: 'reading', focus: 'Trade-offs and observability' }],
        practicalExercises: ['Complete 2 timed mock interviews and verify automated test suites on portfolio repos'],
        recommendedPractice: 'Complete 2 timed mock interviews and audit portfolio READMEs',
        project: `Flagship ${targetRole.title} Capstone with CI, evaluation metrics, and live deployment`,
        assessmentCriteria: ['All core competencies verified at target level', 'Flagship project evaluated >= 75/100'],
        estimatedHours: 30,
        loggedHours: 0,
        estimatedTime: `30h (~${Math.ceil(30 / Math.max(1, availableHours || 5))} weeks)`,
        completionRequirements: ['Submit capstone evidence and pass mock interview'],
        completed: false,
      },
    ];
  }

  const totalEstimatedHours = milestones.reduce((sum, m) => sum + (m.estimatedHours || 0), 0);

  return {
    targetCareer: targetRole.title,
    roleSlug: targetRole.slug,
    currentSkillLevel: dna?.experienceLevel || 'Student',
    availableHours: Number(availableHours || dna?.weeklyLearningTime || 5),
    duration,
    totalEstimatedHours,
    totalLoggedHours: 0,
    milestones,
  };
};

/**
 * Adapts an existing roadmap: preserves completed milestones and regenerates remaining
 * uncompleted phases around the user's latest competency levels and remaining gaps.
 */
export const adaptExistingRoadmap = ({
  existingRoadmap,
  dna,
  competencyRecords = [],
  jdFrequencies = {},
}) => {
  const plainRoadmap = typeof existingRoadmap.toObject === 'function' ? existingRoadmap.toObject() : existingRoadmap;
  const completedMilestones = (plainRoadmap.milestones || []).filter((m) => m.completed);
  const coveredKeys = new Set(
    completedMilestones.flatMap((m) => (m.requiredCompetencies || []).map((c) => c.canonicalKey))
  );

  const fresh = buildAdaptiveRoadmap({
    dna,
    competencyRecords,
    targetCareer: existingRoadmap.targetCareer,
    availableHours: existingRoadmap.availableHours,
    duration: existingRoadmap.duration,
    jdFrequencies,
  });

  // Filter out future phases whose competencies are all already completed in preserved milestones
  // and re-number subsequent phases cleanly.
  const remainingMilestones = fresh.milestones
    .filter((m) => (m.requiredCompetencies || []).some((c) => !coveredKeys.has(c.canonicalKey)))
    .map((m, idx) => {
      const phaseNumber = completedMilestones.length + idx + 1;
      const cleanTitle = m.topic.replace(/^Phase \d+:\s*/i, '');
      return {
        ...m,
        phaseNumber,
        topic: `Phase ${phaseNumber}: ${cleanTitle}`,
      };
    });

  const combined = [...completedMilestones, ...remainingMilestones];
  const totalEstimatedHours = combined.reduce((sum, m) => sum + (m.estimatedHours || 0), 0);
  const totalLoggedHours = combined.reduce((sum, m) => sum + (m.loggedHours || 0), 0);

  return {
    milestones: combined,
    totalEstimatedHours,
    totalLoggedHours,
    adaptationCount: (existingRoadmap.adaptationCount || 0) + 1,
    lastAdaptedAt: new Date(),
  };
};
