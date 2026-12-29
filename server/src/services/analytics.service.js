import { CAREER_ROLES_SEED } from '../data/careerRoles.seed.js';
import { buildSkillEvidenceSummary } from './careerDna.service.js';
import { computeCareerMappingReport } from './careerMapping.service.js';
import { computeSkillGapMatrix } from './competency.service.js';

export const READINESS_INDEX_DOCUMENTATION = {
  formula:
    'Readiness Index = (Competency Coverage * 0.30) + (Evidence Completeness * 0.25) + (Execution & Projects * 0.20) + (Resume Alignment * 0.15) + (Interview Performance * 0.10)',
  note: 'Career Interest Fit, Skill Proficiency, and Hiring Readiness are measured separately. Unmeasured assets (e.g., no resume scan or mock interview yet) contribute 0 and are flagged as unmeasured rather than estimated.',
};

/**
 * Computes the complete Career Readiness Index and real-data Dashboard analytics.
 */
export const computeDashboardAnalytics = ({
  profile = null,
  competencyRecords = [],
  matchReport = null,
  roadmaps = [],
  assessments = [],
  evidenceRecords = [],
  resumes = [],
  jobReports = [],
  snapshots = [],
  conversations = [],
  interviews = [],
  roles = CAREER_ROLES_SEED,
}) => {
  if (!profile) {
    return {
      hasProfile: false,
      readinessIndex: {
        score: 0,
        documentation: READINESS_INDEX_DOCUMENTATION,
        components: [],
      },
      separatedMeasurements: {
        careerInterestFit: null,
        skillProficiencyCoverage: null,
        hiringReadinessIndex: 0,
      },
      recommendedNextAction: {
        title: 'Complete Your Career DNA Profile',
        description: 'Provide your background, technical capabilities, projects, and work preferences to unlock deterministic career mapping.',
        route: '/onboarding',
        cta: 'Build Career DNA',
      },
    };
  }

  // Ensure deterministic match & skill-gap context even if user hasn't opened Career Mapping yet
  const computedReport = matchReport || computeCareerMappingReport(profile, competencyRecords, roles);
  const primary = computedReport.primaryMatch;

  const targetRole =
    roles.find((r) => r.title.toLowerCase() === (profile.careerGoal || '').toLowerCase()) ||
    roles.find((r) => r.slug === primary?.slug) ||
    roles[0];

  const targetMatch =
    computedReport.allRankedRoles?.find((r) => r.slug === targetRole.slug) || primary;

  const skillGap = computeSkillGapMatrix(profile, competencyRecords, targetRole);
  const skillSummary = buildSkillEvidenceSummary(profile);

  // Active Roadmap Metrics
  const activeRoadmap = roadmaps[0] || null;
  const totalMilestones = activeRoadmap?.milestones?.length || 0;
  const completedMilestones = activeRoadmap ? activeRoadmap.milestones.filter((m) => m.completed).length : 0;
  const roadmapCompletionPercent = totalMilestones > 0 ? Math.round((completedMilestones / totalMilestones) * 100) : 0;
  const nextMilestone = activeRoadmap?.milestones?.find((m) => !m.completed) || null;

  // Project Completion & Evaluation Metrics
  const dnaProjectsCount = profile.projects?.length || 0;
  const evaluatedProjects = evidenceRecords.filter((e) => e.evidenceType === 'project' && e.evaluation?.overallScore != null);
  const avgProjectScore = evaluatedProjects.length > 0
    ? Math.round(evaluatedProjects.reduce((s, e) => s + e.evaluation.overallScore, 0) / evaluatedProjects.length)
    : null;
  const projectExecutionScore = dnaProjectsCount > 0
    ? Math.round((Math.min(1, dnaProjectsCount / (targetRole.projectExpectations?.minimumCount || 2)) * 60) + ((avgProjectScore ?? 40) * 0.4))
    : 0;

  const executionScore = activeRoadmap
    ? Math.round(roadmapCompletionPercent * 0.5 + projectExecutionScore * 0.5)
    : projectExecutionScore;

  // Resume & Interview Metrics (strictly from real records; 0 when unmeasured)
  const latestResume = resumes[0] || null;
  const resumeScore = latestResume ? latestResume.score : 0;

  const completedInterviews = interviews.filter((i) => i.status === 'completed' && i.finalReport?.overallScore != null);
  const latestInterview = completedInterviews[0] || null;
  const interviewScore100 = latestInterview ? Math.round(latestInterview.finalReport.overallScore * 10) : 0;

  const competencyCoverage = skillGap.summary.coveragePercent;
  const evidenceCompleteness = targetMatch?.evidenceCompleteness ?? profile.dnaCompleteness?.evidenceCoverageRatio ?? 0;

  const readinessScore = Math.round(
    competencyCoverage * 0.30 +
    evidenceCompleteness * 0.25 +
    executionScore * 0.20 +
    resumeScore * 0.15 +
    interviewScore100 * 0.10
  );

  const components = [
    {
      key: 'competencyCoverage',
      label: 'Competency Coverage',
      weight: 0.30,
      score: competencyCoverage,
      measured: true,
      detail: `${skillGap.summary.metCount}/${skillGap.summary.totalCompetencies} target competencies met`,
    },
    {
      key: 'evidenceCompleteness',
      label: 'Evidence Completeness',
      weight: 0.25,
      score: evidenceCompleteness,
      measured: skillSummary.totalSkills > 0,
      detail: `${skillSummary.demonstratedCount}/${skillSummary.totalSkills} skills backed by projects/assessments`,
    },
    {
      key: 'executionAndProjects',
      label: 'Roadmap & Project Execution',
      weight: 0.20,
      score: executionScore,
      measured: Boolean(activeRoadmap || dnaProjectsCount > 0),
      detail: `${completedMilestones}/${totalMilestones} roadmap phases • ${dnaProjectsCount} project(s)`,
    },
    {
      key: 'resumeAlignment',
      label: 'Resume Alignment (Heuristic)',
      weight: 0.15,
      score: resumeScore,
      measured: Boolean(latestResume),
      detail: latestResume ? `${latestResume.score}/100 for ${latestResume.targetRoleTitle}` : 'Not scanned yet',
    },
    {
      key: 'interviewPerformance',
      label: 'Mock Interview Readiness',
      weight: 0.10,
      score: interviewScore100,
      measured: Boolean(latestInterview),
      detail: latestInterview ? `${latestInterview.finalReport.overallScore}/10 avg (${latestInterview.type})` : 'No completed mock interview yet',
    },
  ];

  // Critical Skill Gaps (top 5)
  const criticalSkillGaps = skillGap.matrix
    .filter((m) => m.gap > 0)
    .slice(0, 5)
    .map((m) => ({
      skillName: m.skillName,
      canonicalKey: m.canonicalKey,
      currentLevel: m.currentLevel,
      targetLevel: m.targetLevel,
      gap: m.gap,
      priorityTier: m.priorityTier,
      evidenceStatus: m.evidenceStatus,
    }));

  // Deterministic Recommended Next Action
  let recommendedNextAction;
  if ((profile.dnaCompleteness?.overallScore || 0) < 60) {
    recommendedNextAction = {
      title: 'Strengthen Your Career DNA Evidence',
      description: `Career DNA completeness is ${profile.dnaCompleteness?.overallScore || 0}%. Add projects, GitHub links, or academic/internship details.`,
      route: '/profile',
      cta: 'Update Career DNA',
    };
  } else if (criticalSkillGaps.length > 0 && skillSummary.assessedCount === 0) {
    recommendedNextAction = {
      title: `Verify ${criticalSkillGaps[0].skillName} Proficiency`,
      description: `Take a practical quiz or coding check for ${criticalSkillGaps[0].skillName} (${criticalSkillGaps[0].priorityTier} priority for ${targetRole.title}).`,
      route: '/skills',
      cta: 'Open Skill Gap & Tests',
    };
  } else if (!activeRoadmap) {
    recommendedNextAction = {
      title: `Generate Your ${targetRole.title} Roadmap`,
      description: 'Build a prerequisite-ordered curriculum tailored to your remaining skill gaps and weekly hours.',
      route: '/roadmaps',
      cta: 'Create Roadmap',
    };
  } else if (!latestResume) {
    recommendedNextAction = {
      title: 'Scan Your Resume Against Target Role',
      description: 'Upload your PDF/DOCX resume to check keyword coverage, unsupported claims, and portfolio completeness.',
      route: '/resume',
      cta: 'Analyze Resume',
    };
  } else if (!latestInterview) {
    recommendedNextAction = {
      title: `Run a ${targetRole.title} Mock Interview`,
      description: 'Practice structured technical/behavioral questions calibrated to your remaining competency gaps.',
      route: '/interview',
      cta: 'Start Mock Interview',
    };
  } else if (nextMilestone) {
    recommendedNextAction = {
      title: `Continue: ${nextMilestone.topic}`,
      description: `${nextMilestone.estimatedTime || 'Next milestone'} — complete exercises and attach project evidence.`,
      route: '/roadmaps',
      cta: 'View Roadmap',
    };
  } else {
    recommendedNextAction = {
      title: 'Compare Against Live or Target Job Descriptions',
      description: 'Test your readiness against real role postings in Job Market Intelligence.',
      route: '/jobs',
      cta: 'Analyze Job Fit',
    };
  }

  const latestJob = jobReports[0] || null;

  return {
    hasProfile: true,
    targetRole: {
      slug: targetRole.slug,
      title: targetRole.title,
      primaryRecommendedTitle: primary?.title || targetRole.title,
    },
    careerAlignment: {
      overallAlignment: targetMatch?.scores?.overallAlignment ?? 0,
      confidenceLabel: targetMatch?.confidenceLabel || 'Low',
      scores: targetMatch?.scores || null,
    },
    separatedMeasurements: {
      careerInterestFit: targetMatch?.scores?.interestFit ?? null,
      skillProficiencyCoverage: competencyCoverage,
      hiringReadinessIndex: readinessScore,
    },
    readinessIndex: {
      score: readinessScore,
      documentation: READINESS_INDEX_DOCUMENTATION,
      components,
    },
    dnaCompleteness: profile.dnaCompleteness,
    competencyCoverage: {
      percent: competencyCoverage,
      metCount: skillGap.summary.metCount,
      totalCount: skillGap.summary.totalCompetencies,
      unverifiedCount: skillGap.summary.unverifiedCount,
    },
    evidenceCompleteness: {
      percent: evidenceCompleteness,
      demonstratedSkills: skillSummary.demonstratedCount,
      totalSkills: skillSummary.totalSkills,
    },
    criticalSkillGaps,
    learningProgress: activeRoadmap
      ? {
          roadmapId: activeRoadmap._id,
          targetCareer: activeRoadmap.targetCareer,
          completionPercent: roadmapCompletionPercent,
          completedMilestones,
          totalMilestones,
          loggedHours: activeRoadmap.totalLoggedHours || 0,
          estimatedHours: activeRoadmap.totalEstimatedHours || 0,
          nextMilestone: nextMilestone ? nextMilestone.topic : 'All milestones completed',
        }
      : null,
    projectCompletion: {
      totalProjects: dnaProjectsCount,
      evaluatedCount: evaluatedProjects.length,
      averageEvaluationScore: avgProjectScore,
    },
    assessmentHistory: assessments.slice(0, 5).map((a) => ({
      id: a._id,
      skillName: a.skillName,
      type: a.assessmentType,
      scorePercent: a.scorePercent,
      awardedLevel: a.awardedLevel,
      completedAt: a.completedAt || a.createdAt,
    })),
    resumeAlignment: latestResume
      ? {
          fileName: latestResume.fileName,
          score: latestResume.score,
          targetRoleTitle: latestResume.targetRoleTitle,
          missingKeywordsCount: latestResume.recommendations?.missingKeywords?.length || 0,
          unsupportedClaimsCount: latestResume.unsupportedClaims?.length || 0,
        }
      : null,
    jobCompatibility: latestJob
      ? {
          jobTitle: latestJob.jobTitle,
          company: latestJob.company,
          overallScore: latestJob.overallCompatibilityScore,
          mustHaveCoverage: latestJob.mustHaveCoveragePercent,
          freshnessLabel: latestJob.freshnessLabel,
        }
      : null,
    recommendedNextAction,
    progressHistory: snapshots
      .slice()
      .reverse()
      .map((s) => ({
        date: s.createdAt,
        dnaCompleteness: s.dnaCompleteness,
        careerAlignment: s.careerAlignmentScore,
        evidenceCompleteness: s.evidenceCompleteness,
        readinessIndex: s.readinessIndex,
        roadmapCompletion: s.roadmapCompletion,
        resumeAlignment: s.resumeAlignment,
        trigger: s.trigger,
      })),
    recentChats: conversations.slice(0, 4).map((c) => ({
      _id: c._id,
      title: c.title,
      updatedAt: c.updatedAt,
    })),
  };
};
