import mongoose from 'mongoose';
import Assessment from '../models/Assessment.js';
import AssessmentAttempt from '../models/AssessmentAttempt.js';
import AssessmentQuestion from '../models/AssessmentQuestion.js';
import AssessmentResult from '../models/AssessmentResult.js';
import CareerProfile from '../models/CareerProfile.js';
import CompetencyEvidence from '../models/CompetencyEvidence.js';
import CompetencyRecord from '../models/CompetencyRecord.js';
import EvidenceRecord from '../models/EvidenceRecord.js';
import JobDescription from '../models/JobDescription.js';
import LearningProgress from '../models/LearningProgress.js';
import ProgressSnapshot from '../models/ProgressSnapshot.js';
import SkillAssessment from '../models/SkillAssessment.js';
import { ASSESSMENT_BANK, buildFallbackAssessment } from '../data/assessmentBank.js';
import { canonicalizeSkill, computeDnaCompleteness, inferCapabilityDomain } from '../services/careerDna.service.js';
import { ensureRolesSeeded } from '../services/careerMapping.service.js';
import { computeJdSkillFrequencies } from '../services/jobMarket.service.js';
import {
  buildLearningProgressSummary,
  evaluateOptionalKnowledgeCheck,
  getOrCreateSyllabus,
  getOrGenerateLesson,
  recommendLearningLevel,
  resolveSkillNameFromSlug,
  toSkillSlug,
  upsertLearningProgress,
} from '../services/learning.service.js';
import {
  computeSkillGapMatrix,
  evaluateAssessmentSubmission,
  evaluateSubmittedEvidence,
  prepareAssessmentForClient,
} from '../services/competency.service.js';
import {
  computeCompetencyLevelUpdate,
  gradeCodingAttempt,
  gradeConceptualAttempt,
  gradeQuizAttempt,
  recommendDifficulty,
  runSampleTestsForQuestion,
  sanitizeQuestionForClient,
  selectAssessmentQuestions,
} from '../services/assessmentEngine.service.js';
import { asyncHandler } from '../utils/apiResponse.js';
import { AppError } from '../utils/AppError.js';

const syncDnaCapability = async (profile, skillName, canonicalKey, updates) => {
  const domain = inferCapabilityDomain(skillName);
  const existingList = profile.technicalCapabilities?.[domain] || [];
  const idx = existingList.findIndex((e) => e.canonicalKey === canonicalKey);

  if (idx >= 0) {
    Object.assign(existingList[idx], updates);
  } else {
    existingList.push({
      name: skillName,
      canonicalKey,
      selfReportedLevel: updates.selfReportedLevel ?? 0,
      verifiedLevel: updates.verifiedLevel ?? null,
      evidenceStatus: updates.evidenceStatus || 'self_reported_only',
      confidence: updates.confidence || 'low',
    });
  }

  profile.technicalCapabilities[domain] = existingList;
  if (!profile.skills.some((s) => canonicalizeSkill(s) === canonicalKey)) {
    profile.skills.push(skillName);
  }
  profile.dnaCompleteness = computeDnaCompleteness(profile.toObject());
  profile.dnaVersion = (profile.dnaVersion || 3) + 1;
  await profile.save();
};

const findSkillSelfReportedLevel = (profile, canonicalKey) => {
  const caps = profile?.technicalCapabilities || {};
  for (const entries of Object.values(caps)) {
    if (!Array.isArray(entries)) continue;
    const found = entries.find((e) => e.canonicalKey === canonicalKey);
    if (found) return Number(found.selfReportedLevel ?? 0);
  }
  return 0;
};

const resolveBankQuestionsById = (skillName, canonicalKey, assessmentType, difficulty, questionIds = []) => {
  const bankEntry = ASSESSMENT_BANK[canonicalKey];
  const pool = bankEntry?.[assessmentType]?.length
    ? bankEntry[assessmentType]
    : buildFallbackAssessment(skillName, assessmentType, difficulty);

  const byId = new Map(pool.map((q) => [q.id, q]));
  const matched = questionIds.map((id) => byId.get(id)).filter(Boolean);
  return matched.length > 0 ? matched : selectAssessmentQuestions(skillName, assessmentType, difficulty);
};

