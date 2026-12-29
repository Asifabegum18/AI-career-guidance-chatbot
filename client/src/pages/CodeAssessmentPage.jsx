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
  Code2,
  BookOpen,
  ListChecks,
  History,
  AlertCircle,
  Terminal,
  Clock,
} from 'lucide-react';

const DIFFICULTIES = [
  { label: 'Intermediate', value: 'Intermediate' },
  { label: 'Beginner', value: 'Beginner' },
  { label: 'Advanced', value: 'Advanced' },
];

export const CodeAssessmentPage = () => {
  const { skillId } = useParams();
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { addToast } = useToast();
  const addToastRef = useRef(addToast);
  addToastRef.current = addToast;

  const roleSlug = searchParams.get('role') || sessionStorage.getItem('skillMatrixRoleSlug') || '';
  const backUrl = `/skills${roleSlug ? `?role=${encodeURIComponent(roleSlug)}` : ''}`;

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [skillInfo, setSkillInfo] = useState(location.state?.skillRow || null);
  const [targetRole, setTargetRole] = useState(location.state?.targetRole || null);
  const [difficulty, setDifficulty] = useState('Intermediate');

  const [session, setSession] = useState(null);
  const [pastAttempts, setPastAttempts] = useState([]);
  const [activePaused, setActivePaused] = useState(null);
  const [showHistoryDrawer, setShowHistoryDrawer] = useState(false);
  const [result, setResult] = useState(null);

  const loadCodingEnvironment = useCallback(async (chosenDifficulty = null) => {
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

      const [histRes, startRes] = await Promise.all([
        competencyAPI.getHistory({ skill: resolvedRow.skillName, assessmentType: 'coding' }),
        competencyAPI.startPersistentAssessment({
          skillName: resolvedRow.skillName,
          assessmentType: 'coding',
          targetLevel: resolvedRow.targetLevel,
          difficulty: chosenDifficulty || undefined,
        }),
      ]);

      setPastAttempts(histRes.data?.results || []);
      const pausedMatch = (mData.activeAttempts || []).find(
        (a) => a.assessmentType === 'coding'
          && a.skillName.toLowerCase() === resolvedRow.skillName.toLowerCase()
          && a._id !== startRes.data?.attempt?._id
      );
      setActivePaused(pausedMatch || null);
      setSession(startRes.data);
      setDifficulty(startRes.data?.attempt?.difficulty || 'Intermediate');
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load coding environment.');
    } finally {
      setLoading(false);
    }
  }, [skillId, roleSlug]);

  useEffect(() => {
    loadCodingEnvironment();
  }, [loadCodingEnvironment]);

  const handleSwitchDifficultyOrResume = async (opts = {}) => {
    if (!skillInfo) return;
    setResult(null);
    try {
      const res = await competencyAPI.startPersistentAssessment({
        skillName: skillInfo.skillName,
        assessmentType: 'coding',
        targetLevel: skillInfo.targetLevel,
        difficulty: opts.difficulty || difficulty,
        resumeAttemptId: opts.resumeAttemptId,
      });
      setSession(res.data);
      setDifficulty(res.data?.attempt?.difficulty || difficulty);
    } catch (err) {
      addToastRef.current(err.response?.data?.message || 'Unable to start coding challenge.', 'error');
    }
  };

  if (loading) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  if (error || !skillInfo) {
    return (
      <Card className="max-w-3xl mx-auto space-y-4">
        <div className="flex items-center gap-2 text-red-600 text-sm font-semibold">
          <AlertCircle className="w-5 h-5" />
          <span>{error || 'Coding environment unavailable.'}</span>
        </div>
        <Button variant="secondary" onClick={() => navigate(backUrl)} className="text-xs">
          Back to Skill-Gap Matrix
        </Button>
      </Card>
    );
  }

  return (
    <div className="space-y-5">
      {/* Top IDE Breadcrumb & Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to={backUrl}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-600 dark:text-zinc-400 hover:text-indigo-600 dark:hover:text-indigo-400"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Skill-Gap Matrix</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          {activePaused && (
            <Button
              type="button"
              variant="secondary"
              onClick={() => handleSwitchDifficultyOrResume({ resumeAttemptId: activePaused._id })}
              className="text-xs flex items-center gap-1"
            >
              <Clock className="w-3.5 h-3.5" /> Resume Paused Draft
            </Button>
          )}
          {pastAttempts.length > 0 && (
            <Button
              type="button"
              variant="secondary"
              onClick={() => setShowHistoryDrawer((v) => !v)}
              className="text-xs flex items-center gap-1.5"
            >
              <History className="w-3.5 h-3.5" />
              <span>Previous Attempts ({pastAttempts.length})</span>
            </Button>
          )}
          <Button
            type="button"
            variant="ghost"
            onClick={() => navigate(`/skill-assessment/${skillId}/concept${roleSlug ? `?role=${encodeURIComponent(roleSlug)}` : ''}`)}
            className="text-xs flex items-center gap-1"
          >
            <BookOpen className="w-3.5 h-3.5" /> Concept Studio
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={() => navigate(`/skill-assessment/${skillId}/quiz${roleSlug ? `?role=${encodeURIComponent(roleSlug)}` : ''}`)}
            className="text-xs flex items-center gap-1"
          >
            <ListChecks className="w-3.5 h-3.5" /> Quiz Check
          </Button>
        </div>
      </div>

      {/* Coding Environment Header */}
      <Card className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-zinc-900 to-indigo-950 text-white border-zinc-800">
        <div className="space-y-1">
          <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
            <Terminal className="w-4 h-4" />
            <span>Sandboxed Practical Coding Lab</span>
            {targetRole?.title && <span>• {targetRole.title}</span>}
          </div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Code2 className="w-6 h-6 text-indigo-300" />
            <span>{skillInfo.skillName} — Practical Verification</span>
          </h1>
          <p className="text-xs text-zinc-300">
            JavaScript solutions execute against isolated unit &amp; boundary tests inside Node VM. Non-JS languages run honest static rubric evaluation without executing arbitrary server commands.
          </p>
        </div>

        <div className="w-48 text-gray-900 dark:text-zinc-100">
          <Select
            aria-label="Coding difficulty"
            id="code-page-difficulty"
            value={difficulty}
            onChange={(e) => handleSwitchDifficultyOrResume({ difficulty: e.target.value })}
            options={DIFFICULTIES}
          />
        </div>
      </Card>

      {/* Previous Coding Attempts Drawer */}
      {showHistoryDrawer && pastAttempts.length > 0 && (
        <Card className="space-y-3">
          <div className="text-xs font-bold uppercase tracking-wider text-gray-400">
            Previous {skillInfo.skillName} Coding Submissions ({pastAttempts.length})
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {pastAttempts.slice(0, 6).map((att) => (
              <div key={att._id} className="flex items-center justify-between p-3 rounded-xl bg-gray-50 dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 text-xs">
                <div>
                  <div className="font-semibold text-gray-900 dark:text-zinc-100">
                    {att.difficulty} • {att.evaluationMeta?.executionVerified ? 'VM Verified' : 'Static Check'}
                  </div>
                  <div className="text-[11px] text-gray-400">{new Date(att.createdAt).toLocaleString()}</div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-indigo-600 dark:text-indigo-400">{att.scorePercent}% (L{att.awardedLevel})</span>
                  <button
                    type="button"
                    onClick={() => {
                      setShowHistoryDrawer(false);
                      setSession(null);
                      setResult(att);
                    }}
                    className="px-2 py-1 rounded bg-white dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 text-[10px] font-semibold"
                  >
                    Report
                  </button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Active IDE Assessment Workspace OR Graded Results */}
      {session && !result && (
        <AssessmentWorkspace
          session={session}
          onChangeDifficulty={(skillName, type, diff) => handleSwitchDifficultyOrResume({ difficulty: diff })}
          onSubmitted={(data) => {
            setSession(null);
            setResult(data.result);
            addToastRef.current(`Code graded: ${data.result.scorePercent}% — Verified L${data.result.newVerifiedLevel}/5`);
          }}
          onSaveAndExit={() => {
            addToastRef.current('Draft code saved cleanly. Returning to Skill-Gap Matrix.');
            navigate(backUrl);
          }}
          onCancel={() => navigate(backUrl)}
          onError={(msg) => addToastRef.current(msg, 'error')}
        />
      )}

      {result && !session && (
        <AssessmentResultsDashboard
          result={result}
          onClose={() => navigate(backUrl)}
          onRetake={(res) => handleSwitchDifficultyOrResume({ difficulty: res.difficulty })}
        />
      )}
    </div>
  );
};
