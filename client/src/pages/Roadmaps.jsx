import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { roadmapAPI } from '../services/api';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { Input, Select } from '../components/common/Input';
import { Skeleton } from '../components/common/Loader';
import {
  Map, CheckCircle2, Circle, Clock, Target, Calendar, Award, RefreshCw, FolderGit2, ChevronDown, ChevronUp,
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

export const Roadmaps = () => {
  const { profile } = useAuth();
  const { addToast } = useToast();

  const [activeTab, setActiveTab] = useState('roadmap');
  const [roadmaps, setRoadmaps] = useState([]);
  const [activeRoadmap, setActiveRoadmap] = useState(null);
  const [recommendedProjects, setRecommendedProjects] = useState([]);
  const [expandedProject, setExpandedProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [projectsLoading, setProjectsLoading] = useState(false);

  const [targetCareer, setTargetCareer] = useState(profile?.careerGoal || 'AI Engineer');
  const [availableHours, setAvailableHours] = useState(profile?.weeklyLearningTime || 8);
  const [duration, setDuration] = useState('3 Months');
  const [generating, setGenerating] = useState(false);
  const [adapting, setAdapting] = useState(false);

  // Evidence capture per milestone
  const [evidenceDrafts, setEvidenceDrafts] = useState({});

  // Project Evidence Evaluator state
  const [evalForm, setEvalForm] = useState({
    title: '',
    problemStatement: '',
    architectureNotes: '',
    technologiesText: '',
    githubUrl: '',
    liveUrl: '',
    testingNotes: '',
    documentationNotes: '',
    measurableResults: '',
  });
  const [evaluating, setEvaluating] = useState(false);
  const [evalResult, setEvalResult] = useState(null);

  const fetchProjects = useCallback(async (career) => {
    setProjectsLoading(true);
    try {
      const { data } = await roadmapAPI.getProjects(career);
      setRecommendedProjects(data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setProjectsLoading(false);
    }
  }, []);

  const fetchRoadmaps = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await roadmapAPI.getRoadmaps();
      setRoadmaps(data || []);
      if (data?.length > 0) {
        setActiveRoadmap(data[0]);
        fetchProjects(data[0].targetCareer);
      } else {
        fetchProjects(profile?.careerGoal || 'AI Engineer');
      }
    } catch (err) {
      addToast(err.response?.data?.message || 'Error loading roadmaps.', 'error');
    } finally {
      setLoading(false);
    }
  }, [addToast, fetchProjects, profile?.careerGoal]);

  useEffect(() => {
    fetchRoadmaps();
  }, [fetchRoadmaps]);

  useEffect(() => {
    if (profile?.careerGoal) setTargetCareer(profile.careerGoal);
    if (profile?.weeklyLearningTime) setAvailableHours(profile.weeklyLearningTime);
  }, [profile?.careerGoal, profile?.weeklyLearningTime]);

  const handleGenerateRoadmap = async (e) => {
    e.preventDefault();
    setGenerating(true);
    try {
      const { data } = await roadmapAPI.generateRoadmap({
        targetCareer,
        currentSkillLevel: profile?.experienceLevel || 'Student',
        availableHours: Number(availableHours),
        duration,
      });
      addToast('Prerequisite-aware adaptive roadmap generated!');
      setRoadmaps((prev) => [data, ...prev]);
      setActiveRoadmap(data);
      fetchProjects(targetCareer);
    } catch (err) {
      addToast(err.response?.data?.message || 'Error generating roadmap.', 'error');
    } finally {
      setGenerating(false);
    }
  };

  const handleUpdateMilestone = async (roadmapId, milestoneId, patch) => {
    try {
      const { data } = await roadmapAPI.updateProgress({
        roadmapId,
        milestoneId,
        ...patch,
      });
      setRoadmaps((prev) => prev.map((r) => (r._id === data._id ? data : r)));
      if (activeRoadmap?._id === data._id) setActiveRoadmap(data);
      if (patch.completed !== undefined) {
        addToast(patch.completed ? 'Milestone marked complete!' : 'Milestone marked incomplete');
      } else if (patch.loggedHoursDelta) {
        addToast(`Logged +${patch.loggedHoursDelta}h toward milestone.`);
      } else {
        addToast('Mastery evidence saved.');
      }
    } catch (err) {
      addToast(err.response?.data?.message || 'Error updating milestone.', 'error');
    }
  };

  const handleAdaptRoadmap = async () => {
    if (!activeRoadmap) return;
    setAdapting(true);
    try {
      const { data } = await roadmapAPI.adaptRoadmap(activeRoadmap._id);
      setRoadmaps((prev) => prev.map((r) => (r._id === data._id ? data : r)));
      setActiveRoadmap(data);
      addToast('Remaining phases adapted to your latest competency levels!');
    } catch (err) {
      addToast(err.response?.data?.message || 'Could not adapt roadmap.', 'error');
    } finally {
      setAdapting(false);
    }
  };

  const handleEvaluateProject = async (e) => {
    e.preventDefault();
    const technologies = evalForm.technologiesText.split(',').map((s) => s.trim()).filter(Boolean);
    if (technologies.length === 0) {
      return addToast('Provide at least one technology used.', 'error');
    }
    setEvaluating(true);
    try {
      const { data } = await roadmapAPI.evaluateProject({
        title: evalForm.title,
        problemStatement: evalForm.problemStatement,
        architectureNotes: evalForm.architectureNotes,
        technologies,
        githubUrl: evalForm.githubUrl,
        liveUrl: evalForm.liveUrl,
        testingNotes: evalForm.testingNotes,
        documentationNotes: evalForm.documentationNotes,
        measurableResults: evalForm.measurableResults,
      });
      setEvalResult(data.evaluation);
      addToast(`Project evaluated: ${data.evaluation.overallScore}/100`);
    } catch (err) {
      addToast(err.response?.data?.message || 'Error evaluating project.', 'error');
    } finally {
      setEvaluating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-gray-900 dark:text-zinc-100">
            Adaptive Roadmaps & Project Intelligence
          </h1>
          <p className="text-sm text-gray-500 dark:text-zinc-400 mt-1">
            Prerequisite-ordered curricula adapted to your competencies, plus gap-closing project blueprints and an 8-dimension evaluator.
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-gray-100 dark:border-zinc-800 pb-3">
        <button
          type="button"
          onClick={() => setActiveTab('roadmap')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold ${
            activeTab === 'roadmap'
              ? 'bg-[#E8E8FD] text-indigo-950 dark:bg-indigo-950/60 dark:text-indigo-200'
              : 'bg-white dark:bg-zinc-900 text-gray-600 dark:text-zinc-400 border border-gray-100 dark:border-zinc-800'
          }`}
        >
          <Map className="w-3.5 h-3.5" />
          <span>Adaptive Learning Roadmap</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('projects')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold ${
            activeTab === 'projects'
              ? 'bg-[#E8E8FD] text-indigo-950 dark:bg-indigo-950/60 dark:text-indigo-200'
              : 'bg-white dark:bg-zinc-900 text-gray-600 dark:text-zinc-400 border border-gray-100 dark:border-zinc-800'
          }`}
        >
          <FolderGit2 className="w-3.5 h-3.5" />
          <span>Project Blueprints & Evaluator</span>
        </button>
      </div>

      {activeTab === 'roadmap' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            {loading ? (
              <Skeleton className="h-96 w-full" />
            ) : activeRoadmap ? (
              <Card className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-100 dark:border-zinc-800 pb-4">
                  <div>
                    <h2 className="text-xl font-bold text-gray-900 dark:text-zinc-100 flex items-center gap-2">
                      <Target className="w-5 h-5 text-indigo-500" />
                      <span>{activeRoadmap.targetCareer}</span>
                    </h2>
                    <div className="flex flex-wrap items-center gap-4 text-xs text-gray-400 mt-1">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        {activeRoadmap.totalLoggedHours || 0}h / {activeRoadmap.totalEstimatedHours || 0}h logged
                      </span>
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        {activeRoadmap.availableHours}h/wk • {activeRoadmap.duration}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {roadmaps.length > 1 && (
                      <div className="w-48">
                        <Select
                          id="roadmapSelect"
                          value={activeRoadmap._id}
                          onChange={(e) => {
                            const found = roadmaps.find((r) => r._id === e.target.value);
                            setActiveRoadmap(found);
                            if (found) fetchProjects(found.targetCareer);
                          }}
                          options={roadmaps.map((r) => ({ label: `${r.targetCareer} (${r.duration})`, value: r._id }))}
                        />
                      </div>
                    )}
                    <Button variant="secondary" onClick={handleAdaptRoadmap} disabled={adapting} className="text-xs flex items-center gap-1.5">
                      <RefreshCw className={`w-3.5 h-3.5 ${adapting ? 'animate-spin' : ''}`} />
                      <span>{adapting ? 'Adapting...' : 'Adapt Plan'}</span>
                    </Button>
                  </div>
                </div>

                <div className="space-y-5">
                  {activeRoadmap.milestones.map((milestone) => {
                    const draft = evidenceDrafts[milestone._id] || {
                      summary: milestone.evidenceOfMastery?.summary || '',
                      artifactUrl: milestone.evidenceOfMastery?.artifactUrl || '',
                    };
                    return (
                      <div key={milestone._id} className="p-4 border border-gray-100 dark:border-zinc-800 rounded-2xl bg-gray-50/40 dark:bg-zinc-900/50 space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-start gap-3">
                            <button
                              type="button"
                              aria-label={milestone.completed ? 'Mark incomplete' : 'Mark complete'}
                              onClick={() => handleUpdateMilestone(activeRoadmap._id, milestone._id, { completed: !milestone.completed })}
                              className="mt-0.5 focus:outline-none"
                            >
                              {milestone.completed ? (
                                <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                              ) : (
                                <Circle className="w-5 h-5 text-gray-300 dark:text-zinc-600" />
                              )}
                            </button>
                            <div>
                              <h3 className="text-sm font-bold text-gray-900 dark:text-zinc-100">{milestone.topic}</h3>
                              <div className="text-xs text-gray-500 mt-0.5">
                                {milestone.estimatedTime} • Logged: <strong>{milestone.loggedHours || 0}h</strong>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleUpdateMilestone(activeRoadmap._id, milestone._id, { loggedHoursDelta: 2 })}
                              className="px-2 py-1 rounded-lg bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 text-[11px] font-semibold text-gray-700 dark:text-zinc-300 hover:bg-gray-100"
                            >
                              +2h
                            </button>
                          </div>
                        </div>

                        {milestone.requiredCompetencies?.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 pl-8">
                            {milestone.requiredCompetencies.map((rc) => (
                              <span key={rc.canonicalKey} className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300 text-[11px] font-medium">
                                {rc.skillName}: L{rc.currentLevel} → L{rc.targetLevel}
                              </span>
                            ))}
                          </div>
                        )}

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pl-8 text-xs">
                          <div>
                            <span className="font-semibold text-gray-400 uppercase text-[10px]">Objectives</span>
                            <ul className="list-disc pl-4 mt-1 space-y-1 text-gray-600 dark:text-zinc-400">
                              {(milestone.learningObjectives || []).map((obj, idx) => <li key={idx}>{obj}</li>)}
                            </ul>
                          </div>
                          <div>
                            <span className="font-semibold text-gray-400 uppercase text-[10px]">Assessment & Completion</span>
                            <ul className="list-disc pl-4 mt-1 space-y-1 text-gray-600 dark:text-zinc-400">
                              {(milestone.assessmentCriteria || milestone.completionRequirements || []).map((crit, idx) => <li key={idx}>{crit}</li>)}
                            </ul>
                          </div>
                        </div>

                        {milestone.project && (
                          <div className="ml-8 p-3 rounded-xl bg-white dark:bg-zinc-950 border border-gray-100 dark:border-zinc-800 text-xs flex items-start gap-2">
                            <Award className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
                            <div>
                              <span className="font-semibold text-gray-800 dark:text-zinc-200">Milestone Project: </span>
                              <span className="text-gray-600 dark:text-zinc-400">{milestone.project}</span>
                            </div>
                          </div>
                        )}

                        {/* Mastery Evidence Input */}
                        <div className="ml-8 pt-2 border-t border-gray-100 dark:border-zinc-800 flex flex-col sm:flex-row gap-2">
                          <input
                            type="text"
                            placeholder="Evidence note (what you built/passed)"
                            value={draft.summary}
                            onChange={(e) => setEvidenceDrafts((p) => ({ ...p, [milestone._id]: { ...draft, summary: e.target.value } }))}
                            className="flex-1 px-2.5 py-1.5 bg-white dark:bg-zinc-950 border border-gray-200 dark:border-zinc-800 rounded-lg text-xs"
                          />
                          <input
                            type="text"
                            placeholder="GitHub / Proof URL"
                            value={draft.artifactUrl}
                            onChange={(e) => setEvidenceDrafts((p) => ({ ...p, [milestone._id]: { ...draft, artifactUrl: e.target.value } }))}
                            className="sm:w-44 px-2.5 py-1.5 bg-white dark:bg-zinc-950 border border-gray-200 dark:border-zinc-800 rounded-lg text-xs"
                          />
                          <Button
                            type="button"
                            variant="secondary"
                            onClick={() => handleUpdateMilestone(activeRoadmap._id, milestone._id, {
                              evidenceSummary: draft.summary,
                              artifactUrl: draft.artifactUrl,
                            })}
                            className="text-[11px] px-3 py-1.5"
                          >
                            Save Proof
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </Card>
            ) : (
              <Card className="text-center py-12">
                <Map className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-bold text-gray-900 dark:text-zinc-100">No Adaptive Roadmaps Yet</h3>
                <p className="text-sm text-gray-500 dark:text-zinc-400 mt-1 max-w-sm mx-auto">
                  Generate a prerequisite-aware curriculum built directly from your competency gaps.
                </p>
              </Card>
            )}
          </div>

          {/* Generator Form Sidebar */}
          <div className="space-y-6">
            <Card>
              <h2 className="text-base font-bold text-gray-900 dark:text-zinc-100 mb-4">Generate Adaptive Roadmap</h2>
              <form onSubmit={handleGenerateRoadmap} className="space-y-4">
                <Select
                  label="Target Career Role"
                  id="careerGoalSelect"
                  value={targetCareer}
                  onChange={(e) => setTargetCareer(e.target.value)}
                  options={ROLE_OPTIONS.map((r) => ({ label: r, value: r }))}
                />
                <Select
                  label="Weekly Available Hours"
                  id="hoursSelect"
                  value={availableHours}
                  onChange={(e) => setAvailableHours(Number(e.target.value))}
                  options={[
                    { label: '5 hours / week', value: 5 },
                    { label: '8 hours / week', value: 8 },
                    { label: '12 hours / week', value: 12 },
                    { label: '20 hours / week', value: 20 },
                  ]}
                />
                <Select
                  label="Target Horizon"
                  id="durationSelect"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  options={[
                    { label: '3 Months', value: '3 Months' },
                    { label: '6 Months', value: '6 Months' },
                    { label: '1 Year', value: '1 Year' },
                  ]}
                />
                <Button type="submit" variant="primary" className="w-full text-xs" disabled={generating}>
                  {generating ? 'Building Prerequisite Graph...' : 'Generate Adaptive Roadmap'}
                </Button>
              </form>
            </Card>
          </div>
        </div>
      )}

      {activeTab === 'projects' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Gap-Closing Project Blueprints */}
          <div className="space-y-4">
            <h2 className="text-base font-bold text-gray-900 dark:text-zinc-100">
              Gap-Closing Project Blueprints
            </h2>
            {projectsLoading ? (
              <Skeleton className="h-64 w-full" />
            ) : (
              recommendedProjects.map((proj) => {
                const isOpen = expandedProject === proj.id;
                return (
                  <Card key={proj.id || proj.title} className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                          {proj.difficulty} • Targets {proj.targetRole}
                        </span>
                        <h3 className="text-base font-bold text-gray-900 dark:text-zinc-100 mt-0.5">{proj.title}</h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => setExpandedProject(isOpen ? null : proj.id)}
                        className="p-1.5 rounded-lg bg-gray-50 dark:bg-zinc-900 text-gray-500"
                      >
                        {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </button>
                    </div>

                    <p className="text-xs text-gray-600 dark:text-zinc-400">{proj.problemStatement}</p>

                    <div className="flex flex-wrap gap-1.5">
                      {(proj.technologies || []).map((tech) => (
                        <span key={tech} className="px-2 py-0.5 rounded bg-gray-100 dark:bg-zinc-800 text-[11px] text-gray-700 dark:text-zinc-300">
                          {tech}
                        </span>
                      ))}
                    </div>

                    {isOpen && (
                      <div className="space-y-2.5 pt-3 border-t border-gray-100 dark:border-zinc-800 text-xs text-gray-600 dark:text-zinc-400">
                        <div><strong className="text-gray-800 dark:text-zinc-200">Why It Matters:</strong> {proj.whyItMatters}</div>
                        <div><strong className="text-gray-800 dark:text-zinc-200">Architecture:</strong> {proj.architecture}</div>
                        <div>
                          <strong className="text-gray-800 dark:text-zinc-200">Development Phases:</strong>
                          <ul className="list-disc pl-4 mt-1 space-y-0.5">{(proj.developmentPhases || []).map((p) => <li key={p}>{p}</li>)}</ul>
                        </div>
                        <div><strong className="text-gray-800 dark:text-zinc-200">Testing Strategy:</strong> {proj.testingStrategy}</div>
                        <div><strong className="text-gray-800 dark:text-zinc-200">Evaluation Metrics:</strong> {(proj.evaluationMetrics || []).join(' • ')}</div>
                        <div><strong className="text-gray-800 dark:text-zinc-200">Deployment:</strong> {proj.deploymentRequirements}</div>
                        <div><strong className="text-gray-800 dark:text-zinc-200">GitHub Documentation:</strong> {proj.githubDocumentation}</div>
                        <div><strong className="text-gray-800 dark:text-zinc-200">Resume Guidance:</strong> {proj.resumePresentation}</div>
                      </div>
                    )}
                  </Card>
                );
              })
            )}
          </div>

          {/* 8-Dimension Project Evidence Evaluator */}
          <div className="space-y-4">
            <Card className="space-y-4">
              <h2 className="text-base font-bold text-gray-900 dark:text-zinc-100">Project Evidence Evaluator</h2>
              <p className="text-xs text-gray-500 dark:text-zinc-400">
                Submit a completed project to score complexity, architecture, testing, documentation, deployment, and measurable results.
              </p>

              <form onSubmit={handleEvaluateProject} className="space-y-3">
                <Input
                  label="Project Title"
                  value={evalForm.title}
                  onChange={(e) => setEvalForm({ ...evalForm, title: e.target.value })}
                  placeholder="e.g. Grounded Docs Q&A API"
                  required
                />
                <Input
                  label="Technologies Used (comma separated)"
                  value={evalForm.technologiesText}
                  onChange={(e) => setEvalForm({ ...evalForm, technologiesText: e.target.value })}
                  placeholder="Python, FastAPI, Docker, PyTest"
                  required
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Input
                    label="GitHub Repository URL"
                    value={evalForm.githubUrl}
                    onChange={(e) => setEvalForm({ ...evalForm, githubUrl: e.target.value })}
                    placeholder="https://github.com/..."
                  />
                  <Input
                    label="Live / Deployment URL (optional)"
                    value={evalForm.liveUrl}
                    onChange={(e) => setEvalForm({ ...evalForm, liveUrl: e.target.value })}
                    placeholder="https://..."
                  />
                </div>
                <textarea
                  rows={2}
                  value={evalForm.problemStatement}
                  onChange={(e) => setEvalForm({ ...evalForm, problemStatement: e.target.value })}
                  placeholder="Problem solved & why it matters..."
                  className="w-full p-3 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-xl text-xs"
                  required
                />
                <textarea
                  rows={2}
                  value={evalForm.architectureNotes}
                  onChange={(e) => setEvalForm({ ...evalForm, architectureNotes: e.target.value })}
                  placeholder="Architecture & system design notes..."
                  className="w-full p-3 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-xl text-xs"
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Input
                    label="Testing Strategy"
                    value={evalForm.testingNotes}
                    onChange={(e) => setEvalForm({ ...evalForm, testingNotes: e.target.value })}
                    placeholder="e.g. 18 unit & integration tests"
                  />
                  <Input
                    label="Documentation Notes"
                    value={evalForm.documentationNotes}
                    onChange={(e) => setEvalForm({ ...evalForm, documentationNotes: e.target.value })}
                    placeholder="e.g. README, OpenAPI, setup guide"
                  />
                </div>
                <Input
                  label="Measurable Results"
                  value={evalForm.measurableResults}
                  onChange={(e) => setEvalForm({ ...evalForm, measurableResults: e.target.value })}
                  placeholder="e.g. 92% eval accuracy, 140ms p95 latency"
                />
                <Button type="submit" variant="primary" disabled={evaluating} className="w-full text-xs">
                  {evaluating ? 'Evaluating 8 Dimensions...' : 'Evaluate Project Evidence'}
                </Button>
              </form>
            </Card>

            {evalResult && (
              <Card className="space-y-4">
                <div className="flex items-center justify-between border-b border-gray-100 dark:border-zinc-800 pb-3">
                  <div>
                    <div className="text-xs uppercase text-gray-400 font-semibold">Evaluation Result</div>
                    <h3 className="text-base font-bold text-gray-900 dark:text-zinc-100">{evalResult.title}</h3>
                  </div>
                  <div className="text-2xl font-black text-indigo-700 dark:text-indigo-400">{evalResult.overallScore}/100</div>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                  {Object.entries(evalResult.rubric).map(([dim, val]) => (
                    <div key={dim} className="p-2 rounded-lg bg-gray-50 dark:bg-zinc-900 text-center">
                      <div className="text-[10px] text-gray-400 capitalize">{dim.replace(/([A-Z])/g, ' $1')}</div>
                      <div className="font-bold text-gray-900 dark:text-zinc-100">{val}/10</div>
                    </div>
                  ))}
                </div>
                <p className="text-[11px] text-gray-500">{evalResult.integrityNote}</p>
              </Card>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
