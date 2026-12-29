import React, { useState, useEffect, useCallback } from 'react';
import { useToast } from '../context/ToastContext';
import { jobAPI } from '../services/api';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { Input } from '../components/common/Input';
import { Skeleton } from '../components/common/Loader';
import {
  Briefcase, Search, CheckCircle2, AlertTriangle, Clock, Globe, Trash2, RefreshCw, Info,
} from 'lucide-react';

export const JobMarket = () => {
  const { addToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [providerStatus, setProviderStatus] = useState(null);
  const [savedJobs, setSavedJobs] = useState([]);
  const [reports, setReports] = useState([]);
  const [activeReport, setActiveReport] = useState(null);
  const [activeJob, setActiveJob] = useState(null);

  // Manual JD form
  const [title, setTitle] = useState('');
  const [company, setCompany] = useState('');
  const [location, setLocation] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [rawText, setRawText] = useState('');
  const [analyzing, setAnalyzing] = useState(false);

  // Live API Search form
  const [searchQuery, setSearchQuery] = useState('');
  const [searchLocation, setSearchLocation] = useState('');
  const [searching, setSearching] = useState(false);
  const [liveListings, setLiveListings] = useState([]);

  const loadMarketData = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await jobAPI.getStatusAndSaved();
      setProviderStatus(data.providerStatus);
      setSavedJobs(data.savedJobs || []);
      setReports(data.reports || []);
      if (data.reports?.length > 0) {
        setActiveReport(data.reports[0]);
        const matchedJd = (data.savedJobs || []).find((j) => j._id === data.reports[0].jobDescription);
        setActiveJob(matchedJd || null);
      }
    } catch (err) {
      addToast(err.response?.data?.message || 'Unable to load job market data.', 'error');
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    loadMarketData();
  }, [loadMarketData]);

  const handleAnalyzeManual = async (e) => {
    e.preventDefault();
    setAnalyzing(true);
    try {
      const { data } = await jobAPI.analyzeJob({
        title,
        company: company || 'Unspecified',
        location,
        sourceUrl,
        rawText,
        sourceType: 'manual_paste',
        sourceName: 'Manual User Input',
      });
      setActiveJob(data.jobDescription);
      setActiveReport(data.report);
      setSavedJobs((prev) => [data.jobDescription, ...prev]);
      setReports((prev) => [data.report, ...prev]);
      setTitle('');
      setCompany('');
      setLocation('');
      setSourceUrl('');
      setRawText('');
      addToast('Job description extracted and compatibility report generated.');
    } catch (err) {
      addToast(err.response?.data?.message || 'Error analyzing job description.', 'error');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleAnalyzeLiveListing = async (listing) => {
    setAnalyzing(true);
    try {
      const { data } = await jobAPI.analyzeJob({
        title: listing.title,
        company: listing.company,
        location: listing.location,
        rawText: listing.description,
        sourceType: 'live_api',
        sourceName: listing.sourceName,
        sourceUrl: listing.sourceUrl,
        externalJobId: listing.externalJobId,
        retrievedAt: listing.retrievedAt,
      });
      setActiveJob(data.jobDescription);
      setActiveReport(data.report);
      setSavedJobs((prev) => [data.jobDescription, ...prev]);
      setReports((prev) => [data.report, ...prev]);
      addToast(`Analyzed live listing: ${listing.title}`);
    } catch (err) {
      addToast(err.response?.data?.message || 'Unable to analyze live listing.', 'error');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSearchLive = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setSearching(true);
    try {
      const { data } = await jobAPI.searchLive({
        query: searchQuery,
        location: searchLocation,
        limit: 8,
      });
      setLiveListings(data.listings || []);
      if (!data.connected) {
        addToast(data.message || 'External job API not configured.', 'info');
      }
    } catch (err) {
      addToast(err.response?.data?.message || 'Live job search failed.', 'error');
    } finally {
      setSearching(false);
    }
  };

  const handleReevaluate = async (jobId) => {
    try {
      const { data } = await jobAPI.reevaluate(jobId);
      setActiveJob(data.jobDescription);
      setActiveReport(data.report);
      setReports((prev) => [data.report, ...prev.filter((r) => r.jobDescription !== jobId)]);
      addToast('Compatibility re-evaluated against latest Career DNA & competencies.');
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to re-evaluate job.', 'error');
    }
  };

  const handleDeleteJob = async (jobId) => {
    try {
      await jobAPI.deleteJob(jobId);
      setSavedJobs((prev) => prev.filter((j) => j._id !== jobId));
      setReports((prev) => prev.filter((r) => r.jobDescription !== jobId));
      if (activeJob?._id === jobId) {
        setActiveJob(null);
        setActiveReport(null);
      }
      addToast('Saved job removed.');
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to delete job.', 'error');
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-80 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-gray-900 dark:text-zinc-100 flex items-center gap-2.5">
          <Briefcase className="w-7 h-7 text-indigo-600 dark:text-indigo-400" />
          <span>Job Market Intelligence & Compatibility</span>
        </h1>
        <p className="text-sm text-gray-500 dark:text-zinc-400 mt-1">
          Compare your Career DNA, verified competencies, and resume directly against real job descriptions.
        </p>
      </div>

      {/* Data Provenance & Provider Status Banner */}
      <Card className="bg-slate-50/70 dark:bg-zinc-900/70 border-slate-200 dark:border-zinc-800 space-y-2 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-semibold text-gray-800 dark:text-zinc-200">
            <Globe className="w-4 h-4 text-indigo-500" />
            <span>
              External Job API Status:{' '}
              {providerStatus?.liveApiAvailable ? 'Connected' : 'Unconfigured (Manual JD Analysis Active)'}
            </span>
          </div>
          <div className="flex gap-2">
            {(providerStatus?.providers || []).map((p) => (
              <span
                key={p.id}
                className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
                  p.configured
                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                    : 'bg-gray-100 text-gray-500 dark:bg-zinc-800 dark:text-zinc-400'
                }`}
              >
                {p.name}: {p.configured ? 'Connected' : 'No API Key'}
              </span>
            ))}
          </div>
        </div>
        <p className="text-gray-600 dark:text-zinc-400">{providerStatus?.note}</p>
      </Card>

      {/* Optional Live Search Bar when configured */}
      {providerStatus?.liveApiAvailable && (
        <Card className="space-y-4">
          <form onSubmit={handleSearchLive} className="flex flex-col sm:flex-row gap-3">
            <Input
              placeholder="Search live jobs (e.g. Junior AI Engineer)"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              required
            />
            <Input
              placeholder="Location (optional)"
              value={searchLocation}
              onChange={(e) => setSearchLocation(e.target.value)}
            />
            <Button type="submit" variant="primary" disabled={searching} className="shrink-0 text-xs flex items-center gap-1.5">
              <Search className="w-3.5 h-3.5" />
              <span>{searching ? 'Searching...' : 'Search Live Jobs'}</span>
            </Button>
          </form>

          {liveListings.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {liveListings.map((job) => (
                <div key={job.externalJobId || job.title} className="p-3.5 rounded-xl bg-gray-50 dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 text-xs space-y-2">
                  <div className="flex justify-between gap-2">
                    <div>
                      <div className="font-bold text-gray-900 dark:text-zinc-100">{job.title}</div>
                      <div className="text-gray-500">{job.company} • {job.location}</div>
                    </div>
                    <Button variant="secondary" onClick={() => handleAnalyzeLiveListing(job)} className="text-[11px] px-3 py-1 shrink-0">
                      Analyze Fit
                    </Button>
                  </div>
                  <div className="text-[10px] text-gray-400">Source: {job.sourceName} • Retrieved {new Date(job.retrievedAt).toLocaleString()}</div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Paste JD + Saved JDs */}
        <div className="lg:col-span-1 space-y-6">
          <Card className="space-y-4">
            <h2 className="text-base font-bold text-gray-900 dark:text-zinc-100">Analyze Job Description</h2>
            <form onSubmit={handleAnalyzeManual} className="space-y-3">
              <Input
                label="Job Title"
                id="jd-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Junior AI Engineer"
                required
              />
              <Input
                label="Company"
                id="jd-company"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="e.g. Acme Tech"
              />
              <div className="grid grid-cols-2 gap-2">
                <Input
                  label="Location"
                  id="jd-location"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Remote / City"
                />
                <Input
                  label="Posting URL (optional)"
                  id="jd-url"
                  value={sourceUrl}
                  onChange={(e) => setSourceUrl(e.target.value)}
                  placeholder="https://..."
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="jd-text" className="text-sm font-medium text-gray-700 dark:text-zinc-300">
                  Full Job Description <span className="text-red-500">*</span>
                </label>
                <textarea
                  id="jd-text"
                  rows={7}
                  value={rawText}
                  onChange={(e) => setRawText(e.target.value)}
                  placeholder="Paste responsibilities, required skills, preferred skills, and qualifications..."
                  className="p-3 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-xl text-xs text-gray-900 dark:text-zinc-100"
                  required
                />
              </div>
              <Button type="submit" variant="primary" disabled={analyzing} className="w-full text-xs">
                {analyzing ? 'Extracting & Matching...' : 'Extract & Evaluate Compatibility'}
              </Button>
            </form>
          </Card>

          <Card className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-400">
              Saved Job Descriptions ({savedJobs.length})
            </h3>
            {savedJobs.length === 0 ? (
              <p className="text-xs text-gray-500">No job descriptions analyzed yet.</p>
            ) : (
              <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {savedJobs.map((jd) => {
                  const rep = reports.find((r) => r.jobDescription === jd._id);
                  const isActive = activeJob?._id === jd._id;
                  return (
                    <div
                      key={jd._id}
                      onClick={() => {
                        setActiveJob(jd);
                        if (rep) setActiveReport(rep);
                      }}
                      className={`p-3 rounded-xl border text-xs cursor-pointer transition-all ${
                        isActive
                          ? 'bg-[#E8E8FD]/70 border-indigo-200 dark:bg-indigo-950/30 dark:border-indigo-800'
                          : 'bg-gray-50/70 border-gray-100 dark:bg-zinc-900 dark:border-zinc-800'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-semibold text-gray-900 dark:text-zinc-100">{jd.title}</div>
                          <div className="text-[11px] text-gray-500">{jd.company}</div>
                        </div>
                        {rep && (
                          <span className="font-bold text-indigo-600 dark:text-indigo-400">
                            {rep.overallCompatibilityScore}%
                          </span>
                        )}
                      </div>
                      <div className="flex items-center justify-between mt-2 text-[10px] text-gray-400">
                        <span>{jd.provenance?.sourceType === 'live_api' ? 'Live API' : 'Manual JD'}</span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            aria-label="Re-evaluate compatibility"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleReevaluate(jd._id);
                            }}
                            className="hover:text-indigo-600"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            aria-label="Delete job description"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteJob(jd._id);
                            }}
                            className="hover:text-red-500"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </div>

        {/* Right Column: Compatibility Report */}
        <div className="lg:col-span-2 space-y-6">
          {!activeReport ? (
            <Card className="h-full flex flex-col items-center justify-center text-center py-20">
              <Briefcase className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <h3 className="text-lg font-bold text-gray-900 dark:text-zinc-100">No Job Selected</h3>
              <p className="text-sm text-gray-500 dark:text-zinc-400 max-w-md mt-1">
                Paste a real job description on the left to extract required vs. preferred skills and evaluate compatibility against your Career DNA.
              </p>
            </Card>
          ) : (
            <div className="space-y-6">
              <Card className="space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-100 dark:border-zinc-800 pb-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300">
                        {activeReport.freshnessLabel}
                      </span>
                      <span className="text-[11px] text-gray-400 flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        Retrieved {new Date(activeReport.retrievedAt).toLocaleDateString()} ({activeReport.sourceName})
                      </span>
                    </div>
                    <h2 className="text-xl font-bold text-gray-900 dark:text-zinc-100">{activeReport.jobTitle}</h2>
                    <p className="text-xs text-gray-500 dark:text-zinc-400">
                      {activeReport.company}
                      {activeJob?.extracted?.location ? ` • ${activeJob.extracted.location}` : ''}
                      {activeJob?.extracted?.workMode && activeJob.extracted.workMode !== 'Unspecified' ? ` • ${activeJob.extracted.workMode}` : ''}
                      {activeJob?.extracted?.jobLevel && activeJob.extracted.jobLevel !== 'Unspecified' ? ` • ${activeJob.extracted.jobLevel}` : ''}
                    </p>
                  </div>

                  <div className="text-right">
                    <div className="text-3xl font-black text-indigo-700 dark:text-indigo-400">
                      {activeReport.overallCompatibilityScore}%
                    </div>
                    <div className="text-xs text-gray-400">Overall Compatibility</div>
                  </div>
                </div>

                {/* Coverage Breakdown */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                  <div className="p-3.5 rounded-xl bg-gray-50 dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800">
                    <div className="text-gray-400 uppercase text-[10px] font-semibold">Must-Have Skill Coverage</div>
                    <div className="text-xl font-bold text-gray-900 dark:text-zinc-100 mt-1">{activeReport.mustHaveCoveragePercent}%</div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-gray-50 dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800">
                    <div className="text-gray-400 uppercase text-[10px] font-semibold">Preferred Skill Coverage</div>
                    <div className="text-xl font-bold text-gray-900 dark:text-zinc-100 mt-1">{activeReport.preferredCoveragePercent}%</div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-gray-50 dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800">
                    <div className="text-gray-400 uppercase text-[10px] font-semibold">Experience Requirement</div>
                    <div className="text-sm font-bold text-gray-900 dark:text-zinc-100 mt-1">
                      {activeReport.experienceMismatch?.requiredSummary}
                    </div>
                  </div>
                </div>

                {/* Matched vs Missing */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                      Matched Skills & Evidence ({activeReport.matchedSkills?.length || 0})
                    </h3>
                    <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                      {(activeReport.matchedSkills || []).map((m) => (
                        <div key={`${m.canonicalKey}-${m.requirementType}`} className="p-2.5 rounded-xl bg-emerald-50/40 dark:bg-emerald-950/10 border border-emerald-100 dark:border-emerald-900/30 text-xs">
                          <div className="flex justify-between font-semibold text-gray-900 dark:text-zinc-100">
                            <span>{m.skillName}</span>
                            <span className="uppercase text-[10px] text-emerald-700 dark:text-emerald-400">{m.requirementType.replace('_', ' ')}</span>
                          </div>
                          <div className="text-[11px] text-gray-600 dark:text-zinc-400 mt-0.5">{m.supportingEvidence}</div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-2">
                        Missing Must-Have Skills ({activeReport.missingMustHaveSkills?.length || 0})
                      </h3>
                      <div className="flex flex-wrap gap-1.5">
                        {(activeReport.missingMustHaveSkills || []).length === 0 ? (
                          <span className="text-xs text-emerald-600">All extracted must-have skills matched.</span>
                        ) : (
                          activeReport.missingMustHaveSkills.map((s) => (
                            <span key={s} className="px-2.5 py-1 rounded-lg bg-red-50 text-red-700 dark:bg-red-950/30 dark:text-red-300 text-xs font-medium">
                              {s}
                            </span>
                          ))
                        )}
                      </div>
                    </div>

                    <div>
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-2">
                        Missing Preferred Skills ({activeReport.missingPreferredSkills?.length || 0})
                      </h3>
                      <div className="flex flex-wrap gap-1.5">
                        {(activeReport.missingPreferredSkills || []).length === 0 ? (
                          <span className="text-xs text-gray-500">None missing or none specified.</span>
                        ) : (
                          activeReport.missingPreferredSkills.map((s) => (
                            <span key={s} className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-700 dark:bg-amber-950/30 dark:text-amber-300 text-xs font-medium">
                              {s}
                            </span>
                          ))
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Experience & Resume Alignment */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-gray-100 dark:border-zinc-800 pt-4 text-xs">
                  <div className="p-3.5 rounded-xl bg-gray-50 dark:bg-zinc-900 space-y-1">
                    <div className="font-bold text-gray-900 dark:text-zinc-100 flex items-center gap-1.5">
                      {activeReport.experienceMismatch?.hasMismatch ? (
                        <AlertTriangle className="w-4 h-4 text-amber-500" />
                      ) : (
                        <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                      )}
                      <span>Experience Alignment</span>
                    </div>
                    <p className="text-gray-600 dark:text-zinc-400">{activeReport.experienceMismatch?.explanation}</p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-gray-50 dark:bg-zinc-900 space-y-1">
                    <div className="font-bold text-gray-900 dark:text-zinc-100">Resume Alignment</div>
                    <p className="text-gray-600 dark:text-zinc-400">{activeReport.resumeAlignment?.note}</p>
                  </div>
                </div>

                {/* Recommended Preparation */}
                {activeReport.recommendedPreparation?.length > 0 && (
                  <div className="border-t border-gray-100 dark:border-zinc-800 pt-4 space-y-2 text-xs">
                    <h3 className="font-semibold uppercase tracking-wider text-gray-400">Recommended Preparation</h3>
                    {activeReport.recommendedPreparation.map((step, i) => (
                      <div key={i} className="flex items-start gap-2 text-gray-700 dark:text-zinc-300">
                        <CheckCircle2 className="w-3.5 h-3.5 text-indigo-500 shrink-0 mt-0.5" />
                        <span>{step}</span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="p-3 rounded-xl bg-slate-50 dark:bg-zinc-900/60 text-[11px] text-gray-500 flex items-start gap-2">
                  <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>{activeReport.disclaimer}</span>
                </div>
              </Card>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
