import express from 'express';
import {
  analyzeSkillGap,
  compareCareers,
  getLatestCareerReport,
  listCareerRoles,
  recommendCareers,
  runCareerMapping,
  simulateCareer,
} from '../controllers/career.controller.js';
import { protect } from '../middleware/auth.middleware.js';
import { validateBody } from '../middleware/validate.middleware.js';
import {
  compareCareersSchema,
  runMappingSchema,
  simulateCareerSchema,
} from '../validators/career.validator.js';

const router = express.Router();

router.use(protect);

router.get('/roles', listCareerRoles);
router.post('/map', validateBody(runMappingSchema), runCareerMapping);
router.get('/report/latest', getLatestCareerReport);
router.post('/compare', validateBody(compareCareersSchema), compareCareers);
router.post('/simulate', validateBody(simulateCareerSchema), simulateCareer);

// Legacy-compatible deterministic endpoints
router.post('/analyze', analyzeSkillGap);
router.post('/recommend', recommendCareers);

export default router;
