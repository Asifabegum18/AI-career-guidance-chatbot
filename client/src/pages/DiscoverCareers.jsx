import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useToast } from '../context/ToastContext';
import { careerAPI } from '../services/api';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { Select } from '../components/common/Input';
import { Skeleton } from '../components/common/Loader';
import {
  Compass, ShieldCheck, AlertTriangle, GitBranch, Sliders, Scale,
  ArrowRight, CheckCircle2, HelpCircle, Info, RefreshCw, Play,
} from 'lucide-react';

const WEIGHT_PRESETS = {
  balanced: {
    label: 'Balanced (Default: 20/35/25/20)',
    weights: { interestFit: 0.20, technicalCompetencyFit: 0.35, evidenceStrength: 0.25, entryLevelReadiness: 0.20 },
  },
  technical: {
    label: 'Technical-First (10/50/25/15)',
    weights: { interestFit: 0.10, technicalCompetencyFit: 0.50, evidenceStrength: 0.25, entryLevelReadiness: 0.15 },
  },
  evidence: {
    label: 'Evidence-First (15/25/45/15)',
    weights: { interestFit: 0.15, technicalCompetencyFit: 0.25, evidenceStrength: 0.45, entryLevelReadiness: 0.15 },
  },
  interest: {
    label: 'Interest-Aligned (40/25/20/15)',
    weights: { interestFit: 0.40, technicalCompetencyFit: 0.25, evidenceStrength: 0.20, entryLevelReadiness: 0.15 },
  },
};

const confidenceStyle = (label) => {
  if (label === 'High') return 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-300 dark:border-emerald-900/50';
  if (label === 'Moderate') return 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/30 dark:text-blue-300 dark:border-blue-900/50';
  if (label === 'Low') return 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/30 dark:text-amber-300 dark:border-amber-900/50';
  return 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/30 dark:text-red-300 dark:border-red-900/50';
};

