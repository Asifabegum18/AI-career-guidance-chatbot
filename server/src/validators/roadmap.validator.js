import { z } from 'zod';

export const generateRoadmapSchema = z.object({
  targetCareer: z.string().trim().min(2).max(120),
  currentSkillLevel: z.string().trim().min(1).max(60).optional(),
  availableHours: z.number().min(1).max(80),
  duration: z.string().trim().min(2).max(40).optional().default('3 Months'),
});

export const updateProgressSchema = z.object({
  roadmapId: z.string().trim().min(1),
  milestoneId: z.string().trim().min(1),
  completed: z.boolean().optional(),
  loggedHoursDelta: z.number().min(0).max(200).optional(),
  evidenceSummary: z.string().trim().max(1000).optional(),
  artifactUrl: z.string().trim().max(500).optional(),
});

export const evaluateProjectSchema = z.object({
  title: z.string().trim().min(2).max(160),
  problemStatement: z.string().trim().min(10).max(2000),
  architectureNotes: z.string().trim().max(2000).optional().default(''),
  technologies: z.array(z.string().trim().min(1).max(80)).min(1),
  githubUrl: z.string().trim().max(500).optional().default(''),
  liveUrl: z.string().trim().max(500).optional().default(''),
  testingNotes: z.string().trim().max(1500).optional().default(''),
  documentationNotes: z.string().trim().max(1500).optional().default(''),
  measurableResults: z.string().trim().max(1500).optional().default(''),
});
