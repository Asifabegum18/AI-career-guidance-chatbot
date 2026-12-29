import express from 'express';
import {
  adaptRoadmap,
  evaluateProject,
  generateRoadmap,
  getRecommendedProjects,
  getRoadmaps,
  updateMilestoneProgress,
} from '../controllers/roadmap.controller.js';
import { protect } from '../middleware/auth.middleware.js';
import { validateBody } from '../middleware/validate.middleware.js';
import {
  evaluateProjectSchema,
  generateRoadmapSchema,
  updateProgressSchema,
} from '../validators/roadmap.validator.js';

const router = express.Router();

router.use(protect);

router.post('/generate', validateBody(generateRoadmapSchema), generateRoadmap);
router.get('/', getRoadmaps);
router.put('/progress', validateBody(updateProgressSchema), updateMilestoneProgress);
router.post('/:id/adapt', adaptRoadmap);
router.get('/projects', getRecommendedProjects);
router.post('/projects/evaluate', validateBody(evaluateProjectSchema), evaluateProject);

export default router;
