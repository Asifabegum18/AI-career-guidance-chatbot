import { z } from 'zod';
import CareerMatchReport from '../models/CareerMatchReport.js';
import InterviewSession from '../models/InterviewSession.js';
import {
  PROMPT_VERSIONS,
  executeStructuredAI,
  interviewEvalSchema,
  interviewReportSchema,
} from '../services/ai.service.js';
import { asyncHandler, assertValidObjectId } from '../utils/apiResponse.js';
import { AppError } from '../utils/AppError.js';
import { getInterviewPrompt } from '../utils/prompts/interviewPrompt.js';

export const startInterviewSchema = z.object({
  career: z.string().trim().min(2).max(120),
  difficulty: z.enum(['Entry', 'Intermediate', 'Senior']),
  type: z.enum(['Technical', 'Behavioral', 'HR', 'Mixed']),
});

export const answerInterviewSchema = z.object({
  sessionId: z.string().trim().min(1),
  answer: z.string().trim().min(5, 'Provide a fuller interview response').max(5000),
});

export const listInterviewSessions = asyncHandler(async (req, res) => {
  const sessions = await InterviewSession.find({ user: req.user.id })
    .select('career difficulty type status finalReport.overallScore createdAt')
    .sort({ createdAt: -1 })
    .limit(15);
  return res.json(sessions);
});

export const startInterview = asyncHandler(async (req, res) => {
  const { career, difficulty, type } = req.body;

  const latestMatch = await CareerMatchReport.findOne({ user: req.user.id }).sort({ createdAt: -1 });
  const focusSkills = (latestMatch?.primaryMatch?.missingCompetencies || [])
    .slice(0, 3)
    .map((m) => m.skillName);

  const prompt = getInterviewPrompt('start', { career, difficulty, type, focusSkills });
  const aiResult = await executeStructuredAI({
    prompt,
    systemInstruction: 'You are an experienced technical interviewer. Ask concise, realistic questions.',
    type: 'interview-start',
    promptVersion: PROMPT_VERSIONS.interviewStart,
    fallbackDetails: { career, difficulty, type, focusSkills },
  });

  const session = await InterviewSession.create({
    user: req.user.id,
    career,
    difficulty,
    type,
    questions: [{ question: aiResult.data }],
    currentQuestionIndex: 0,
    status: 'ongoing',
  });

  return res.status(201).json(session);
});

export const answerQuestion = asyncHandler(async (req, res) => {
  const { sessionId, answer } = req.body;
  assertValidObjectId(sessionId, 'Interview Session ID');

  const session = await InterviewSession.findOne({ _id: sessionId, user: req.user.id });
  if (!session || session.status === 'completed') {
    throw new AppError('Active interview session not found.', 404, 'INTERVIEW_NOT_FOUND');
  }

  const currentIndex = session.currentQuestionIndex;
  const currentQuestion = session.questions[currentIndex];

  const prompt = getInterviewPrompt('evaluate', {
    question: currentQuestion.question,
    answer,
    career: session.career,
    difficulty: session.difficulty,
    type: session.type,
    questionIndex: currentIndex,
  });

  const evalResult = await executeStructuredAI({
    prompt,
    systemInstruction: 'You are a rigorous corporate interviewer and evaluator.',
    type: 'interview-evaluate',
    promptVersion: PROMPT_VERSIONS.interviewEvaluate,
    schema: interviewEvalSchema,
    fallbackDetails: {
      question: currentQuestion.question,
      answer,
      career: session.career,
      difficulty: session.difficulty,
      type: session.type,
      questionIndex: currentIndex,
    },
  });

  currentQuestion.userAnswer = answer;
  currentQuestion.feedback = evalResult.data.feedback;
  currentQuestion.score = evalResult.data.score;

  if (currentIndex >= 2 || !evalResult.data.nextQuestion) {
    session.status = 'completed';

    // Deterministic overallScore aggregation from per-question scores
    const validScores = session.questions.map((q) => Number(q.score)).filter((n) => Number.isFinite(n));
    const deterministicAvg = validScores.length > 0
      ? Number((validScores.reduce((a, b) => a + b, 0) / validScores.length).toFixed(1))
      : 0;

    const cleanQuestionsForReport = session.questions.map((q) => ({
      question: q.question,
      userAnswer: q.userAnswer,
      score: q.score,
      feedback: q.feedback,
    }));

    const reportPrompt = getInterviewPrompt('report', { questions: cleanQuestionsForReport });
    const reportResult = await executeStructuredAI({
      prompt: reportPrompt,
      systemInstruction: 'You are a talent evaluation lead summarizing interview performance.',
      type: 'interview-report',
      promptVersion: PROMPT_VERSIONS.interviewReport,
      schema: interviewReportSchema,
      fallbackDetails: { career: session.career, questions: cleanQuestionsForReport },
    });

    session.finalReport = {
      overallScore: deterministicAvg,
      strengths: reportResult.data.strengths,
      improvements: reportResult.data.improvements,
      suggestions: reportResult.data.suggestions,
    };
  } else {
    session.questions.push({ question: evalResult.data.nextQuestion });
    session.currentQuestionIndex += 1;
  }

  await session.save();
  return res.json(session);
});

export const getInterviewReport = asyncHandler(async (req, res) => {
  assertValidObjectId(req.params.id, 'Interview Session ID');
  const session = await InterviewSession.findOne({ _id: req.params.id, user: req.user.id });
  if (!session) {
    throw new AppError('Interview session not found.', 404, 'INTERVIEW_NOT_FOUND');
  }
  return res.json(session);
});