const syncAssessmentCatalogDocs = async (skillName, canonicalKey, assessmentType, difficulty, rawQuestions) => {
  const questionRefs = [];
  for (const q of rawQuestions) {
    const doc = await AssessmentQuestion.findOneAndUpdate(
      { questionKey: q.id },
      {
        $set: {
          questionKey: q.id,
          skillName,
          canonicalKey,
          assessmentType,
          questionFormat: q.questionFormat || (assessmentType === 'quiz' ? 'mcq' : assessmentType),
          difficulty: q.difficulty || difficulty,
          levelWeight: q.level || 3,
          concepts: q.concepts || [],
          prompt: q.prompt,
          options: q.options || [],
          correctIndices: q.correctIndices || (q.correctIndex !== undefined ? [q.correctIndex] : []),
          requiredConcepts: q.requiredConcepts || [],
          antiPatterns: q.antiPatterns || [],
          minWords: q.minWords || 25,
          language: q.language || 'javascript',
          supportedLanguages: q.supportedLanguages || (q.language ? [q.language] : ['javascript']),
          starterCode: q.starterCode || '',
          starterCodeByLanguage: q.starterCodeByLanguage || {},
          constraints: q.constraints || [],
          examples: q.examples || [],
          testCases: q.testCases || [],
          requiredPatterns: q.requiredPatterns || [],
          bonusPatterns: q.bonusPatterns || [],
          expectedComplexity: q.expectedComplexity || '',
          explanation: q.explanation || '',
        },
      },
      { upsert: true, new: true }
    );
    questionRefs.push(doc._id);
  }

  const slug = `${canonicalKey.replace(/[^a-z0-9]+/g, '-')}-${assessmentType}-${difficulty.toLowerCase()}`;
  const assessmentDoc = await Assessment.findOneAndUpdate(
    { slug },
    {
      $set: {
        slug,
        skillName,
        canonicalKey,
        assessmentType,
        difficulty,
        title: `${skillName} ${assessmentType.charAt(0).toUpperCase() + assessmentType.slice(1)} (${difficulty})`,
        description: `Verified ${difficulty.toLowerCase()} ${assessmentType} evaluation for ${skillName}.`,
        estimatedMinutes: assessmentType === 'quiz' ? 8 : 15,
        questionRefs,
        questionKeys: rawQuestions.map((q) => q.id),
      },
    },
    { upsert: true, new: true }
  );

  return assessmentDoc;
};

export const getSkillGapMatrix = asyncHandler(async (req, res) => {
  const profile = await CareerProfile.findOne({ user: req.user.id }).lean();
  if (!profile) {
    throw new AppError('Career DNA profile must be completed first.', 400, 'PROFILE_REQUIRED');
  }

  const [competencies, roles, recentAssessments, recentResults, activeAttempts, evidenceRecords, competencyEvidence, savedJds] = await Promise.all([
    CompetencyRecord.find({ user: req.user.id }).lean(),
    ensureRolesSeeded(),
    SkillAssessment.find({ user: req.user.id }).sort({ createdAt: -1 }).limit(15).lean(),
    AssessmentResult.find({ user: req.user.id }).sort({ createdAt: -1 }).limit(20).lean(),
    AssessmentAttempt.find({ user: req.user.id, status: { $in: ['in_progress', 'paused'] } })
      .sort({ updatedAt: -1 })
      .limit(10)
      .select('-questionsSnapshot')
      .lean(),
    EvidenceRecord.find({ user: req.user.id }).sort({ createdAt: -1 }).limit(15).lean(),
    CompetencyEvidence.find({ user: req.user.id }).sort({ recordedAt: -1 }).limit(25).lean(),
    JobDescription.find({ user: req.user.id }).sort({ createdAt: -1 }).limit(25).lean(),
  ]);

  const requestedSlug = req.query.roleSlug;
  const targetRole =
    roles.find((r) => r.slug === requestedSlug) ||
    roles.find((r) => r.title.toLowerCase() === profile.careerGoal?.toLowerCase()) ||
    roles[0];

  const jdFrequencies = computeJdSkillFrequencies(savedJds);
  const matrixResult = computeSkillGapMatrix(profile, competencies, targetRole, jdFrequencies);

  return res.json({
    ...matrixResult,
    availableRoles: roles.map((r) => ({ slug: r.slug, title: r.title })),
    recentAssessments,
    recentResults,
    activeAttempts,
    evidenceRecords,
    competencyEvidence,
  });
});

export const updateSelfAssessment = asyncHandler(async (req, res) => {
  const profile = await CareerProfile.findOne({ user: req.user.id });
  if (!profile) {
    throw new AppError('Career DNA profile must be completed first.', 400, 'PROFILE_REQUIRED');
  }

  const { skillName, selfReportedLevel } = req.body;
  const canonicalKey = canonicalizeSkill(skillName);

  const record = await CompetencyRecord.findOneAndUpdate(
    { user: req.user.id, canonicalKey },
    {
      $set: {
        skillName,
        domain: inferCapabilityDomain(skillName),
        selfReportedLevel,
      },
      $setOnInsert: {
        user: req.user.id,
        canonicalKey,
        verifiedLevel: null,
        effectiveLevel: Math.min(2, selfReportedLevel),
        confidence: 'low',
        evidenceSources: [{ sourceType: 'self_report', label: 'Self Assessment', awardedLevel: selfReportedLevel }],
      },
    },
    { upsert: true, new: true }
  );

  if (record.verifiedLevel === null) {
    record.effectiveLevel = Math.min(2, selfReportedLevel);
    await record.save();
  }

  await syncDnaCapability(profile, skillName, canonicalKey, { selfReportedLevel });

  return res.json({
    message: 'Self-assessment recorded (unverified until backed by assessment or evidence).',
    record,
  });
});

// Legacy quick endpoints retained for backward compatibility with existing tests
export const startSkillAssessment = asyncHandler(async (req, res) => {
  const { skillName, assessmentType } = req.body;
  const prepared = prepareAssessmentForClient(skillName, assessmentType);
  return res.json(prepared);
});

