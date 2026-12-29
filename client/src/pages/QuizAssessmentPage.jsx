import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Link, useParams, useSearchParams, useLocation, useNavigate } from 'react-router-dom';
import { useToast } from '../context/ToastContext';
import { competencyAPI } from '../services/api';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { Select } from '../components/common/Input';
import { Skeleton } from '../components/common/Loader';
import { AssessmentWorkspace } from '../components/assessment/AssessmentWorkspace';
import { AssessmentResultsDashboard } from '../components/assessment/AssessmentResultsDashboard';
import { resolveSkillFromMatrixOrSlug } from '../utils/skillSlug';
import {
  ArrowLeft,
  ListChecks,
  ShieldCheck,
  Play,
  BookOpen,
  Code2,
  AlertCircle,
  Clock,
} from 'lucide-react';

const DIFFICULTIES = [
  { label: 'Adaptive / Intermediate', value: 'Intermediate' },
  { label: 'Beginner', value: 'Beginner' },
  { label: 'Advanced', value: 'Advanced' },
];

export const QuizAssessmentPage = () => {
  const { skillId } = useParams();
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { addToast } = useToast();
  const addToastRef = useRef(addToast);
  addToastRef.current = addToast;

  const roleSlug = searchParams.get('role') || sessionStorage.getItem('skillMatrixRoleSlug') || '';
  const initialStateRow = location.state?.skillRow || null;

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [skillInfo, setSkillInfo] = useState(initialStateRow);
  const [targetRole, setTargetRole] = useState(location.state?.targetRole || null);
  const [activeAttemptToResume, setActiveAttemptToResume] = useState(null);
  const [pastQuizResults, setPastQuizResults] = useState([]);
  const [selectedDifficulty, setSelectedDifficulty] = useState('Intermediate');

  const [session, setSession] = useState(null);
  const [starting, setStarting] = useState(false);
  const [result, setResult] = useState(null);

  const loadContext = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const matrixRes = await competencyAPI.getMatrix(roleSlug || undefined);
      const mData = matrixRes.data;
      const resolvedRow = resolveSkillFromMatrixOrSlug(skillId, mData.matrix);
      setSkillInfo(resolvedRow);
      setTargetRole(mData.targetRole);
      if (mData.targetRole?.slug) {
        sessionStorage.setItem('skillMatrixRoleSlug', mData.targetRole.slug);
      }

      const matchingPaused = (mData.activeAttempts || []).find(
        (a) => a.assessmentType === 'quiz' && a.skillName.toLowerCase() === resolvedRow.skillName.toLowerCase()
      );
      setActiveAttemptToResume(matchingPaused || null);

      const historyRes = await competencyAPI.getHistory({
        skill: resolvedRow.skillName,
        assessmentType: 'quiz',
      });
      setPastQuizResults(historyRes.data?.results || []);

      if (resolvedRow.targetLevel <= 2) setSelectedDifficulty('Beginner');
      else if (resolvedRow.targetLevel >= 4 && resolvedRow.currentLevel >= 3) setSelectedDifficulty('Advanced');
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load quiz assessment context.');
    } finally {
      setLoading(false);
    }
  }, [skillId, roleSlug]);

  useEffect(() => {
    loadContext();
  }, [loadContext]);

  const handleStart = async (opts = {}) => {
    if (!skillInfo) return;
    setStarting(true);
    setResult(null);
    try {
      const res = await competencyAPI.startPersistentAssessment({
        skillName: skillInfo.skillName,
        assessmentType: 'quiz',
        targetLevel: skillInfo.targetLevel,
        difficulty: opts.difficulty || selectedDifficulty,
        resumeAttemptId: opts.resumeAttemptId,
      });
      setSession(res.data);
    } catch (err) {
      addToastRef.current(err.response?.data?.message || 'Failed to launch quiz.', 'error');
    } finally {
      setStarting(false);
    }
  };

  const backUrl = `/skills${targetRole?.slug || roleSlug ? `?role=${encodeURIComponent(targetRole?.slug || roleSlug)}` : ''}`;

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto space-y-5">
        <Skeleton className="h-14 w-full" />
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  if (error || !skillInfo) {
    return (
      <Card className="max-w-3xl mx-auto space-y-4">
        <div className="flex items-center gap-2 text-red-600 text-sm font-semibold">
          <AlertCircle className="w-5 h-5" />
          <span>{error || 'Competency not found.'}</span>
        </div>
        <Button variant="secondary" onClick={() => navigate(backUrl)} className="text-xs">
          Back to Skill-Gap Matrix
        </Button>
      </Card>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Breadcrumb & Page Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to={backUrl}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-600 dark:text-zinc-400 hover:text-indigo-600 dark:hover:text-indigo-400"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Skill-Gap Matrix</span>
        </Link>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            onClick={() => navigate(`/skill-assessment/${skillId}/concept${roleSlug ? `?role=${encodeURIComponent(roleSlug)}` : ''}`)}
            className="text-xs flex items-center gap-1"
          >
            <BookOpen className="w-3.5 h-3.5" /> Study Concept First
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={() => navigate(`/skill-assessment/${skillId}/code${roleSlug ? `?role=${encodeURIComponent(roleSlug)}` : ''}`)}
            className="text-xs flex items-center gap-1"
          >
            <Code2 className="w-3.5 h-3.5" /> Practical Code Test
          </Button>
        </div>
      </div>

      {/* Focused Assessment Header */}
      <Card className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-[#E8E8FD]/60 to-white dark:from-indigo-950/30 dark:to-zinc-950">
        <div className="space-y-1">
          <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300 flex items-center gap-1.5">
            <ListChecks className="w-4 h-4" />
            <span>Skill Verification Quiz</span>
            {targetRole?.title && <span>• Target: {targetRole.title}</span>}
          </div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-zinc-100">{skillInfo.skillName}</h1>
          <p className="text-xs text-gray-600 dark:text-zinc-400">
            Current Verified: {skillInfo.verifiedLevel !== null ? `L${skillInfo.verifiedLevel}` : 'Unverified'} • Target Proficiency: L{skillInfo.targetLevel}
          </p>
        </div>
        {!session && !result && (
          <div className="w-56">
            <Select
              label="Quiz Difficulty"
              id="quiz-page-difficulty"
              value={selectedDifficulty}
              onChange={(e) => setSelectedDifficulty(e.target.value)}
              options={DIFFICULTIES}
            />
          </div>
        )}
      </Card>

      {/* Main Content Area: Setup Instructions vs Active Quiz vs Results */}
      {starting && <Skeleton className="h-64 w-full" />}

      {!starting && !session && !result && (
        <div className="space-y-5">
          <Card className="space-y-4">
            <h2 className="text-base font-bold text-gray-900 dark:text-zinc-100">Assessment Instructions & Format</h2>
            <ul className="text-xs text-gray-600 dark:text-zinc-300 space-y-2 list-disc pl-5">
              <li>Questions include single-choice MCQs, multi-select checks, and real debugging/architecture scenarios.</li>
              <li>You will view one question at a time with Previous/Next navigation and can Save &amp; Exit anytime.</li>
              <li>Scoring rubric: <strong>70% Correctness + 20% Difficulty Weight + 10% Concept Breadth</strong>.</li>
              <li><strong>Evidence rule:</strong> Beginner quizzes verify up to Level 2; Intermediate/Advanced quizzes verify up to Level 3. Pair with Conceptual mastery or Practical Coding to earn Level 4–5.</li>
            </ul>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Button type="button" variant="primary" onClick={() => handleStart()} className="text-xs flex items-center gap-1.5">
                <Play className="w-3.5 h-3.5" /> Start {selectedDifficulty} Quiz
              </Button>
              {activeAttemptToResume && (
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => handleStart({ resumeAttemptId: activeAttemptToResume._id })}
                  className="text-xs flex items-center gap-1.5"
                >
                  <Clock className="w-3.5 h-3.5" /> Resume Paused Quiz ({Math.floor((activeAttemptToResume.elapsedSeconds || 0) / 60)}m elapsed)
                </Button>
              )}
            </div>
          </Card>

          {pastQuizResults.length > 0 && (
            <Card className="space-y-3">
              <div className="text-xs font-bold uppercase tracking-wider text-gray-400">
                Previous {skillInfo.skillName} Quiz Attempts ({pastQuizResults.length})
              </div>
              <div className="space-y-2">
                {pastQuizResults.slice(0, 5).map((r) => (
                  <div key={r._id} className="flex items-center justify-between p-2.5 rounded-xl bg-gray-50 dark:bg-zinc-900 text-xs">
                    <span>{r.difficulty} • {new Date(r.createdAt).toLocaleString()}</span>
                    <div className="flex items-center gap-3">
                      <span className="font-bold text-indigo-600 dark:text-indigo-400">{r.scorePercent}% (Awarded L{r.awardedLevel})</span>
                      <button
                        type="button"
                        onClick={() => setResult(r)}
                        className="px-2 py-1 rounded bg-white dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 text-[11px] font-semibold"
                      >
                        View Report
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      )}

      {!starting && session && (
        <AssessmentWorkspace
          session={session}
          onChangeDifficulty={(skillName, type, diff) => handleStart({ difficulty: diff })}
          onSubmitted={(data) => {
            setSession(null);
            setResult(data.result);
            addToastRef.current(`Quiz submitted: ${data.result.scorePercent}% — Verified L${data.result.newVerifiedLevel}/5`);
            loadContext();
          }}
          onSaveAndExit={() => {
            setSession(null);
            addToastRef.current('Quiz paused and saved cleanly.');
            loadContext();
          }}
          onCancel={() => setSession(null)}
          onError={(msg) => addToastRef.current(msg, 'error')}
        />
      )}

      {!starting && result && !session && (
        <AssessmentResultsDashboard
          result={result}
          onClose={() => navigate(backUrl)}
          onRetake={(res) => handleStart({ difficulty: res.difficulty })}
        />
      )}

      <div className="flex items-center gap-2 text-[11px] text-gray-400 justify-center pt-2">
        <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
        <span>Self-reported ratings remain separate from verified assessment proficiency.</span>
      </div>
    </div>
  );
};
