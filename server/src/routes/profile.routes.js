import express from 'express';
import { getCareerDna, patchCareerDna, saveCareerDna } from '../controllers/profile.controller.js';
import { protect } from '../middleware/auth.middleware.js';
import { validateBody } from '../middleware/validate.middleware.js';
import { patchCareerDnaSchema, saveCareerDnaSchema } from '../validators/profile.validator.js';

const router = express.Router();

router.use(protect);

router.get('/dna', getCareerDna);
router.put('/dna', validateBody(saveCareerDnaSchema), saveCareerDna);
router.patch('/dna', validateBody(patchCareerDnaSchema), patchCareerDna);

export default router;