export const submitSkillAssessment = asyncHandler(async (req, res) => {
  const profile = await CareerProfile.findOne({ user: req.user.id });
  if (!profile) {
    throw new AppError('Career DNA profile must be completed first.', 400, 'PROFILE_REQUIRED');
  }

  const { skillName, assessmentType, answers } = req.body;
  const canonicalKey = canonicalizeSkill(skillName);
  const graded = evaluateAssessmentSubmission(skillName, assessmentType, answers);

  const attempt = await SkillAssessment.create({
    user: req.user.id,
    skillName,
    canonicalKey,
    assessmentType,
    status: 'completed',
    questions: graded.questions,
    scorePercent: graded.scorePercent,
    awardedLevel: graded.awardedLevel,
    confidenceAwarded: graded.confidenceAwarded,
    completedAt: new Date(),
  });

  const existing = await CompetencyRecord.findOne({ user: req.user.id, canonicalKey });
  const bestVerified = Math.max(existing?.verifiedLevel ?? 0, graded.awardedLevel);
  const sourceType = assessmentType === 'quiz'
    ? 'quiz'
    : assessmentType === 'coding'
      ? 'coding_assessment'
      : 'conceptual_assessment';

  const existingSelf = existing?.selfReportedLevel ?? findSkillSelfReportedLevel(profile, canonicalKey);
  const record = await CompetencyRecord.findOneAndUpdate(
    { user: req.user.id, canonicalKey },
    {
      $set: {
        skillName,
        domain: inferCapabilityDomain(skillName),
        verifiedLevel: bestVerified,
        effectiveLevel: bestVerified,
        confidence: graded.confidenceAwarded,
        lastAssessedAt: new Date(),
      },
      $push: {
        evidenceSources: {
          sourceType,
          referenceId: attempt._id.toString(),
          label: `${assessmentType} (${graded.scorePercent}%)`,
          awardedLevel: graded.awardedLevel,
          recordedAt: new Date(),
        },
      },
      $setOnInsert: {
        user: req.user.id,
        canonicalKey,
        selfReportedLevel: existingSelf,
      },
    },
    { upsert: true, new: true }
  );

  await syncDnaCapability(profile, skillName, canonicalKey, {
    verifiedLevel: bestVerified,
    evidenceStatus: 'assessment_verified',
    confidence: graded.confidenceAwarded,
  });

  await ProgressSnapshot.create({
    user: req.user.id,
    targetRole: profile.careerGoal,
    dnaCompleteness: profile.dnaCompleteness?.overallScore || 0,
    evidenceCompleteness: profile.dnaCompleteness?.evidenceCoverageRatio || 0,
    trigger: 'assessment',
  });

  return res.status(201).json({
    attempt,
    record,
    passed: graded.passed,
  });
});

// Persistent Multi-Step Assessment Engine Endpoints
export const startPersistentAssessment = asyncHandler(async (req, res) => {
  const { skillName, assessmentType, difficulty: requestedDifficulty, targetLevel, resumeAttemptId } = req.body;
  const canonicalKey = canonicalizeSkill(skillName);

  if (resumeAttemptId) {
    if (!mongoose.isValidObjectId(resumeAttemptId)) {
      throw new AppError('Invalid Assessment Attempt ID.', 400, 'INVALID_OBJECT_ID');
    }
    const existingAttempt = await AssessmentAttempt.findOne({
      _id: resumeAttemptId,
      user: req.user.id,
      status: { $in: ['in_progress', 'paused'] },
    });
    if (!existingAttempt) {
      throw new AppError('Active assessment attempt not found.', 404, 'ATTEMPT_NOT_FOUND');
    }
    existingAttempt.status = 'in_progress';
    existingAttempt.lastSavedAt = new Date();
    await existingAttempt.save();
    return res.json({
      attempt: existingAttempt,
      questions: existingAttempt.questionsSnapshot,
      recommendedDifficulty: existingAttempt.difficulty,
      resumed: true,
    });
  }

  const [priorResults, compRecord] = await Promise.all([
    AssessmentResult.find({ user: req.user.id, canonicalKey }).sort({ createdAt: -1 }).limit(5).lean(),
    CompetencyRecord.findOne({ user: req.user.id, canonicalKey }).lean(),
  ]);

  const difficulty = recommendDifficulty({
    targetLevel: targetLevel || 3,
    priorResults,
    requestedDifficulty,
  });

  const rawQuestions = selectAssessmentQuestions(skillName, assessmentType, difficulty);
  const assessmentDoc = await syncAssessmentCatalogDocs(skillName, canonicalKey, assessmentType, difficulty, rawQuestions);
  const sanitizedQuestions = rawQuestions.map((q) => sanitizeQuestionForClient(q, assessmentType));

  const firstLang = sanitizedQuestions[0]?.language || 'javascript';
  const initialDrafts = sanitizedQuestions.map((q) => ({
    questionId: q.id,
    selectedOption: null,
    selectedOptions: [],
    responseText: q.starterCodeByLanguage?.[firstLang] || q.starterCode || '',
    language: firstLang,
  }));

  const attempt = await AssessmentAttempt.create({
    user: req.user.id,
    assessment: assessmentDoc._id,
    skillName,
    canonicalKey,
    assessmentType,
    difficulty,
    selectedLanguage: firstLang,
    status: 'in_progress',
    currentQuestionIndex: 0,
    elapsedSeconds: 0,
    timeLimitSeconds: assessmentType === 'quiz' ? 600 : 1200,
    questionsSnapshot: sanitizedQuestions,
    draftResponses: initialDrafts,
    startedAt: new Date(),
    lastSavedAt: new Date(),
  });

  return res.status(201).json({
    attempt,
    questions: sanitizedQuestions,
    recommendedDifficulty: difficulty,
    priorVerifiedLevel: compRecord?.verifiedLevel ?? null,
    resumed: false,
  });
});

