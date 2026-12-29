import React from 'react';
import { Card } from '../common/Card';
import { Button } from '../common/Button';
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Award,
  TrendingUp,
  ArrowRight,
  Clock,
  ShieldCheck,
  Terminal,
} from 'lucide-react';

const formatDuration = (seconds = 0) => {
  const s = Math.max(0, Number(seconds) || 0);
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${mins}m ${secs}s`;
};

export const AssessmentResultsDashboard = ({
  result,
  previousComparison = null,
  onClose,
  onRetake,
  onOpenPrevious,
}) => {
  if (!result) return null;

  const prevLvl = result.previousVerifiedLevel !== null && result.previousVerifiedLevel !== undefined
    ? `L${result.previousVerifiedLevel}`
    : 'Unverified';
  const newLvl = `L${result.newVerifiedLevel}`;
  const breakdown = result.scoringBreakdown || { formula: '', components: [], note: '' };
  const evalMeta = result.evaluationMeta || {};

  return (
    <Card className="space-y-6 border-indigo-200 dark:border-indigo-900/60" aria-label="Assessment Results Dashboard">
      {/* Header Summary Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-100 dark:border-zinc-800 pb-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-wider">
            <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
              {result.assessmentType} assessment
            </span>
            <span className="px-2 py-0.5 rounded bg-gray-100 text-gray-700 dark:bg-zinc-800 dark:text-zinc-300">
              {result.difficulty || 'Intermediate'}
            </span>
            <span className={`px-2 py-0.5 rounded ${result.passed ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300' : 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300'}`}>
              {result.passed ? 'Verification Passed' : 'Needs Review'}
            </span>
            {result.durationSeconds > 0 && (
              <span className="inline-flex items-center gap-1 text-gray-400 font-medium normal-case">
                <Clock className="w-3 h-3" /> {formatDuration(result.durationSeconds)}
              </span>
            )}
          </div>
          <h3 className="text-xl font-bold text-gray-900 dark:text-zinc-100">
            {result.skillName} — Assessment Report
          </h3>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right">
            <div className="text-3xl font-black text-indigo-700 dark:text-indigo-400">
              {result.scorePercent}%
            </div>
            <div className="text-[11px] text-gray-500 dark:text-zinc-400">
              Confidence: <span className="font-semibold capitalize">{result.confidenceAwarded}</span>
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            {onRetake && (
              <Button type="button" variant="secondary" onClick={() => onRetake(result)} className="text-xs px-3 py-1.5">
                Retry / Change Difficulty
              </Button>
            )}
            <Button type="button" variant="primary" onClick={onClose} className="text-xs px-3 py-1.5">
              Back to Skill Matrix
            </Button>
          </div>
        </div>
      </div>

      {/* Verified Proficiency Transition & Provenance */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-4 rounded-xl bg-indigo-50/60 dark:bg-indigo-950/25 border border-indigo-100 dark:border-indigo-900/50 space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
            <TrendingUp className="w-4 h-4" />
            <span>Verified Proficiency Update</span>
          </div>
          <div className="flex items-center gap-3 text-base font-bold text-gray-900 dark:text-zinc-100">
            <span className="px-2.5 py-1 rounded-lg bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 text-xs text-gray-600 dark:text-zinc-400">
              Previous: {prevLvl}
            </span>
            <ArrowRight className="w-4 h-4 text-indigo-500" />
            <span className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white text-xs">
              Current Verified: {newLvl} / L5
            </span>
          </div>
          <p className="text-xs text-gray-600 dark:text-zinc-400">
            {result.thresholdExplanation || `Attempt awarded L${result.awardedLevel}/5. Self-reported proficiency stays separate and untouched.`}
          </p>
        </div>

        <div className="p-4 rounded-xl bg-gray-50 dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 space-y-2">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-zinc-400">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-500" />
              Evaluation Provenance
            </span>
            <span className="text-[10px] px-2 py-0.5 rounded bg-white dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700">
              {evalMeta.executionVerified ? 'Sandboxed VM Executed' : (evalMeta.source || 'Rubric Engine')}
            </span>
          </div>
          <p className="text-xs text-gray-700 dark:text-zinc-300 leading-relaxed">{result.feedback}</p>
          {result.recommendedNextAction && (
            <div className="pt-1 text-xs text-indigo-700 dark:text-indigo-300 font-medium flex items-start gap-1.5">
              <Award className="w-4 h-4 shrink-0 mt-0.5" />
              <span>Next: {result.recommendedNextAction}</span>
            </div>
          )}
        </div>
      </div>

      {/* Previous Assessment Comparison (when real earlier attempt exists) */}
      {previousComparison && (
        <div className="p-4 rounded-xl bg-slate-50 dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="space-y-1">
            <div className="font-bold uppercase tracking-wider text-gray-500 dark:text-zinc-400">
              Previous Assessment Comparison
            </div>
            <div className="text-gray-800 dark:text-zinc-200">
              Prior <span className="capitalize font-semibold">{previousComparison.previousAssessmentType}</span> ({previousComparison.previousDifficulty}):{' '}
              <strong>{previousComparison.previousScorePercent}%</strong> (L{previousComparison.previousAwardedLevel})
              {' '}on {new Date(previousComparison.previousDate).toLocaleDateString()}
              {' '}• Delta:{' '}
              <span className={`font-bold ${previousComparison.scoreDelta >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}`}>
                {previousComparison.scoreDelta >= 0 ? `+${previousComparison.scoreDelta}%` : `${previousComparison.scoreDelta}%`}
              </span>
            </div>
          </div>
          {onOpenPrevious && previousComparison.previousResultId && (
            <Button
              type="button"
              variant="secondary"
              onClick={() => onOpenPrevious(previousComparison.previousResultId)}
              className="text-xs px-3 py-1.5 shrink-0"
            >
              View Previous Report
            </Button>
          )}
        </div>
      )}

      {/* Documented Scoring Formula & Components */}
      {breakdown.components?.length > 0 && (
        <div className="p-4 rounded-xl bg-gray-50/70 dark:bg-zinc-900/60 border border-gray-100 dark:border-zinc-800 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
            <div className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-zinc-400">
              Transparent Scoring Breakdown
            </div>
            {breakdown.formula && (
              <code className="text-[11px] px-2 py-0.5 rounded bg-white dark:bg-zinc-950 border border-gray-200 dark:border-zinc-800 text-gray-700 dark:text-zinc-300">
                {breakdown.formula}
              </code>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {breakdown.components.map((comp, i) => (
              <div key={i} className="p-3 rounded-lg bg-white dark:bg-zinc-950 border border-gray-100 dark:border-zinc-800 space-y-1.5 text-xs">
                <div className="flex justify-between font-semibold text-gray-800 dark:text-zinc-200">
                  <span>{comp.label}</span>
                  <span className="text-indigo-600 dark:text-indigo-400">{comp.weightPercent}% wt</span>
                </div>
                <div className="w-full bg-gray-100 dark:bg-zinc-800 rounded-full h-1.5">
                  <div className="bg-indigo-600 h-1.5 rounded-full" style={{ width: `${Math.min(100, comp.scorePercent || 0)}%` }} />
                </div>
                <div className="flex justify-between text-[11px] text-gray-500 dark:text-zinc-400">
                  <span>{comp.detail}</span>
                  <span className="font-semibold">+{comp.contribution}</span>
                </div>
              </div>
            ))}
          </div>
          {breakdown.note && <p className="text-[11px] text-gray-500 dark:text-zinc-400">{breakdown.note}</p>}
        </div>
      )}

      {/* Strengths, Weaknesses & Misconceptions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
        <div className="p-3.5 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/15 border border-emerald-200/60 dark:border-emerald-900/40 space-y-1.5">
          <div className="font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" /> Strengths ({result.strengths?.length || 0})
          </div>
          <ul className="list-disc pl-4 space-y-1 text-gray-700 dark:text-zinc-300">
            {(result.strengths || []).map((s, idx) => <li key={idx}>{s}</li>)}
          </ul>
        </div>

        <div className="p-3.5 rounded-xl bg-amber-50/50 dark:bg-amber-950/15 border border-amber-200/60 dark:border-amber-900/40 space-y-1.5">
          <div className="font-bold text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4" /> Areas to Improve ({result.weaknesses?.length || 0})
          </div>
          {result.weaknesses?.length > 0 ? (
            <ul className="list-disc pl-4 space-y-1 text-gray-700 dark:text-zinc-300">
              {result.weaknesses.map((w, idx) => <li key={idx}>{w}</li>)}
            </ul>
          ) : (
            <p className="text-gray-500 dark:text-zinc-400">No major weaknesses flagged in this attempt.</p>
          )}
        </div>

        <div className="p-3.5 rounded-xl bg-rose-50/40 dark:bg-rose-950/15 border border-rose-200/60 dark:border-rose-900/40 space-y-1.5">
          <div className="font-bold text-rose-800 dark:text-rose-300 flex items-center gap-1.5">
            <XCircle className="w-4 h-4" /> Misconceptions ({result.misconceptions?.length || 0})
          </div>
          {result.misconceptions?.length > 0 ? (
            <ul className="list-disc pl-4 space-y-1 text-gray-700 dark:text-zinc-300">
              {result.misconceptions.map((m, idx) => <li key={idx}>{m}</li>)}
            </ul>
          ) : (
            <p className="text-gray-500 dark:text-zinc-400">No conceptual misconceptions detected.</p>
          )}
        </div>
      </div>

      {/* Question & Test-Case Breakdown */}
      <div className="space-y-3">
        <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-zinc-400">
          Question & Test-Case Details ({result.questionOutcomes?.length || 0})
        </h4>
        {(result.questionOutcomes || []).map((q, idx) => (
          <div key={`${q.questionId}-${idx}`} className="p-4 rounded-xl bg-gray-50 dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 text-xs space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-semibold text-gray-900 dark:text-zinc-100">
                Q{idx + 1}. {q.prompt}
              </div>
              <span className={`px-2 py-0.5 rounded font-bold text-[11px] ${q.isCorrect ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300' : 'bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300'}`}>
                {q.score}/{q.maxScore}
              </span>
            </div>

            {q.options?.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
                {q.options.map((opt, optIdx) => {
                  const chosen = (q.selectedOptions || []).includes(optIdx) || q.selectedOption === optIdx;
                  const correct = (q.correctIndices || []).includes(optIdx);
                  return (
                    <div
                      key={optIdx}
                      className={`px-2.5 py-1.5 rounded-lg border text-[11px] flex items-center justify-between gap-2 ${
                        correct
                          ? 'bg-emerald-50/70 border-emerald-300 text-emerald-900 dark:bg-emerald-950/30 dark:border-emerald-800 dark:text-emerald-200'
                          : chosen
                            ? 'bg-rose-50/70 border-rose-300 text-rose-900 dark:bg-rose-950/30 dark:border-rose-800 dark:text-rose-200'
                            : 'bg-white dark:bg-zinc-950 border-gray-200 dark:border-zinc-800 text-gray-600 dark:text-zinc-400'
                      }`}
                    >
                      <span>{opt}</span>
                      <span className="shrink-0 font-semibold">
                        {correct && chosen ? 'Selected ✓' : correct ? 'Correct Answer' : chosen ? 'Your Choice ✗' : ''}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

            {q.responseText && (
              <div className="space-y-1">
                <div className="text-[11px] font-semibold text-gray-500">Your Submitted Response:</div>
                <pre className="p-3 rounded-lg bg-white dark:bg-zinc-950 border border-gray-200 dark:border-zinc-800 text-[11px] font-mono text-gray-800 dark:text-zinc-200 overflow-x-auto whitespace-pre-wrap">
                  <code>{q.responseText}</code>
                </pre>
              </div>
            )}

            {q.testResults?.length > 0 && (
              <div className="space-y-1.5 pt-1">
                <div className="text-[11px] font-semibold text-gray-600 dark:text-zinc-300 flex items-center gap-1.5">
                  <Terminal className="w-3.5 h-3.5" /> Executed Test Cases:
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {q.testResults.map((tr, tIdx) => (
                    <div
                      key={tIdx}
                      className={`p-2 rounded-lg border text-[11px] ${
                        tr.passed
                          ? 'bg-emerald-50/60 border-emerald-200 dark:bg-emerald-950/20 dark:border-emerald-900/50'
                          : 'bg-rose-50/60 border-rose-200 dark:bg-rose-950/20 dark:border-rose-900/50'
                      }`}
                    >
                      <div className="flex items-center justify-between font-semibold">
                        <span>{tr.name} {tr.isBoundary ? '(Boundary)' : ''}</span>
                        <span>{tr.passed ? 'PASS' : 'FAIL'}</span>
                      </div>
                      <div className="text-[10px] text-gray-600 dark:text-zinc-400 mt-0.5 font-mono truncate">
                        In: {tr.inputPreview} | Exp: {tr.expectedPreview}
                      </div>
                      {!tr.passed && (
                        <div className="text-[10px] text-rose-700 dark:text-rose-300 mt-0.5 font-mono">
                          Got: {tr.actualPreview || 'N/A'} {tr.error ? `(${tr.error})` : ''}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <p className="text-gray-600 dark:text-zinc-400 leading-relaxed">{q.explanation}</p>
          </div>
        ))}
      </div>
    </Card>
  );
};
