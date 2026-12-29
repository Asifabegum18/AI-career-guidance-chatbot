import React, { useState, useEffect } from 'react';
import { Card } from '../common/Card';
import { Button } from '../common/Button';
import { Select } from '../common/Input';
import { competencyAPI } from '../../services/api';
import {
  Clock,
  ChevronLeft,
  ChevronRight,
  Play,
  RotateCcw,
  Pause,
  CheckCircle2,
  AlertTriangle,
  Terminal,
  BookOpen,
  Code2,
  ListChecks,
  X,
} from 'lucide-react';

const DIFFICULTY_OPTIONS = [
  { label: 'Beginner', value: 'Beginner' },
  { label: 'Intermediate', value: 'Intermediate' },
  { label: 'Advanced', value: 'Advanced' },
];

const formatTimer = (seconds = 0) => {
  const m = Math.floor(seconds / 60).toString().padStart(2, '0');
  const s = (seconds % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
};

export const AssessmentWorkspace = ({
  session,
  onChangeDifficulty,
  onSubmitted,
  onSaveAndExit,
  onCancel,
  onError,
}) => {
  const { attempt, questions = [] } = session;
  const [currentIdx, setCurrentIdx] = useState(attempt?.currentQuestionIndex || 0);
  const [elapsedSeconds, setElapsedSeconds] = useState(attempt?.elapsedSeconds || 0);
  const [selectedLanguage, setSelectedLanguage] = useState(
    attempt?.selectedLanguage || questions[0]?.language || 'javascript'
  );
  const [responses, setResponses] = useState(() => {
    const map = {};
    const drafts = attempt?.draftResponses || [];
    for (const q of questions) {
      const existing = drafts.find((d) => d.questionId === q.id);
      map[q.id] = {
        questionId: q.id,
        selectedOption: existing?.selectedOption ?? null,
        selectedOptions: existing?.selectedOptions || [],
        responseText: existing?.responseText || q.starterCodeByLanguage?.[attempt?.selectedLanguage || q.language] || q.starterCode || '',
        language: existing?.language || attempt?.selectedLanguage || q.language || 'javascript',
      };
    }
    return map;
  });

  const [sampleRunResult, setSampleRunResult] = useState(null);
  const [runningTests, setRunningTests] = useState(false);
  const [savingPause, setSavingPause] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [confirmSubmit, setConfirmSubmit] = useState(false);

  // Sync state when session/attempt changes (e.g., difficulty switch or resume)
  useEffect(() => {
    if (!session?.attempt) return;
    setCurrentIdx(session.attempt.currentQuestionIndex || 0);
    setElapsedSeconds(session.attempt.elapsedSeconds || 0);
    const lang = session.attempt.selectedLanguage || session.questions?.[0]?.language || 'javascript';
    setSelectedLanguage(lang);
    const map = {};
    const drafts = session.attempt.draftResponses || [];
    for (const q of session.questions || []) {
      const existing = drafts.find((d) => d.questionId === q.id);
      map[q.id] = {
        questionId: q.id,
        selectedOption: existing?.selectedOption ?? null,
        selectedOptions: existing?.selectedOptions || [],
        responseText: existing?.responseText || q.starterCodeByLanguage?.[lang] || q.starterCode || '',
        language: existing?.language || lang,
      };
    }
    setResponses(map);
    setSampleRunResult(null);
    setConfirmSubmit(false);
  }, [session]);

  // Live assessment timer
  useEffect(() => {
    const timer = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [attempt?._id]);

  const currentQuestion = questions[currentIdx] || questions[0];
  if (!currentQuestion) return null;

  const isQuiz = attempt.assessmentType === 'quiz';
  const isConcept = attempt.assessmentType === 'conceptual';
  const isCoding = attempt.assessmentType === 'coding';

  const currentResp = responses[currentQuestion.id] || {
    questionId: currentQuestion.id,
    selectedOption: null,
    selectedOptions: [],
    responseText: '',
    language: selectedLanguage,
  };

  const isQuestionAnswered = (q) => {
    const r = responses[q.id];
    if (!r) return false;
    if (q.kind === 'quiz') {
      return q.allowMultiple
        ? (r.selectedOptions?.length || 0) > 0
        : r.selectedOption !== null && r.selectedOption !== undefined;
    }
    return Boolean(r.responseText && r.responseText.trim().length > 0);
  };

  const answeredCount = questions.filter(isQuestionAnswered).length;
  const remainingCount = questions.length - answeredCount;
  const wordCount = (currentResp.responseText || '').trim().split(/\s+/).filter(Boolean).length;

  const updateCurrentResponse = (patch) => {
    setResponses((prev) => ({
      ...prev,
      [currentQuestion.id]: { ...prev[currentQuestion.id], ...patch },
    }));
  };

  const handleToggleMultiSelect = (optIdx) => {
    const prevSel = currentResp.selectedOptions || [];
    const next = prevSel.includes(optIdx)
      ? prevSel.filter((i) => i !== optIdx)
      : [...prevSel, optIdx].sort((a, b) => a - b);
    updateCurrentResponse({ selectedOptions: next, selectedOption: next[0] ?? null });
  };

  const handleLanguageChange = (newLang) => {
    setSelectedLanguage(newLang);
    setSampleRunResult(null);
    const prevStarter = currentQuestion.starterCodeByLanguage?.[selectedLanguage] || currentQuestion.starterCode || '';
    const nextStarter = currentQuestion.starterCodeByLanguage?.[newLang] || currentQuestion.starterCode || '';
    const shouldSwapStarter = !currentResp.responseText.trim() || currentResp.responseText.trim() === prevStarter.trim();
    updateCurrentResponse({
      language: newLang,
      responseText: shouldSwapStarter ? nextStarter : currentResp.responseText,
    });
  };

  const handleResetStarter = () => {
    const starter = currentQuestion.starterCodeByLanguage?.[selectedLanguage] || currentQuestion.starterCode || '';
    updateCurrentResponse({ responseText: starter });
    setSampleRunResult(null);
  };

  const handleRunSamples = async () => {
    setRunningTests(true);
    setSampleRunResult(null);
    try {
      const res = await competencyAPI.runSampleTests(attempt._id, {
        questionId: currentQuestion.id,
        code: currentResp.responseText || '',
        language: selectedLanguage,
      });
      setSampleRunResult(res.data);
    } catch (err) {
      onError?.(err.response?.data?.message || 'Unable to execute sample tests.');
    } finally {
      setRunningTests(false);
    }
  };

  const handlePauseAndExit = async () => {
    setSavingPause(true);
    try {
      await competencyAPI.saveAttemptProgress(attempt._id, {
        currentQuestionIndex: currentIdx,
        elapsedSeconds,
        selectedLanguage,
        status: 'paused',
        draftResponses: Object.values(responses),
      });
      onSaveAndExit?.();
    } catch (err) {
      onError?.(err.response?.data?.message || 'Unable to save assessment progress.');
    } finally {
      setSavingPause(false);
    }
  };

  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    if (isQuiz && remainingCount > 0 && !confirmSubmit) {
      setConfirmSubmit(true);
      return;
    }

    setSubmitting(true);
    try {
      const res = await competencyAPI.submitAttempt(attempt._id, {
        selectedLanguage,
        elapsedSeconds,
        answers: Object.values(responses),
      });
      onSubmitted?.(res.data);
    } catch (err) {
      onError?.(err.response?.data?.message || 'Failed to grade assessment submission.');
    } finally {
      setSubmitting(false);
    }
  };

  const TypeIcon = isQuiz ? ListChecks : isConcept ? BookOpen : Code2;

  return (
    <Card className="space-y-5 border-indigo-300 dark:border-indigo-800" aria-label="Assessment Workspace">
      {/* Top Assessment Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-gray-100 dark:border-zinc-800 pb-4">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-xl bg-[#E8E8FD] text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 shrink-0">
            <TypeIcon className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              <span>{attempt.assessmentType} Assessment</span>
              {session.resumed && (
                <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                  Resumed
                </span>
              )}
            </div>
            <h3 className="text-lg font-bold text-gray-900 dark:text-zinc-100">{attempt.skillName}</h3>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="w-40">
            <Select
              aria-label="Difficulty level"
              id="assessment-difficulty"
              value={attempt.difficulty}
              onChange={(e) => onChangeDifficulty?.(attempt.skillName, attempt.assessmentType, e.target.value)}
              options={DIFFICULTY_OPTIONS}
            />
          </div>
          <div className="px-3 py-2 rounded-xl bg-gray-50 dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 text-xs font-mono font-semibold text-gray-700 dark:text-zinc-200 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-indigo-500" />
            <span>{formatTimer(elapsedSeconds)}</span>
          </div>
          <Button
            type="button"
            variant="secondary"
            onClick={handlePauseAndExit}
            disabled={savingPause}
            className="text-xs flex items-center gap-1.5"
          >
            <Pause className="w-3.5 h-3.5" />
            <span>{savingPause ? 'Saving...' : 'Save & Exit'}</span>
          </Button>
          <button
            type="button"
            aria-label="Close assessment"
            onClick={onCancel}
            className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-zinc-200"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Progress Bar for Multi-Question Quizzes */}
      {isQuiz && (
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-gray-600 dark:text-zinc-400">
            <span className="font-semibold text-gray-900 dark:text-zinc-200">
              Question {currentIdx + 1} of {questions.length}
            </span>
            <span>
              {answeredCount} answered • {remainingCount} remaining
            </span>
          </div>
          <div className="w-full bg-gray-100 dark:bg-zinc-800 rounded-full h-2">
            <div
              className="bg-indigo-600 h-2 rounded-full transition-all"
              style={{ width: `${Math.round(((currentIdx + 1) / questions.length) * 100)}%` }}
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {questions.map((q, idx) => {
              const answered = isQuestionAnswered(q);
              const isCurrent = idx === currentIdx;
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => {
                    setCurrentIdx(idx);
                    setConfirmSubmit(false);
                  }}
                  className={`w-7 h-7 rounded-lg text-xs font-bold border transition-all ${
                    isCurrent
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : answered
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'
                        : 'bg-gray-50 text-gray-600 border-gray-200 dark:bg-zinc-900 dark:text-zinc-400 dark:border-zinc-800'
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Main Question / Problem Body */}
      <form onSubmit={handleSubmit} className="space-y-5">
        {isQuiz && (
          <div className="p-5 rounded-2xl bg-gray-50/70 dark:bg-zinc-900/70 border border-gray-100 dark:border-zinc-800 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 text-[10px] font-bold uppercase">
                  {currentQuestion.questionFormat === 'multi_select' ? 'Multi-Select' : currentQuestion.questionFormat}
                </span>
                <span className="px-2 py-0.5 rounded bg-white dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 text-[10px] text-gray-600 dark:text-zinc-300">
                  {currentQuestion.difficulty} (L{currentQuestion.level})
                </span>
                {(currentQuestion.concepts || []).map((c) => (
                  <span key={c} className="px-2 py-0.5 rounded bg-gray-100 dark:bg-zinc-800 text-[10px] text-gray-600 dark:text-zinc-400">
                    {c}
                  </span>
                ))}
              </div>
              {currentQuestion.allowMultiple && (
                <span className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
                  Select all that apply
                </span>
              )}
            </div>

            <div className="text-sm font-semibold text-gray-900 dark:text-zinc-100 leading-relaxed">
              {currentQuestion.prompt}
            </div>

            <div className="space-y-2.5">
              {(currentQuestion.options || []).map((opt, optIdx) => {
                const checked = currentQuestion.allowMultiple
                  ? (currentResp.selectedOptions || []).includes(optIdx)
                  : currentResp.selectedOption === optIdx;
                return (
                  <label
                    key={optIdx}
                    className={`flex items-start gap-3 p-3 rounded-xl border text-xs cursor-pointer transition-all ${
                      checked
                        ? 'bg-[#E8E8FD]/70 border-indigo-400 text-indigo-950 dark:bg-indigo-950/50 dark:border-indigo-600 dark:text-indigo-100'
                        : 'bg-white dark:bg-zinc-950 border-gray-200 dark:border-zinc-800 text-gray-700 dark:text-zinc-300 hover:border-gray-300'
                    }`}
                  >
                    <input
                      type={currentQuestion.allowMultiple ? 'checkbox' : 'radio'}
                      name={`q-${currentQuestion.id}`}
                      checked={checked}
                      onChange={() => {
                        setConfirmSubmit(false);
                        if (currentQuestion.allowMultiple) handleToggleMultiSelect(optIdx);
                        else updateCurrentResponse({ selectedOption: optIdx, selectedOptions: [optIdx] });
                      }}
                      className="mt-0.5"
                    />
                    <span className="leading-relaxed">{opt}</span>
                  </label>
                );
              })}
            </div>
          </div>
        )}

        {isConcept && (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-100 dark:border-indigo-900/50 space-y-2">
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">
                <span>{currentQuestion.difficulty} Conceptual Prompt</span>
                {(currentQuestion.concepts || []).map((c) => (
                  <span key={c} className="px-2 py-0.5 rounded bg-white dark:bg-zinc-900 border border-indigo-100 dark:border-zinc-800 text-gray-600 dark:text-zinc-300">
                    {c}
                  </span>
                ))}
              </div>
              <p className="text-sm font-semibold text-gray-900 dark:text-zinc-100 leading-relaxed">
                {currentQuestion.prompt}
              </p>
              <p className="text-[11px] text-gray-600 dark:text-zinc-400">
                Rubric: Technical Accuracy (25), Completeness (25), Conceptual Depth (25), Practical Understanding (25). Clear trade-offs and concrete examples outperform wordiness.
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs text-gray-500 dark:text-zinc-400">
                <label htmlFor="conceptual-answer-box" className="font-semibold text-gray-700 dark:text-zinc-300">
                  Your Technical Explanation
                </label>
                <span>{wordCount} words</span>
              </div>
              <textarea
                id="conceptual-answer-box"
                rows={7}
                value={currentResp.responseText}
                onChange={(e) => updateCurrentResponse({ responseText: e.target.value })}
                placeholder="Explain how it works, key trade-offs, failure modes, and how you verify correctness..."
                className="w-full p-3.5 bg-white dark:bg-zinc-950 border border-gray-200 dark:border-zinc-800 rounded-xl text-xs text-gray-900 dark:text-zinc-100 leading-relaxed"
                required
              />
            </div>
          </div>
        )}

        {isCoding && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Problem Specification */}
            <div className="lg:col-span-5 space-y-4 p-4 rounded-2xl bg-gray-50 dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 text-xs">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 font-bold text-[10px]">
                  {currentQuestion.difficulty} Coding Challenge
                </span>
                {currentQuestion.expectedComplexity && (
                  <span className="px-2 py-0.5 rounded bg-white dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 text-[10px] font-mono">
                    Target: {currentQuestion.expectedComplexity}
                  </span>
                )}
              </div>

              <p className="text-sm font-semibold text-gray-900 dark:text-zinc-100 leading-relaxed">
                {currentQuestion.prompt}
              </p>

              {currentQuestion.constraints?.length > 0 && (
                <div className="space-y-1">
                  <div className="font-bold uppercase tracking-wider text-[10px] text-gray-500">Constraints</div>
                  <ul className="list-disc pl-4 space-y-0.5 text-gray-600 dark:text-zinc-300">
                    {currentQuestion.constraints.map((c, idx) => <li key={idx}>{c}</li>)}
                  </ul>
                </div>
              )}

              {currentQuestion.examples?.length > 0 && (
                <div className="space-y-2">
                  <div className="font-bold uppercase tracking-wider text-[10px] text-gray-500">Examples</div>
                  {currentQuestion.examples.map((ex, idx) => (
                    <div key={idx} className="p-2.5 rounded-lg bg-white dark:bg-zinc-950 border border-gray-200 dark:border-zinc-800 font-mono text-[11px] space-y-0.5">
                      <div><span className="text-gray-400">Input:</span> {ex.input}</div>
                      <div><span className="text-gray-400">Output:</span> {ex.output}</div>
                      {ex.explanation && <div className="text-gray-500 font-sans text-[10px]">{ex.explanation}</div>}
                    </div>
                  ))}
                </div>
              )}

              {currentQuestion.hasHiddenTests && (
                <div className="p-2.5 rounded-lg bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/70 dark:border-amber-900/40 text-[11px] text-amber-800 dark:text-amber-300">
                  Final submission runs both visible sample tests and hidden edge/boundary test cases.
                </div>
              )}
            </div>

            {/* Code Editor & Live Sandbox Runner */}
            <div className="lg:col-span-7 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {(currentQuestion.supportedLanguages || ['javascript']).length > 1 ? (
                    <div className="w-56">
                      <Select
                        aria-label="Coding language"
                        id="coding-lang-select"
                        value={selectedLanguage}
                        onChange={(e) => handleLanguageChange(e.target.value)}
                        options={(currentQuestion.supportedLanguages || ['javascript']).map((lang) => ({
                          label: lang === 'javascript' ? 'JavaScript (Live VM Sandbox)' : `${lang.toUpperCase()} (Static Rubric Only)`,
                          value: lang,
                        }))}
                      />
                    </div>
                  ) : (
                    <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 text-xs font-semibold">
                      {selectedLanguage === 'javascript' ? 'JavaScript — Isolated Node VM' : selectedLanguage.toUpperCase()}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <Button type="button" variant="ghost" onClick={handleResetStarter} className="text-xs px-2.5 py-1.5 flex items-center gap-1">
                    <RotateCcw className="w-3.5 h-3.5" /> Reset
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={handleRunSamples}
                    disabled={runningTests}
                    className="text-xs px-3 py-1.5 flex items-center gap-1.5"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>{runningTests ? 'Running VM...' : 'Run Sample Tests'}</span>
                  </Button>
                </div>
              </div>

              <textarea
                aria-label="Code solution editor"
                rows={12}
                value={currentResp.responseText}
                onChange={(e) => updateCurrentResponse({ responseText: e.target.value })}
                onKeyDown={(e) => {
                  if (e.key === 'Tab') {
                    e.preventDefault();
                    const { selectionStart, selectionEnd, value } = e.target;
                    const updated = `${value.slice(0, selectionStart)}  ${value.slice(selectionEnd)}`;
                    updateCurrentResponse({ responseText: updated });
                  }
                }}
                className="w-full p-3.5 bg-zinc-950 text-emerald-200 border border-zinc-800 rounded-xl text-xs font-mono leading-relaxed"
                spellCheck={false}
                required
              />

              {sampleRunResult && (
                <div className="p-3.5 rounded-xl bg-gray-50 dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 text-xs space-y-2">
                  <div className="flex items-center justify-between font-bold">
                    <span className="flex items-center gap-1.5 text-gray-800 dark:text-zinc-200">
                      <Terminal className="w-4 h-4 text-indigo-500" />
                      {sampleRunResult.message}
                    </span>
                    {!sampleRunResult.executionVerified && (
                      <span className="text-[10px] px-2 py-0.5 rounded bg-amber-100 text-amber-800">Static Mode</span>
                    )}
                  </div>
                  {sampleRunResult.results?.length > 0 && (
                    <div className="space-y-1.5">
                      {sampleRunResult.results.map((r, i) => (
                        <div key={i} className={`p-2 rounded-lg border text-[11px] font-mono ${r.passed ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900 dark:bg-emerald-950/30 dark:border-emerald-900 dark:text-emerald-200' : 'bg-rose-50/70 border-rose-200 text-rose-900 dark:bg-rose-950/30 dark:border-rose-900 dark:text-rose-200'}`}>
                          <div className="font-sans font-semibold flex justify-between">
                            <span>{r.name}</span>
                            <span>{r.passed ? 'PASS' : 'FAIL'}</span>
                          </div>
                          <div>Input: {r.inputPreview} | Expected: {r.expectedPreview}</div>
                          {!r.passed && <div>Actual: {r.actualPreview || 'error'} {r.error ? `(${r.error})` : ''}</div>}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Confirmation Banner if Quiz has unanswered questions */}
        {confirmSubmit && isQuiz && remainingCount > 0 && (
          <div role="alert" className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800 text-xs flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-amber-900 dark:text-amber-200">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>You still have <strong>{remainingCount}</strong> unanswered question(s). Submit anyway?</span>
            </div>
            <div className="flex gap-2">
              <Button type="button" variant="ghost" onClick={() => setConfirmSubmit(false)} className="text-xs">
                Review Questions
              </Button>
              <Button type="submit" variant="primary" disabled={submitting} className="text-xs">
                {submitting ? 'Submitting...' : 'Confirm & Grade Quiz'}
              </Button>
            </div>
          </div>
        )}

        {/* Footer Navigation & Submit Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-gray-100 dark:border-zinc-800">
          {isQuiz ? (
            <>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  disabled={currentIdx <= 0}
                  onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                  className="text-xs flex items-center gap-1"
                >
                  <ChevronLeft className="w-4 h-4" /> Previous
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={currentIdx >= questions.length - 1}
                  onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
                  className="text-xs flex items-center gap-1"
                >
                  Next <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
              {!confirmSubmit && (
                <Button type="submit" variant="primary" disabled={submitting} className="text-xs flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{submitting ? 'Grading Quiz...' : 'Submit Quiz'}</span>
                </Button>
              )}
            </>
          ) : (
            <div className="flex items-center justify-end gap-3 w-full">
              <Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button>
              <Button type="submit" variant="primary" disabled={submitting} className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {submitting
                    ? 'Evaluating...'
                    : isCoding
                      ? 'Submit Code for Verification'
                      : 'Submit Conceptual Explanation'}
                </span>
              </Button>
            </div>
          )}
        </div>
      </form>
    </Card>
  );
};
