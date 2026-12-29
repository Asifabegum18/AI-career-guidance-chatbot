import express from 'express';
import multer from 'multer';
import {
  analyzeResume,
  deleteResumeAnalysis,
  getResumeHistory,
} from '../controllers/resume.controller.js';
import { protect } from '../middleware/auth.middleware.js';
import { AppError } from '../utils/AppError.js';

const router = express.Router();

const ALLOWED_EXTENSIONS = ['.pdf', '.docx', '.txt'];
const ALLOWED_MIMES = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain',
]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    const nameLower = (file.originalname || '').toLowerCase();
    const extOk = ALLOWED_EXTENSIONS.some((ext) => nameLower.endsWith(ext));
    const mimeOk = ALLOWED_MIMES.has((file.mimetype || '').toLowerCase());
    if (!extOk && !mimeOk) {
      return cb(new AppError('Only .pdf, .docx, and .txt resume files are permitted.', 400, 'UNSUPPORTED_FILE_TYPE'));
    }
    return cb(null, true);
  },
});

router.use(protect);

router.get('/', getResumeHistory);
router.post('/analyze', upload.single('resume'), analyzeResume);
router.delete('/:id', deleteResumeAnalysis);

export default router;
