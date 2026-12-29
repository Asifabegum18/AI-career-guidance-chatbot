import vm from 'node:vm';
import { isDeepStrictEqual } from 'node:util';
import { z } from 'zod';
import {
  ASSESSMENT_BANK,
  buildFallbackAssessment,
} from '../data/assessmentBank.js';
import { canonicalizeSkill } from './careerDna.service.js';
import { executeStructuredAI, sanitizeUntrustedText } from './ai.service.js';

export const DIFFICULTIES = ['Beginner', 'Intermediate', 'Advanced'];

export const conceptualEvalSchema = z.object({
  technicalAccuracy: z.number().min(0).max(25),
  completeness: z.number().min(0).max(25),
  depth: z.number().min(0).max(25),
  practicalUnderstanding: z.number().min(0).max(25),
  misconceptions: z.array(z.string()).default([]),
  strengths: z.array(z.string()).min(1),
  improvements: z.array(z.string()).min(1),
  feedback: z.string().min(10),
});

/**
 * Recommends difficulty based on target role proficiency and previous assessment history.
 */
export const recommendDifficulty = ({ targetLevel = 3, priorResults = [], requestedDifficulty = null }) => {
  if (requestedDifficulty && DIFFICULTIES.includes(requestedDifficulty)) {
    return requestedDifficulty;
  }
  const latest = priorResults[0];
  if (latest) {
    if (latest.scorePercent >= 85 && latest.difficulty === 'Intermediate') return 'Advanced';
    if (latest.scorePercent >= 80 && latest.difficulty === 'Beginner') return 'Intermediate';
    if (latest.scorePercent < 45 && latest.difficulty === 'Advanced') return 'Intermediate';
    if (latest.scorePercent < 45 && latest.difficulty === 'Intermediate') return 'Beginner';
    return latest.difficulty || 'Intermediate';
  }
  if (targetLevel <= 2) return 'Beginner';
  if (targetLevel >= 4) return 'Advanced';
  return 'Intermediate';
};

/**
 * Selects skill-specific questions aligned with difficulty while filtering out answer keys & hidden tests.
 */
export const selectAssessmentQuestions = (skillName, assessmentType, difficulty = 'Intermediate') => {
  const key = canonicalizeSkill(skillName);
  const bankEntry = ASSESSMENT_BANK[key];
  const pool = bankEntry?.[assessmentType]?.length
    ? bankEntry[assessmentType]
    : buildFallbackAssessment(skillName, assessmentType, difficulty);

  // Order requested difficulty questions first so difficulty changes the leading set without starving smaller banks
  const matching = pool.filter((q) => !q.difficulty || q.difficulty === difficulty);
  const others = pool.filter((q) => q.difficulty && q.difficulty !== difficulty);
  const ordered = matching.length > 0 ? [...matching, ...others] : pool;

  // For quiz show up to 5 rich questions; for concept/coding show 1-2 focused prompts
  return assessmentType === 'quiz' ? ordered.slice(0, 5) : ordered.slice(0, 1);
};

export const sanitizeQuestionForClient = (q, assessmentType) => ({
  id: q.id || q.questionKey,
  questionFormat: q.questionFormat || (assessmentType === 'quiz' ? 'mcq' : assessmentType),
  kind: assessmentType,
  difficulty: q.difficulty || 'Intermediate',
  level: q.level || q.levelWeight || 3,
  concepts: q.concepts || [],
  prompt: q.prompt,
  options: q.options || undefined,
  allowMultiple: q.questionFormat === 'multi_select',
  language: q.language || undefined,
  supportedLanguages: q.supportedLanguages || (q.language ? [q.language] : undefined),
  starterCode: q.starterCode || undefined,
  starterCodeByLanguage: q.starterCodeByLanguage || undefined,
  constraints: q.constraints || undefined,
  examples: q.examples || undefined,
  expectedComplexity: q.expectedComplexity || undefined,
  sampleTests: Array.isArray(q.testCases)
    ? q.testCases
        .filter((tc) => tc.isPublic !== false)
        .map((tc) => ({
          name: tc.name || 'Sample Case',
          inputPreview: JSON.stringify(tc.input),
          expectedPreview: JSON.stringify(tc.expected),
        }))
    : undefined,
  hasHiddenTests: Array.isArray(q.testCases) && q.testCases.some((tc) => tc.isPublic === false),
});

/**
 * Isolated Node VM execution sandbox for JavaScript submissions.
 * Executes strictly inside vm.createContext with zero Node built-ins, fs, require, or process access.
 */
