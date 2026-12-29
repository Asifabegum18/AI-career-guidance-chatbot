import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { QuizAssessmentPage } from '../pages/QuizAssessmentPage';
import { ConceptLearningPage } from '../pages/ConceptLearningPage';
import { CodeAssessmentPage } from '../pages/CodeAssessmentPage';
import { AssessmentReportPage } from '../pages/AssessmentReportPage';
import { SkillIntelligence } from '../pages/SkillIntelligence';
import * as apiModule from '../services/api';

vi.mock('../context/ToastContext', () => ({
  useToast: () => ({ addToast: vi.fn() }),
}));

describe('Dedicated Assessment Routes & Interactive Concept Learning', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    sessionStorage.clear();
  });

  it('ConceptLearningPage teaches syllabus and 12-section lesson BEFORE showing optional knowledge checks', async () => {
    vi.spyOn(apiModule.competencyAPI, 'getLearningSyllabus').mockResolvedValue({
      data: {
        skillName: 'Python',
        canonicalKey: 'python',
        skillSlug: 'python',
        targetRole: { slug: 'ai-engineer', title: 'AI Engineer' },
        currentLevel: 1,
        verifiedLevel: null,
        targetLevel: 4,
        recommendedStartLevel: 'Beginner',
        syllabus: [
          { order: 1, topicSlug: 'python-fundamentals', title: 'Python Fundamentals', recommendedForLevel: 1, estimatedMinutes: 15, priorityForTarget: 'Core for Target' },
          { order: 2, topicSlug: 'functions', title: 'Functions', recommendedForLevel: 2, estimatedMinutes: 20, priorityForTarget: 'Core for Target' },
        ],
        progress: {
          totalTopics: 2,
          completedCount: 0,
          completionPercent: 0,
          totalTimeSpentSeconds: 0,
          completedTopicSlugs: [],
          lastTopicSlug: 'python-fundamentals',
        },
      },
    });

    const lessonSpy = vi.spyOn(apiModule.competencyAPI, 'getLearningTopicLesson').mockResolvedValue({
      data: {
        lesson: {
          topicTitle: 'Python Fundamentals',
          source: 'curated',
          introduction: 'Python executes readable statements via bytecode on CPython.',
          definition: 'Interpreted, dynamically typed language prioritizing clarity.',
          detailedExplanation: 'Covers object references, indentation blocks, and modules cleanly.',
          whyItMatters: 'Forms the base of AI/backend scripts.',
          internalMechanics: 'Source compiles to .pyc bytecode executed by CPython stack VM.',
          syntax: 'def greet(name: str) -> str:\n    return f"Hello {name}"',
          codeExamples: [
            { title: 'Safe helper', language: 'python', code: 'print(1 + 2)', output: '3', explanation: 'Adds integers cleanly.' },
          ],
          walkthrough: ['1. Parse input', '2. Execute bytecode'],
          realWorldApplications: ['Backend APIs', 'ML Data pipelines'],
          commonMistakes: ['Using mutable defaults'],
          bestPractices: ['Write guard clauses'],
          summary: 'Master clean statements before libraries.',
          keyTakeaways: ['Clarity counts'],
          relatedConcepts: ['Functions'],
          practicalExercise: { title: 'Mini Print', instructions: 'Print a formatted greeting.' },
          knowledgeCheck: {
            mcqs: [{ id: 'kc1', prompt: 'Check question?', options: ['Wrong', 'Right'] }],
            conceptualPrompt: 'Summarize runtime takeaway.',
          },
        },
      },
    });

    const progressSpy = vi.spyOn(apiModule.competencyAPI, 'saveLearningProgress').mockResolvedValue({
      data: {
        verifiedProficiencyChanged: false,
        progress: { totalTopics: 2, completedCount: 1, completionPercent: 50, totalTimeSpentSeconds: 20, completedTopicSlugs: ['python-fundamentals'] },
      },
    });

    render(
      <MemoryRouter initialEntries={['/skill-assessment/python/concept?role=ai-engineer']}>
        <Routes>
          <Route path="/skill-assessment/:skillId/concept" element={<ConceptLearningPage />} />
        </Routes>
      </MemoryRouter>
    );

    // 1. Syllabus & teaching sections appear BEFORE any quiz question
    await waitFor(() => {
      expect(screen.getByText('Python Curriculum')).toBeInTheDocument();
      expect(screen.getByText(/Interpreted, dynamically typed language/i)).toBeInTheDocument();
    });
    expect(screen.getByText('1.')).toBeInTheDocument();
    expect(screen.queryByText('Check question?')).not.toBeInTheDocument(); // Knowledge check hidden/optional initially!

    // 2. Switching to Intermediate depth fetches Intermediate lesson
    fireEvent.click(screen.getByRole('button', { name: 'Intermediate' }));
    await waitFor(() => {
      expect(lessonSpy).toHaveBeenCalledWith('python', 'python-fundamentals', 'Intermediate', 'ai-engineer');
    });

    // 3. Mark topic completed & reveal optional knowledge check AFTER reading
    fireEvent.click(screen.getByRole('button', { name: /Mark Topic Completed/i }));
    await waitFor(() => {
      expect(progressSpy).toHaveBeenCalledTimes(1);
    });

    fireEvent.click(screen.getByRole('button', { name: /Optional Knowledge Check/i }));
    expect(screen.getByText('1. Check question?')).toBeInTheDocument();
  });

  it('QuizAssessmentPage runs dedicated one-question quiz workflow and supports Back navigation', async () => {
    vi.spyOn(apiModule.competencyAPI, 'getMatrix').mockResolvedValue({
      data: {
        targetRole: { slug: 'ai-engineer', title: 'AI Engineer' },
        activeAttempts: [],
        matrix: [{ skillName: 'Python', canonicalKey: 'python', currentLevel: 1, verifiedLevel: null, targetLevel: 3 }],
      },
    });
    vi.spyOn(apiModule.competencyAPI, 'getHistory').mockResolvedValue({ data: { results: [] } });
    vi.spyOn(apiModule.competencyAPI, 'startPersistentAssessment').mockResolvedValue({
      data: {
        attempt: { _id: 'att-q1', skillName: 'Python', assessmentType: 'quiz', difficulty: 'Intermediate', currentQuestionIndex: 0, elapsedSeconds: 0 },
        questions: [
          { id: 'q1', kind: 'quiz', questionFormat: 'mcq', difficulty: 'Intermediate', level: 3, concepts: ['OOP'], prompt: 'Which method initializes a class instance?', options: ['__init__', '__str__'] },
        ],
      },
    });
    vi.spyOn(apiModule.competencyAPI, 'submitAttempt').mockResolvedValue({
      data: {
        result: {
          _id: 'res-q1',
          skillName: 'Python',
          assessmentType: 'quiz',
          difficulty: 'Intermediate',
          scorePercent: 100,
          passed: true,
          previousVerifiedLevel: null,
          newVerifiedLevel: 3,
          awardedLevel: 3,
          confidenceAwarded: 'high',
          scoringBreakdown: { formula: 'Weighted', components: [] },
          strengths: ['OOP'],
          weaknesses: [],
          misconceptions: [],
          questionOutcomes: [],
        },
      },
    });

    render(
      <MemoryRouter initialEntries={['/skill-assessment/python/quiz?role=ai-engineer']}>
        <Routes>
          <Route path="/skill-assessment/:skillId/quiz" element={<QuizAssessmentPage />} />
          <Route path="/skills" element={<div data-testid="back-matrix">Matrix Restored</div>} />
        </Routes>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Assessment Instructions & Format')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Start Intermediate Quiz/i }));
    await waitFor(() => {
      expect(screen.getByText('Question 1 of 1')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByLabelText('__init__'));
    fireEvent.click(screen.getByRole('button', { name: /Submit Quiz/i }));

    await waitFor(() => {
      expect(screen.getByText('Python — Assessment Report')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Back to Skill Matrix/i }));
    await waitFor(() => {
      expect(screen.getByTestId('back-matrix')).toBeInTheDocument();
    });
  });

  it('CodeAssessmentPage loads IDE coding environment on dedicated route and runs sample VM tests', async () => {
    vi.spyOn(apiModule.competencyAPI, 'getMatrix').mockResolvedValue({
      data: {
        targetRole: { slug: 'full-stack-developer', title: 'Full Stack Developer' },
        activeAttempts: [],
        matrix: [{ skillName: 'JavaScript', canonicalKey: 'javascript', currentLevel: 2, verifiedLevel: 2, targetLevel: 4 }],
      },
    });
    vi.spyOn(apiModule.competencyAPI, 'getHistory').mockResolvedValue({ data: { results: [] } });
    vi.spyOn(apiModule.competencyAPI, 'startPersistentAssessment').mockResolvedValue({
      data: {
        attempt: { _id: 'att-c1', skillName: 'JavaScript', assessmentType: 'coding', difficulty: 'Intermediate', selectedLanguage: 'javascript' },
        questions: [
          {
            id: 'js-code1',
            kind: 'coding',
            difficulty: 'Intermediate',
            constraints: ['Handle empty array'],
            examples: [{ input: '[]', output: '{}' }],
            supportedLanguages: ['javascript'],
            language: 'javascript',
            starterCode: 'function groupBy(items, key) {}',
            hasHiddenTests: true,
          },
        ],
      },
    });
    const runSpy = vi.spyOn(apiModule.competencyAPI, 'runSampleTests').mockResolvedValue({
      data: {
        executionSupported: true,
        executionVerified: true,
        message: 'All 2 sample test cases passed in isolated VM.',
        results: [{ name: 'Group test', passed: true, inputPreview: '[]', expectedPreview: '{}' }],
      },
    });

    render(
      <MemoryRouter initialEntries={['/skill-assessment/javascript/code?role=full-stack-developer']}>
        <Routes>
          <Route path="/skill-assessment/:skillId/code" element={<CodeAssessmentPage />} />
        </Routes>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('JavaScript — Practical Verification')).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole('button', { name: /Run Sample Tests/i }));
    await waitFor(() => {
      expect(screen.getByText(/All 2 sample test cases passed in isolated VM/i)).toBeInTheDocument();
    });
    expect(runSpy).toHaveBeenCalledTimes(1);
  });

  it('SkillIntelligence Report buttons navigate to /assessment-report/:id for Python Coding & Conceptual and handle missing records gracefully', async () => {
    vi.spyOn(apiModule.competencyAPI, 'getMatrix').mockResolvedValue({
      data: {
        targetRole: { slug: 'ai-engineer', title: 'AI Engineer' },
        availableRoles: [{ slug: 'ai-engineer', title: 'AI Engineer' }],
        summary: { totalCompetencies: 1, metCount: 1, gapCount: 0, unverifiedCount: 0, coveragePercent: 100 },
        learnFirst: [],
        proficiencyFramework: [],
        activeAttempts: [],
        evidenceRecords: [],
        recentResults: [
          { _id: 'rep-coding', skillName: 'Python', assessmentType: 'coding', difficulty: 'Advanced', scorePercent: 90, newVerifiedLevel: 4, awardedLevel: 4, createdAt: '2026-12-14T10:00:00Z' },
          { _id: 'rep-concept', skillName: 'Python', assessmentType: 'conceptual', difficulty: 'Advanced', scorePercent: 75, newVerifiedLevel: 3, awardedLevel: 3, createdAt: '2026-12-12T10:00:00Z' },
        ],
        matrix: [{ skillName: 'Python', canonicalKey: 'python', importance: 'Core', currentLevel: 4, selfReportedLevel: 4, verifiedLevel: 4, targetLevel: 4, gap: 0, evidenceSource: 'coding_assessment', evidenceStatus: 'assessment_verified', confidence: 'high', priorityTier: 'Met' }],
      },
    });

    vi.spyOn(apiModule.competencyAPI, 'getResult').mockImplementation(async (id) => {
      if (id === 'rep-coding') {
        return {
          data: {
            result: {
              _id: 'rep-coding',
              skillName: 'Python',
              assessmentType: 'coding',
              difficulty: 'Advanced',
              scorePercent: 90,
              passed: true,
              previousVerifiedLevel: 3,
              newVerifiedLevel: 4,
              awardedLevel: 4,
              confidenceAwarded: 'high',
              feedback: 'Verified coding mastery.',
              scoringBreakdown: { formula: 'Weighted', components: [] },
              strengths: ['Clean hash frequency solution'],
              weaknesses: [],
              misconceptions: [],
              questionOutcomes: [{ questionId: 'py-code1', prompt: 'Implement topKFrequent', responseText: 'function topKFrequent() {}', score: 9, maxScore: 10, isCorrect: true, explanation: 'Good complexity.' }],
            },
            previousComparison: {
              previousResultId: 'rep-concept',
              previousAssessmentType: 'conceptual',
              previousDifficulty: 'Advanced',
              previousScorePercent: 75,
              scoreDelta: 15,
              previousAwardedLevel: 3,
              previousDate: '2026-12-12T10:00:00Z',
            },
          },
        };
      }
      if (id === 'rep-concept') {
        return {
          data: {
            result: {
              _id: 'rep-concept',
              skillName: 'Python',
              assessmentType: 'conceptual',
              difficulty: 'Advanced',
              scorePercent: 75,
              passed: true,
              previousVerifiedLevel: null,
              newVerifiedLevel: 3,
              awardedLevel: 3,
              confidenceAwarded: 'high',
              feedback: 'Strong architectural explanation.',
              scoringBreakdown: { formula: '4x25 Rubric', components: [] },
              strengths: ['Explained GIL vs asyncio'],
              weaknesses: [],
              misconceptions: [],
              questionOutcomes: [],
            },
            previousComparison: null,
          },
        };
      }
      throw { response: { data: { message: 'Assessment result not found.' } } };
    });

    render(
      <MemoryRouter initialEntries={['/skills']}>
        <Routes>
          <Route path="/skills" element={<SkillIntelligence />} />
          <Route path="/assessment-report/:assessmentId" element={<AssessmentReportPage />} />
        </Routes>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Assessment History (2)')).toBeInTheDocument();
    });

    // Open first Report button -> Python Coding Advanced
    const reportButtons = screen.getAllByRole('button', { name: 'Report' });
    fireEvent.click(reportButtons[0]);

    await waitFor(() => {
      expect(screen.getByText('Python — Assessment Report')).toBeInTheDocument();
    });
    expect(screen.getByText('Previous Assessment Comparison')).toBeInTheDocument();
    expect(screen.getByText('+15%')).toBeInTheDocument();

    // Follow comparison link to Python Conceptual - Advanced report
    fireEvent.click(screen.getByRole('button', { name: /View Previous Report/i }));
    await waitFor(() => {
      expect(screen.getByText(/Explained GIL vs asyncio/i)).toBeInTheDocument();
    });

    // Missing report direct route shows clean error state without fake report
    render(
      <MemoryRouter initialEntries={['/assessment-report/missing-id']}>
        <Routes>
          <Route path="/assessment-report/:assessmentId" element={<AssessmentReportPage />} />
        </Routes>
      </MemoryRouter>
    );
    await waitFor(() => {
      expect(screen.getByText('Unable to Load Assessment Report')).toBeInTheDocument();
    });
    expect(screen.getByText('Assessment result not found.')).toBeInTheDocument();
  });
});
