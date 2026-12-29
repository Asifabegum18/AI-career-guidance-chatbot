import React, { useState, useEffect } from 'react';
import { careerAPI, jobAPI, resumeAPI } from '../services/api';
import { useToast } from '../context/ToastContext';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { Select } from '../components/common/Input';
import { Skeleton } from '../components/common/Loader';
import {
  FileText, Upload, AlertCircle, CheckCircle2, Award, Zap, BarChart2, Info, ShieldAlert, Trash2,
} from 'lucide-react';

export const ResumeAnalyzer = () => {
  const { addToast } = useToast();
  const [selectedFile, setSelectedFile] = useState(null);
  const [textInput, setTextInput] = useState('');
  const [targetRoleSlug, setTargetRoleSlug] = useState('');
  const [jobDescriptionId, setJobDescriptionId] = useState('');
  const [roles, setRoles] = useState([]);
  const [savedJobs, setSavedJobs] = useState([]);
  const [history, setHistory] = useState([]);

  const [loading, setLoading] = useState(false);
  const [analysis, setAnalysis] = useState(null);

  useEffect(() => {
    const loadContext = async () => {
      try {
        const [rolesRes, jobsRes, histRes] = await Promise.all([
          careerAPI.getRoles(),
          jobAPI.getStatusAndSaved(),
          resumeAPI.getHistory(),
        ]);
        setRoles(rolesRes.data.roles || []);
        setSavedJobs(jobsRes.data.savedJobs || []);
        const hist = histRes.data || [];
        setHistory(hist);
        if (hist.length > 0) setAnalysis(hist[0]);
      } catch (err) {
        console.error(err);
      }
    };
    loadContext();
  }, []);

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      setSelectedFile(e.target.files[0]);
    }
  };

  const handleAnalyze = async (e) => {
    e.preventDefault();
    if (!selectedFile && !textInput.trim()) {
      return addToast('Please upload a PDF/DOCX/TXT file or paste resume text.', 'error');
    }

    setLoading(true);
    try {
      let data;
      if (selectedFile) {
        const formData = new FormData();
        formData.append('resume', selectedFile);
        if (targetRoleSlug) formData.append('targetRoleSlug', targetRoleSlug);
        if (jobDescriptionId) formData.append('jobDescriptionId', jobDescriptionId);
        const response = await resumeAPI.analyzeResume(formData);
        data = response.data;
      } else {
        const response = await resumeAPI.analyzeResume({
          text: textInput,
          targetRoleSlug: targetRoleSlug || undefined,
          jobDescriptionId: jobDescriptionId || undefined,
        });
        data = response.data;
      }

      setAnalysis(data);
      setHistory((prev) => [data, ...prev]);
      addToast('Resume parsed and evaluated successfully!');
    } catch (err) {
      addToast(err.response?.data?.message || 'Error analyzing resume.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteScan = async (id, e) => {
    e.stopPropagation();
    try {
      await resumeAPI.deleteAnalysis(id);
      setHistory((prev) => prev.filter((item) => item._id !== id));
      if (analysis?._id === id) setAnalysis(null);
      addToast('Scan removed.');
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to delete scan.', 'error');
    }
  };

  const getScoreColor = (score) => {
    if (score >= 80) return 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-900/40';
    if (score >= 60) return 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-900/40';
    return 'text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/20 border-red-200 dark:border-red-900/40';
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-gray-900 dark:text-zinc-100">
          Resume & Portfolio Intelligence
        </h1>
        <p className="text-sm text-gray-500 dark:text-zinc-400 mt-1">
          Real PDF/DOCX text extraction, target-role & JD keyword alignment, unsupported-claim detection, and portfolio completeness checks.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Upload + Config + History Column */}
        <div className="lg:col-span-1 space-y-6">
          <Card>
            <h2 className="text-base font-bold text-gray-900 dark:text-zinc-100 mb-4">Upload or Paste Resume</h2>

            <form onSubmit={handleAnalyze} className="space-y-4">
              <Select
                label="Compare Against Target Role"
                id="resumeRoleSelect"
                value={targetRoleSlug}
                onChange={(e) => setTargetRoleSlug(e.target.value)}
                options={[
                  { label: 'Use Career DNA Primary Goal', value: '' },
                  ...roles.map((r) => ({ label: r.title, value: r.slug })),
                ]}
              />

              {savedJobs.length > 0 && (
                <Select
                  label="Compare Against Saved JD (optional)"
                  id="resumeJdSelect"
                  value={jobDescriptionId}
                  onChange={(e) => setJobDescriptionId(e.target.value)}
                  options={[
                    { label: 'None (Role Competencies Only)', value: '' },
                    ...savedJobs.map((j) => ({ label: `${j.title} — ${j.company}`, value: j._id })),
                  ]}
                />
              )}

              <div className="border-2 border-dashed border-gray-200 dark:border-zinc-800 rounded-2xl p-5 text-center hover:bg-gray-50/50 dark:hover:bg-zinc-800/10 transition-colors">
                <Upload className="w-7 h-7 text-gray-400 mx-auto mb-2" />
                <span className="text-xs text-gray-500 block mb-3">PDF, DOCX, or TXT (max 5MB)</span>

                <input
                  type="file"
                  id="resumeFile"
                  accept=".pdf,.docx,.txt"
                  onChange={handleFileChange}
                  className="hidden"
                />

                <label
                  htmlFor="resumeFile"
                  className="inline-block px-4 py-2 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-xl text-xs font-semibold text-gray-700 dark:text-zinc-300 cursor-pointer shadow-xs"
                >
                  {selectedFile ? selectedFile.name : 'Select PDF / DOCX / TXT'}
                </label>
                {selectedFile && (
                  <button
                    type="button"
                    onClick={() => setSelectedFile(null)}
                    className="block mx-auto mt-2 text-[11px] text-red-500 hover:underline"
                  >
                    Clear file
                  </button>
                )}
              </div>

              <div className="text-xs text-gray-400 text-center font-medium">OR</div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="resumeTextInput" className="text-xs font-semibold text-gray-400 dark:text-zinc-500 uppercase tracking-wider">
                  Paste Resume Content
                </label>
                <textarea
                  id="resumeTextInput"
                  value={textInput}
                  onChange={(e) => setTextInput(e.target.value)}
                  placeholder="Paste your resume sections (Education, Experience, Projects, Skills)..."
                  rows={6}
                  className="p-3.5 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-xl text-xs text-gray-900 dark:text-zinc-100"
                />
              </div>

              <Button type="submit" variant="primary" className="w-full text-xs" disabled={loading}>
                {loading ? 'Extracting & Evaluating...' : 'Parse & Analyze Resume'}
              </Button>
            </form>
          </Card>

          {history.length > 0 && (
            <Card className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-400">Scan History</h3>
              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                {history.map((item) => (
                  <div
                    key={item._id}
                    onClick={() => setAnalysis(item)}
                    className={`p-2.5 rounded-xl border text-xs cursor-pointer flex items-center justify-between gap-2 ${
                      analysis?._id === item._id
                        ? 'bg-[#E8E8FD]/70 border-indigo-200 dark:bg-indigo-950/30 dark:border-indigo-800'
                        : 'bg-gray-50 dark:bg-zinc-900 border-gray-100 dark:border-zinc-800'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-gray-900 dark:text-zinc-100 truncate">{item.fileName}</div>
                      <div className="text-[10px] text-gray-400">{item.targetRoleTitle} • {item.score}/100</div>
                    </div>
                    <button
                      type="button"
                      aria-label="Delete scan"
                      onClick={(e) => handleDeleteScan(item._id, e)}
                      className="text-gray-400 hover:text-red-500 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>

        {/* Results Column */}
        <div className="lg:col-span-2 space-y-6">
          {loading ? (
            <div className="space-y-4">
              <Skeleton className="h-44 w-full" />
              <Skeleton className="h-44 w-full" />
            </div>
          ) : !analysis ? (
            <Card className="h-full flex flex-col items-center justify-center text-center py-20">
              <FileText className="w-12 h-12 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-bold text-gray-900 dark:text-zinc-100">No Resume Analysis Selected</h3>
              <p className="text-sm text-gray-500 dark:text-zinc-400 mt-1 max-w-sm mx-auto">
                Upload a PDF/DOCX resume or paste your text to run genuine extraction and role/JD alignment checks.
              </p>
            </Card>
          ) : (
            <div className="space-y-6">
              {/* Score Header */}
              <Card className="space-y-4">
                <div className="flex flex-col md:flex-row items-center gap-6">
                  <div className={`w-28 h-28 rounded-full flex flex-col items-center justify-center shrink-0 font-bold border ${getScoreColor(analysis.score)}`}>
                    <span className="text-3xl">{analysis.score}</span>
                    <span className="text-[10px] uppercase tracking-wider font-semibold mt-0.5">Heuristic</span>
                  </div>

                  <div className="flex-1 space-y-1.5 text-center md:text-left">
                    <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
                      <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300">
                        {analysis.scoreType || 'INTERNAL_HEURISTIC_RUBRIC'}
                      </span>
                      <span className="text-[11px] text-gray-400">
                        Extracted via {analysis.extractionMethod} ({analysis.extractedCharCount} chars)
                      </span>
                    </div>
                    <h3 className="text-lg font-bold text-gray-900 dark:text-zinc-100">
                      {analysis.fileName} — {analysis.targetRoleTitle}
                    </h3>
                    <p className="text-xs text-gray-500 dark:text-zinc-400 flex items-start gap-1.5">
                      <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-indigo-500" />
                      <span>{analysis.scoringDisclaimer}</span>
                    </p>
                  </div>
                </div>
              </Card>

              {/* Category Breakdown */}
              <Card>
                <h3 className="text-xs font-semibold uppercase text-gray-400 tracking-wider mb-4 flex items-center gap-2">
                  <BarChart2 className="w-4 h-4" />
                  <span>Heuristic Category Breakdown</span>
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {Object.entries(analysis.categories || {}).map(([key, val]) => (
                    <div key={key} className="p-3 bg-gray-50/70 dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 rounded-xl text-center">
                      <div className="text-[11px] text-gray-400 capitalize">{key.replace(/([A-Z])/g, ' $1')}</div>
                      <div className="text-lg font-black text-gray-800 dark:text-zinc-100 mt-0.5">{val}%</div>
                    </div>
                  ))}
                </div>
              </Card>

              {/* Keywords + Portfolio Completeness */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-semibold uppercase text-gray-400 tracking-wider flex items-center gap-1.5">
                      <Award className="w-4 h-4 text-indigo-500" />
                      <span>Keyword Alignment ({analysis.keywordAnalysis?.coveragePercent ?? 0}%)</span>
                    </h3>
                  </div>

                  <div>
                    <div className="text-[11px] font-semibold text-gray-500 mb-1.5">Matched Keywords</div>
                    <div className="flex flex-wrap gap-1.5">
                      {(analysis.keywordAnalysis?.matchedKeywords || []).map((kw) => (
                        <span key={kw} className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300 text-[11px]">
                          {kw}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] font-semibold text-gray-500 mb-1.5">Missing Role/JD Keywords</div>
                    <div className="flex flex-wrap gap-1.5">
                      {(analysis.recommendations?.missingKeywords || []).map((kw) => (
                        <span key={kw} className="px-2 py-0.5 rounded bg-red-50 text-red-700 dark:bg-red-950/30 dark:text-red-300 text-[11px]">
                          {kw}
                        </span>
                      ))}
                    </div>
                  </div>
                </Card>

                <Card className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-semibold uppercase text-gray-400 tracking-wider">
                      Portfolio Completeness
                    </h3>
                    <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
                      {analysis.portfolioCompleteness?.score ?? 0}%
                    </span>
                  </div>
                  <div className="space-y-2 text-xs">
                    {(analysis.portfolioCompleteness?.checks || []).map((chk) => (
                      <div key={chk.item} className="flex items-start gap-2 p-2 rounded-lg bg-gray-50 dark:bg-zinc-900">
                        {chk.present ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                        ) : (
                          <AlertCircle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                        )}
                        <div>
                          <div className="font-semibold text-gray-800 dark:text-zinc-200">{chk.item}</div>
                          <div className="text-[11px] text-gray-500 dark:text-zinc-400">{chk.detail}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </Card>
              </div>

              {/* Unsupported Claims + Bullet/Project Improvements */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card className="space-y-3">
                  <h3 className="text-xs font-semibold uppercase text-gray-400 tracking-wider flex items-center gap-1.5">
                    <ShieldAlert className="w-4 h-4 text-amber-500" />
                    <span>Unsupported or Unclear Claims ({analysis.unsupportedClaims?.length || 0})</span>
                  </h3>
                  {(analysis.unsupportedClaims || []).length === 0 ? (
                    <p className="text-xs text-emerald-600 dark:text-emerald-400">No unsubstantiated claims flagged.</p>
                  ) : (
                    <div className="space-y-2">
                      {analysis.unsupportedClaims.map((uc, idx) => (
                        <div key={idx} className="p-2.5 rounded-xl bg-amber-50/50 dark:bg-amber-950/10 border border-amber-200/60 dark:border-amber-900/30 text-xs">
                          <div className="font-semibold text-gray-900 dark:text-zinc-100">{uc.claim}</div>
                          <div className="text-[11px] text-amber-800 dark:text-amber-300 mt-0.5">{uc.reason}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </Card>

                <Card className="space-y-3">
                  <h3 className="text-xs font-semibold uppercase text-gray-400 tracking-wider flex items-center gap-1.5">
                    <Zap className="w-4 h-4 text-indigo-500" />
                    <span>Bullet, Project & Structure Suggestions</span>
                  </h3>
                  <div className="space-y-2 text-xs text-gray-600 dark:text-zinc-400">
                    {(analysis.recommendations?.weakBulletPoints || []).map((b, i) => (
                      <div key={`wb-${i}`} className="flex gap-2">
                        <AlertCircle className="w-3.5 h-3.5 text-red-400 shrink-0 mt-0.5" />
                        <span>{b}</span>
                      </div>
                    ))}
                    {(analysis.projectPresentationSuggestions || []).map((p, i) => (
                      <div key={`pp-${i}`} className="flex gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-indigo-500 shrink-0 mt-0.5" />
                        <span>{p}</span>
                      </div>
                    ))}
                    {(analysis.recommendations?.improvementSuggestions || []).map((tip, i) => (
                      <div key={`imp-${i}`} className="flex gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                        <span>{tip}</span>
                      </div>
                    ))}
                  </div>
                </Card>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