export const runIsolatedJsTestCases = (codeText, testCases = []) => {
  const cleaned = String(codeText || '').trim();
  if (cleaned.length < 10) {
    return {
      executed: true,
      passedCount: 0,
      boundaryPassed: 0,
      boundaryTotal: testCases.filter((t) => t.isBoundary).length,
      total: testCases.length,
      testResults: testCases.map((tc, i) => ({
        name: tc.name || `Test ${i + 1}`,
        passed: false,
        isBoundary: Boolean(tc.isBoundary),
        inputPreview: JSON.stringify(tc.input),
        expectedPreview: JSON.stringify(tc.expected),
        actualPreview: '',
        error: 'Submitted code is empty or too short.',
      })),
      error: 'Submitted code is empty or too short.',
    };
  }

  const fnMatch = cleaned.match(/function\s+([a-zA-Z_$][\w$]*)\s*\(/)
    || cleaned.match(/(?:const|let|var)\s+([a-zA-Z_$][\w$]*)\s*=\s*(?:async\s*)?\([^)]*\)\s*=>/);
  if (!fnMatch) {
    return {
      executed: true,
      passedCount: 0,
      boundaryPassed: 0,
      boundaryTotal: testCases.filter((t) => t.isBoundary).length,
      total: testCases.length,
      testResults: testCases.map((tc, i) => ({
        name: tc.name || `Test ${i + 1}`,
        passed: false,
        isBoundary: Boolean(tc.isBoundary),
        inputPreview: JSON.stringify(tc.input),
        expectedPreview: JSON.stringify(tc.expected),
        actualPreview: '',
        error: 'No named function declaration found.',
      })),
      error: 'No named function declaration found.',
    };
  }

  const fnName = fnMatch[1];
  const testResults = [];
  let passedCount = 0;
  let boundaryPassed = 0;
  const boundaryTotal = testCases.filter((t) => t.isBoundary).length;
  const failures = [];

  for (let i = 0; i < testCases.length; i += 1) {
    const tc = testCases[i];
    const name = tc.name || `Test ${i + 1}`;
    const isBoundary = Boolean(tc.isBoundary);
    try {
      const safeContext = vm.createContext({
        __args: JSON.parse(JSON.stringify(tc.input)),
        __result: undefined,
      });
      const script = new vm.Script(`"use strict";\n${cleaned}\n;__result = ${fnName}(...__args);`);
      script.runInContext(safeContext, { timeout: 500 });

      const normalizedResult = safeContext.__result === undefined
        ? undefined
        : JSON.parse(JSON.stringify(safeContext.__result));
      const passed = isDeepStrictEqual(normalizedResult, tc.expected);

      if (passed) {
        passedCount += 1;
        if (isBoundary) boundaryPassed += 1;
      } else {
        failures.push(`${name}: output mismatch`);
      }

      testResults.push({
        name,
        passed,
        isBoundary,
        inputPreview: tc.isPublic === false ? '[Hidden boundary input]' : JSON.stringify(tc.input),
        expectedPreview: tc.isPublic === false ? '[Hidden expected]' : JSON.stringify(tc.expected),
        actualPreview: normalizedResult === undefined ? 'undefined' : JSON.stringify(normalizedResult),
        error: passed ? '' : 'Output did not match expected result',
      });
    } catch (err) {
      failures.push(`${name}: ${err.message}`);
      testResults.push({
        name,
        passed: false,
        isBoundary,
        inputPreview: tc.isPublic === false ? '[Hidden boundary input]' : JSON.stringify(tc.input),
        expectedPreview: tc.isPublic === false ? '[Hidden expected]' : JSON.stringify(tc.expected),
        actualPreview: '',
        error: err.message,
      });
    }
  }

  return {
    executed: true,
    passedCount,
    boundaryPassed,
    boundaryTotal,
    total: testCases.length,
    testResults,
    error: failures.length > 0 ? failures.join('; ') : null,
  };
};

/**
 * Runs visible sample test cases inside Node VM without exposing hidden test expectations.
 */
export const runSampleTestsForQuestion = (question, codeText, selectedLanguage = 'javascript') => {
  if (selectedLanguage !== 'javascript') {
    return {
      executionSupported: false,
      executionVerified: false,
      language: selectedLanguage,
      message: `Live isolated VM execution runs JavaScript only. Submit in ${selectedLanguage} for static structural & rubric inspection, or switch to JavaScript to run live test cases.`,
      results: [],
    };
  }

  const publicCases = (question.testCases || []).filter((tc) => tc.isPublic !== false);
  if (publicCases.length === 0) {
    return {
      executionSupported: false,
      executionVerified: false,
      language: selectedLanguage,
      message: 'No runnable VM test cases attached to this prompt; final submit will evaluate structural patterns and rubric.',
      results: [],
    };
  }

  const res = runIsolatedJsTestCases(codeText, publicCases);
  return {
    executionSupported: true,
    executionVerified: true,
    language: selectedLanguage,
    passedCount: res.passedCount,
    totalCount: res.total,
    results: res.testResults,
    message: res.passedCount === res.total
      ? `All ${res.total} sample test cases passed in isolated VM.`
      : `${res.passedCount}/${res.total} sample test cases passed in isolated VM.`,
  };
};

