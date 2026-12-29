import express from 'express';
import {
  analyzeJobDescription,
  deleteSavedJob,
  getMarketStatus,
  reevaluateSavedJob,
  searchLiveMarketJobs,
} from '../controllers/job.controller.js';
import { protect } from '../middleware/auth.middleware.js';
import { validateBody } from '../middleware/validate.middleware.js';
import { analyzeJobSchema, searchLiveJobsSchema } from '../validators/job.validator.js';

const router = express.Router();

router.use(protect);

router.get('/', getMarketStatus);
router.post('/search', validateBody(searchLiveJobsSchema), searchLiveMarketJobs);
router.post('/analyze', validateBody(analyzeJobSchema), analyzeJobDescription);
router.post('/:id/reevaluate', reevaluateSavedJob);
router.delete('/:id', deleteSavedJob);

export default router;
