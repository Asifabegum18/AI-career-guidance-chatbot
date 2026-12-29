import express from 'express';
import { getDashboardAnalytics, recordReadinessSnapshot } from '../controllers/analytics.controller.js';
import { protect } from '../middleware/auth.middleware.js';

const router = express.Router();

router.use(protect);

router.get('/dashboard', getDashboardAnalytics);
router.post('/snapshot', recordReadinessSnapshot);

export default router;