export const getActiveAttempts = asyncHandler(async (req, res) => {
  const attempts = await AssessmentAttempt.find({
    user: req.user.id,
    status: { $in: ['in_progress', 'paused'] },
  })
    .sort({ updatedAt: -1 })
    .limit(15)
    .select('-questionsSnapshot')
    .lean();
  return res.json({ attempts });
});

export const getAttemptById = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.attemptId)) {
    throw new AppError('Invalid Assessment Attempt ID.', 400, 'INVALID_OBJECT_ID');
  }
  const attempt = await AssessmentAttempt.findOne({ _id: req.params.attemptId, user: req.user.id });
  if (!attempt) {
    throw new AppError('Assessment attempt not found.', 404, 'ATTEMPT_NOT_FOUND');
  }
  return res.json({
    attempt,
    questions: attempt.questionsSnapshot,
  });
});

export const saveAttemptProgress = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.attemptId)) {
    throw new AppError('Invalid Assessment Attempt ID.', 400, 'INVALID_OBJECT_ID');
  }
  const attempt = await AssessmentAttempt.findOne({ _id: req.params.attemptId, user: req.user.id });
  if (!attempt) {
    throw new AppError('Assessment attempt not found.', 404, 'ATTEMPT_NOT_FOUND');
  }
  if (attempt.status === 'submitted') {
    throw new AppError('Assessment attempt has already been submitted.', 400, 'ALREADY_SUBMITTED');
  }

  const { currentQuestionIndex, elapsedSeconds, selectedLanguage, status, draftResponses } = req.body;
  if (currentQuestionIndex !== undefined) attempt.currentQuestionIndex = currentQuestionIndex;
  if (elapsedSeconds !== undefined) attempt.elapsedSeconds = elapsedSeconds;
  if (selectedLanguage !== undefined) attempt.selectedLanguage = selectedLanguage;
  if (status !== undefined) attempt.status = status;
  if (Array.isArray(draftResponses)) attempt.draftResponses = draftResponses;
  attempt.lastSavedAt = new Date();

  await attempt.save();
  return res.json({ message: 'Assessment progress saved.', attempt });
});

export const runSampleCodeTests = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.attemptId)) {
    throw new AppError('Invalid Assessment Attempt ID.', 400, 'INVALID_OBJECT_ID');
  }
  const attempt = await AssessmentAttempt.findOne({ _id: req.params.attemptId, user: req.user.id }).lean();
  if (!attempt) {
    throw new AppError('Assessment attempt not found.', 404, 'ATTEMPT_NOT_FOUND');
  }

  const { questionId, code, language } = req.body;
  const resolved = resolveBankQuestionsById(
    attempt.skillName,
    attempt.canonicalKey,
    attempt.assessmentType,
    attempt.difficulty,
    [questionId]
  );
  const question = resolved[0];
  if (!question) {
    throw new AppError('Coding question not found in attempt.', 404, 'QUESTION_NOT_FOUND');
  }

  const testRun = runSampleTestsForQuestion(question, code, language);
  return res.json(testRun);
});