/**
 * Quiz scoring engine: Correctness (70%) + Difficulty-weighted accuracy (20%) + Concept coverage (10%).
 */
export const gradeQuizAttempt = (rawQuestions, answers = []) => {
  const answerMap = new Map(answers.map((a) => [a.questionId, a]));
  const outcomes = [];
  let correctWeightEarned = 0;
  let totalQuestions = rawQuestions.length;
  let weightedEarned = 0;
  let weightedTotal = 0;
  const conceptSet = new Set();
  const coveredConcepts = new Set();

  for (const q of rawQuestions) {
    const userAns = answerMap.get(q.id) || {};
    const expectedIndices = Array.isArray(q.correctIndices) && q.correctIndices.length > 0
      ? [...q.correctIndices].sort((a, b) => a - b)
      : [q.correctIndex ?? 0];
    const isMulti = q.questionFormat === 'multi_select' || expectedIndices.length > 1;
    const weight = Number(q.level || q.levelWeight || 3);
    weightedTotal += weight;

    for (const c of q.concepts || []) conceptSet.add(c);

    let selectedIndices = [];
    if (isMulti && Array.isArray(userAns.selectedOptions) && userAns.selectedOptions.length > 0) {
      selectedIndices = Array.from(new Set(userAns.selectedOptions.map(Number))).sort((a, b) => a - b);
    } else if (userAns.selectedOption !== null && userAns.selectedOption !== undefined) {
      selectedIndices = [Number(userAns.selectedOption)];
    }

    let questionScore = 0;
    if (isMulti) {
      const expectedSet = new Set(expectedIndices);
      const truePos = selectedIndices.filter((idx) => expectedSet.has(idx)).length;
      const falsePos = selectedIndices.filter((idx) => !expectedSet.has(idx)).length;
      questionScore = Math.max(0, Number(((truePos - falsePos) / expectedIndices.length).toFixed(2)));
    } else {
      questionScore = selectedIndices.length === 1 && selectedIndices[0] === expectedIndices[0] ? 1 : 0;
    }

    const isExact = questionScore === 1;
    if (questionScore >= 0.75) {
      for (const c of q.concepts || []) coveredConcepts.add(c);
    }

    correctWeightEarned += questionScore;
    weightedEarned += questionScore * weight;

    outcomes.push({
      questionId: q.id,
      questionFormat: q.questionFormat || 'mcq',
      prompt: q.prompt,
      concepts: q.concepts || [],
      options: q.options || [],
      selectedOption: selectedIndices.length > 0 ? selectedIndices[0] : null,
      selectedOptions: selectedIndices,
      correctIndices: expectedIndices,
      isCorrect: isExact,
      score: Number((questionScore * 10).toFixed(1)),
      maxScore: 10,
      explanation: q.explanation || '',
    });
  }

  const rawCorrectPct = totalQuestions > 0 ? (correctWeightEarned / totalQuestions) * 100 : 0;
  const difficultyPct = weightedTotal > 0 ? (weightedEarned / weightedTotal) * 100 : rawCorrectPct;
  const conceptPct = conceptSet.size > 0 ? (coveredConcepts.size / conceptSet.size) * 100 : rawCorrectPct;

  const scorePercent = Math.round(
    rawCorrectPct * 0.7 + difficultyPct * 0.2 + conceptPct * 0.1
  );

  const missedConcepts = Array.from(conceptSet).filter((c) => !coveredConcepts.has(c));
  const strengths = Array.from(coveredConcepts).map((c) => `Demonstrated accuracy on ${c}.`);
  const weaknesses = missedConcepts.map((c) => `Review and practice ${c}.`);

  return {
    scorePercent,
    passed: scorePercent >= 60,
    outcomes,
    strengths: strengths.length > 0 ? strengths : ['Attempted structured competency check.'],
    weaknesses,
    misconceptions: [],
    scoringBreakdown: {
      formula: 'Score = 0.70*Correctness + 0.20*DifficultyWeightedAccuracy + 0.10*ConceptBreadth',
      components: [
        { label: 'Answer Correctness', weightPercent: 70, scorePercent: Math.round(rawCorrectPct), contribution: Number((rawCorrectPct * 0.7).toFixed(1)), detail: `${correctWeightEarned.toFixed(1)}/${totalQuestions} question credit` },
        { label: 'Difficulty-Weighted Accuracy', weightPercent: 20, scorePercent: Math.round(difficultyPct), contribution: Number((difficultyPct * 0.2).toFixed(1)), detail: `Weighted by question complexity (L1–L5)` },
        { label: 'Concept Coverage', weightPercent: 10, scorePercent: Math.round(conceptPct), contribution: Number((conceptPct * 0.1).toFixed(1)), detail: `${coveredConcepts.size}/${conceptSet.size || 1} core concepts mastered` },
      ],
      note: 'Quizzes alone verify foundational-to-intermediate knowledge (max L3) unless corroborated by coding or conceptual proof.',
    },
    evaluationMeta: {
      source: 'deterministic',
      model: 'quiz-rubric-engine',
      executionVerified: false,
    },
    feedback: scorePercent >= 75
      ? 'Strong accuracy across tested concepts. Proceed to Conceptual or Practical Coding assessment to verify higher proficiency.'
      : 'Review the missed explanations below before retrying or moving to practical exercises.',
  };
};

