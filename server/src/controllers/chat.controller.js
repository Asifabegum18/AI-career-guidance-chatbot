import { z } from 'zod';
import CareerMatchReport from '../models/CareerMatchReport.js';
import CareerProfile from '../models/CareerProfile.js';
import Conversation from '../models/Conversation.js';
import EvidenceRecord from '../models/EvidenceRecord.js';
import JobCompatibilityReport from '../models/JobCompatibilityReport.js';
import ResumeAnalysis from '../models/ResumeAnalysis.js';
import Roadmap from '../models/Roadmap.js';
import {
  PROMPT_VERSIONS,
  executeStructuredAI,
  sanitizeUntrustedText,
  trimConversationHistory,
} from '../services/ai.service.js';
import { asyncHandler, assertValidObjectId } from '../utils/apiResponse.js';
import { AppError } from '../utils/AppError.js';
import { getSystemPrompt } from '../utils/prompts/careerPrompt.js';

export const createMessageSchema = z.object({
  message: z.string().trim().min(1, 'Message content is required').max(4000),
  conversationId: z.string().trim().optional().nullable(),
});

export const renameConversationSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(120),
});

const loadAuthorizedMentorContext = async (userId) => {
  const [profile, latestMatchReport, activeRoadmap, latestResume, latestJobReport, evidenceRecords] = await Promise.all([
    CareerProfile.findOne({ user: userId }),
    CareerMatchReport.findOne({ user: userId }).sort({ createdAt: -1 }),
    Roadmap.findOne({ user: userId }).sort({ createdAt: -1 }),
    ResumeAnalysis.findOne({ user: userId }).sort({ createdAt: -1 }),
    JobCompatibilityReport.findOne({ user: userId }).sort({ createdAt: -1 }),
    EvidenceRecord.find({ user: userId }).sort({ createdAt: -1 }).limit(5),
  ]);

  return {
    profile,
    latestMatchReport,
    activeRoadmap,
    latestResume,
    latestJobReport,
    evidenceRecords,
  };
};

export const getConversations = asyncHandler(async (req, res) => {
  const chats = await Conversation.find({ user: req.user.id })
    .select('title createdAt updatedAt')
    .sort({ updatedAt: -1 });
  return res.json(chats);
});

export const getConversationById = asyncHandler(async (req, res) => {
  assertValidObjectId(req.params.id, 'Conversation ID');
  const chat = await Conversation.findOne({ _id: req.params.id, user: req.user.id });
  if (!chat) {
    throw new AppError('Conversation not found', 404, 'CONVERSATION_NOT_FOUND');
  }
  return res.json(chat);
});

export const createMessage = asyncHandler(async (req, res) => {
  const { message, conversationId } = req.body;

  let chat;
  if (conversationId) {
    assertValidObjectId(conversationId, 'Conversation ID');
    chat = await Conversation.findOne({ _id: conversationId, user: req.user.id });
    if (!chat) {
      throw new AppError('Conversation not found', 404, 'CONVERSATION_NOT_FOUND');
    }
  } else {
    chat = new Conversation({
      user: req.user.id,
      title: message.substring(0, 42) + (message.length > 42 ? '...' : ''),
      messages: [],
    });
  }

  const context = await loadAuthorizedMentorContext(req.user.id);
  const systemInstruction = getSystemPrompt(context);

  const candidateHistory = trimConversationHistory([
    ...chat.messages,
    { role: 'user', content: message },
  ]);

  const contextPrompt =
    candidateHistory
      .map((msg) =>
        msg.role === 'user'
          ? `User: ${sanitizeUntrustedText(msg.content, 2000)}`
          : `Mentor: ${msg.content}`
      )
      .join('\n') + '\nMentor:';

  const aiResult = await executeStructuredAI({
    prompt: contextPrompt,
    systemInstruction,
    type: 'chat',
    promptVersion: PROMPT_VERSIONS.careerMentor,
    fallbackDetails: { userMessage: message, context },
  });

  chat.messages.push({ role: 'user', content: message });
  chat.messages.push({
    role: 'model',
    content: aiResult.data,
    meta: {
      source: aiResult.meta.source,
      model: aiResult.meta.model,
      promptVersion: aiResult.meta.promptVersion,
    },
  });
  await chat.save();

  return res.json({ conversation: chat, reply: aiResult.data, meta: aiResult.meta });
});

export const regenerateLastReply = asyncHandler(async (req, res) => {
  assertValidObjectId(req.params.id, 'Conversation ID');
  const chat = await Conversation.findOne({ _id: req.params.id, user: req.user.id });
  if (!chat) {
    throw new AppError('Conversation not found', 404, 'CONVERSATION_NOT_FOUND');
  }

  // Remove trailing model message if present so user message is not duplicated
  if (chat.messages.length > 0 && chat.messages[chat.messages.length - 1].role === 'model') {
    chat.messages.pop();
  }

  const lastUserMsg = [...chat.messages].reverse().find((m) => m.role === 'user');
  if (!lastUserMsg) {
    throw new AppError('No user message found to regenerate response for.', 400, 'NO_USER_MESSAGE');
  }

  const context = await loadAuthorizedMentorContext(req.user.id);
  const systemInstruction = getSystemPrompt(context);
  const trimmed = trimConversationHistory(chat.messages);

  const contextPrompt =
    trimmed
      .map((msg) =>
        msg.role === 'user'
          ? `User: ${sanitizeUntrustedText(msg.content, 2000)}`
          : `Mentor: ${msg.content}`
      )
      .join('\n') + '\nMentor:';

  const aiResult = await executeStructuredAI({
    prompt: contextPrompt,
    systemInstruction,
    type: 'chat',
    promptVersion: PROMPT_VERSIONS.careerMentor,
    fallbackDetails: { userMessage: lastUserMsg.content, context },
  });

  chat.messages.push({
    role: 'model',
    content: aiResult.data,
    meta: {
      source: aiResult.meta.source,
      model: aiResult.meta.model,
      promptVersion: aiResult.meta.promptVersion,
    },
  });
  await chat.save();

  return res.json({ conversation: chat, reply: aiResult.data, meta: aiResult.meta });
});

export const renameConversation = asyncHandler(async (req, res) => {
  assertValidObjectId(req.params.id, 'Conversation ID');
  const chat = await Conversation.findOneAndUpdate(
    { _id: req.params.id, user: req.user.id },
    { $set: { title: req.body.title } },
    { new: true }
  );
  if (!chat) {
    throw new AppError('Conversation not found', 404, 'CONVERSATION_NOT_FOUND');
  }
  return res.json(chat);
});

export const deleteConversation = asyncHandler(async (req, res) => {
  assertValidObjectId(req.params.id, 'Conversation ID');
  const result = await Conversation.deleteOne({ _id: req.params.id, user: req.user.id });
  if (result.deletedCount === 0) {
    throw new AppError('Conversation not found', 404, 'CONVERSATION_NOT_FOUND');
  }
  return res.json({ message: 'Conversation deleted successfully' });
});