export const submitPersistentAttempt = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.attemptId)) {
    throw new AppError('Invalid Assessment Attempt ID.', 400, 'INVALID_OBJECT_ID');
  }
  const attempt = await AssessmentAttempt.findOne({ _id: req.params.attemptId, user: req.user.id });
  if (!attempt) {
    throw new AppError('Assessment attempt not found.', 404, 'ATTEMPT_NOT_FOUND');
  }
  if (attempt.status === 'submitted') {
    throw new AppError('Assessment attempt was already submitted.', 400, 'ALREADY_SUBMITTED');
  }

  const profile = await CareerProfile.findOne({ user: req.user.id });
  if (!profile) {
    throw new AppError('Career DNA profile must be completed first.', 400, 'PROFILE_REQUIRED');
  }

  const { answers, selectedLanguage, elapsedSeconds } = req.body;
  const snapshotIds = (attempt.questionsSnapshot || []).map((q) => q.id);
  const rawQuestions = resolveBankQuestionsById(
    attempt.skillName,
    attempt.canonicalKey,
    attempt.assessmentType,
    attempt.difficulty,
    snapshotIds
  );

  let graded;
  if (attempt.assessmentType === 'quiz') {
    graded = gradeQuizAttempt(rawQuestions, answers);
  } else if (attempt.assessmentType === 'conceptual') {
    const firstAns = answers[0] || {};
    graded = await gradeConceptualAttempt({
      skillName: attempt.skillName,
      question: rawQuestions[0],
      responseText: firstAns.responseText || '',
      difficulty: attempt.difficulty,
    });
  } else {
    const firstAns = answers[0] || {};
    const lang = selectedLanguage || firstAns.language || attempt.selectedLanguage || rawQuestions[0].language || 'javascript';
    graded = gradeCodingAttempt({
      question: rawQuestions[0],
      codeText: firstAns.responseText || '',
      selectedLanguage: lang,
    });
  }

  const [existingRecord, priorResults] = await Promise.all([
    CompetencyRecord.findOne({ user: req.user.id, canonicalKey: attempt.canonicalKey }),
    AssessmentResult.find({ user: req.user.id, canonicalKey: attempt.canonicalKey }).sort({ createdAt: -1 }).limit(10).lean(),
  ]);

  const levelUpdate = computeCompetencyLevelUpdate({
    previousVerifiedLevel: existingRecord?.verifiedLevel ?? null,
    priorResults,
    existingEvidenceSources: existingRecord?.evidenceSources || [],
    assessmentType: attempt.assessmentType,
    difficulty: attempt.difficulty,
    scorePercent: graded.scorePercent,
    executionVerified: Boolean(graded.evaluationMeta?.executionVerified),
  });

  // Mark attempt submitted
  attempt.status = 'submitted';
  attempt.draftResponses = answers;
  if (selectedLanguage) attempt.selectedLanguage = selectedLanguage;
  if (elapsedSeconds !== undefined) attempt.elapsedSeconds = elapsedSeconds;
  attempt.submittedAt = new Date();
  await attempt.save();

  const sourceType = attempt.assessmentType === 'quiz'
    ? 'quiz'
    : attempt.assessmentType === 'coding'
      ? 'coding_assessment'
      : 'conceptual_assessment';

  const result = await AssessmentResult.create({
    user: req.user.id,
    attempt: attempt._id,
    skillName: attempt.skillName,
    canonicalKey: attempt.canonicalKey,
    assessmentType: attempt.assessmentType,
    difficulty: attempt.difficulty,
    scorePercent: graded.scorePercent,
    passed: graded.passed,
    scoringBreakdown: graded.scoringBreakdown,
    evaluationMeta: graded.evaluationMeta,
    questionOutcomes: graded.outcomes,
    strengths: graded.strengths,
    weaknesses: graded.weaknesses,
    misconceptions: graded.misconceptions || [],
    feedback: graded.feedback,
    recommendedNextAction: levelUpdate.recommendedNextAction,
    previousVerifiedLevel: levelUpdate.previousVerifiedLevel,
    newVerifiedLevel: levelUpdate.newVerifiedLevel,
    awardedLevel: levelUpdate.awardedLevel,
    confidenceAwarded: levelUpdate.confidenceAwarded,
    thresholdExplanation: levelUpdate.thresholdExplanation,
    durationSeconds: attempt.elapsedSeconds || 0,
  });

  // Mirror summary into SkillAssessment for analytics service compatibility
  await SkillAssessment.create({
    user: req.user.id,
    skillName: attempt.skillName,
    canonicalKey: attempt.canonicalKey,
    assessmentType: attempt.assessmentType,
    status: 'completed',
    questions: (graded.outcomes || []).map((o) => ({
      questionId: o.questionId,
      prompt: o.prompt,
      kind: attempt.assessmentType,
      selectedOption: o.selectedOption ?? null,
      responseText: o.responseText || '',
      isCorrect: o.isCorrect,
      score: o.score,
      maxScore: o.maxScore,
      explanation: o.explanation,
    })),
    scorePercent: graded.scorePercent,
    awardedLevel: levelUpdate.awardedLevel,
    confidenceAwarded: levelUpdate.confidenceAwarded,
    completedAt: new Date(),
  });

  await CompetencyEvidence.create({
    user: req.user.id,
    skillName: attempt.skillName,
    canonicalKey: attempt.canonicalKey,
    sourceType,
    assessmentResult: result._id,
    difficulty: attempt.difficulty,
    scorePercent: graded.scorePercent,
    awardedLevel: levelUpdate.awardedLevel,
    verifiedLevelAfter: levelUpdate.newVerifiedLevel,
    confidence: levelUpdate.confidenceAwarded,
    executionVerified: Boolean(graded.evaluationMeta?.executionVerified),
    summary: `${attempt.difficulty} ${attempt.assessmentType}: ${graded.scorePercent}% -> Verified L${levelUpdate.newVerifiedLevel}`,
    recordedAt: new Date(),
  });

  // NEVER overwrite existing selfReportedLevel!
  const preservedSelf = existingRecord?.selfReportedLevel ?? findSkillSelfReportedLevel(profile, attempt.canonicalKey);
  const updatedRecord = await CompetencyRecord.findOneAndUpdate(
    { user: req.user.id, canonicalKey: attempt.canonicalKey },
    {
      $set: {
        skillName: attempt.skillName,
        domain: inferCapabilityDomain(attempt.skillName),
        verifiedLevel: levelUpdate.newVerifiedLevel,
        effectiveLevel: levelUpdate.newVerifiedLevel,
        confidence: levelUpdate.confidenceAwarded,
        lastAssessedAt: new Date(),
      },
      $push: {
        evidenceSources: {
          sourceType,
          referenceId: result._id.toString(),
          label: `${attempt.difficulty} ${attempt.assessmentType} (${graded.scorePercent}%)`,
          awardedLevel: levelUpdate.awardedLevel,
          recordedAt: new Date(),
        },
      },
      $setOnInsert: {
        user: req.user.id,
        canonicalKey: attempt.canonicalKey,
        selfReportedLevel: preservedSelf,
      },
    },
    { upsert: true, new: true }
  );

  await syncDnaCapability(profile, attempt.skillName, attempt.canonicalKey, {
    verifiedLevel: levelUpdate.newVerifiedLevel,
    evidenceStatus: 'assessment_verified',
    confidence: levelUpdate.confidenceAwarded,
  });

  await ProgressSnapshot.create({
    user: req.user.id,
    targetRole: profile.careerGoal,
    dnaCompleteness: profile.dnaCompleteness?.overallScore || 0,
    evidenceCompleteness: profile.dnaCompleteness?.evidenceCoverageRatio || 0,
    trigger: 'assessment',
  });

  return res.status(201).json({
    result,
    record: updatedRecord,
    passed: graded.passed,
  });
});

