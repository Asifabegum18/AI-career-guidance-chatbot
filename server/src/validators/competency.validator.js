import { z } from 'zod';

export const selfAssessSchema = z.object({
  skillName: z.string().trim().min(1).max(80),
  selfReportedLevel: z.number().int().min(0).max(5),
});

export const startAssessmentSchema = z.object({
  skillName: z.string().trim().min(1).max(80),
  assessmentType: z.enum(['quiz', 'conceptual', 'coding']),
  difficulty: z.enum(['Beginner', 'Intermediate', 'Advanced']).optional(),
  targetLevel: z.number().int().min(1).max(5).optional(),
  resumeAttemptId: z.string().trim().optional(),
});

const answerItemSchema = z.object({
  questionId: z.string().trim().min(1),
  selectedOption: z.number().int().min(0).max(10).nullable().optional(),
  selectedOptions: z.array(z.number().int().min(0).max(10)).optional().default([]),
  responseText: z.string().max(20000).optional().default(''),
  language: z.string().trim().max(30).optional(),
});

export const submitAssessmentSchema = z.object({
  skillName: z.string().trim().min(1).max(80),
  assessmentType: z.enum(['quiz', 'conceptual', 'coding']),
  answers: z.array(answerItemSchema).min(1),
});

export const saveAttemptProgressSchema = z.object({
  currentQuestionIndex: z.number().int().min(0).max(50).optional(),
  elapsedSeconds: z.number().int().min(0).max(36000).optional(),
  selectedLanguage: z.enum(['javascript', 'python', 'sql']).optional(),
  status: z.enum(['in_progress', 'paused']).optional(),
  draftResponses: z.array(answerItemSchema).optional(),
});

export const runCodeSchema = z.object({
  questionId: z.string().trim().min(1),
  code: z.string().max(20000),
  language: z.enum(['javascript', 'python', 'sql']).default('javascript'),
});

export const submitAttemptSchema = z.object({
  selectedLanguage: z.enum(['javascript', 'python', 'sql']).optional(),
  elapsedSeconds: z.number().int().min(0).max(36000).optional(),
  answers: z.array(answerItemSchema).min(1),
});

export const submitEvidenceSchema = z.object({
  evidenceType: z.enum(['project', 'github_repo', 'internship', 'work_experience', 'certification', 'portfolio']),
  title: z.string().trim().min(2).max(160),
  description: z.string().trim().min(10).max(2000),
  url: z.string().trim().max(500).optional().default(''),
  skillsClaimed: z.array(z.string().trim().min(1).max(80)).min(1),
  hasTests: z.boolean().optional().default(false),
  hasDeployment: z.boolean().optional().default(false),
  hasMeasurableOutcome: z.boolean().optional().default(false),
});

export const learningProgressSchema = z.object({
  level: z.enum(['Beginner', 'Intermediate', 'Advanced']).optional().default('Beginner'),
  timeSpentSeconds: z.number().int().min(0).max(3600).optional().default(0),
  markCompleted: z.boolean().optional().default(false),
  exerciseNotes: z.string().max(4000).optional().default(''),
});

export const knowledgeCheckSchema = z.object({
  level: z.enum(['Beginner', 'Intermediate', 'Advanced']).optional().default('Beginner'),
  answers: z.array(z.object({
    questionId: z.string().trim().min(1),
    selectedOption: z.number().int().min(0).max(10).nullable().optional(),
  })).optional().default([]),
  conceptualResponse: z.string().max(4000).optional().default(''),
});
