import express from 'express';
import { registerUser, loginUser, getMe, saveProfile } from '../controllers/auth.controller.js';
import { protect } from '../middleware/auth.middleware.js';
import { validateBody } from '../middleware/validate.middleware.js';
import { loginSchema, registerSchema } from '../validators/auth.validator.js';
import { saveCareerDnaSchema } from '../validators/profile.validator.js';

const router = express.Router();

router.post('/register', validateBody(registerSchema), registerUser);
router.post('/login', validateBody(loginSchema), loginUser);
router.get('/me', protect, getMe);
router.post('/profile', protect, validateBody(saveCareerDnaSchema), saveProfile);

export default router;