export const getAssessmentHistory = asyncHandler(async (req, res) => {
  const filter = { user: req.user.id };
  if (req.query.skill) {
    filter.canonicalKey = canonicalizeSkill(String(req.query.skill));
  }
  if (req.query.assessmentType) {
    filter.assessmentType = String(req.query.assessmentType);
  }
  const results = await AssessmentResult.find(filter).sort({ createdAt: -1 }).limit(30).lean();
  return res.json({ results });
});

export const getAssessmentResultById = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.resultId)) {
    throw new AppError('Invalid Assessment Result ID.', 400, 'INVALID_OBJECT_ID');
  }

  let result = await AssessmentResult.findOne({ _id: req.params.resultId, user: req.user.id }).lean();

  // Backward-compatible lookup if the history row came from a legacy SkillAssessment record
  if (!result) {
    const legacy = await SkillAssessment.findOne({ _id: req.params.resultId, user: req.user.id }).lean();
    if (!legacy) {
      throw new AppError('Assessment result not found.', 404, 'RESULT_NOT_FOUND');
    }
    result = {
      _id: legacy._id,
      user: legacy.user,
      skillName: legacy.skillName,
      canonicalKey: legacy.canonicalKey,
      assessmentType: legacy.assessmentType,
      difficulty: 'Intermediate',
      scorePercent: legacy.scorePercent ?? 0,
      passed: (legacy.scorePercent ?? 0) >= 60,
      scoringBreakdown: {
        formula: 'Legacy assessment evaluation record',
        components: [],
        note: 'Detailed weighted breakdown was introduced after this legacy record was saved.',
      },
      evaluationMeta: {
        source: 'legacy_assessment',
        model: 'rubric-v1',
        executionVerified: false,
      },
      questionOutcomes: (legacy.questions || []).map((q) => ({
        questionId: q.questionId,
        questionFormat: q.kind,
        prompt: q.prompt,
        selectedOption: q.selectedOption ?? null,
        responseText: q.responseText || '',
        isCorrect: Boolean(q.isCorrect),
        score: q.score ?? 0,
        maxScore: q.maxScore ?? 10,
        explanation: q.explanation || '',
      })),
      strengths: (legacy.scorePercent ?? 0) >= 60 ? ['Passed legacy competency check.'] : [],
      weaknesses: (legacy.scorePercent ?? 0) < 60 ? ['Score below 60% passing threshold; review explanations and retry.'] : [],
      misconceptions: [],
      feedback: `Saved score: ${legacy.scorePercent ?? 0}% (Awarded L${legacy.awardedLevel ?? 0}/5).`,
      recommendedNextAction: 'Take an updated Quiz, Concept Lesson, or Practical Coding check to record full breakdown metrics.',
      previousVerifiedLevel: null,
      newVerifiedLevel: legacy.awardedLevel ?? 0,
      awardedLevel: legacy.awardedLevel ?? 0,
      confidenceAwarded: legacy.confidenceAwarded || 'low',
      createdAt: legacy.completedAt || legacy.createdAt,
    };
  }

  // Query prior completed AssessmentResult for the same skill created strictly before this result
  let previousComparison = null;
  if (result.createdAt) {
    const priorList = await AssessmentResult.find({
      user: req.user.id,
      canonicalKey: result.canonicalKey,
      _id: { $ne: result._id },
      createdAt: { $lt: new Date(result.createdAt) },
    })
      .sort({ createdAt: -1 })
      .limit(1)
      .lean();
    const prior = priorList?.[0] || null;

    if (prior) {
      previousComparison = {
        previousResultId: prior._id,
        previousAssessmentType: prior.assessmentType,
        previousDifficulty: prior.difficulty,
        previousScorePercent: prior.scorePercent,
        scoreDelta: result.scorePercent - prior.scorePercent,
        previousAwardedLevel: prior.awardedLevel,
        previousVerifiedLevel: prior.newVerifiedLevel,
        previousDate: prior.createdAt,
      };
    }
  }

  return res.json({ result, previousComparison });
});

