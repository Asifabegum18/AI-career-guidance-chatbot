import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useToast } from '../context/ToastContext';
import { competencyAPI } from '../services/api';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { Input, Select } from '../components/common/Input';
import { Skeleton } from '../components/common/Loader';
import { toSkillSlug } from '../utils/skillSlug';
import {
  Layers,
  CheckCircle2,
  AlertTriangle,
  Code2,
  BookOpen,
  HelpCircle,
  Upload,
  Award,
  ArrowRight,
  X,
  Play,
  History,
  ListChecks,
} from 'lucide-react';

const priorityBadge = (tier) => {
  if (tier === 'Critical') return 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/30 dark:text-red-300 dark:border-red-900/40';
  if (tier === 'High') return 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/30 dark:text-amber-300 dark:border-amber-900/40';
  if (tier === 'Medium') return 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/30 dark:text-blue-300 dark:border-blue-900/40';
  if (tier === 'Low') return 'bg-slate-50 text-slate-700 border-slate-200 dark:bg-zinc-900 dark:text-zinc-300 dark:border-zinc-800';
  return 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-300 dark:border-emerald-900/40';
};

export const SkillIntelligence = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { addToast } = useToast();
  const addToastRef = useRef(addToast);
  addToastRef.current = addToast;

  const initialRoleFromUrl = searchParams.get('role') || sessionStorage.getItem('skillMatrixRoleSlug') || '';
  const [roleSlug, setRoleSlug] = useState(initialRoleFromUrl);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  // Evidence form state
  const [showEvidenceForm, setShowEvidenceForm] = useState(false);
  const [evidenceForm, setEvidenceForm] = useState({
    evidenceType: 'project',
    title: '',
    description: '',
    url: '',
    skillsText: '',
    hasTests: false,
    hasDeployment: false,
    hasMeasurableOutcome: false,
  });
  const [submittingEvidence, setSubmittingEvidence] = useState(false);

  const loadMatrix = useCallback(async (slug = '') => {
    setLoading(true);
    try {
      const res = await competencyAPI.getMatrix(slug || undefined);
      setData(res.data);
      const resolvedSlug = slug || res.data?.targetRole?.slug || '';
      if (resolvedSlug) {
        setRoleSlug(resolvedSlug);
        sessionStorage.setItem('skillMatrixRoleSlug', resolvedSlug);
      }
    } catch (err) {
      addToastRef.current(err.response?.data?.message || 'Could not load skill-gap matrix.', 'error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMatrix(initialRoleFromUrl);
  }, [loadMatrix, initialRoleFromUrl]);

  const handleRoleChange = (newSlug) => {
    setRoleSlug(newSlug);
    sessionStorage.setItem('skillMatrixRoleSlug', newSlug);
    setSearchParams(newSlug ? { role: newSlug } : {});
    loadMatrix(newSlug);
  };

  const navigateToAssessmentRoute = (skillRowOrName, routeMode) => {
    const skillName = typeof skillRowOrName === 'string' ? skillRowOrName : skillRowOrName.skillName;
    const skillRow = typeof skillRowOrName === 'object' ? skillRowOrName : null;
    const slug = toSkillSlug(skillName);
    const activeRole = roleSlug || data?.targetRole?.slug || '';
    if (activeRole) sessionStorage.setItem('skillMatrixRoleSlug', activeRole);
    const qs = activeRole ? `?role=${encodeURIComponent(activeRole)}` : '';
    navigate(`/skill-assessment/${slug}/${routeMode}${qs}`, {
      state: { skillRow, targetRole: data?.targetRole },
    });
  };

  const handleOpenPastResult = (resultId) => {
    const activeRole = roleSlug || data?.targetRole?.slug || '';
    if (activeRole) sessionStorage.setItem('skillMatrixRoleSlug', activeRole);
    const qs = activeRole ? `?role=${encodeURIComponent(activeRole)}` : '';
    navigate(`/assessment-report/${resultId}${qs}`);
  };

  const handleSelfAssess = async (skillName, level) => {
    try {
      await competencyAPI.selfAssess({ skillName, selfReportedLevel: Number(level) });
      addToast(`Updated self-rating for ${skillName} to L${level} (unverified).`);
      loadMatrix(roleSlug);
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to save self-rating.', 'error');
    }
  };

  const handleSubmitEvidence = async (e) => {
    e.preventDefault();
    const skillsClaimed = evidenceForm.skillsText.split(',').map((s) => s.trim()).filter(Boolean);
    if (skillsClaimed.length === 0) {
      return addToast('Enter at least one skill demonstrated by this evidence.', 'error');
    }
    setSubmittingEvidence(true);
    try {
      const res = await competencyAPI.submitEvidence({
        evidenceType: evidenceForm.evidenceType,
        title: evidenceForm.title,
        description: evidenceForm.description,
        url: evidenceForm.url,
        skillsClaimed,
        hasTests: evidenceForm.hasTests,
        hasDeployment: evidenceForm.hasDeployment,
        hasMeasurableOutcome: evidenceForm.hasMeasurableOutcome,
      });
      addToast(res.data.evaluationNote || 'Evidence submitted for evaluation.');
      setEvidenceForm({
        evidenceType: 'project',
        title: '',
        description: '',
        url: '',
        skillsText: '',
        hasTests: false,
        hasDeployment: false,
        hasMeasurableOutcome: false,
      });
      setShowEvidenceForm(false);
      loadMatrix(roleSlug);
    } catch (err) {
      addToast(err.response?.data?.message || 'Unable to submit evidence.', 'error');
    } finally {
      setSubmittingEvidence(false);
    }
  };

  if (loading && !data) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-80 w-full" />
      </div>
    );
  }

  const summary = data?.summary || { totalCompetencies: 0, metCount: 0, gapCount: 0, unverifiedCount: 0, coveragePercent: 0 };
  const matrix = data?.matrix || [];
  const learnFirst = data?.learnFirst || [];
  const framework = data?.proficiencyFramework || [];
  const activeAttempts = data?.activeAttempts || [];
  const recentResults = (data?.recentResults && data.recentResults.length > 0)
    ? data.recentResults
    : (data?.recentAssessments || []);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-gray-900 dark:text-zinc-100 flex items-center gap-2.5">
            <Layers className="w-7 h-7 text-indigo-600 dark:text-indigo-400" />
            <span>Competency & Skill Gap Intelligence</span>
          </h1>
          <p className="text-sm text-gray-500 dark:text-zinc-400 mt-1">
            Verify skills with practical quizzes, AI-rubric conceptual evaluations, isolated sandbox coding checks, and project evidence.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="w-56">
            <Select
              id="skillTargetRole"
              value={roleSlug}
              onChange={(e) => handleRoleChange(e.target.value)}
              options={(data?.availableRoles || []).map((r) => ({ label: r.title, value: r.slug }))}
            />
          </div>
          <Button variant="secondary" onClick={() => setShowEvidenceForm(!showEvidenceForm)} className="text-xs flex items-center gap-1.5">
            <Upload className="w-3.5 h-3.5" />
            <span>Submit Evidence</span>
          </Button>
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <div className="text-xs uppercase font-semibold text-gray-400">Competency Coverage</div>
          <div className="text-2xl font-black text-indigo-700 dark:text-indigo-400 mt-1">{summary.coveragePercent}%</div>
        </Card>
        <Card>
          <div className="text-xs uppercase font-semibold text-gray-400">Targets Met</div>
          <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">{summary.metCount}/{summary.totalCompetencies}</div>
        </Card>
        <Card>
          <div className="text-xs uppercase font-semibold text-gray-400">Active Gaps</div>
          <div className="text-2xl font-black text-amber-600 dark:text-amber-400 mt-1">{summary.gapCount}</div>
        </Card>
        <Card>
          <div className="text-xs uppercase font-semibold text-gray-400">Self-Reported Only</div>
          <div className="text-2xl font-black text-gray-800 dark:text-zinc-200 mt-1">{summary.unverifiedCount}</div>
        </Card>
      </div>

      {/* Resumable In-Progress / Paused Assessments */}
      {activeAttempts.length > 0 && (
        <Card className="border-amber-200/80 dark:border-amber-900/50 bg-amber-50/40 dark:bg-amber-950/10 space-y-2.5">
          <div className="text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
            <History className="w-4 h-4" />
            <span>In-Progress & Paused Assessments ({activeAttempts.length})</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {activeAttempts.map((att) => (
              <div key={att._id} className="flex items-center justify-between gap-3 p-3 rounded-xl bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 text-xs">
                <div>
                  <div className="font-semibold text-gray-900 dark:text-zinc-100">
                    {att.skillName} — <span className="capitalize">{att.assessmentType}</span> ({att.difficulty})
                  </div>
                  <div className="text-[11px] text-gray-500">
                    Saved {new Date(att.lastSavedAt || att.updatedAt).toLocaleString()} • {Math.floor((att.elapsedSeconds || 0) / 60)}m elapsed
                  </div>
                </div>
                <Button
                  type="button"
                  variant="primary"
                  onClick={() => navigateToAssessmentRoute(att.skillName, att.assessmentType === 'coding' ? 'code' : 'quiz')}
                  className="text-xs px-3 py-1.5 flex items-center gap-1 shrink-0"
                >
                  <Play className="w-3 h-3" /> Resume
                </Button>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Evidence Submission Form */}
      {showEvidenceForm && (
        <Card className="space-y-4 border-indigo-200 dark:border-indigo-900/50">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-gray-900 dark:text-zinc-100">Submit Practical Evidence</h3>
            <button type="button" aria-label="Close evidence form" onClick={() => setShowEvidenceForm(false)} className="text-gray-400 hover:text-gray-600">
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="text-xs text-gray-500 dark:text-zinc-400">
            Evidence is evaluated on concrete engineering signals (repository/link, architecture details, tests, deployment, measurable results)—never on title keywords alone.
          </p>
          <form onSubmit={handleSubmitEvidence} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Select
                label="Evidence Type"
                value={evidenceForm.evidenceType}
                onChange={(e) => setEvidenceForm({ ...evidenceForm, evidenceType: e.target.value })}
                options={[
                  { label: 'Project', value: 'project' },
                  { label: 'GitHub Repository', value: 'github_repo' },
                  { label: 'Internship', value: 'internship' },
                  { label: 'Work Experience', value: 'work_experience' },
                  { label: 'Certification', value: 'certification' },
                  { label: 'Portfolio Artifact', value: 'portfolio' },
                ]}
              />
              <Input
                label="Title"
                value={evidenceForm.title}
                onChange={(e) => setEvidenceForm({ ...evidenceForm, title: e.target.value })}
                placeholder="e.g. Distributed Task API"
                required
              />
              <Input
                label="Public URL (GitHub / Demo)"
                value={evidenceForm.url}
                onChange={(e) => setEvidenceForm({ ...evidenceForm, url: e.target.value })}
                placeholder="https://github.com/..."
              />
            </div>
            <Input
              label="Skills Claimed (comma separated)"
              value={evidenceForm.skillsText}
              onChange={(e) => setEvidenceForm({ ...evidenceForm, skillsText: e.target.value })}
              placeholder="Python, FastAPI, PostgreSQL, Docker"
              required
            />
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-gray-700 dark:text-zinc-300">Architecture, Responsibilities & Outcome</label>
              <textarea
                rows={3}
                value={evidenceForm.description}
                onChange={(e) => setEvidenceForm({ ...evidenceForm, description: e.target.value })}
                placeholder="Describe what you built, engineering decisions, testing, and measurable results..."
                className="p-3 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-xl text-xs text-gray-900 dark:text-zinc-100"
                required
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap gap-4 text-xs text-gray-600 dark:text-zinc-300">
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input type="checkbox" checked={evidenceForm.hasTests} onChange={(e) => setEvidenceForm({ ...evidenceForm, hasTests: e.target.checked })} />
                  Includes automated tests
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input type="checkbox" checked={evidenceForm.hasDeployment} onChange={(e) => setEvidenceForm({ ...evidenceForm, hasDeployment: e.target.checked })} />
                  Deployed / containerized
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input type="checkbox" checked={evidenceForm.hasMeasurableOutcome} onChange={(e) => setEvidenceForm({ ...evidenceForm, hasMeasurableOutcome: e.target.checked })} />
                  Includes measurable metrics
                </label>
              </div>
              <Button type="submit" variant="primary" disabled={submittingEvidence} className="text-xs">
                {submittingEvidence ? 'Evaluating...' : 'Evaluate & Save Evidence'}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* What To Learn First */}
      {learnFirst.length > 0 && (
        <Card className="space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-gray-900 dark:text-zinc-100">
            <Award className="w-4 h-4 text-indigo-500" />
            <span>Recommended Learning Sequence (What to Learn First & Why)</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {learnFirst.map((item) => (
              <div key={item.canonicalKey} className="p-3.5 rounded-xl bg-gray-50 dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-gray-900 dark:text-zinc-100">#{item.rank} {item.skillName}</span>
                  <span className={`px-2 py-0.5 rounded border text-[10px] font-semibold ${priorityBadge(item.priorityTier)}`}>
                    {item.priorityTier} • ~{item.estimatedHours}h
                  </span>
                </div>
                <p className="text-gray-600 dark:text-zinc-400 leading-relaxed">{item.reason}</p>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Skill-Gap Matrix Table */}
      <Card className="overflow-x-auto space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-gray-900 dark:text-zinc-100">
            Skill-Gap Matrix — {data?.targetRole?.title}
          </h2>
          <span className="text-[11px] text-gray-400">
            Self-reported and verified proficiency are tracked separately
          </span>
        </div>

        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-gray-100 dark:border-zinc-800 text-gray-400 uppercase text-[10px]">
              <th className="py-2.5 pr-4">Competency</th>
              <th className="py-2.5 pr-4">Verified vs Target</th>
              <th className="py-2.5 pr-4">Self-Rated</th>
              <th className="py-2.5 pr-4">Evidence & Confidence</th>
              <th className="py-2.5 pr-4">Priority</th>
              <th className="py-2.5 text-right">Verify / Assess</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-zinc-800/60">
            {matrix.map((row) => (
              <tr key={row.canonicalKey} className="hover:bg-gray-50/50 dark:hover:bg-zinc-900/40">
                <td className="py-3 pr-4">
                  <div className="font-semibold text-gray-900 dark:text-zinc-100">{row.skillName}</div>
                  <div className="text-[11px] text-gray-400">{row.importance}</div>
                  {row.unmetPrerequisites?.length > 0 && (
                    <div className="text-[10px] text-amber-600 dark:text-amber-400 mt-0.5">
                      Prereqs needed: {row.unmetPrerequisites.join(', ')}
                    </div>
                  )}
                </td>
                <td className="py-3 pr-4">
                  <div className="font-semibold text-gray-800 dark:text-zinc-200">
                    {row.verifiedLevel !== null ? `Verified L${row.verifiedLevel}` : `Effective L${row.currentLevel}`} / Target L{row.targetLevel}
                    {row.gap > 0 && <span className="ml-1.5 text-red-500">(-{row.gap})</span>}
                  </div>
                  <div className="text-[10px] text-gray-400 mt-0.5">
                    {row.verifiedLevel === null ? 'Not yet assessment-verified' : 'Assessment verified'}
                  </div>
                </td>
                <td className="py-3 pr-4">
                  <select
                    aria-label={`Self-rate ${row.skillName}`}
                    value={row.selfReportedLevel}
                    onChange={(e) => handleSelfAssess(row.skillName, e.target.value)}
                    className="px-1.5 py-1 rounded bg-gray-50 dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 text-[11px] text-gray-700 dark:text-zinc-300"
                  >
                    {[0, 1, 2, 3, 4, 5].map((l) => (
                      <option key={l} value={l}>Self: L{l}</option>
                    ))}
                  </select>
                </td>
                <td className="py-3 pr-4">
                  <div className="flex items-center gap-1.5">
                    {row.verifiedLevel !== null ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    ) : row.evidenceStatus === 'self_reported_only' ? (
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                    ) : (
                      <HelpCircle className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                    )}
                    <span className="capitalize text-gray-700 dark:text-zinc-300">{row.evidenceSource.replace(/_/g, ' ')}</span>
                  </div>
                  <div className="text-[10px] text-gray-400 mt-0.5">
                    Confidence: {row.confidence}
                    {row.lastAssessedAt && ` • Assessed ${new Date(row.lastAssessedAt).toLocaleDateString()}`}
                  </div>
                </td>
                <td className="py-3 pr-4">
                  <span className={`px-2 py-0.5 rounded border text-[10px] font-semibold ${priorityBadge(row.priorityTier)}`}>
                    {row.priorityTier}
                  </span>
                </td>
                <td className="py-3 text-right">
                  <div className="inline-flex flex-wrap justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => navigateToAssessmentRoute(row, 'quiz')}
                      className="px-2.5 py-1 rounded-lg bg-[#E8E8FD] text-indigo-900 dark:bg-indigo-950/50 dark:text-indigo-200 text-[11px] font-medium hover:opacity-90 flex items-center gap-1"
                    >
                      <ListChecks className="w-3 h-3" /> Quiz
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateToAssessmentRoute(row, 'concept')}
                      className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200 text-[11px] font-medium hover:opacity-90 flex items-center gap-1"
                    >
                      <BookOpen className="w-3 h-3" /> Concept
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateToAssessmentRoute(row, 'code')}
                      className="px-2.5 py-1 rounded-lg bg-gray-100 text-gray-700 dark:bg-zinc-800 dark:text-zinc-300 text-[11px] font-medium hover:opacity-90 flex items-center gap-1"
                    >
                      <Code2 className="w-3 h-3" /> Code
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      {/* Proficiency Framework Reference */}
      <Card className="space-y-3">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-400">Proficiency Level Framework (0–5)</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          {framework.map((lvl) => (
            <div key={lvl.level} className="p-3 rounded-xl bg-gray-50 dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 text-xs">
              <div className="font-bold text-indigo-600 dark:text-indigo-400">Level {lvl.level}</div>
              <div className="font-semibold text-gray-900 dark:text-zinc-100 mt-0.5">{lvl.label}</div>
              <p className="text-[11px] text-gray-500 dark:text-zinc-400 mt-1">{lvl.description}</p>
            </div>
          ))}
        </div>
      </Card>

      {/* Assessment & Evidence History */}
      {(recentResults.length > 0 || (data?.evidenceRecords?.length || 0) > 0) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-400">Assessment History ({recentResults.length})</h3>
            <div className="space-y-2">
              {recentResults.map((att) => (
                <div key={att._id} className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-gray-50 dark:bg-zinc-900 text-xs">
                  <div>
                    <div>
                      <span className="font-semibold text-gray-800 dark:text-zinc-200">{att.skillName}</span>
                      <span className="ml-2 text-gray-400 uppercase text-[10px]">
                        {att.assessmentType} {att.difficulty ? `• ${att.difficulty}` : ''}
                      </span>
                    </div>
                    <div className="text-[10px] text-gray-400">
                      {new Date(att.createdAt || att.completedAt).toLocaleString()}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <div className="font-bold text-indigo-600 dark:text-indigo-400">
                      {att.scorePercent}% (L{att.newVerifiedLevel ?? att.awardedLevel})
                    </div>
                    <button
                      type="button"
                      onClick={() => handleOpenPastResult(att._id)}
                      className="px-2 py-1 rounded bg-white dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 text-[10px] font-semibold text-gray-700 dark:text-zinc-300 hover:bg-gray-100"
                    >
                      Report
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </Card>
          <Card className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-400">Submitted Evidence Ledger</h3>
            <div className="space-y-2">
              {(data.evidenceRecords || []).map((ev) => (
                <div key={ev._id} className="p-2.5 rounded-xl bg-gray-50 dark:bg-zinc-900 text-xs space-y-1">
                  <div className="flex justify-between font-semibold text-gray-800 dark:text-zinc-200">
                    <span>{ev.title}</span>
                    <span>{ev.evaluation?.overallScore ?? 0}/100 ({ev.verificationStatus})</span>
                  </div>
                  <div className="text-[11px] text-gray-500 flex items-center gap-1">
                    <ArrowRight className="w-3 h-3" /> Claims: {(ev.skillsClaimed || []).join(', ')}
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
};