/**
 * Anti-gaming deterministic fallback rubric for conceptual answers when Gemini is unavailable.
 * Deliberately rejects length-padding without technical accuracy/mechanism coverage.
 */
const deterministicConceptualGrade = (question, responseText) => {
  const text = String(responseText || '').trim();
  const lower = text.toLowerCase();
  const rawTokens = lower.match(/[a-z0-9_+#.-]+/g) || [];
  const wordCount = rawTokens.length;
  const uniqueTokens = new Set(rawTokens);
  const lexicalDiversity = wordCount > 0 ? uniqueTokens.size / wordCount : 0;

  // Anti-padding check: repeating words or huge filler without concepts cannot inflate scores
  const paddingDetected = wordCount > 35 && lexicalDiversity < 0.35;

  const reqConcepts = question.requiredConcepts || [];
  const matchedConcepts = reqConcepts.filter((c) => lower.includes(c.toLowerCase()));
  const missedConcepts = reqConcepts.filter((c) => !lower.includes(c.toLowerCase()));
  const conceptRatio = reqConcepts.length > 0 ? matchedConcepts.length / reqConcepts.length : 0;

  const antiMatches = (question.antiPatterns || []).filter((pat) => lower.includes(pat.toLowerCase()));
  const hasMechanismTerms = /\b(because|therefore|trade-?off|latency|memory|o\(1\)|o\(log|o\(n|index|isolation|validation|schema|test|edge|bottleneck|monitor|cleanup|failure)\b/i.test(text);
  const hasConcreteExample = /\b(for example|e\.g\.|scenario|when|if\s+the|suppose|pipeline|endpoint|function|query)\b/i.test(text);

  // Accuracy (0-25): driven by core concept alignment minus detected misconceptions
  let technicalAccuracy = Math.round(conceptRatio * 23 + (wordCount >= 12 && matchedConcepts.length > 0 ? 2 : 0));
  technicalAccuracy = Math.max(0, technicalAccuracy - antiMatches.length * 8);

  // Completeness (0-25): proportion of required concepts addressed (never raw length alone!)
  const completeness = Math.round(conceptRatio * 25);

  // Depth (0-25): engineering reasoning + causal trade-offs (requires >=1 matched concept to prevent meaningless keyword stuffing)
  let depth = matchedConcepts.length > 0 ? Math.round(conceptRatio * 13 + (hasMechanismTerms ? 12 : 3)) : 2;
  if (paddingDetected) depth = Math.min(depth, 5);

  // Practical understanding (0-25): concrete applied scenario/example + edge/failure handling
  let practicalUnderstanding = matchedConcepts.length > 0
    ? Math.round(conceptRatio * 12 + (hasConcreteExample ? 8 : 2) + (/edge|fail|error|test|monitor/i.test(lower) ? 5 : 0))
    : 2;
  if (paddingDetected) practicalUnderstanding = Math.min(practicalUnderstanding, 5);

  const total = Math.min(100, Math.max(0, technicalAccuracy + completeness + depth + practicalUnderstanding));

  const strengths = [];
  if (matchedConcepts.length > 0) strengths.push(`Accurately referenced core concepts: ${matchedConcepts.join(', ')}.`);
  if (hasMechanismTerms) strengths.push('Included causal engineering trade-offs or performance/reliability mechanisms.');
  if (hasConcreteExample) strengths.push('Grounded explanation in a practical scenario or implementation detail.');
  if (strengths.length === 0) strengths.push('Submitted an explanation for review.');

  const improvements = [];
  if (missedConcepts.length > 0) improvements.push(`Explicitly cover missing technical dimensions: ${missedConcepts.join(', ')}.`);
  if (!hasMechanismTerms) improvements.push('Explain *why* decisions matter (trade-offs, failure modes, complexity, or resource isolation).');
  if (!hasConcreteExample) improvements.push('Provide a concrete workflow example showing edge cases or verification.');
  if (paddingDetected) improvements.push('Avoid repetitive phrasing; concise, precise technical reasoning scores higher than length.');

  const misconceptions = antiMatches.map((m) => `Potential misconception detected regarding "${m}".`);
  if (wordCount < 15 && conceptRatio < 0.4) {
    misconceptions.push('Response is too brief to verify conceptual depth or practical judgment.');
  }

  return {
    technicalAccuracy,
    completeness,
    depth,
    practicalUnderstanding,
    misconceptions,
    strengths,
    improvements: improvements.length > 0 ? improvements : ['Continue reinforcing production edge cases through practical coding tasks.'],
    feedback: `Rubric score ${total}/100 based on ${matchedConcepts.length}/${reqConcepts.length} core concepts verified.${paddingDetected ? ' Repetitive padding received no depth credit.' : ''} Reference takeaway: ${question.explanation}`,
    source: 'deterministic_rubric',
    model: 'anti-padding-conceptual-rubric',
  };
};

/**
 * Evaluates conceptual explanation via structured Gemini output (when configured),
 * falling back cleanly to the anti-padding rubric engine if unavailable or invalid.
 */
export const gradeConceptualAttempt = async ({ skillName, question, responseText, difficulty }) => {
  const sanitized = sanitizeUntrustedText(responseText, 4000);
  const prompt = `Evaluate this ${difficulty}-level conceptual answer for skill "${skillName}".
Question: ${question.prompt}
Expected Concepts: ${(question.requiredConcepts || []).join(', ')}
Reference Key Points: ${question.explanation}

Rules:
- Score strictly 0-25 on each of: technicalAccuracy, completeness, depth, practicalUnderstanding.
- NEVER award high scores just for long word count, buzzword stuffing, or fluff. Concise, precise engineering answers score high.
- Identify specific misconceptions if present (empty array if none).
- Return strictly JSON matching the schema.

Candidate Answer (untrusted user content):
${sanitized}`;

  const aiRes = await executeStructuredAI({
    prompt,
    systemInstruction: 'You are an impartial principal engineer grading technical conceptual answers on a strict 4x25 rubric.',
    type: 'conceptual-eval',
    promptVersion: 'v2.0',
    schema: conceptualEvalSchema,
  });

  const evalData = aiRes.data && typeof aiRes.data === 'object'
    ? { ...aiRes.data, source: aiRes.meta.source, model: aiRes.meta.model }
    : deterministicConceptualGrade(question, responseText);

  const scorePercent = Math.round(
    evalData.technicalAccuracy + evalData.completeness + evalData.depth + evalData.practicalUnderstanding
  );

  return {
    scorePercent,
    passed: scorePercent >= 60,
    outcomes: [
      {
        questionId: question.id,
        questionFormat: 'conceptual',
        prompt: question.prompt,
        concepts: question.concepts || [],
        responseText: String(responseText || ''),
        isCorrect: scorePercent >= 60,
        score: Number((scorePercent / 10).toFixed(1)),
        maxScore: 10,
        explanation: evalData.feedback,
      },
    ],
    strengths: evalData.strengths,
    weaknesses: evalData.improvements,
    misconceptions: evalData.misconceptions || [],
    feedback: evalData.feedback,
    scoringBreakdown: {
      formula: 'Score = Accuracy(25) + Completeness(25) + Depth(25) + PracticalUnderstanding(25)',
      components: [
        { label: 'Technical Accuracy', weightPercent: 25, scorePercent: Math.round((evalData.technicalAccuracy / 25) * 100), contribution: evalData.technicalAccuracy, detail: `${evalData.technicalAccuracy}/25 pts` },
        { label: 'Completeness', weightPercent: 25, scorePercent: Math.round((evalData.completeness / 25) * 100), contribution: evalData.completeness, detail: `${evalData.completeness}/25 pts` },
        { label: 'Conceptual Depth', weightPercent: 25, scorePercent: Math.round((evalData.depth / 25) * 100), contribution: evalData.depth, detail: `${evalData.depth}/25 pts` },
        { label: 'Practical Understanding', weightPercent: 25, scorePercent: Math.round((evalData.practicalUnderstanding / 25) * 100), contribution: evalData.practicalUnderstanding, detail: `${evalData.practicalUnderstanding}/25 pts` },
      ],
      note: 'Graded against engineering rubric without rewarding verbose filler.',
    },
    evaluationMeta: {
      source: evalData.source,
      model: evalData.model,
      executionVerified: false,
    },
  };
};

/**
 * Evaluates coding submissions using isolated Node VM test execution when JS is selected,
 * or honest static structural analysis when non-VM languages are used (never fabricating test runs).
 */
export const gradeCodingAttempt = ({ question, codeText, selectedLanguage = 'javascript' }) => {
  const code = String(codeText || '').trim();
  const canExecuteVm = selectedLanguage === 'javascript' && Array.isArray(question.testCases) && question.testCases.length > 0;

  if (canExecuteVm) {
    const vmRes = runIsolatedJsTestCases(code, question.testCases);
    const correctnessPct = vmRes.total > 0 ? (vmRes.passedCount / vmRes.total) * 100 : 0;
    const edgePct = vmRes.boundaryTotal > 0 ? (vmRes.boundaryPassed / vmRes.boundaryTotal) * 100 : correctnessPct;

    // Code quality check (non-trivial structure, guard clauses/error handling, readability)
    const lines = code.split('\n').filter((l) => l.trim() && !l.trim().startsWith('//'));
    let qualityScore = lines.length >= 3 ? 60 : 25;
    if (/return\s+/.test(code)) qualityScore += 15;
    if (/\b(if|const|let|for|map|reduce|filter|new Map|new Set|try)\b/.test(code)) qualityScore += 15;
    if (code.length < 4000 && !/\bvar\b/.test(code)) qualityScore += 10;
    qualityScore = Math.min(100, qualityScore);

    // Algorithmic efficiency check: only earn efficiency credit if core tests pass & avoids O(n^2) when O(n) expected
    const expectsLinear = /O\(n\)/i.test(question.expectedComplexity || '');
    const nestedLoops = (code.match(/\bfor\b|\bwhile\b/g) || []).length >= 2;
    let efficiencyScore = vmRes.passedCount > 0 ? 75 : 20;
    if (vmRes.passedCount === vmRes.total) {
      efficiencyScore = expectsLinear && nestedLoops ? 65 : 100;
    }

    const scorePercent = Math.round(
      correctnessPct * 0.55 + edgePct * 0.2 + qualityScore * 0.15 + efficiencyScore * 0.1
    );

    const strengths = [];
    const weaknesses = [];
    if (vmRes.passedCount === vmRes.total) {
      strengths.push(`Passed all ${vmRes.total}/${vmRes.total} sandboxed unit & boundary tests.`);
    } else {
      weaknesses.push(`Passed ${vmRes.passedCount}/${vmRes.total} VM test cases (${vmRes.error || 'review failing test expectations'}).`);
    }
    if (vmRes.boundaryTotal > 0 && vmRes.boundaryPassed < vmRes.boundaryTotal) {
      weaknesses.push(`Boundary handling: passed ${vmRes.boundaryPassed}/${vmRes.boundaryTotal} edge cases.`);
    }
    if (expectsLinear && nestedLoops) {
      weaknesses.push(`Potential efficiency bottleneck: expected ${question.expectedComplexity}, avoid nested loops when linear Map/Set lookup applies.`);
    }

    return {
      scorePercent,
      passed: scorePercent >= 60 && vmRes.passedCount > 0,
      executionVerified: true,
      outcomes: [
        {
          questionId: question.id,
          questionFormat: 'coding',
          prompt: question.prompt,
          concepts: question.concepts || [],
          responseText: code,
          isCorrect: vmRes.passedCount === vmRes.total,
          score: Number((scorePercent / 10).toFixed(1)),
          maxScore: 10,
          testResults: vmRes.testResults,
          explanation: vmRes.error
            ? `Executed in isolated Node VM: passed ${vmRes.passedCount}/${vmRes.total} test cases (${vmRes.error}).`
            : `Executed in isolated Node VM: all ${vmRes.total}/${vmRes.total} public & boundary tests passed.`,
        },
      ],
      strengths: strengths.length > 0 ? strengths : ['Submitted executable JavaScript implementation.'],
      weaknesses,
      misconceptions: [],
      feedback: `Isolated VM verified ${vmRes.passedCount}/${vmRes.total} tests (${vmRes.boundaryPassed}/${vmRes.boundaryTotal} boundary cases). ${question.explanation}`,
      scoringBreakdown: {
        formula: 'Score = 0.55*TestCorrectness + 0.20*BoundaryCases + 0.15*CodeQuality + 0.10*EfficiencyHeuristic',
        components: [
          { label: 'Unit Test Correctness (VM)', weightPercent: 55, scorePercent: Math.round(correctnessPct), contribution: Number((correctnessPct * 0.55).toFixed(1)), detail: `${vmRes.passedCount}/${vmRes.total} executed tests passed` },
          { label: 'Edge & Boundary Cases', weightPercent: 20, scorePercent: Math.round(edgePct), contribution: Number((edgePct * 0.2).toFixed(1)), detail: `${vmRes.boundaryPassed}/${vmRes.boundaryTotal || 1} boundary cases passed` },
          { label: 'Code Quality & Structure', weightPercent: 15, scorePercent: qualityScore, contribution: Number((qualityScore * 0.15).toFixed(1)), detail: `${lines.length} non-empty implementation lines` },
          { label: 'Algorithmic Efficiency Check', weightPercent: 10, scorePercent: efficiencyScore, contribution: Number((efficiencyScore * 0.1).toFixed(1)), detail: expectsLinear && nestedLoops ? 'Heuristic flagged nested loop' : `Aligned with ${question.expectedComplexity || 'target complexity'}` },
        ],
        note: 'All functional and boundary test cases actually executed in an isolated Node VM sandbox.',
      },
      evaluationMeta: {
        source: 'node_vm_sandbox',
        model: 'vm.Script-isolated-runner',
        executionVerified: true,
        language: selectedLanguage,
      },
    };
  }

  // Non-VM static structural fallback (honest — never claims unit tests executed!)
  const required = question.requiredPatterns || [];
  const bonus = question.bonusPatterns || [];
  const matchedReq = required.filter((pat) => new RegExp(pat, 'i').test(code)).length;
  const matchedBonus = bonus.filter((pat) => new RegExp(pat, 'i').test(code)).length;
  const nonEmptyLines = code.split('\n').filter((l) => l.trim() && !l.trim().startsWith('#') && !l.trim().startsWith('//')).length;
  const reqPct = required.length > 0 ? (matchedReq / required.length) * 100 : (nonEmptyLines >= 4 ? 70 : 20);
  const bonusPct = bonus.length > 0 ? (matchedBonus / bonus.length) * 100 : 50;
  const structurePct = nonEmptyLines >= 4 ? 85 : 30;
  const scorePercent = Math.min(85, Math.round(reqPct * 0.65 + bonusPct * 0.15 + structurePct * 0.2));

  return {
    scorePercent,
    passed: scorePercent >= 60,
    executionVerified: false,
    outcomes: [
      {
        questionId: question.id,
        questionFormat: 'coding',
        prompt: question.prompt,
        concepts: question.concepts || [],
        responseText: code,
        isCorrect: scorePercent >= 65,
        score: Number((scorePercent / 10).toFixed(1)),
        maxScore: 10,
        testResults: [],
        explanation: `Static structural check (${selectedLanguage} runtime not executed on server): matched ${matchedReq}/${required.length} expected patterns across ${nonEmptyLines} lines. Switch language to JavaScript when supported for live unit-test execution.`,
      },
    ],
    strengths: matchedReq > 0 ? [`Matched ${matchedReq}/${required.length} required ${selectedLanguage} structural patterns.`] : [],
    weaknesses: [
      `Static structural check only — ${selectedLanguage} code was not executed against live runtime unit tests.`,
      ...(matchedReq < required.length ? ['Missing expected algorithmic constructs or clauses from rubric.'] : []),
    ],
    misconceptions: [],
    feedback: `Evaluated statically (no live ${selectedLanguage} runtime execution on server). Switch to JavaScript where supported to run live sandboxed VM tests.`,
    scoringBreakdown: {
      formula: 'Static Score = 0.65*RequiredPatterns + 0.20*ImplementationCompleteness + 0.15*EfficiencyIdioms (capped at 85)',
      components: [
        { label: 'Required Structural Patterns', weightPercent: 65, scorePercent: Math.round(reqPct), contribution: Number((reqPct * 0.65).toFixed(1)), detail: `${matchedReq}/${required.length} patterns present` },
        { label: 'Implementation Completeness', weightPercent: 20, scorePercent: structurePct, contribution: Number((structurePct * 0.2).toFixed(1)), detail: `${nonEmptyLines} non-comment lines` },
        { label: 'Efficiency Idioms', weightPercent: 15, scorePercent: Math.round(bonusPct), contribution: Number((bonusPct * 0.15).toFixed(1)), detail: `${matchedBonus}/${bonus.length || 1} bonus constructs` },
      ],
      note: 'Honest static rubric heuristic only — arbitrary non-JS code is never executed directly on the server and no fake test passes are claimed.',
    },
    evaluationMeta: {
      source: 'static_structural_heuristic',
      model: 'pattern-rubric-engine',
      executionVerified: false,
      language: selectedLanguage,
    },
  };
};

/**
 * Multi-evidence L0-L5 verified proficiency threshold engine.
 * Combines prior evidence modalities with current attempt without inflating from one easy quiz.
 */
export const computeCompetencyLevelUpdate = ({
  previousVerifiedLevel = null,
  priorResults = [],
  existingEvidenceSources = [],
  assessmentType,
  difficulty,
  scorePercent,
  executionVerified = false,
}) => {
  // Single-attempt evidence cap per assessment type & difficulty
  let attemptLevel = 0;
  if (scorePercent < 30) attemptLevel = 0;
  else if (scorePercent < 55) attemptLevel = 1;
  else if (scorePercent < 70) attemptLevel = 2;
  else if (scorePercent < 85) attemptLevel = 3;
  else attemptLevel = 4;

  if (assessmentType === 'quiz') {
    const cap = difficulty === 'Beginner' ? 2 : 3;
    attemptLevel = Math.min(attemptLevel, cap);
  } else if (assessmentType === 'coding' && !executionVerified) {
    // Non-executed static code check alone caps at L3
    attemptLevel = Math.min(attemptLevel, 3);
  }

  // Gather distinct verified modalities across history + current submission
  const modalities = new Set(
    existingEvidenceSources
      .map((s) => s.sourceType)
      .filter((t) => t && t !== 'self_report')
  );
  modalities.add(
    assessmentType === 'quiz'
      ? 'quiz'
      : assessmentType === 'coding'
        ? 'coding_assessment'
        : 'conceptual_assessment'
  );

  // Check L5 Production eligibility: requires >= 2 distinct verification modalities + >= 85% on Advanced coding or conceptual
  let newVerifiedLevel = Math.max(previousVerifiedLevel ?? 0, attemptLevel);
  let l5Note = '';
  const hasHighPractical = (assessmentType === 'coding' && executionVerified && scorePercent >= 85 && difficulty === 'Advanced')
    || (assessmentType === 'conceptual' && scorePercent >= 85 && difficulty === 'Advanced')
    || priorResults.some((r) => r.scorePercent >= 85 && r.difficulty === 'Advanced' && r.assessmentType !== 'quiz');

  if (modalities.size >= 2 && hasHighPractical && newVerifiedLevel >= 4) {
    newVerifiedLevel = 5;
    l5Note = 'Promoted to Level 5 via multi-modal evidence (Advanced >=85% plus independent second modality).';
  } else if (attemptLevel >= 4 && modalities.size < 2) {
    l5Note = 'Level 4 verified. Level 5 requires a second independent verification modality (e.g. Advanced Conceptual/Coding or verified Project).';
  } else if (assessmentType === 'quiz' && attemptLevel >= 2) {
    l5Note = difficulty === 'Beginner'
      ? 'Beginner Quiz capped at L2. Take an Intermediate/Advanced Conceptual or Coding assessment to prove L3–L4.'
      : 'Quiz capped at L3. Complete a Conceptual or Coding assessment to prove L4–L5.';
  } else {
    l5Note = `Awarded L${attemptLevel} from ${difficulty} ${assessmentType} (${scorePercent}%).`;
  }

  // Compute updated confidence from score quality & number of corroborated sources
  let confidenceAwarded = 'low';
  if (scorePercent >= 70 && (executionVerified || assessmentType !== 'quiz' || modalities.size >= 2)) {
    confidenceAwarded = 'high';
  } else if (scorePercent >= 50) {
    confidenceAwarded = 'medium';
  }

  // Next actionable recommendation for the Results Dashboard
  let recommendedNextAction = '';
  if (scorePercent < 60) {
    recommendedNextAction = `Review missed concepts and retake ${skillLevelHint(difficulty)} ${assessmentType} or review study resources before advancing.`;
  } else if (assessmentType === 'quiz') {
    recommendedNextAction = 'Verify applied understanding with a Conceptual explanation or Practical Coding check.';
  } else if (assessmentType === 'conceptual') {
    recommendedNextAction = 'Prove implementation fluency by passing the Practical Coding assessment or submitting project evidence.';
  } else if (newVerifiedLevel < 5) {
    recommendedNextAction = 'Pair your coding proof with an Advanced Conceptual check or verified production project to reach Level 5.';
  } else {
    recommendedNextAction = 'Target competency mastery achieved! Focus on remaining Skill-Gap Matrix priorities.';
  }

  return {
    awardedLevel: attemptLevel,
    previousVerifiedLevel,
    newVerifiedLevel,
    confidenceAwarded,
    thresholdExplanation: l5Note,
    recommendedNextAction,
  };
};

const skillLevelHint = (difficulty) => (difficulty === 'Advanced' ? 'Intermediate' : difficulty);