export const getCompetencyEvidenceHistory = asyncHandler(async (req, res) => {
  const filter = { user: req.user.id };
  if (req.query.skill) {
    filter.canonicalKey = canonicalizeSkill(String(req.query.skill));
  }
  const evidence = await CompetencyEvidence.find(filter).sort({ recordedAt: -1 }).limit(40).lean();
  return res.json({ evidence });
});

export const submitEvidence = asyncHandler(async (req, res) => {
  const profile = await CareerProfile.findOne({ user: req.user.id });
  if (!profile) {
    throw new AppError('Career DNA profile must be completed first.', 400, 'PROFILE_REQUIRED');
  }

  const { evidenceType, title, description, url, skillsClaimed, hasTests, hasDeployment, hasMeasurableOutcome } = req.body;
  const evalResult = evaluateSubmittedEvidence({
    title,
    description,
    url,
    skillsClaimed,
    hasTests,
    hasDeployment,
    hasMeasurableOutcome,
  });

  const evidence = await EvidenceRecord.create({
    user: req.user.id,
    evidenceType,
    title,
    description,
    url,
    skillsClaimed,
    verifiedSkills: [],
    verificationStatus: evalResult.verificationStatus,
    evaluation: {
      overallScore: evalResult.overallScore,
      strengths: evalResult.strengths,
      gaps: evalResult.gaps,
      evaluatedAt: new Date(),
    },
  });

  if (evalResult.overallScore >= 65) {
    for (const rawSkill of skillsClaimed) {
      const ck = canonicalizeSkill(rawSkill);
      const sourceType = evidenceType === 'internship' || evidenceType === 'work_experience'
        ? evidenceType
        : evidenceType === 'certification'
          ? 'certification'
          : 'project';

      await CompetencyEvidence.create({
        user: req.user.id,
        skillName: rawSkill,
        canonicalKey: ck,
        sourceType,
        evidenceRecord: evidence._id,
        difficulty: 'N/A',
        scorePercent: evalResult.overallScore,
        confidence: 'medium',
        executionVerified: hasTests,
        summary: `${title} (${evalResult.overallScore}/100)`,
        recordedAt: new Date(),
      });

      const rec = await CompetencyRecord.findOne({ user: req.user.id, canonicalKey: ck });
      if (rec) {
        if (rec.verifiedLevel === null) rec.confidence = 'medium';
        rec.evidenceSources.push({
          sourceType,
          referenceId: evidence._id.toString(),
          label: `${title} (Score ${evalResult.overallScore}/100)`,
        });
        await rec.save();
      }
      const domain = inferCapabilityDomain(rawSkill);
      const list = profile.technicalCapabilities?.[domain] || [];
      const found = list.find((item) => item.canonicalKey === ck);
      if (found && found.evidenceStatus === 'self_reported_only') {
        found.evidenceStatus = 'project_backed';
        found.confidence = 'medium';
      }
    }
    profile.dnaVersion = (profile.dnaVersion || 3) + 1;
    await profile.save();
  }

  return res.status(201).json({
    evidence,
    evaluationNote: evalResult.note,
  });
});

// Interactive Concept Learning Endpoints
const loadLearningContext = async (userId, rawSkillId, roleSlugQuery = '') => {
  const [profile, roles, compRecords] = await Promise.all([
    CareerProfile.findOne({ user: userId }).lean(),
    ensureRolesSeeded(),
    CompetencyRecord.find({ user: userId }).lean(),
  ]);

  const targetRole = roles.find((r) => r.slug === roleSlugQuery)
    || roles.find((r) => r.title.toLowerCase() === profile?.careerGoal?.toLowerCase())
    || roles[0];

  const matrixResult = profile
    ? computeSkillGapMatrix(profile, compRecords, targetRole, {})
    : { matrix: [] };

  const skillName = resolveSkillNameFromSlug(rawSkillId, matrixResult.matrix);
  const canonicalKey = canonicalizeSkill(skillName);
  const row = (matrixResult.matrix || []).find((m) => m.canonicalKey === canonicalKey);
  const compRec = compRecords.find((r) => r.canonicalKey === canonicalKey);

  const currentLevel = row?.currentLevel ?? compRec?.effectiveLevel ?? 0;
  const verifiedLevel = row?.verifiedLevel ?? compRec?.verifiedLevel ?? null;
  const targetLevel = row?.targetLevel ?? 3;

  return {
    skillName,
    canonicalKey,
    skillSlug: toSkillSlug(skillName),
    targetRole: { slug: targetRole.slug, title: targetRole.title },
    currentLevel,
    verifiedLevel,
    targetLevel,
  };
};

export const getLearningSyllabus = asyncHandler(async (req, res) => {
  const ctx = await loadLearningContext(req.user.id, req.params.skillId, String(req.query.roleSlug || ''));
  const [syllabus, progressDoc] = await Promise.all([
    getOrCreateSyllabus(ctx.skillName, ctx.targetLevel),
    LearningProgress.findOne({ user: req.user.id, canonicalKey: ctx.canonicalKey }).lean(),
  ]);

  const progress = buildLearningProgressSummary(progressDoc, syllabus);
  const recommendedStartLevel = progressDoc?.lastLevel || recommendLearningLevel(ctx.currentLevel);

  return res.json({
    ...ctx,
    recommendedStartLevel,
    syllabus,
    progress,
  });
});

