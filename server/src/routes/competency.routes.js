import express from 'express';
import {
  getActiveAttempts,
  getAssessmentHistory,
  getAssessmentResultById,
  getAttemptById,
  getCompetencyEvidenceHistory,
  getLearningSyllabus,
  getLearningTopicLesson,
  getSkillGapMatrix,
  runSampleCodeTests,
  saveAttemptProgress,
  saveTopicLearningProgress,
  startPersistentAssessment,
  startSkillAssessment,
  submitEvidence,
  submitPersistentAttempt,
  submitSkillAssessment,
  submitTopicKnowledgeCheck,
  updateSelfAssessment,
} from '../controllers/competency.controller.js';
import { protect } from '../middleware/auth.middleware.js';
import { aiRateLimiter } from '../middleware/aiRateLimit.middleware.js';
import { validateBody } from '../middleware/validate.middleware.js';
import {
  knowledgeCheckSchema,
  learningProgressSchema,
  runCodeSchema,
  saveAttemptProgressSchema,
  selfAssessSchema,
  startAssessmentSchema,
  submitAssessmentSchema,
  submitAttemptSchema,
  submitEvidenceSchema,
} from '../validators/competency.validator.js';

const router = express.Router();

router.use(protect);

router.get('/matrix', getSkillGapMatrix);
router.post('/self-assess', validateBody(selfAssessSchema), updateSelfAssessment);

// Backward-compatible direct assessment routes
router.post('/assessment/start', validateBody(startAssessmentSchema), startSkillAssessment);
router.post('/assessment/submit', validateBody(submitAssessmentSchema), submitSkillAssessment);

// Full Persistent Multi-Modal Assessment Engine routes
router.post('/assessments/start', validateBody(startAssessmentSchema), startPersistentAssessment);
router.get('/assessments/active', getActiveAttempts);
router.get('/assessments/history', getAssessmentHistory);
router.get('/assessments/results/:resultId', getAssessmentResultById);
router.get('/assessments/attempts/:attemptId', getAttemptById);
router.patch('/assessments/attempts/:attemptId/progress', validateBody(saveAttemptProgressSchema), saveAttemptProgress);
router.post('/assessments/attempts/:attemptId/run-code', validateBody(runCodeSchema), runSampleCodeTests);
router.post('/assessments/attempts/:attemptId/submit', aiRateLimiter, validateBody(submitAttemptSchema), submitPersistentAttempt);

router.get('/evidence', getCompetencyEvidenceHistory);
router.post('/evidence', validateBody(submitEvidenceSchema), submitEvidence);

// Interactive Concept Learning Curriculum & Progress routes
router.get('/learn/:skillId/syllabus', getLearningSyllabus);
router.get('/learn/:skillId/topics/:topicSlug', getLearningTopicLesson);
router.post('/learn/:skillId/topics/:topicSlug/progress', validateBody(learningProgressSchema), saveTopicLearningProgress);
router.post('/learn/:skillId/topics/:topicSlug/knowledge-check', validateBody(knowledgeCheckSchema), submitTopicKnowledgeCheck);

export default router;
