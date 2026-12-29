import React, { useState, useEffect, useCallback } from 'react';
import { interviewAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { Select } from '../components/common/Input';
import { Skeleton } from '../components/common/Loader';
import {
  BrainCircuit, AlertCircle, CheckCircle2, Zap, ArrowRight, History,
} from 'lucide-react';

const ROLE_OPTIONS = [
  'AI Engineer',
  'Applied AI Engineer',
  'Machine Learning Engineer',
  'Data Scientist',
  'Data Analyst',
  'Data Engineer',
  'Software Engineer',
  'Backend Developer',
  'Full Stack Developer',
  'Cloud Engineer',
  'MLOps Engineer',
  'Business Intelligence Analyst',
];

export const MockInterview = () => {
  const { profile } = useAuth();
  const { addToast } = useToast();

  const [career, setCareer] = useState(profile?.careerGoal || 'AI Engineer');
  const [difficulty, setDifficulty] = useState('Entry');
  const [type, setType] = useState('Technical');

  const [sessions, setSessions] = useState([]);
  const [session, setSession] = useState(null);
  const [userAnswer, setUserAnswer] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const loadSessions = useCallback(async () => {
    try {
      const { data } = await interviewAPI.getSessions();
      setSessions(data || []);
    } catch (err) {
      console.error(err);
    }
  }, []);

  useEffect(() => {
    loadSessions();
  }, [loadSessions]);

  const handleStartSession = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await interviewAPI.startInterview({ career, difficulty, type });
      setSession(data);
      setUserAnswer('');
      addToast('Mock interview initialized.');
      loadSessions();
    } catch (err) {
      addToast(err.response?.data?.message || 'Error starting interview.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitAnswer = async (e) => {
    e.preventDefault();
    if (!userAnswer.trim() || userAnswer.trim().length < 5) {
      return addToast('Please provide a fuller interview answer (at least 5 characters).', 'error');
    }

    setSubmitting(true);
    try {
      const { data } = await interviewAPI.submitAnswer({
        sessionId: session._id,
        answer: userAnswer,
      });
      setSession(data);
      setUserAnswer('');
      addToast(data.status === 'completed' ? 'Interview completed! Final report ready.' : 'Answer evaluated.');
      loadSessions();
    } catch (err) {
      addToast(err.response?.data?.message || 'Error submitting answer.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleViewPastReport = async (id) => {
    setLoading(true);
    try {
      const { data } = await interviewAPI.getReport(id);
      setSession(data);
    } catch (err) {
      addToast(err.response?.data?.message || 'Unable to load interview report.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const currentQuestionObj = session && session.status === 'ongoing'
    ? session.questions[session.currentQuestionIndex]
    : null;
  const previousTurn = session && session.status === 'ongoing' && session.currentQuestionIndex > 0
    ? session.questions[session.currentQuestionIndex - 1]
    : null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-gray-900 dark:text-zinc-100">
          AI Mock Interview Console
        </h1>
        <p className="text-sm text-gray-500 dark:text-zinc-400 mt-1">
          Role-specific technical and behavioral interviews calibrated to your skill gaps, with per-turn rubric feedback and deterministic score rollups.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Setup & History Column */}
        <div className="lg:col-span-1 space-y-6">
          <Card>
            <h2 className="text-base font-bold text-gray-900 dark:text-zinc-100 mb-4 flex items-center gap-2">
              <BrainCircuit className="w-5 h-5 text-indigo-500" />
              <span>Configure Session</span>
            </h2>

            <form onSubmit={handleStartSession} className="space-y-4">
              <Select
                label="Target Role"
                id="interviewRole"
                value={career}
                onChange={(e) => setCareer(e.target.value)}
                options={ROLE_OPTIONS.map((r) => ({ label: r, value: r }))}
                disabled={session?.status === 'ongoing'}
              />

              <Select
                label="Difficulty"
                id="interviewDiff"
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
                options={[
                  { label: 'Entry Level', value: 'Entry' },
                  { label: 'Intermediate Level', value: 'Intermediate' },
                  { label: 'Senior Level', value: 'Senior' },
                ]}
                disabled={session?.status === 'ongoing'}
              />

              <Select
                label="Interview Type"
                id="interviewType"
                value={type}
                onChange={(e) => setType(e.target.value)}
                options={[
                  { label: 'Technical Core', value: 'Technical' },
                  { label: 'Behavioral Round', value: 'Behavioral' },
                  { label: 'HR Screening', value: 'HR' },
                  { label: 'Mixed Assessment', value: 'Mixed' },
                ]}
                disabled={session?.status === 'ongoing'}
              />

              <Button
                type="submit"
                variant="primary"
                className="w-full text-xs"
                disabled={loading || session?.status === 'ongoing'}
              >
                {loading ? 'Initializing...' : session?.status === 'ongoing' ? 'Interview Ongoing' : 'Start Mock Interview'}
              </Button>
            </form>
          </Card>

          {sessions.length > 0 && (
            <Card className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-400 flex items-center gap-1.5">
                <History className="w-3.5 h-3.5" />
                <span>Recent Sessions</span>
              </h3>
              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                {sessions.map((s) => (
                  <button
                    key={s._id}
                    type="button"
                    onClick={() => handleViewPastReport(s._id)}
                    className={`w-full text-left p-2.5 rounded-xl border text-xs transition-all ${
                      session?._id === s._id
                        ? 'bg-[#E8E8FD]/70 border-indigo-200 dark:bg-indigo-950/30 dark:border-indigo-800'
                        : 'bg-gray-50 dark:bg-zinc-900 border-gray-100 dark:border-zinc-800'
                    }`}
                  >
                    <div className="flex justify-between font-semibold text-gray-900 dark:text-zinc-100">
                      <span>{s.career} ({s.type})</span>
                      <span>{s.status === 'completed' ? `${s.finalReport?.overallScore ?? '-'}/10` : 'Active'}</span>
                    </div>
                    <div className="text-[10px] text-gray-400 mt-0.5">
                      {s.difficulty} • {new Date(s.createdAt).toLocaleDateString()}
                    </div>
                  </button>
                ))}
              </div>
            </Card>
          )}
        </div>

        {/* Interview Console & Report Column */}
        <div className="lg:col-span-2 space-y-6">
          {loading ? (
            <Skeleton className="h-96 w-full" />
          ) : !session ? (
            <Card className="h-full flex flex-col items-center justify-center text-center py-20">
              <BrainCircuit className="w-12 h-12 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-bold text-gray-900 dark:text-zinc-100">Simulate Mock Interview</h3>
              <p className="text-sm text-gray-500 dark:text-zinc-400 mt-1 max-w-sm mx-auto">
                Configure your target role, difficulty, and interview format to begin a 3-turn structured evaluation.
              </p>
            </Card>
          ) : session.status === 'ongoing' && currentQuestionObj ? (
            <Card className="space-y-5">
              <div className="flex items-center justify-between border-b border-gray-100 dark:border-zinc-800 pb-4">
                <span className="text-xs text-gray-400 font-semibold uppercase tracking-wider">
                  Question {session.currentQuestionIndex + 1} of 3 • {session.career} ({session.type})
                </span>
                <span className="text-xs bg-indigo-50 text-indigo-600 dark:bg-indigo-950/30 dark:text-indigo-400 px-2.5 py-0.5 rounded-full font-bold">
                  Active
                </span>
              </div>

              {/* Live feedback from previous turn */}
              {previousTurn && (
                <div className="p-3.5 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/10 border border-emerald-200/60 dark:border-emerald-900/30 text-xs space-y-1">
                  <div className="flex justify-between font-bold text-emerald-800 dark:text-emerald-300">
                    <span>Previous Turn Feedback</span>
                    <span>Score: {previousTurn.score}/10</span>
                  </div>
                  <p className="text-gray-700 dark:text-zinc-300">{previousTurn.feedback}</p>
                </div>
              )}

              <div className="p-4 bg-gray-50 dark:bg-zinc-900/60 rounded-2xl border border-gray-100 dark:border-zinc-800">
                <p className="text-sm font-semibold text-gray-800 dark:text-zinc-200 leading-relaxed">
                  {currentQuestionObj.question}
                </p>
              </div>

              <form onSubmit={handleSubmitAnswer} className="space-y-4">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="interviewAnswer" className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
                    Your Answer
                  </label>
                  <textarea
                    id="interviewAnswer"
                    value={userAnswer}
                    onChange={(e) => setUserAnswer(e.target.value)}
                    placeholder="Structure your answer clearly (context, technical approach, trade-offs, testing/verification, and outcome)..."
                    rows={6}
                    className="p-4 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-xl text-sm text-gray-900 dark:text-zinc-100"
                    required
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setSession(null)}
                  >
                    Exit View
                  </Button>
                  <Button type="submit" variant="primary" disabled={submitting}>
                    {submitting ? 'Evaluating...' : 'Submit Answer'}
                  </Button>
                </div>
              </form>
            </Card>
          ) : (
            <div className="space-y-6">
              <Card className="flex flex-col md:flex-row items-center gap-6">
                <div className="w-24 h-24 rounded-full flex flex-col items-center justify-center shrink-0 border border-indigo-100 bg-indigo-50/50 dark:border-zinc-800 dark:bg-zinc-900/40 text-indigo-700 dark:text-indigo-400 font-black">
                  <span className="text-3xl">{session.finalReport?.overallScore ?? '-'}</span>
                  <span className="text-[10px] uppercase tracking-wider text-gray-400 font-semibold">/ 10 Avg</span>
                </div>

                <div className="flex-1 space-y-2 text-center md:text-left">
                  <h3 className="text-lg font-bold text-gray-900 dark:text-zinc-100">
                    {session.career} ({session.type}) — Report Card
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-zinc-400">
                    Overall score is computed deterministically as the mean of your per-question evaluation scores.
                  </p>
                  <Button variant="secondary" className="text-xs" onClick={() => setSession(null)}>
                    Start New Interview
                  </Button>
                </div>
              </Card>

              {/* Question-by-Question Breakdown */}
              <Card className="space-y-4">
                <h3 className="text-xs font-semibold uppercase text-gray-400 tracking-wider">Question-by-Question Evaluation</h3>
                <div className="space-y-3">
                  {(session.questions || []).map((q, idx) => (
                    <div key={idx} className="p-3.5 rounded-xl bg-gray-50 dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 text-xs space-y-1.5">
                      <div className="flex justify-between gap-2 font-bold text-gray-900 dark:text-zinc-100">
                        <span>Q{idx + 1}: {q.question}</span>
                        <span className="text-indigo-600 dark:text-indigo-400 shrink-0">{q.score ?? '-'}/10</span>
                      </div>
                      {q.userAnswer && (
                        <div className="text-gray-500 dark:text-zinc-400 italic">Your answer: {q.userAnswer}</div>
                      )}
                      {q.feedback && (
                        <div className="text-gray-700 dark:text-zinc-300">{q.feedback}</div>
                      )}
                    </div>
                  ))}
                </div>
              </Card>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card className="space-y-3">
                  <h3 className="text-xs font-semibold uppercase text-gray-400 tracking-wider flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                    <span>Strengths</span>
                  </h3>
                  <div className="space-y-2">
                    {(session.finalReport?.strengths || []).map((str, i) => (
                      <div key={i} className="flex gap-2 text-xs text-gray-600 dark:text-zinc-400">
                        <ArrowRight className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                        <span>{str}</span>
                      </div>
                    ))}
                  </div>
                </Card>

                <Card className="space-y-3">
                  <h3 className="text-xs font-semibold uppercase text-gray-400 tracking-wider flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-amber-500" />
                    <span>Areas to Improve</span>
                  </h3>
                  <div className="space-y-2">
                    {(session.finalReport?.improvements || []).map((imp, i) => (
                      <div key={i} className="flex gap-2 text-xs text-gray-600 dark:text-zinc-400">
                        <ArrowRight className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                        <span>{imp}</span>
                      </div>
                    ))}
                  </div>
                </Card>
              </div>

              <Card className="space-y-3">
                <h3 className="text-xs font-semibold uppercase text-gray-400 tracking-wider flex items-center gap-2">
                  <Zap className="w-4 h-4 text-indigo-400" />
                  <span>Recommended Next Study Actions</span>
                </h3>
                <div className="space-y-2">
                  {(session.finalReport?.suggestions || []).map((sug, i) => (
                    <div key={i} className="flex gap-2 text-xs text-gray-600 dark:text-zinc-400">
                      <CheckCircle2 className="w-3.5 h-3.5 text-indigo-400 shrink-0 mt-0.5" />
                      <span>{sug}</span>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
