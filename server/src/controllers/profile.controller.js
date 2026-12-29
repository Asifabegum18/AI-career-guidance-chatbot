import CareerProfile from '../models/CareerProfile.js';
import CompetencyRecord from '../models/CompetencyRecord.js';
import ProgressSnapshot from '../models/ProgressSnapshot.js';
import User from '../models/User.js';
import {
  CAPABILITY_DOMAINS,
  buildSkillEvidenceSummary,
  computeDnaCompleteness,
  normalizeCareerDnaInput,
  resolveCanonicalCareerStage,
} from '../services/careerDna.service.js';
import { asyncHandler } from '../utils/apiResponse.js';
import { AppError } from '../utils/AppError.js';

const syncCompetencyRecords = async (userId, dna) => {
  const operations = [];
  for (const domain of CAPABILITY_DOMAINS) {
    for (const entry of dna.technicalCapabilities?.[domain] || []) {
      const effectiveLevel = entry.verifiedLevel !== null && entry.verifiedLevel !== undefined
        ? entry.verifiedLevel
        : Math.min(2, entry.selfReportedLevel || 0);

      operations.push({
        updateOne: {
          filter: { user: userId, canonicalKey: entry.canonicalKey },
          update: {
            $set: {
              skillName: entry.name,
              domain,
              selfReportedLevel: entry.selfReportedLevel ?? 1,
              verifiedLevel: entry.verifiedLevel ?? null,
              effectiveLevel,
              confidence: entry.confidence || 'low',
            },
            $setOnInsert: {
              user: userId,
              canonicalKey: entry.canonicalKey,
              evidenceSources: [{
                sourceType: 'self_report',
                label: 'Career DNA Profile',
                awardedLevel: entry.selfReportedLevel ?? 1,
              }],
            },
          },
          upsert: true,
        },
      });
    }
  }

  if (operations.length > 0) {
    await CompetencyRecord.bulkWrite(operations);
  }
};

export const upsertCareerDnaForUser = async (userId, payload) => {
  const existingProfile = await CareerProfile.findOne({ user: userId });
  const normalized = normalizeCareerDnaInput(payload, existingProfile);

  let profile;
  if (existingProfile) {
    Object.assign(existingProfile, normalized);
    existingProfile.dnaVersion = (existingProfile.dnaVersion || 1) + 1;
    profile = await existingProfile.save();
  } else {
    profile = await CareerProfile.create({
      user: userId,
      ...normalized,
    });
  }

  await User.findByIdAndUpdate(userId, {
    isOnboarded: true,
    profileCompleteness: normalized.dnaCompleteness.overallScore,
    lastActiveAt: new Date(),
  });

  await syncCompetencyRecords(userId, normalized);

  await ProgressSnapshot.create({
    user: userId,
    targetRole: normalized.careerGoal,
    dnaCompleteness: normalized.dnaCompleteness.overallScore,
    evidenceCompleteness: normalized.dnaCompleteness.evidenceCoverageRatio,
    trigger: 'dna_update',
  });

  return profile;
};

export const getCareerDna = asyncHandler(async (req, res) => {
  const profile = await CareerProfile.findOne({ user: req.user.id });
  if (!profile) {
    throw new AppError('Career DNA profile not found. Complete onboarding first.', 404, 'PROFILE_NOT_FOUND');
  }

  const plainProfile = profile.toObject();
  const canonicalStage = resolveCanonicalCareerStage(plainProfile.careerStage, plainProfile.experienceLevel);
  const needsLegacyMigration = plainProfile.careerStage !== canonicalStage || (plainProfile.dnaVersion || 1) < 3;

  const responseProfile = needsLegacyMigration
    ? {
        ...plainProfile,
        careerStage: canonicalStage,
        dnaCompleteness: computeDnaCompleteness({ ...plainProfile, careerStage: canonicalStage }),
      }
    : plainProfile;

  const evidenceSummary = buildSkillEvidenceSummary(responseProfile);
  return res.json({
    profile: responseProfile,
    completeness: responseProfile.dnaCompleteness,
    evidenceSummary,
    followUpQuestions: responseProfile.dnaCompleteness?.missingFields || [],
  });
});

export const saveCareerDna = asyncHandler(async (req, res) => {
  const profile = await upsertCareerDnaForUser(req.user.id, req.body);
  const evidenceSummary = buildSkillEvidenceSummary(profile);

  return res.json({
    message: 'Career DNA profile saved successfully',
    profile,
    completeness: profile.dnaCompleteness,
    evidenceSummary,
    followUpQuestions: profile.dnaCompleteness?.missingFields || [],
  });
});

export const patchCareerDna = asyncHandler(async (req, res) => {
  const existingProfile = await CareerProfile.findOne({ user: req.user.id });
  if (!existingProfile) {
    throw new AppError('Career DNA profile not found. Create your profile first.', 404, 'PROFILE_NOT_FOUND');
  }

  const mergedPayload = {
    ...existingProfile.toObject(),
    ...req.body,
    education: req.body.education
      ? { ...existingProfile.education?.toObject?.(), ...req.body.education }
      : existingProfile.education,
    careerPreferences: req.body.careerPreferences
      ? { ...existingProfile.careerPreferences?.toObject?.(), ...req.body.careerPreferences }
      : existingProfile.careerPreferences,
    workPreferences: req.body.workPreferences
      ? { ...existingProfile.workPreferences?.toObject?.(), ...req.body.workPreferences }
      : existingProfile.workPreferences,
    githubProfile: req.body.githubProfile
      ? { ...existingProfile.githubProfile?.toObject?.(), ...req.body.githubProfile }
      : existingProfile.githubProfile,
    professionalContext: req.body.professionalContext
      ? { ...existingProfile.professionalContext?.toObject?.(), ...req.body.professionalContext }
      : existingProfile.professionalContext,
    transitionContext: req.body.transitionContext
      ? { ...existingProfile.transitionContext?.toObject?.(), ...req.body.transitionContext }
      : existingProfile.transitionContext,
    learningHistory: req.body.learningHistory
      ? { ...existingProfile.learningHistory?.toObject?.(), ...req.body.learningHistory }
      : existingProfile.learningHistory,
  };

  const profile = await upsertCareerDnaForUser(req.user.id, mergedPayload);
  const evidenceSummary = buildSkillEvidenceSummary(profile);

  return res.json({
    message: 'Career DNA profile updated successfully',
    profile,
    completeness: profile.dnaCompleteness,
    evidenceSummary,
    followUpQuestions: profile.dnaCompleteness?.missingFields || [],
  });
});