export const DiscoverCareers = () => {
  const { addToast } = useToast();

  const [activeTab, setActiveTab] = useState('report');
  const [roles, setRoles] = useState([]);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [recalculating, setRecalculating] = useState(false);
  const [weightPreset, setWeightPreset] = useState('balanced');

  // Comparison state
  const [compareSlugs, setCompareSlugs] = useState(['ai-engineer', 'data-scientist', 'backend-developer']);
  const [comparisonResults, setComparisonResults] = useState([]);
  const [comparing, setComparing] = useState(false);

  // Progression state
  const [progressionSlug, setProgressionSlug] = useState('ai-engineer');

  // What-If Simulator state
  const [simTargetSlug, setSimTargetSlug] = useState('ai-engineer');
  const [simSkillsInput, setSimSkillsInput] = useState('');
  const [simHours, setSimHours] = useState('');
  const [simResult, setSimResult] = useState(null);
  const [simulating, setSimulating] = useState(false);

  const loadInitialData = useCallback(async () => {
    setLoading(true);
    try {
      const [rolesRes, reportRes] = await Promise.all([
        careerAPI.getRoles(),
        careerAPI.getLatestReport(),
      ]);
      const loadedRoles = rolesRes.data.roles || [];
      setRoles(loadedRoles);
      setReport(reportRes.data.report);
      if (reportRes.data.report?.primaryMatch?.slug) {
        setProgressionSlug(reportRes.data.report.primaryMatch.slug);
        setSimTargetSlug(reportRes.data.report.primaryMatch.slug);
      }
    } catch (err) {
      addToast(err.response?.data?.message || 'Unable to load career mapping report.', 'error');
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  const handleRecalculate = async (presetKey = weightPreset) => {
    setWeightPreset(presetKey);
    setRecalculating(true);
    try {
      const { data } = await careerAPI.runMapping(WEIGHT_PRESETS[presetKey].weights);
      setReport(data.report);
      addToast('Career mapping recalculated deterministically.');
    } catch (err) {
      addToast(err.response?.data?.message || 'Error recalculating mapping.', 'error');
    } finally {
      setRecalculating(false);
    }
  };

  const handleToggleCompareRole = (slug) => {
    setCompareSlugs((prev) => {
      if (prev.includes(slug)) {
        return prev.length > 2 ? prev.filter((s) => s !== slug) : prev;
      }
      if (prev.length >= 4) {
        addToast('Select up to 4 roles for side-by-side comparison.', 'info');
        return prev;
      }
      return [...prev, slug];
    });
  };

  const handleRunComparison = async () => {
    if (compareSlugs.length < 2) {
      return addToast('Select at least 2 roles to compare.', 'error');
    }
    setComparing(true);
    try {
      const { data } = await careerAPI.compareRoles(compareSlugs);
      setComparisonResults(data.comparisons || []);
    } catch (err) {
      addToast(err.response?.data?.message || 'Comparison failed.', 'error');
    } finally {
      setComparing(false);
    }
  };

  const handleRunSimulation = async (e) => {
    if (e) e.preventDefault();
    setSimulating(true);
    try {
      const hypotheticalSkills = simSkillsInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const { data } = await careerAPI.simulateWhatIf({
        targetRoleSlug: simTargetSlug,
        hypotheticalSkills,
        weeklyLearningTimeOverride: simHours ? Number(simHours) : null,
      });
      setSimResult(data.simulation);
    } catch (err) {
      addToast(err.response?.data?.message || 'Simulation failed.', 'error');
    } finally {
      setSimulating(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-72 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  const primary = report?.primaryMatch;
  const alternatives = report?.alternativeMatches || [];
  const adjacent = report?.adjacentOptions || [];
  const selectedProgressionRole = roles.find((r) => r.slug === progressionSlug) || roles[0];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-gray-900 dark:text-zinc-100 flex items-center gap-2.5">
            <Compass className="w-7 h-7 text-indigo-600 dark:text-indigo-400" />
            <span>Career Mapping Intelligence</span>
          </h1>
          <p className="text-sm text-gray-500 dark:text-zinc-400 mt-1">
            Transparent, deterministic career scoring built from your Career DNA, project evidence, and role competencies.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Scoring Weight Preset"
            value={weightPreset}
            onChange={(e) => handleRecalculate(e.target.value)}
            className="px-3 py-2 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-xl text-xs font-medium text-gray-700 dark:text-zinc-200"
          >
            {Object.entries(WEIGHT_PRESETS).map(([key, cfg]) => (
              <option key={key} value={key}>{cfg.label}</option>
            ))}
          </select>
          <Button variant="secondary" onClick={() => handleRecalculate(weightPreset)} disabled={recalculating} className="text-xs flex items-center gap-1.5">
            <RefreshCw className={`w-3.5 h-3.5 ${recalculating ? 'animate-spin' : ''}`} />
            <span>{recalculating ? 'Scoring...' : 'Recalculate'}</span>
          </Button>
        </div>
      </div>

      {/* Methodology & Disclaimer Strip */}
      <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-zinc-900/80 border border-slate-200/80 dark:border-zinc-800 text-xs text-slate-600 dark:text-zinc-400 flex items-start gap-2.5">
        <Info className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <div>
            <strong className="text-slate-800 dark:text-zinc-200">Formula:</strong>{' '}
            {report?.formulaDocumentation?.formulaText}
          </div>
          <div>{report?.formulaDocumentation?.disclaimer}</div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-gray-100 dark:border-zinc-800 pb-3">
        {[
          { id: 'report', label: 'Career Match Report', icon: Compass },
          { id: 'compare', label: 'Career Comparison', icon: Scale },
          { id: 'progression', label: 'Progression Map', icon: GitBranch },
          { id: 'simulator', label: 'What-If Simulator', icon: Sliders },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id);
                if (tab.id === 'compare' && comparisonResults.length === 0) handleRunComparison();
                if (tab.id === 'simulator' && !simResult) handleRunSimulation();
              }}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
                active
                  ? 'bg-[#E8E8FD] text-indigo-950 dark:bg-indigo-950/60 dark:text-indigo-200'
                  : 'bg-white dark:bg-zinc-900 text-gray-600 dark:text-zinc-400 border border-gray-100 dark:border-zinc-800 hover:bg-gray-50 dark:hover:bg-zinc-800'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: CAREER MATCH REPORT */}
      {activeTab === 'report' && !primary && (
        <Card className="text-center py-14 space-y-3">
          <Compass className="w-10 h-10 text-gray-300 mx-auto" />
          <h2 className="text-lg font-bold text-gray-900 dark:text-zinc-100">Unable to Load Career Match Report</h2>
          <p className="text-xs text-gray-500 dark:text-zinc-400 max-w-md mx-auto">
            Make sure your Career DNA profile is saved and try recalculating your mapping.
          </p>
          <div className="flex items-center justify-center gap-3 pt-2">
            <Link to="/profile">
              <Button variant="secondary" className="text-xs">Open Career DNA</Button>
            </Link>
            <Button variant="primary" onClick={() => handleRecalculate(weightPreset)} className="text-xs">
              Generate Match Report
            </Button>
          </div>
        </Card>
      )}

      {activeTab === 'report' && primary && (
        <div className="space-y-6">
          {/* Primary Match Hero */}
          <Card className="space-y-6 border-indigo-100 dark:border-zinc-800">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-100 dark:border-zinc-800 pb-5">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <span className="text-[11px] uppercase font-bold tracking-wider px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300">
                    Primary Career Match
                  </span>
                  <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${confidenceStyle(primary.confidenceLabel)}`}>
                    Confidence: {primary.confidenceLabel} ({primary.evidenceCompleteness}% evidence)
                  </span>
                </div>
                <h2 className="text-2xl font-bold text-gray-900 dark:text-zinc-100">{primary.title}</h2>
                <p className="text-xs text-gray-500 dark:text-zinc-400 mt-0.5">{primary.category}</p>
              </div>

              <div className="flex items-center gap-4">
                <div className="text-right">
                  <div className="text-3xl font-black text-indigo-700 dark:text-indigo-400">
                    {primary.scores.overallAlignment}
                    <span className="text-sm font-medium text-gray-400">/100</span>
                  </div>
                  <div className="text-xs text-gray-400">Overall Alignment</div>
                </div>
              </div>
            </div>

            {/* 4-Pillar Deterministic Breakdown */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: 'A. Career Interest Fit', score: primary.scores.interestFit, contrib: primary.factorContributions?.interestContribution },
                { label: 'B. Technical Competency Fit', score: primary.scores.technicalCompetencyFit, contrib: primary.factorContributions?.technicalContribution },
                { label: 'C. Evidence Strength', score: primary.scores.evidenceStrength, contrib: primary.factorContributions?.evidenceContribution },
                { label: 'D. Entry-Level Readiness', score: primary.scores.entryLevelReadiness, contrib: primary.factorContributions?.readinessContribution },
              ].map((pillar) => (
                <div key={pillar.label} className="p-3.5 rounded-xl bg-gray-50/70 dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 space-y-2">
                  <div className="text-[11px] font-semibold text-gray-500 dark:text-zinc-400">{pillar.label}</div>
                  <div className="flex items-baseline justify-between">
                    <span className="text-xl font-bold text-gray-900 dark:text-zinc-100">{pillar.score}/100</span>
                    <span className="text-[11px] text-indigo-600 dark:text-indigo-400 font-medium">+{pillar.contrib} pts</span>
                  </div>
                  <div className="w-full bg-gray-200 dark:bg-zinc-800 h-1.5 rounded-full">
                    <div className="bg-indigo-600 dark:bg-indigo-400 h-1.5 rounded-full" style={{ width: `${pillar.score}%` }} />
                  </div>
                </div>
              ))}
            </div>

            {/* Why It Matches + Supporting Evidence + Strengths + Limitations */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-2">Why This Matches</h3>
                  <ul className="space-y-1.5 text-xs text-gray-700 dark:text-zinc-300">
                    {(primary.whyItMatches || []).map((reason, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                        <span>{reason}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-2">Supporting Profile Evidence</h3>
                  <ul className="space-y-1.5 text-xs text-gray-700 dark:text-zinc-300">
                    {(primary.supportingEvidence || []).map((ev, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <ShieldCheck className="w-3.5 h-3.5 text-indigo-500 shrink-0 mt-0.5" />
                        <span>{ev}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-2">Current Strengths</h3>
                  <div className="flex flex-wrap gap-1.5">
                    {(primary.strengths || []).map((str) => (
                      <span key={str} className="px-2.5 py-1 rounded-lg text-xs bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300 border border-emerald-100 dark:border-emerald-900/40">
                        {str}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-2">Limitations & Constraints</h3>
                  <ul className="space-y-1.5 text-xs text-gray-700 dark:text-zinc-300">
                    {(primary.limitations || []).map((lim, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                        <span>{lim}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            {/* Missing Competencies vs Insufficient Evidence */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 border-t border-gray-100 dark:border-zinc-800 pt-5">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-2">
                  Missing / Below-Target Competencies ({(primary.missingCompetencies || []).length})
                </h3>
                <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                  {(primary.missingCompetencies || []).map((gap, idx) => (
                    <div key={gap.canonicalKey || `${gap.skillName}-${idx}`} className="flex items-center justify-between p-2.5 rounded-xl bg-gray-50 dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 text-xs">
                      <div>
                        <span className="font-semibold text-gray-800 dark:text-zinc-200">{gap.skillName}</span>
                        <span className="ml-2 text-[10px] uppercase font-bold text-gray-400">{gap.importance}</span>
                      </div>
                      <span className="text-red-600 dark:text-red-400 font-semibold">
                        L{gap.currentLevel} → Target L{gap.targetLevel}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-2 flex items-center gap-1.5">
                  <HelpCircle className="w-3.5 h-3.5 text-amber-500" />
                  <span>Insufficient Evidence — Self-Reported Only ({(primary.insufficientEvidenceCompetencies || []).length})</span>
                </h3>
                {(primary.insufficientEvidenceCompetencies || []).length === 0 ? (
                  <p className="text-xs text-gray-500 dark:text-zinc-400 p-3 rounded-xl bg-gray-50 dark:bg-zinc-900">
                    All matched role skills in your profile have project, internship, or assessment backing.
                  </p>
                ) : (
                  <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                    {(primary.insufficientEvidenceCompetencies || []).map((item, idx) => (
                      <div key={item.canonicalKey || `${item.skillName}-${idx}`} className="p-2.5 rounded-xl bg-amber-50/50 dark:bg-amber-950/10 border border-amber-200/60 dark:border-amber-900/30 text-xs">
                        <div className="flex justify-between font-semibold text-gray-800 dark:text-zinc-200">
                          <span>{item.skillName} ({item.importance})</span>
                          <span>Self-rated L{item.selfReportedLevel} / Target L{item.targetLevel}</span>
                        </div>
                        <p className="text-[11px] text-amber-800 dark:text-amber-300 mt-0.5">{item.reason}</p>
                      </div>
                    ))}
                    <Link to="/profile" className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline mt-1">
                      <span>Add project or evidence in Career DNA</span>
                      <ArrowRight className="w-3 h-3" />
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </Card>

          {/* Alternative & Adjacent Matches */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="space-y-4">
              <h3 className="text-sm font-bold text-gray-900 dark:text-zinc-100">Alternative Career Matches (2nd & 3rd Best)</h3>
              <div className="space-y-4">
                {alternatives.map((alt, idx) => (
                  <div key={alt.slug} className="p-4 rounded-xl bg-gray-50 dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 space-y-2">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-[11px] font-bold uppercase text-gray-400 mr-2">#{idx + 2}</span>
                        <span className="font-bold text-gray-900 dark:text-zinc-100">{alt.title}</span>
                      </div>
                      <span className="text-sm font-bold text-indigo-700 dark:text-indigo-400">{alt.scores.overallAlignment}/100</span>
                    </div>
                    <p className="text-xs text-gray-600 dark:text-zinc-400">{alt.differenceFromPrimary}</p>
                    <div className="flex flex-wrap gap-3 text-[11px] text-gray-500">
                      <span>Interest: {alt.scores.interestFit}</span>
                      <span>Technical: {alt.scores.technicalCompetencyFit}</span>
                      <span>Evidence: {alt.scores.evidenceStrength}</span>
                      <span>Readiness: {alt.scores.entryLevelReadiness}</span>
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            <Card className="space-y-4">
              <h3 className="text-sm font-bold text-gray-900 dark:text-zinc-100">Adjacent Career Options</h3>
              {adjacent.length === 0 ? (
                <p className="text-xs text-gray-500 dark:text-zinc-400">Adjacent roles already appear in your top 3 matches above.</p>
              ) : (
                <div className="space-y-4">
                  {adjacent.map((adj) => (
                    <div key={adj.slug} className="p-4 rounded-xl bg-gray-50 dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-gray-900 dark:text-zinc-100">{adj.title}</span>
                        <span className="text-sm font-bold text-indigo-700 dark:text-indigo-400">{adj.scores.overallAlignment}/100</span>
                      </div>
                      <p className="text-xs text-gray-600 dark:text-zinc-400">{adj.differenceFromPrimary}</p>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </div>
      )}

      {/* TAB 2: CAREER COMPARISON */}
      {activeTab === 'compare' && (
        <div className="space-y-6">
          <Card className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-gray-900 dark:text-zinc-100">Select 2 to 4 Roles to Compare</h3>
                <p className="text-xs text-gray-500 dark:text-zinc-400">Compare alignment, preparation effort, projects, and entry requirements side by side.</p>
              </div>
              <Button variant="primary" onClick={handleRunComparison} disabled={comparing} className="text-xs">
                {comparing ? 'Comparing...' : 'Compare Selected'}
              </Button>
            </div>
            <div className="flex flex-wrap gap-2">
              {roles.map((r) => {
                const selected = compareSlugs.includes(r.slug);
                return (
                  <button
                    key={r.slug}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => handleToggleCompareRole(r.slug)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-all ${
                      selected
                        ? 'bg-[#E8E8FD] border-indigo-300 text-indigo-950 dark:bg-indigo-950/60 dark:border-indigo-700 dark:text-indigo-200'
                        : 'bg-gray-50 border-gray-100 text-gray-600 dark:bg-zinc-900 dark:border-zinc-800 dark:text-zinc-400'
                    }`}
                  >
                    {r.title}
                  </button>
                );
              })}
            </div>
          </Card>

          {comparisonResults.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {comparisonResults.map((item) => (
                <Card key={item.slug} className="space-y-4">
                  <div className="flex items-start justify-between border-b border-gray-100 dark:border-zinc-800 pb-3">
                    <div>
                      <h4 className="font-bold text-gray-900 dark:text-zinc-100">{item.title}</h4>
                      <span className="text-[11px] text-gray-400">{item.category}</span>
                    </div>
                    <span className="text-lg font-black text-indigo-700 dark:text-indigo-400">{item.scores.overallAlignment}/100</span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="p-2 rounded-lg bg-gray-50 dark:bg-zinc-900">Technical: <strong>{item.scores.technicalCompetencyFit}</strong></div>
                    <div className="p-2 rounded-lg bg-gray-50 dark:bg-zinc-900">Evidence: <strong>{item.scores.evidenceStrength}</strong></div>
                    <div className="p-2 rounded-lg bg-gray-50 dark:bg-zinc-900">Interest: <strong>{item.scores.interestFit}</strong></div>
                    <div className="p-2 rounded-lg bg-gray-50 dark:bg-zinc-900">Readiness: <strong>{item.scores.entryLevelReadiness}</strong></div>
                  </div>

                  <div className="text-xs space-y-1">
                    <div className="font-semibold text-gray-500 uppercase text-[10px]">Preparation Effort</div>
                    <div className="text-gray-800 dark:text-zinc-200">
                      ~{item.preparationEffort.estimatedHours} hrs ({item.preparationEffort.estimatedWeeksAtCurrentPace} weeks at {item.preparationEffort.weeklyHoursUsed}h/wk)
                    </div>
                  </div>

                  <div className="text-xs space-y-1">
                    <div className="font-semibold text-gray-500 uppercase text-[10px]">Missing Competencies ({item.missingCompetencies.length})</div>
                    <div className="flex flex-wrap gap-1">
                      {item.missingCompetencies.slice(0, 5).map((m) => (
                        <span key={m.canonicalKey} className="px-2 py-0.5 rounded bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-300 text-[11px]">
                          {m.skillName} (L{m.currentLevel}→{m.targetLevel})
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="text-xs space-y-1">
                    <div className="font-semibold text-gray-500 uppercase text-[10px]">Entry-Level & Projects</div>
                    <p className="text-gray-600 dark:text-zinc-400">{item.entryLevelRequirements.experience}</p>
                    <p className="text-gray-600 dark:text-zinc-400">
                      Projects: min {item.projectExpectations.minimumCount} ({item.projectExpectations.expectedComplexity})
                    </p>
                  </div>

                  <div className="text-xs space-y-1">
                    <div className="font-semibold text-gray-500 uppercase text-[10px]">Typical Progression</div>
                    <div className="text-[11px] text-gray-600 dark:text-zinc-400">
                      {item.progressionPath.map((p) => p.stage).join(' → ')}
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: CAREER PROGRESSION MAP */}
      {activeTab === 'progression' && selectedProgressionRole && (
        <Card className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-lg font-bold text-gray-900 dark:text-zinc-100">Career Progression Map</h3>
              <p className="text-xs text-gray-500 dark:text-zinc-400">
                Typical industry progression path. Advancement depends on demonstrated impact, scope, and hiring conditions—never guaranteed.
              </p>
            </div>
            <div className="w-full sm:w-64">
              <Select
                id="progressionRoleSelect"
                value={progressionSlug}
                onChange={(e) => setProgressionSlug(e.target.value)}
                options={roles.map((r) => ({ label: r.title, value: r.slug }))}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
            {(selectedProgressionRole.progressionPath || []).map((step, idx) => (
              <div key={step.stage} className="p-4 rounded-2xl bg-gray-50 dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 space-y-2">
                <div className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                  Stage {idx + 1}
                </div>
                <div className="text-sm font-bold text-gray-900 dark:text-zinc-100">{step.stage}</div>
                <p className="text-xs text-gray-600 dark:text-zinc-400 leading-relaxed">{step.typicalScope}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t border-gray-100 dark:border-zinc-800 pt-4 text-xs">
            <div>
              <div className="font-semibold uppercase text-gray-400 mb-2">Entry-Level Expectations</div>
              <ul className="space-y-1 text-gray-600 dark:text-zinc-400 list-disc pl-4">
                {selectedProgressionRole.levelExpectations?.entryLevel?.map((item) => <li key={item}>{item}</li>)}
              </ul>
            </div>
            <div>
              <div className="font-semibold uppercase text-gray-400 mb-2">Interview Competencies</div>
              <ul className="space-y-1 text-gray-600 dark:text-zinc-400 list-disc pl-4">
                {selectedProgressionRole.interviewCompetencies?.map((item) => <li key={item}>{item}</li>)}
              </ul>
            </div>
            <div>
              <div className="font-semibold uppercase text-gray-400 mb-2">Portfolio Requirements</div>
              <ul className="space-y-1 text-gray-600 dark:text-zinc-400 list-disc pl-4">
                {selectedProgressionRole.portfolioRequirements?.map((item) => <li key={item}>{item}</li>)}
              </ul>
            </div>
          </div>
        </Card>
      )}

      {/* TAB 4: WHAT-IF CAREER SIMULATOR */}
      {activeTab === 'simulator' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-1 space-y-4 h-fit">
            <h3 className="text-base font-bold text-gray-900 dark:text-zinc-100">What-If Career Simulator</h3>
            <p className="text-xs text-gray-500 dark:text-zinc-400">
              Explore switching paths or acquiring new skills to inspect transferable skills, remaining gaps, and estimated prep time.
            </p>
            <form onSubmit={handleRunSimulation} className="space-y-4">
              <Select
                label="What if I target..."
                id="simRoleSelect"
                value={simTargetSlug}
                onChange={(e) => setSimTargetSlug(e.target.value)}
                options={roles.map((r) => ({ label: r.title, value: r.slug }))}
              />
              <div className="flex flex-col gap-1.5">
                <label htmlFor="simSkills" className="text-sm font-medium text-gray-700 dark:text-zinc-300">
                  Simulate Learning Skills (optional)
                </label>
                <input
                  id="simSkills"
                  type="text"
                  value={simSkillsInput}
                  onChange={(e) => setSimSkillsInput(e.target.value)}
                  placeholder="e.g. PyTorch, Docker, REST APIs"
                  className="px-3.5 py-2.5 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-xl text-xs text-gray-900 dark:text-zinc-100"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="simHours" className="text-sm font-medium text-gray-700 dark:text-zinc-300">
                  Weekly Hours Override (optional)
                </label>
                <input
                  id="simHours"
                  type="number"
                  min={1}
                  max={80}
                  value={simHours}
                  onChange={(e) => setSimHours(e.target.value)}
                  placeholder="Uses Career DNA hours by default"
                  className="px-3.5 py-2.5 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-xl text-xs text-gray-900 dark:text-zinc-100"
                />
              </div>
              <Button type="submit" variant="primary" disabled={simulating} className="w-full text-xs flex items-center justify-center gap-1.5">
                <Play className="w-3.5 h-3.5" />
                <span>{simulating ? 'Simulating...' : 'Run What-If Simulation'}</span>
              </Button>
            </form>
          </Card>

          <div className="lg:col-span-2 space-y-6">
            {simResult && (
              <>
                <Card className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-100 dark:border-zinc-800 pb-4">
                    <div>
                      <h4 className="text-lg font-bold text-gray-900 dark:text-zinc-100">{simResult.targetRole.title}</h4>
                      <p className="text-xs text-gray-500 dark:text-zinc-400">{simResult.targetRole.summary}</p>
                    </div>
                    <div className="flex items-center gap-4 shrink-0">
                      <div className="text-center">
                        <div className="text-[10px] uppercase text-gray-400">Baseline</div>
                        <div className="text-lg font-bold text-gray-700 dark:text-zinc-300">{simResult.baseline.scores.overallAlignment}/100</div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-gray-400" />
                      <div className="text-center">
                        <div className="text-[10px] uppercase text-indigo-500">Simulated</div>
                        <div className="text-2xl font-black text-indigo-700 dark:text-indigo-400">{simResult.simulated.scores.overallAlignment}/100</div>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1.5 text-xs text-gray-700 dark:text-zinc-300">
                    {simResult.reasoning.map((line, i) => (
                      <div key={i} className="flex items-start gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-indigo-500 shrink-0 mt-0.5" />
                        <span>{line}</span>
                      </div>
                    ))}
                  </div>
                </Card>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Card className="space-y-3">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                      Transferable Existing Skills ({simResult.transferableSkills.length})
                    </h4>
                    {simResult.transferableSkills.length === 0 ? (
                      <p className="text-xs text-gray-500">No direct overlapping skills yet—you would build foundations from scratch.</p>
                    ) : (
                      <div className="space-y-2">
                        {simResult.transferableSkills.map((sk) => (
                          <div key={sk.skillName} className="flex items-center justify-between p-2.5 rounded-xl bg-gray-50 dark:bg-zinc-900 text-xs">
                            <span className="font-medium text-gray-800 dark:text-zinc-200">{sk.skillName}</span>
                            <span className="text-[11px] text-emerald-600 dark:text-emerald-400">{sk.transferStatus}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </Card>

                  <Card className="space-y-3">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                      Additional Skills Needed ({simResult.additionalSkillsNeeded.length})
                    </h4>
                    <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                      {simResult.additionalSkillsNeeded.map((req) => (
                        <div key={req.skillName} className="flex items-center justify-between p-2.5 rounded-xl bg-gray-50 dark:bg-zinc-900 text-xs">
                          <div>
                            <span className="font-medium text-gray-800 dark:text-zinc-200">{req.skillName}</span>
                            <span className="ml-2 text-[10px] text-gray-400 uppercase">{req.importance}</span>
                          </div>
                          <span className="text-gray-600 dark:text-zinc-400">~{req.estimatedHours}h</span>
                        </div>
                      ))}
                    </div>
                  </Card>
                </div>

                {simResult.preparationPlan.length > 0 && (
                  <Card className="space-y-3">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                      Prerequisite-Ordered Preparation Plan (~{simResult.estimatedTimeline.totalHours}h / {simResult.estimatedTimeline.estimatedWeeks} weeks)
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      {simResult.preparationPlan.map((phase) => (
                        <div key={phase.phase} className="p-3.5 rounded-xl bg-gray-50 dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 space-y-1.5 text-xs">
                          <div className="font-bold text-gray-900 dark:text-zinc-100">{phase.phase}</div>
                          <div className="text-indigo-600 dark:text-indigo-400 font-semibold">~{phase.estimatedHours} hours</div>
                          <div className="text-gray-600 dark:text-zinc-400">{phase.focusSkills.join(', ')}</div>
                        </div>
                      ))}
                    </div>
                  </Card>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
