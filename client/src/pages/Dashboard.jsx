import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { analyticsAPI } from '../services/api';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { Skeleton } from '../components/common/Loader';
import {
  ArrowRight, Camera, CheckCircle2, AlertTriangle, Info, TrendingUp,
  Layers, FileText, Briefcase, Map, MessageSquare, BrainCircuit,
} from 'lucide-react';

const getTimeGreeting = () => {
  const hr = new Date().getHours();
  if (hr < 12) return 'Good morning';
  if (hr < 18) return 'Good afternoon';
  return 'Good evening';
};

const ProgressTrendChart = ({ snapshots = [] }) => {
  const series = snapshots
    .map((s) => ({
      date: new Date(s.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
      value: s.readinessIndex ?? s.careerAlignment ?? s.dnaCompleteness ?? 0,
    }))
    .slice(-12);

  if (series.length < 2) {
    return (
      <div className="h-36 flex items-center justify-center text-xs text-slate-400 dark:text-zinc-500 border border-dashed border-slate-200 dark:border-zinc-800 rounded-xl">
        Record 2+ progress snapshots or complete assessments to chart historical readiness trends.
      </div>
    );
  }

  const width = 560;
  const height = 130;
  const pad = 18;
  const stepX = (width - pad * 2) / Math.max(1, series.length - 1);
  const points = series
    .map((pt, idx) => {
      const x = pad + idx * stepX;
      const y = height - pad - (Math.min(100, Math.max(0, pt.value)) / 100) * (height - pad * 2);
      return `${x},${y}`;
    })
    .join(' ');

  return (
    <div className="space-y-2">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-36 overflow-visible" role="img" aria-label="Historical readiness trend chart">
        <line x1={pad} y1={height - pad} x2={width - pad} y2={height - pad} stroke="currentColor" className="text-slate-200 dark:text-zinc-800" />
        <polyline fill="none" stroke="currentColor" strokeWidth="2.5" points={points} className="text-indigo-600 dark:text-indigo-400" />
        {series.map((pt, idx) => {
          const x = pad + idx * stepX;
          const y = height - pad - (Math.min(100, Math.max(0, pt.value)) / 100) * (height - pad * 2);
          return (
            <g key={idx}>
              <circle cx={x} cy={y} r="4" className="fill-indigo-600 dark:fill-indigo-400" />
              <text x={x} y={y - 8} textAnchor="middle" className="fill-slate-600 dark:fill-zinc-400 text-[9px] font-semibold">
                {pt.value}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="flex justify-between text-[10px] text-slate-400 px-2">
        <span>{series[0].date}</span>
        <span>{series[series.length - 1].date}</span>
      </div>
    </div>
  );
};

export const Dashboard = () => {
  const { user } = useAuth();
  const { addToast } = useToast();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [savingSnapshot, setSavingSnapshot] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const res = await analyticsAPI.getDashboard();
      setData(res.data);
    } catch (err) {
      addToast(err.response?.data?.message || 'Unable to load dashboard analytics.', 'error');
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleSaveSnapshot = async () => {
    setSavingSnapshot(true);
    try {
      await analyticsAPI.recordSnapshot();
      addToast('Progress snapshot saved.');
      loadDashboard();
    } catch (err) {
      addToast(err.response?.data?.message || 'Could not save snapshot.', 'error');
    } finally {
      setSavingSnapshot(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-56 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  const readiness = data?.readinessIndex || { score: 0, components: [], documentation: {} };
  const sep = data?.separatedMeasurements || {};
  const nextAction = data?.recommendedNextAction;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900 dark:text-zinc-100">
            {getTimeGreeting()}, {user?.name || 'Candidate'}
          </h1>
          <p className="text-sm text-slate-500 dark:text-zinc-400 mt-1">
            Target Role: <strong className="text-slate-800 dark:text-zinc-200">{data?.targetRole?.title || 'Not Set'}</strong>
            {data?.targetRole?.primaryRecommendedTitle && data.targetRole.primaryRecommendedTitle !== data.targetRole.title
              ? ` • Top Mapped Match: ${data.targetRole.primaryRecommendedTitle}`
              : ''}
          </p>
        </div>
        <Button variant="secondary" onClick={handleSaveSnapshot} disabled={savingSnapshot} className="text-xs flex items-center gap-1.5 w-fit">
          <Camera className="w-3.5 h-3.5" />
          <span>{savingSnapshot ? 'Saving...' : 'Record Progress Snapshot'}</span>
        </Button>
      </div>

      {/* Recommended Next Action */}
      {nextAction && (
        <Card className="border-indigo-200/80 dark:border-indigo-900/50 bg-indigo-50/40 dark:bg-indigo-950/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              Recommended Next Action
            </div>
            <div className="text-base font-bold text-slate-900 dark:text-zinc-100">{nextAction.title}</div>
            <p className="text-xs text-slate-600 dark:text-zinc-400">{nextAction.description}</p>
          </div>
          <Link to={nextAction.route} className="shrink-0">
            <Button variant="primary" className="text-xs flex items-center gap-1.5">
              <span>{nextAction.cta}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          </Link>
        </Card>
      )}

      {/* Career Readiness Index + Separated Measurements */}
      <Card className="space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 dark:border-zinc-800 pb-4">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Career Readiness Index (Weighted Real-Data Rollup)
            </div>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-4xl font-black text-indigo-600 dark:text-indigo-400">{readiness.score}</span>
              <span className="text-sm text-slate-400">/ 100</span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-zinc-900 border border-slate-200/70 dark:border-zinc-800">
              <div className="text-[10px] uppercase text-slate-400 font-semibold">Interest Fit</div>
              <div className="text-lg font-bold text-slate-900 dark:text-zinc-100 mt-0.5">{sep.careerInterestFit ?? '-'}%</div>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-zinc-900 border border-slate-200/70 dark:border-zinc-800">
              <div className="text-[10px] uppercase text-slate-400 font-semibold">Skill Proficiency</div>
              <div className="text-lg font-bold text-slate-900 dark:text-zinc-100 mt-0.5">{sep.skillProficiencyCoverage ?? 0}%</div>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-zinc-900 border border-slate-200/70 dark:border-zinc-800">
              <div className="text-[10px] uppercase text-slate-400 font-semibold">Career Alignment</div>
              <div className="text-lg font-bold text-slate-900 dark:text-zinc-100 mt-0.5">{data?.careerAlignment?.overallAlignment ?? 0}/100</div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
          {readiness.components.map((comp) => (
            <div key={comp.key} className="p-3 rounded-xl bg-slate-50/70 dark:bg-zinc-900 border border-slate-200/70 dark:border-zinc-800 space-y-1.5 text-xs">
              <div className="flex justify-between font-semibold text-slate-700 dark:text-zinc-300">
                <span className="truncate">{comp.label}</span>
                <span>{Math.round(comp.weight * 100)}%</span>
              </div>
              <div className="text-lg font-bold text-slate-900 dark:text-zinc-100">
                {comp.score}/100
                {!comp.measured && <span className="ml-1.5 text-[10px] font-normal text-amber-600">(unmeasured)</span>}
              </div>
              <div className="w-full h-1.5 bg-slate-200 dark:bg-zinc-800 rounded-full">
                <div className="h-1.5 bg-indigo-600 dark:bg-indigo-400 rounded-full" style={{ width: `${comp.score}%` }} />
              </div>
              <div className="text-[10px] text-slate-500 dark:text-zinc-400">{comp.detail}</div>
            </div>
          ))}
        </div>

        <div className="text-[11px] text-slate-500 dark:text-zinc-400 flex items-start gap-2">
          <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-indigo-500" />
          <span>{readiness.documentation?.formula} — {readiness.documentation?.note}</span>
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 cols: Progress History, Critical Skill Gaps, Roadmap/Projects */}
        <div className="lg:col-span-2 space-y-6">
          <Card className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 dark:text-zinc-100 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-indigo-500" />
                <span>Historical Readiness & Progress Tracking</span>
              </h2>
              <span className="text-[11px] text-slate-400">{data?.progressHistory?.length || 0} snapshot(s)</span>
            </div>
            <ProgressTrendChart snapshots={data?.progressHistory || []} />
          </Card>

          <Card className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 dark:text-zinc-100">
                Critical Skill Gaps — {data?.targetRole?.title}
              </h2>
              <Link to="/skills" className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline">
                Verify via Assessments
              </Link>
            </div>
            {(data?.criticalSkillGaps || []).length === 0 ? (
              <div className="text-xs text-emerald-600 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" />
                <span>No unclosed gaps detected for {data?.targetRole?.title}.</span>
              </div>
            ) : (
              <div className="space-y-2">
                {data.criticalSkillGaps.map((gap) => (
                  <div key={gap.canonicalKey} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-zinc-900 border border-slate-200/60 dark:border-zinc-800 text-xs">
                    <div>
                      <span className="font-semibold text-slate-900 dark:text-zinc-100">{gap.skillName}</span>
                      <span className="ml-2 text-[10px] text-slate-400">({gap.evidenceStatus.replace(/_/g, ' ')})</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-slate-600 dark:text-zinc-400">L{gap.currentLevel} → L{gap.targetLevel}</span>
                      <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-700 dark:bg-amber-950/30 dark:text-amber-300 font-semibold text-[10px]">
                        {gap.priorityTier}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Quick Platform Modules */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {[
              { to: '/skills', label: 'Skill Tests', icon: Layers },
              { to: '/jobs', label: 'Job Market', icon: Briefcase },
              { to: '/roadmaps', label: 'Roadmaps', icon: Map },
              { to: '/resume', label: 'Resume Scan', icon: FileText },
              { to: '/interview', label: 'Mock Interview', icon: BrainCircuit },
              { to: '/chat', label: 'AI Mentor', icon: MessageSquare },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <Link key={item.to} to={item.to}>
                  <Card hoverable className="p-4 flex items-center gap-3">
                    <span className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4" />
                    </span>
                    <span className="text-xs font-semibold text-slate-800 dark:text-zinc-200">{item.label}</span>
                  </Card>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Right Column: Roadmap, Projects, Resume, JD, Assessments, Chats */}
        <div className="space-y-5">
          <Card className="space-y-3 text-xs">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">Learning & Projects</h3>
            {data?.learningProgress ? (
              <div className="space-y-1.5">
                <div className="flex justify-between font-semibold text-slate-800 dark:text-zinc-200">
                  <span>{data.learningProgress.targetCareer} Roadmap</span>
                  <span>{data.learningProgress.completionPercent}%</span>
                </div>
                <div className="w-full h-1.5 bg-slate-100 dark:bg-zinc-800 rounded-full">
                  <div className="h-1.5 bg-indigo-600 rounded-full" style={{ width: `${data.learningProgress.completionPercent}%` }} />
                </div>
                <div className="text-slate-500 dark:text-zinc-400">
                  {data.learningProgress.loggedHours}h / {data.learningProgress.estimatedHours}h logged • Next: {data.learningProgress.nextMilestone}
                </div>
              </div>
            ) : (
              <p className="text-slate-500">No active roadmap created yet.</p>
            )}
            <div className="pt-2 border-t border-slate-100 dark:border-zinc-800 flex justify-between">
              <span className="text-slate-500">Projects in DNA / Evaluated</span>
              <span className="font-semibold text-slate-900 dark:text-zinc-100">
                {data?.projectCompletion?.totalProjects || 0} / {data?.projectCompletion?.evaluatedCount || 0}
                {data?.projectCompletion?.averageEvaluationScore != null ? ` (${data.projectCompletion.averageEvaluationScore}/100 avg)` : ''}
              </span>
            </div>
          </Card>

          <Card className="space-y-3 text-xs">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">Resume & Job Compatibility</h3>
            <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-zinc-900">
              <div className="font-semibold text-slate-800 dark:text-zinc-200">Resume Heuristic Alignment</div>
              {data?.resumeAlignment ? (
                <div className="text-slate-600 dark:text-zinc-400 mt-0.5">
                  {data.resumeAlignment.score}/100 ({data.resumeAlignment.fileName}) • {data.resumeAlignment.missingKeywordsCount} missing keywords
                </div>
              ) : (
                <div className="text-slate-500 mt-0.5">Not analyzed yet.</div>
              )}
            </div>
            <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-zinc-900">
              <div className="font-semibold text-slate-800 dark:text-zinc-200">Latest Job Compatibility</div>
              {data?.jobCompatibility ? (
                <div className="text-slate-600 dark:text-zinc-400 mt-0.5">
                  {data.jobCompatibility.overallScore}% for {data.jobCompatibility.jobTitle} ({data.jobCompatibility.mustHaveCoverage}% must-have)
                </div>
              ) : (
                <div className="text-slate-500 mt-0.5">No JD analyzed yet.</div>
              )}
            </div>
          </Card>

          <Card className="space-y-3 text-xs">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">Recent Assessments</h3>
            {(data?.assessmentHistory || []).length === 0 ? (
              <div className="text-slate-500 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
                <span>No verified skill assessments taken yet.</span>
              </div>
            ) : (
              <div className="space-y-1.5">
                {data.assessmentHistory.map((a) => (
                  <div key={a.id} className="flex justify-between p-2 rounded-lg bg-slate-50 dark:bg-zinc-900">
                    <span className="font-medium text-slate-800 dark:text-zinc-200">{a.skillName} ({a.type})</span>
                    <span className="font-bold text-indigo-600 dark:text-indigo-400">{a.scorePercent}% (L{a.awardedLevel})</span>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card className="space-y-2.5 text-xs">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">Recent Mentor Chats</h3>
            {(data?.recentChats || []).length === 0 ? (
              <div className="text-slate-500">No mentor sessions yet.</div>
            ) : (
              data.recentChats.map((chat) => (
                <Link key={chat._id} to={`/chat?id=${chat._id}`} className="block p-2.5 rounded-xl bg-slate-50 dark:bg-zinc-900 hover:bg-slate-100 dark:hover:bg-zinc-800 truncate text-slate-700 dark:text-zinc-300 font-medium">
                  {chat.title}
                </Link>
              ))
            )}
          </Card>
        </div>
      </div>
    </div>
  );
};
