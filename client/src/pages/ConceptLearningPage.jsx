import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Link, useParams, useSearchParams, useNavigate } from 'react-router-dom';
import { useToast } from '../context/ToastContext';
import { competencyAPI } from '../services/api';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { Skeleton } from '../components/common/Loader';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Clock,
  Code2,
  HelpCircle,
  Layers,
  Lightbulb,
  ListChecks,
  AlertTriangle,
  Sparkles,
  Wrench,
  AlertCircle,
} from 'lucide-react';

const LEARNING_LEVELS = ['Beginner', 'Intermediate', 'Advanced'];

export const ConceptLearningPage = () => {
  const { skillId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { addToast } = useToast();
  const addToastRef = useRef(addToast);
  addToastRef.current = addToast;

  const roleSlug = searchParams.get('role') || sessionStorage.getItem('skillMatrixRoleSlug') || '';
  const backUrl = `/skills${roleSlug ? `?role=${encodeURIComponent(roleSlug)}` : ''}`;

  const [syllabusData, setSyllabusData] = useState(null);
  const [loadingSyllabus, setLoadingSyllabus] = useState(true);
  const [error, setError] = useState('');

  const [activeTopicSlug, setActiveTopicSlug] = useState('');
  const [learningLevel, setLearningLevel] = useState('Beginner');
  const [lessonData, setLessonData] = useState(null);
  const [loadingLesson, setLoadingLesson] = useState(false);

  // Study timer for currently viewed topic
  const topicStartRef = useRef(Date.now());

  // Expandable walkthrough & optional post-lesson knowledge check state
  const [showWalkthrough, setShowWalkthrough] = useState(true);
  const [showKnowledgeCheck, setShowKnowledgeCheck] = useState(false);
  const [kcAnswers, setKcAnswers] = useState({});
  const [kcConceptText, setKcConceptText] = useState('');
  const [kcResult, setKcResult] = useState(null);
  const [submittingKc, setSubmittingKc] = useState(false);

  const [exerciseNotes, setExerciseNotes] = useState('');
  const [savingProgress, setSavingProgress] = useState(false);

  const loadSyllabus = useCallback(async () => {
    setLoadingSyllabus(true);
    setError('');
    try {
      const res = await competencyAPI.getLearningSyllabus(skillId, roleSlug || undefined);
      setSyllabusData(res.data);
      if (res.data?.targetRole?.slug) {
        sessionStorage.setItem('skillMatrixRoleSlug', res.data.targetRole.slug);
      }
      const initialLevel = res.data.recommendedStartLevel || 'Beginner';
      const initialTopic = res.data.progress?.lastTopicSlug || res.data.syllabus?.[0]?.topicSlug || '';
      setLearningLevel(initialLevel);
      setActiveTopicSlug(initialTopic);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load learning curriculum.');
    } finally {
      setLoadingSyllabus(false);
    }
  }, [skillId, roleSlug]);

  useEffect(() => {
    loadSyllabus();
  }, [loadSyllabus]);

  const loadLesson = useCallback(async (topicSlug, level) => {
    if (!topicSlug) return;
    setLoadingLesson(true);
    setShowKnowledgeCheck(false);
    setKcAnswers({});
    setKcConceptText('');
    setKcResult(null);
    setExerciseNotes('');
    try {
      const res = await competencyAPI.getLearningTopicLesson(skillId, topicSlug, level, roleSlug);
      setLessonData(res.data.lesson);
      topicStartRef.current = Date.now();
    } catch (err) {
      addToastRef.current(err.response?.data?.message || 'Could not load lesson content.', 'error');
    } finally {
      setLoadingLesson(false);
    }
  }, [skillId, roleSlug]);

  useEffect(() => {
    if (activeTopicSlug) {
      loadLesson(activeTopicSlug, learningLevel);
    }
  }, [activeTopicSlug, learningLevel, loadLesson]);

  const handleMarkTopicCompleted = async () => {
    if (!activeTopicSlug) return;
    setSavingProgress(true);
    const elapsedSec = Math.max(5, Math.round((Date.now() - topicStartRef.current) / 1000));
    try {
      const res = await competencyAPI.saveLearningProgress(skillId, activeTopicSlug, {
        level: learningLevel,
        timeSpentSeconds: elapsedSec,
        markCompleted: true,
        exerciseNotes,
      });
      setSyllabusData((prev) => (prev ? { ...prev, progress: res.data.progress } : prev));
      topicStartRef.current = Date.now();
      addToastRef.current('Topic completed! Progress persisted (verify proficiency via Quiz or Code).');
    } catch (err) {
      addToastRef.current(err.response?.data?.message || 'Failed to save progress.', 'error');
    } finally {
      setSavingProgress(false);
    }
  };

  const handleSubmitKnowledgeCheck = async (e) => {
    e.preventDefault();
    if (!activeTopicSlug) return;
    setSubmittingKc(true);
    try {
      const answers = Object.entries(kcAnswers).map(([questionId, selectedOption]) => ({
        questionId,
        selectedOption,
      }));
      const res = await competencyAPI.submitKnowledgeCheck(skillId, activeTopicSlug, {
        level: learningLevel,
        answers,
        conceptualResponse: kcConceptText,
      });
      setKcResult(res.data.evaluation);
      setSyllabusData((prev) => (prev ? { ...prev, progress: res.data.progress } : prev));
    } catch (err) {
      addToastRef.current(err.response?.data?.message || 'Unable to check answers.', 'error');
    } finally {
      setSubmittingKc(false);
    }
  };

  if (loadingSyllabus) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-24 w-full" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Skeleton className="h-96 lg:col-span-4" />
          <Skeleton className="h-96 lg:col-span-8" />
        </div>
      </div>
    );
  }

  if (error || !syllabusData) {
    return (
      <Card className="max-w-3xl mx-auto space-y-4">
        <div className="flex items-center gap-2 text-red-600 text-sm font-semibold">
          <AlertCircle className="w-5 h-5" />
          <span>{error || 'Learning syllabus unavailable.'}</span>
        </div>
        <Button variant="secondary" onClick={() => navigate(backUrl)} className="text-xs">
          Back to Skill-Gap Matrix
        </Button>
      </Card>
    );
  }

  const syllabus = syllabusData.syllabus || [];
  const progress = syllabusData.progress || { completedCount: 0, totalTopics: 0, completionPercent: 0, completedTopicSlugs: [], totalTimeSpentSeconds: 0 };
  const completedSet = new Set(progress.completedTopicSlugs || []);
  const isCurrentTopicCompleted = completedSet.has(activeTopicSlug);

  return (
    <div className="space-y-6">
      {/* Top Breadcrumb & Cross-Assessment Links */}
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
            variant="secondary"
            onClick={() => navigate(`/skill-assessment/${skillId}/quiz${roleSlug ? `?role=${encodeURIComponent(roleSlug)}` : ''}`)}
            className="text-xs flex items-center gap-1.5"
          >
            <ListChecks className="w-3.5 h-3.5" /> Verify with Quiz
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={() => navigate(`/skill-assessment/${skillId}/code${roleSlug ? `?role=${encodeURIComponent(roleSlug)}` : ''}`)}
            className="text-xs flex items-center gap-1.5"
          >
            <Code2 className="w-3.5 h-3.5" /> Practical Code Test
          </Button>
        </div>
      </div>

      {/* Interactive Learning Environment Banner */}
      <Card className="bg-gradient-to-r from-[#E8E8FD]/70 via-white to-emerald-50/40 dark:from-indigo-950/35 dark:via-zinc-950 dark:to-zinc-950">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300 flex items-center gap-1.5">
              <BookOpen className="w-4 h-4" />
              <span>Interactive Concept Learning Studio</span>
              <span>• Career Target: {syllabusData.targetRole?.title}</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-zinc-100">
              {syllabusData.skillName} Curriculum
            </h1>
            <p className="text-xs text-gray-600 dark:text-zinc-400">
              Current Proficiency: <strong>{syllabusData.verifiedLevel !== null ? `Verified L${syllabusData.verifiedLevel}` : `Effective L${syllabusData.currentLevel}`}</strong> • Target: <strong>L{syllabusData.targetLevel}</strong> • Master topics here before taking assessments.
            </p>
          </div>

          <div className="min-w-60 p-3.5 rounded-xl bg-white/90 dark:bg-zinc-900 border border-gray-200/80 dark:border-zinc-800 space-y-1.5 text-xs">
            <div className="flex items-center justify-between font-semibold">
              <span className="text-gray-700 dark:text-zinc-300">Syllabus Progress</span>
              <span className="text-indigo-600 dark:text-indigo-400">
                {progress.completedCount}/{progress.totalTopics} ({progress.completionPercent}%)
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-gray-100 dark:bg-zinc-800 overflow-hidden">
              <div className="h-full bg-emerald-500 rounded-full transition-all" style={{ width: `${progress.completionPercent}%` }} />
            </div>
            <div className="flex items-center justify-between text-[11px] text-gray-500">
              <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {Math.round((progress.totalTimeSpentSeconds || 0) / 60)}m studied</span>
              <span>Reading preserves verified level</span>
            </div>
          </div>
        </div>
      </Card>

      {/* Main Two-Column Curriculum + Structured Lesson Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Sidebar: Ordered Competency Syllabus */}
        <Card className="lg:col-span-4 space-y-3 lg:sticky lg:top-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-zinc-400 flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-indigo-500" />
              <span>Learning Syllabus ({syllabus.length})</span>
            </h2>
          </div>

          <nav aria-label="Competency learning syllabus" className="space-y-1.5 max-h-[70vh] overflow-y-auto pr-1">
            {syllabus.map((topic) => {
              const isSelected = topic.topicSlug === activeTopicSlug;
              const done = completedSet.has(topic.topicSlug);
              return (
                <button
                  key={topic.topicSlug}
                  type="button"
                  onClick={() => setActiveTopicSlug(topic.topicSlug)}
                  className={`w-full text-left p-3 rounded-xl border transition-all flex items-start justify-between gap-2 text-xs ${
                    isSelected
                      ? 'bg-[#E8E8FD]/80 border-indigo-400 text-indigo-950 dark:bg-indigo-950/60 dark:border-indigo-600 dark:text-indigo-100'
                      : 'bg-gray-50/70 border-gray-100 text-gray-700 hover:bg-gray-100 dark:bg-zinc-900/70 dark:border-zinc-800 dark:text-zinc-300'
                  }`}
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="font-semibold flex items-center gap-1.5">
                      <span className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400">{topic.order}.</span>
                      <span className="truncate">{topic.title}</span>
                    </div>
                    <div className="flex items-center gap-2 text-[10px] text-gray-500 dark:text-zinc-400">
                      <span>L{topic.recommendedForLevel} • {topic.estimatedMinutes}m</span>
                      <span className="truncate">{topic.priorityForTarget}</span>
                    </div>
                  </div>
                  {done ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" title="Topic Completed" />
                  ) : (
                    <ChevronRight className="w-4 h-4 text-gray-400 shrink-0 mt-0.5" />
                  )}
                </button>
              );
            })}
          </nav>
        </Card>

        {/* Right Reading Canvas: 12-Part Educational Lesson */}
        <div className="lg:col-span-8 space-y-6">
          {loadingLesson || !lessonData ? (
            <Card className="space-y-4">
              <Skeleton className="h-10 w-2/3" />
              <Skeleton className="h-40 w-full" />
              <Skeleton className="h-56 w-full" />
            </Card>
          ) : (
            <Card className="space-y-6">
              {/* Topic Header + Progressive Level Switcher */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-100 dark:border-zinc-800 pb-4">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                    {lessonData.source === 'gemini' ? 'AI-Tailored Explanation' : 'Structured Technical Lesson'}
                  </div>
                  <h2 className="text-xl md:text-2xl font-bold text-gray-900 dark:text-zinc-100 mt-0.5">
                    {lessonData.topicTitle}
                  </h2>
                </div>

                {/* Beginner / Intermediate / Advanced Switcher */}
                <div role="group" aria-label="Learning level selector" className="inline-flex rounded-xl bg-gray-100 dark:bg-zinc-900 p-1 border border-gray-200 dark:border-zinc-800">
                  {LEARNING_LEVELS.map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setLearningLevel(lvl)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                        learningLevel === lvl
                          ? 'bg-white dark:bg-zinc-800 text-indigo-700 dark:text-indigo-300 shadow-xs'
                          : 'text-gray-600 dark:text-zinc-400 hover:text-gray-900'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>

              {/* 1 & 2: Concept Introduction + Clear Definition */}
              <div className="space-y-3 max-w-3xl">
                <p className="text-sm text-gray-700 dark:text-zinc-300 leading-relaxed">
                  {lessonData.introduction}
                </p>
                <div className="p-4 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900/50 text-xs space-y-1">
                  <div className="font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">Definition</div>
                  <p className="text-gray-800 dark:text-zinc-200 leading-relaxed text-sm">{lessonData.definition}</p>
                </div>
              </div>

              {/* 3, 4 & 5: Detailed Explanation, Why It Matters, Internal Mechanics */}
              <div className="space-y-4 max-w-3xl text-sm text-gray-700 dark:text-zinc-300 leading-relaxed">
                <div className="space-y-1.5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-zinc-400">
                    Detailed Explanation ({learningLevel} Depth)
                  </h3>
                  <p>{lessonData.detailedExplanation}</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl bg-gray-50 dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 space-y-1.5 text-xs">
                    <div className="font-bold uppercase tracking-wider text-gray-500 flex items-center gap-1.5">
                      <Lightbulb className="w-3.5 h-3.5 text-amber-500" /> Why It Matters
                    </div>
                    <p className="text-gray-700 dark:text-zinc-300 leading-relaxed">{lessonData.whyItMatters}</p>
                  </div>
                  <div className="p-4 rounded-xl bg-gray-50 dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 space-y-1.5 text-xs">
                    <div className="font-bold uppercase tracking-wider text-gray-500 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-indigo-500" /> How It Works Internally
                    </div>
                    <p className="text-gray-700 dark:text-zinc-300 leading-relaxed">{lessonData.internalMechanics}</p>
                  </div>
                </div>
              </div>

              {/* 6: Syntax Reference */}
              {lessonData.syntax && (
                <div className="space-y-2 max-w-3xl">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-zinc-400">
                    Syntax Pattern
                  </h3>
                  <pre className="p-3.5 rounded-xl bg-zinc-950 text-sky-200 border border-zinc-800 text-xs font-mono overflow-x-auto leading-relaxed">
                    <code>{lessonData.syntax}</code>
                  </pre>
                </div>
              )}

              {/* 7: Practical Code Examples with Expected Outputs */}
              {lessonData.codeExamples?.length > 0 && (
                <div className="space-y-4 max-w-3xl">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-zinc-400">
                    Practical Code Examples ({lessonData.codeExamples.length})
                  </h3>
                  {lessonData.codeExamples.map((ex, i) => (
                    <div key={i} className="rounded-2xl border border-gray-200 dark:border-zinc-800 overflow-hidden bg-gray-50/60 dark:bg-zinc-900/50">
                      <div className="px-4 py-2.5 bg-white dark:bg-zinc-900 border-b border-gray-100 dark:border-zinc-800 flex items-center justify-between text-xs">
                        <span className="font-bold text-gray-800 dark:text-zinc-200">{ex.title}</span>
                        <span className="px-2 py-0.5 rounded bg-gray-100 dark:bg-zinc-800 font-mono text-[10px] uppercase text-gray-600 dark:text-zinc-400">
                          {ex.language}
                        </span>
                      </div>
                      <pre className="p-4 bg-zinc-950 text-emerald-200 text-xs font-mono overflow-x-auto leading-relaxed">
                        <code>{ex.code}</code>
                      </pre>
                      {ex.output && (
                        <div className="px-4 py-2.5 bg-zinc-900 border-t border-zinc-800 text-[11px] font-mono text-amber-200">
                          <span className="text-zinc-400 uppercase mr-2 font-sans text-[10px] font-bold">Output:</span>
                          <span className="whitespace-pre-wrap">{ex.output}</span>
                        </div>
                      )}
                      {ex.explanation && (
                        <div className="px-4 py-2.5 text-xs text-gray-600 dark:text-zinc-300">
                          {ex.explanation}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* 8: Expandable Step-by-Step Walkthrough */}
              {lessonData.walkthrough?.length > 0 && (
                <div className="max-w-3xl rounded-xl border border-gray-200 dark:border-zinc-800 p-4 space-y-2">
                  <button
                    type="button"
                    onClick={() => setShowWalkthrough((v) => !v)}
                    className="w-full flex items-center justify-between text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-zinc-300"
                  >
                    <span>Step-by-Step Code Walkthrough ({lessonData.walkthrough.length} steps)</span>
                    <span className="text-indigo-600 dark:text-indigo-400">{showWalkthrough ? 'Hide' : 'Expand'}</span>
                  </button>
                  {showWalkthrough && (
                    <ul className="space-y-1.5 text-xs text-gray-700 dark:text-zinc-300 pt-1">
                      {lessonData.walkthrough.map((step, i) => (
                        <li key={i} className="p-2 rounded-lg bg-gray-50 dark:bg-zinc-900">{step}</li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              {/* 9, 10, 11: Real-World Applications, Common Mistakes, Best Practices */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-3xl text-xs">
                <div className="p-4 rounded-xl bg-rose-50/40 dark:bg-rose-950/15 border border-rose-200/70 dark:border-rose-900/40 space-y-2">
                  <div className="font-bold text-rose-800 dark:text-rose-300 flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4" /> Common Mistakes to Avoid
                  </div>
                  <ul className="list-disc pl-4 space-y-1 text-gray-700 dark:text-zinc-300">
                    {(lessonData.commonMistakes || []).map((m, idx) => <li key={idx}>{m}</li>)}
                  </ul>
                </div>

                <div className="p-4 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/15 border border-emerald-200/70 dark:border-emerald-900/40 space-y-2">
                  <div className="font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" /> Best Practices
                  </div>
                  <ul className="list-disc pl-4 space-y-1 text-gray-700 dark:text-zinc-300">
                    {(lessonData.bestPractices || []).map((b, idx) => <li key={idx}>{b}</li>)}
                  </ul>
                </div>
              </div>

              {lessonData.realWorldApplications?.length > 0 && (
                <div className="max-w-3xl p-4 rounded-xl bg-gray-50 dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 text-xs space-y-1.5">
                  <div className="font-bold uppercase tracking-wider text-gray-500">Real-World Applications</div>
                  <ul className="list-disc pl-4 space-y-1 text-gray-700 dark:text-zinc-300">
                    {lessonData.realWorldApplications.map((app, idx) => <li key={idx}>{app}</li>)}
                  </ul>
                </div>
              )}

              {/* 12: Summary, Key Takeaways, Notes & Related Concepts */}
              <div className="max-w-3xl p-4 rounded-xl bg-indigo-50/40 dark:bg-indigo-950/20 border border-indigo-100 dark:border-indigo-900/40 space-y-2.5 text-xs">
                <div className="font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">Summary & Key Takeaways</div>
                <p className="text-gray-800 dark:text-zinc-200 leading-relaxed">{lessonData.summary}</p>
                {lessonData.keyTakeaways?.length > 0 && (
                  <ul className="list-disc pl-4 space-y-1 text-gray-700 dark:text-zinc-300">
                    {lessonData.keyTakeaways.map((kt, idx) => <li key={idx}>{kt}</li>)}
                  </ul>
                )}
                {lessonData.relatedConcepts?.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <span className="text-gray-500 font-semibold mr-1">Related:</span>
                    {lessonData.relatedConcepts.map((rc) => (
                      <span key={rc} className="px-2 py-0.5 rounded-full bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 text-[11px] text-gray-700 dark:text-zinc-300">
                        {rc}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Practical Exercise + Mark Topic Complete */}
              {lessonData.practicalExercise?.title && (
                <div className="max-w-3xl p-4 rounded-2xl border border-dashed border-indigo-300 dark:border-indigo-800 space-y-3 text-xs">
                  <div className="font-bold text-gray-900 dark:text-zinc-100 flex items-center gap-1.5">
                    <Wrench className="w-4 h-4 text-indigo-500" />
                    <span>Hands-On Exercise: {lessonData.practicalExercise.title}</span>
                  </div>
                  <p className="text-gray-700 dark:text-zinc-300">{lessonData.practicalExercise.instructions}</p>
                  {lessonData.practicalExercise.starterHint && (
                    <p className="text-[11px] text-gray-500">Hint: {lessonData.practicalExercise.starterHint}</p>
                  )}
                  <textarea
                    rows={3}
                    value={exerciseNotes}
                    onChange={(e) => setExerciseNotes(e.target.value)}
                    placeholder="Optional: paste your practice code or notes before marking complete..."
                    className="w-full p-2.5 bg-white dark:bg-zinc-950 border border-gray-200 dark:border-zinc-800 rounded-xl font-mono text-xs"
                  />
                </div>
              )}

              {/* Actions Footer: Mark Completed + Optional Post-Lesson Knowledge Check */}
              <div className="max-w-3xl flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-gray-100 dark:border-zinc-800">
                <Button
                  type="button"
                  variant={isCurrentTopicCompleted ? 'secondary' : 'primary'}
                  onClick={handleMarkTopicCompleted}
                  disabled={savingProgress}
                  className="text-xs flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    {savingProgress
                      ? 'Saving...'
                      : isCurrentTopicCompleted
                        ? 'Completed ✓ (Update Study Time)'
                        : 'Mark Topic Completed'}
                  </span>
                </Button>

                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setShowKnowledgeCheck((v) => !v)}
                  className="text-xs flex items-center gap-1.5"
                >
                  <HelpCircle className="w-4 h-4" />
                  <span>{showKnowledgeCheck ? 'Hide Optional Knowledge Check' : 'Optional Knowledge Check (After Reading)'}</span>
                </Button>
              </div>

              {/* Optional Knowledge Check Section — strictly AFTER teaching */}
              {showKnowledgeCheck && lessonData.knowledgeCheck && (
                <form onSubmit={handleSubmitKnowledgeCheck} className="max-w-3xl p-5 rounded-2xl bg-gray-50 dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 space-y-4">
                  <div>
                    <h4 className="text-sm font-bold text-gray-900 dark:text-zinc-100">Optional Knowledge Check</h4>
                    <p className="text-[11px] text-gray-500 dark:text-zinc-400">
                      Self-check your understanding of {lessonData.topicTitle}. This practice quiz never lowers or inflates your verified L0–L5 competency.
                    </p>
                  </div>

                  {(lessonData.knowledgeCheck.mcqs || []).map((q, idx) => (
                    <div key={q.id} className="space-y-2 text-xs">
                      <div className="font-semibold text-gray-800 dark:text-zinc-200">
                        {idx + 1}. {q.prompt}
                      </div>
                      <div className="space-y-1.5">
                        {(q.options || []).map((opt, optIdx) => (
                          <label key={optIdx} className="flex items-center gap-2 cursor-pointer text-gray-700 dark:text-zinc-300">
                            <input
                              type="radio"
                              name={`kc-${q.id}`}
                              checked={kcAnswers[q.id] === optIdx}
                              onChange={() => setKcAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                            />
                            <span>{opt}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  ))}

                  {lessonData.knowledgeCheck.conceptualPrompt && (
                    <div className="space-y-1.5 text-xs">
                      <label className="font-semibold text-gray-800 dark:text-zinc-200 block">
                        Quick Reflection: {lessonData.knowledgeCheck.conceptualPrompt}
                      </label>
                      <textarea
                        rows={3}
                        value={kcConceptText}
                        onChange={(e) => setKcConceptText(e.target.value)}
                        placeholder="Summarize your takeaway in 2–3 concise sentences..."
                        className="w-full p-2.5 bg-white dark:bg-zinc-950 border border-gray-200 dark:border-zinc-800 rounded-xl text-xs"
                      />
                    </div>
                  )}

                  <div className="flex justify-end">
                    <Button type="submit" variant="primary" disabled={submittingKc} className="text-xs">
                      {submittingKc ? 'Checking...' : 'Check Answers'}
                    </Button>
                  </div>

                  {kcResult && (
                    <div className="p-3.5 rounded-xl bg-white dark:bg-zinc-950 border border-indigo-200 dark:border-indigo-900 space-y-2 text-xs">
                      <div className="font-bold text-indigo-700 dark:text-indigo-300">
                        Practice Check Score: {kcResult.scorePercent}% ({kcResult.correctCount}/{kcResult.totalQuestions} MCQs)
                      </div>
                      {(kcResult.mcqOutcomes || []).map((o) => (
                        <div key={o.questionId} className={`p-2 rounded-lg ${o.isCorrect ? 'bg-emerald-50/70 dark:bg-emerald-950/20' : 'bg-amber-50/70 dark:bg-amber-950/20'}`}>
                          <div className="font-semibold">{o.prompt} — {o.isCorrect ? 'Correct ✓' : 'Review'}</div>
                          <div className="text-[11px] text-gray-600 dark:text-zinc-400">{o.explanation}</div>
                        </div>
                      ))}
                      {kcResult.conceptualFeedback && (
                        <p className="text-gray-700 dark:text-zinc-300">{kcResult.conceptualFeedback}</p>
                      )}
                    </div>
                  )}
                </form>
              )}
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};