export const getLearningTopicLesson = asyncHandler(async (req, res) => {
  const ctx = await loadLearningContext(req.user.id, req.params.skillId, String(req.query.roleSlug || ''));
  const level = ['Beginner', 'Intermediate', 'Advanced'].includes(String(req.query.level))
    ? String(req.query.level)
    : recommendLearningLevel(ctx.currentLevel);

  const syllabus = await getOrCreateSyllabus(ctx.skillName, ctx.targetLevel);
  const topic = syllabus.find((t) => t.topicSlug === String(req.params.topicSlug).toLowerCase());
  if (!topic) {
    throw new AppError('Requested learning topic was not found in syllabus.', 404, 'TOPIC_NOT_FOUND');
  }

  const lesson = await getOrGenerateLesson({ skillName: ctx.skillName, topic, level });

  // Strip MCQ correctIndex before sending to learner so optional knowledge check stays genuine
  const sanitizedLesson = {
    ...lesson,
    knowledgeCheck: {
      conceptualPrompt: lesson.knowledgeCheck?.conceptualPrompt || '',
      conceptualHint: lesson.knowledgeCheck?.conceptualHint || '',
      mcqs: (lesson.knowledgeCheck?.mcqs || []).map((q) => ({
        id: q.id,
        prompt: q.prompt,
        options: q.options,
      })),
    },
  };

  // Track topic visit safely without affecting verified competency
  await upsertLearningProgress({
    userId: req.user.id,
    canonicalKey: ctx.canonicalKey,
    skillName: ctx.skillName,
    topicSlug: topic.topicSlug,
    topicTitle: topic.title,
    level,
    timeSpentSeconds: 0,
    markCompleted: false,
  });

  return res.json({
    ...ctx,
    topic,
    level,
    lesson: sanitizedLesson,
  });
});

export const saveTopicLearningProgress = asyncHandler(async (req, res) => {
  const ctx = await loadLearningContext(req.user.id, req.params.skillId);
  const syllabus = await getOrCreateSyllabus(ctx.skillName, ctx.targetLevel);
  const topic = syllabus.find((t) => t.topicSlug === String(req.params.topicSlug).toLowerCase());
  if (!topic) {
    throw new AppError('Requested learning topic was not found in syllabus.', 404, 'TOPIC_NOT_FOUND');
  }

  const { level, timeSpentSeconds, markCompleted, exerciseNotes } = req.body;
  const doc = await upsertLearningProgress({
    userId: req.user.id,
    canonicalKey: ctx.canonicalKey,
    skillName: ctx.skillName,
    topicSlug: topic.topicSlug,
    topicTitle: topic.title,
    level,
    timeSpentSeconds,
    markCompleted,
    exerciseNotes,
  });

  return res.json({
    message: markCompleted ? 'Topic marked completed (progress saved).' : 'Learning progress saved.',
    progress: buildLearningProgressSummary(doc.toObject ? doc.toObject() : doc, syllabus),
    verifiedProficiencyChanged: false,
  });
});

export const submitTopicKnowledgeCheck = asyncHandler(async (req, res) => {
  const ctx = await loadLearningContext(req.user.id, req.params.skillId);
  const syllabus = await getOrCreateSyllabus(ctx.skillName, ctx.targetLevel);
  const topic = syllabus.find((t) => t.topicSlug === String(req.params.topicSlug).toLowerCase());
  if (!topic) {
    throw new AppError('Requested learning topic was not found in syllabus.', 404, 'TOPIC_NOT_FOUND');
  }

  const { level, answers, conceptualResponse } = req.body;
  const lesson = await getOrGenerateLesson({ skillName: ctx.skillName, topic, level });
  const evaluation = evaluateOptionalKnowledgeCheck({ lesson, answers, conceptualResponse });

  const progressDoc = await LearningProgress.findOneAndUpdate(
    { user: req.user.id, canonicalKey: ctx.canonicalKey },
    {
      $setOnInsert: {
        user: req.user.id,
        canonicalKey: ctx.canonicalKey,
        skillName: ctx.skillName,
      },
      $set: {
        lastTopicSlug: topic.topicSlug,
        lastLevel: level,
        lastStudiedAt: new Date(),
      },
      $push: {
        knowledgeCheckAttempts: {
          topicSlug: topic.topicSlug,
          level,
          correctCount: evaluation.correctCount,
          totalQuestions: evaluation.totalQuestions,
          scorePercent: evaluation.scorePercent,
          conceptualResponse,
          feedback: evaluation.conceptualFeedback || evaluation.note,
          attemptedAt: new Date(),
        },
      },
    },
    { upsert: true, new: true }
  );

  return res.json({
    evaluation,
    progress: buildLearningProgressSummary(progressDoc.toObject ? progressDoc.toObject() : progressDoc, syllabus),
  });
});
