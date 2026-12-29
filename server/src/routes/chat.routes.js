import express from 'express';
import {
  createMessage,
  createMessageSchema,
  deleteConversation,
  getConversationById,
  getConversations,
  regenerateLastReply,
  renameConversation,
  renameConversationSchema,
} from '../controllers/chat.controller.js';
import { aiRateLimiter } from '../middleware/aiRateLimit.middleware.js';
import { protect } from '../middleware/auth.middleware.js';
import { validateBody } from '../middleware/validate.middleware.js';

const router = express.Router();

router.use(protect);

router.get('/', getConversations);
router.get('/:id', getConversationById);
router.post('/', aiRateLimiter, validateBody(createMessageSchema), createMessage);
router.post('/:id/regenerate', aiRateLimiter, regenerateLastReply);
router.patch('/:id', validateBody(renameConversationSchema), renameConversation);
router.delete('/:id', deleteConversation);

export default router;
