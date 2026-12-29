import express from 'express';
import {
  answerInterviewSchema,
  answerQuestion,
  getInterviewReport,
  listInterviewSessions,
  startInterview,
  startInterviewSchema,
} from '../controllers/interview.controller.js';
import { aiRateLimiter } from '../middleware/aiRateLimit.middleware.js';
import { protect } from '../middleware/auth.middleware.js';
import { validateBody } from '../middleware/validate.middleware.js';

const router = express.Router();

router.use(protect);

router.get('/', listInterviewSessions);
router.post('/start', aiRateLimiter, validateBody(startInterviewSchema), startInterview);
router.post('/answer', aiRateLimiter, validateBody(answerInterviewSchema), answerQuestion);
router.get('/:id/report', getInterviewReport);

export default router;
