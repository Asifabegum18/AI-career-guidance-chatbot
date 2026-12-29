import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Button } from '../components/common/Button';
import { CareerDnaEditor } from '../components/profile/CareerDnaEditor';
import { Onboarding } from '../pages/Onboarding';
import { Dashboard } from '../pages/Dashboard';
import { DiscoverCareers } from '../pages/DiscoverCareers';
import { SkillIntelligence } from '../pages/SkillIntelligence';
import * as apiModule from '../services/api';

const mockSaveCareerDna = vi.fn().mockResolvedValue({ profile: {} });

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    user: { id: 'u1', name: 'Priya', isOnboarded: true, profileCompleteness: 65 },
    profile: { careerGoal: 'AI Engineer', experienceLevel: 'Student', weeklyLearningTime: 10 },
    saveCareerDna: mockSaveCareerDna,
  }),
}));

vi.mock('../context/ToastContext', () => ({
  useToast: () => ({ addToast: vi.fn() }),
}));

describe('Frontend Components & Critical Workflows', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('Button handles click and disabled states accessibly', () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Save Action</Button>);
    fireEvent.click(screen.getByRole('button', { name: 'Save Action' }));
    expect(onClick).toHaveBeenCalledTimes(1);

    const onDisabledClick = vi.fn();
    render(<Button onClick={onDisabledClick} disabled>Locked</Button>);
    const lockedBtn = screen.getByRole('button', { name: 'Locked' });
    expect(lockedBtn).toBeDisabled();
    fireEvent.click(lockedBtn);
    expect(onDisabledClick).not.toHaveBeenCalled();
  });

  it('CareerDnaEditor switches sections, adds capabilities, and submits normalized payload', () => {
    const onSubmit = vi.fn();
    render(
      <CareerDnaEditor
        mode="editor"
        initialProfile={{
          education: { degree: 'B.Tech', department: 'CS', college: 'MIT', graduationYear: 2026 },
          careerGoal: 'AI Engineer',
          experienceLevel: 'Student',
          weeklyLearningTime: 10,
        }}
        onSubmit={onSubmit}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Capabilities' }));
    const input = screen.getByPlaceholderText(/Python, JavaScript, Java/i);
    fireEvent.change(input, { target: { value: 'Python' } });
    fireEvent.click(screen.getAllByRole('button', { name: 'Add' })[0]);

    expect(screen.getByText('Python')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Save Career DNA Changes/i }));
    expect(onSubmit).toHaveBeenCalledTimes(1);
    const submitted = onSubmit.mock.calls[0][0];
    expect(submitted.technicalCapabilities.programmingLanguages[0].name).toBe('Python');
    expect(submitted.technicalCapabilities.programmingLanguages[0].evidenceStatus).toBe('self_reported_only');
  });

  it('Dashboard renders real Readiness Index data and unmeasured badges without mock fallbacks', async () => {
    vi.spyOn(apiModule.analyticsAPI, 'getDashboard').mockResolvedValue({
      data: {
        hasProfile: true,
        targetRole: { slug: 'ai-engineer', title: 'AI Engineer', primaryRecommendedTitle: 'AI Engineer' },
        careerAlignment: { overallAlignment: 58, confidenceLabel: 'Moderate' },
        separatedMeasurements: {
          careerInterestFit: 80,
          skillProficiencyCoverage: 42,
          hiringReadinessIndex: 47,
        },
        readinessIndex: {
          score: 47,
          documentation: { formula: 'Weighted formula', note: 'Separated measurements' },
          components: [
            { key: 'competencyCoverage', label: 'Competency Coverage', weight: 0.3, score: 42, measured: true, detail: '3/8 met' },
            { key: 'resumeAlignment', label: 'Resume Alignment (Heuristic)', weight: 0.15, score: 0, measured: false, detail: 'Not scanned yet' },
          ],
        },
        criticalSkillGaps: [
          { skillName: 'Large Language Models', canonicalKey: 'large language models', currentLevel: 0, targetLevel: 3, priorityTier: 'Critical', evidenceStatus: 'missing' },
        ],
        recommendedNextAction: {
          title: 'Scan Your Resume Against Target Role',
          description: 'Upload PDF/DOCX resume',
          route: '/resume',
          cta: 'Analyze Resume',
        },
        projectCompletion: { totalProjects: 1, evaluatedCount: 0, averageEvaluationScore: null },
        assessmentHistory: [],
        progressHistory: [],
        recentChats: [],
      },
    });

    render(
      <MemoryRouter>
        <Dashboard />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('47')).toBeInTheDocument();
    });
    expect(screen.getByText(/Priya/i)).toBeInTheDocument();
    expect(screen.getByText(/\(unmeasured\)/i)).toBeInTheDocument();
    expect(screen.getByText('Large Language Models')).toBeInTheDocument();
    expect(screen.getByText('Analyze Resume')).toBeInTheDocument();
  });

  it('DiscoverCareers renders 4-pillar deterministic mapping report and tabs', async () => {
    vi.spyOn(apiModule.careerAPI, 'getRoles').mockResolvedValue({
      data: {
        roles: [
          {
            slug: 'ai-engineer',
            title: 'AI Engineer',
            progressionPath: [{ stage: 'Student', typicalScope: 'Foundations' }],
            levelExpectations: { entryLevel: ['Build APIs'] },
            interviewCompetencies: ['Python'],
            portfolioRequirements: ['GitHub'],
          },
        ],
      },
    });

    vi.spyOn(apiModule.careerAPI, 'getLatestReport').mockResolvedValue({
      data: {
        report: {
          formulaDocumentation: { formulaText: 'Weighted sum', disclaimer: 'Not hiring probability' },
          primaryMatch: {
            slug: 'ai-engineer',
            title: 'AI Engineer',
            category: 'AI & ML',
            confidenceLabel: 'Moderate',
            evidenceCompleteness: 55,
            scores: { interestFit: 80, technicalCompetencyFit: 65, evidenceStrength: 60, entryLevelReadiness: 70, overallAlignment: 68 },
            factorContributions: { interestContribution: 16, technicalContribution: 22.8, evidenceContribution: 15, readinessContribution: 14 },
            whyItMatches: ['Strong interest alignment'],
            supportingEvidence: ['1 aligned project'],
            strengths: ['Python (L3/4)'],
            limitations: ['1 core gap'],
            missingCompetencies: [{ skillName: 'SQL', canonicalKey: 'sql', importance: 'Core', currentLevel: 1, targetLevel: 3, gap: 2 }],
            insufficientEvidenceCompetencies: [],
          },
          alternativeMatches: [],
          adjacentOptions: [],
        },
      },
    });

    render(
      <MemoryRouter>
        <DiscoverCareers />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('AI Engineer')).toBeInTheDocument();
    });
    expect(screen.getByText(/Confidence: Moderate/i)).toBeInTheDocument();
    expect(screen.getByText('A. Career Interest Fit')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Progression Map/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /What-If Simulator/i })).toBeInTheDocument();
  });

  it('Onboarding displays 5 Career Stage personas first and allows Working Professional journey without college fields', async () => {
    mockSaveCareerDna.mockClear();
    render(
      <MemoryRouter>
        <Onboarding />
      </MemoryRouter>
    );

    expect(screen.getByText('Select Your Career Stage')).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /College Student/i })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /Recent Graduate \/ Fresher/i })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /Working Professional/i })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /Career Switcher/i })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /Self-Taught \/ Independent Learner/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('radio', { name: /Working Professional/i }));
    fireEvent.click(screen.getByRole('button', { name: /Continue as Working Professional/i }));

    expect(screen.queryByLabelText(/College \/ University/i)).not.toBeInTheDocument();
    const roleInput = screen.getByLabelText(/Current Role \/ Title/i);
    fireEvent.change(roleInput, { target: { value: 'Platform Engineer' } });

    // Advance straight to final step and submit without filling any college fields
    fireEvent.click(screen.getByRole('button', { name: /5\. Work Style/i }));
    fireEvent.click(screen.getByRole('button', { name: /Complete Career DNA Assessment/i }));

    await waitFor(() => {
      expect(mockSaveCareerDna).toHaveBeenCalledTimes(1);
    });
    const payload = mockSaveCareerDna.mock.calls[0][0];
    expect(payload.careerStage).toBe('Working Professional');
    expect(payload.professionalContext.currentRole).toBe('Platform Engineer');
    expect(payload.education.graduationYear).toBeNull();
  });

  it('CareerDnaEditor renders Career Switcher and Self-Taught fields and preserves evidence on stage change', () => {
    const onSubmit = vi.fn();
    render(
      <CareerDnaEditor
        mode="editor"
        initialProfile={{
          careerStage: 'Career Switcher',
          transitionContext: {
            previousProfession: 'Civil Engineer',
            transferableSkills: ['Data Analysis'],
          },
          projects: [{ title: 'Hydrology ML Tool', complexity: 'Intermediate', technologies: ['Python'] }],
          careerGoal: 'Data Scientist',
          weeklyLearningTime: 10,
        }}
        onSubmit={onSubmit}
      />
    );

    expect(screen.getByLabelText(/Previous Profession \/ Role/i)).toHaveValue('Civil Engineer');

    // Switch stage to Self-Taught / Independent Learner
    const stageSelect = screen.getByLabelText('Career Stage');
    fireEvent.change(stageSelect, { target: { value: 'Self-Taught / Independent Learner' } });

    const focusInput = screen.getByLabelText(/Primary Learning Focus/i);
    fireEvent.change(focusInput, { target: { value: 'Applied Machine Learning' } });

    fireEvent.click(screen.getByRole('button', { name: /Save Career DNA Changes/i }));
    expect(onSubmit).toHaveBeenCalledTimes(1);
    const submitted = onSubmit.mock.calls[0][0];
    expect(submitted.careerStage).toBe('Self-Taught / Independent Learner');
    expect(submitted.learningHistory.selfTaughtFocus).toBe('Applied Machine Learning');
    expect(submitted.projects).toHaveLength(1);
    expect(submitted.projects[0].title).toBe('Hydrology ML Tool');
  });

  it('SkillIntelligence navigates to dedicated Quiz, Concept, and Code routes preserving target role state', async () => {
    vi.spyOn(apiModule.competencyAPI, 'getMatrix').mockResolvedValue({
      data: {
        targetRole: { slug: 'ai-engineer', title: 'AI Engineer' },
        availableRoles: [{ slug: 'ai-engineer', title: 'AI Engineer' }],
        summary: { totalCompetencies: 1, metCount: 0, gapCount: 1, unverifiedCount: 1, coveragePercent: 25 },
        learnFirst: [],
        proficiencyFramework: [],
        activeAttempts: [],
        recentResults: [],
        evidenceRecords: [],
        matrix: [
          {
            skillName: 'Python',
            canonicalKey: 'python',
            importance: 'Core',
            currentLevel: 1,
            selfReportedLevel: 3,
            verifiedLevel: null,
            targetLevel: 4,
            gap: 3,
            evidenceSource: 'self_report',
            evidenceStatus: 'self_reported_only',
            confidence: 'low',
            priorityTier: 'Critical',
          },
        ],
      },
    });

    const { Routes, Route, useLocation } = await import('react-router-dom');
    const LocationEcho = () => {
      const loc = useLocation();
      return <div data-testid="location-echo">{`${loc.pathname}${loc.search}`}</div>;
    };

    render(
      <MemoryRouter initialEntries={['/skills']}>
        <Routes>
          <Route path="/skills" element={<SkillIntelligence />} />
          <Route path="/skill-assessment/:skillId/:mode" element={<LocationEcho />} />
        </Routes>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Python')).toBeInTheDocument();
    });
    expect(screen.getByText('Not yet assessment-verified')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Concept/i }));
    await waitFor(() => {
      expect(screen.getByTestId('location-echo')).toHaveTextContent('/skill-assessment/python/concept?role=ai-engineer');
    });
  });
});
