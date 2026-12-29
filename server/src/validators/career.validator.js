import { z } from 'zod';

const weightsSchema = z.object({
  interestFit: z.number().min(0).max(1),
  technicalCompetencyFit: z.number().min(0).max(1),
  evidenceStrength: z.number().min(0).max(1),
  entryLevelReadiness: z.number().min(0).max(1),
}).refine(
  (w) => w.interestFit + w.technicalCompetencyFit + w.evidenceStrength + w.entryLevelReadiness > 0,
  { message: 'At least one mapping weight must be positive' }
);

export const runMappingSchema = z.object({
  weights: weightsSchema.optional(),
});

export const compareCareersSchema = z.object({
  roleSlugs: z.array(z.string().trim().min(1)).min(2, 'Select at least 2 roles to compare').max(4, 'Compare up to 4 roles at a time'),
});

export const simulateCareerSchema = z.object({
  targetRoleSlug: z.string().trim().min(1, 'Target role is required'),
  hypotheticalSkills: z.array(z.string().trim().min(1)).max(15).optional().default([]),
  weeklyLearningTimeOverride: z.number().min(1).max(80).nullable().optional(),
});
