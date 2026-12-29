import { z } from 'zod';

export const analyzeJobSchema = z.object({
  title: z.string().trim().min(2, 'Job title is required').max(160),
  company: z.string().trim().max(120).optional().default('Unspecified'),
  location: z.string().trim().max(120).optional().default(''),
  rawText: z.string().trim().min(30, 'Paste a full job description (at least 30 characters)').max(30000),
  sourceType: z.enum(['manual_paste', 'live_api', 'historical_saved']).optional().default('manual_paste'),
  sourceName: z.string().trim().max(120).optional().default('Manual User Input'),
  sourceUrl: z.string().trim().max(500).optional().default(''),
  externalJobId: z.string().trim().max(120).optional().default(''),
  retrievedAt: z.string().optional(),
});

export const searchLiveJobsSchema = z.object({
  query: z.string().trim().min(2).max(120),
  location: z.string().trim().max(120).optional().default(''),
  country: z.string().trim().max(5).optional().default('us'),
  limit: z.number().int().min(1).max(20).optional().default(10),
});
