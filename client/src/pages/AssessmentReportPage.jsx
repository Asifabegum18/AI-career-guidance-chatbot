import React, { useState, useEffect, useCallback } from 'react';
import { Link, useParams, useSearchParams, useNavigate } from 'react-router-dom';
import { competencyAPI } from '../services/api';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { Skeleton } from '../components/common/Loader';
import { AssessmentResultsDashboard } from '../components/assessment/AssessmentResultsDashboard';
import { toSkillSlug } from '../utils/skillSlug';
import {
  ArrowLeft,
  AlertCircle,
  BookOpen,
  Code2,
  ListChecks,
  FileBarChart2,
} from 'lucide-react';

export const AssessmentReportPage = () => {
  const { assessmentId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const roleSlug = searchParams.get('role') || sessionStorage.getItem('skillMatrixRoleSlug') || '';
  const backUrl = `/skills${roleSlug ? `?role=${encodeURIComponent(roleSlug)}` : ''}`;

  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadReport = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await competencyAPI.getResult(assessmentId);
      setReportData({
        result: res.data.result,
        previousComparison: res.data.previousComparison || null,
      });
    } catch (err) {
      const msg = err.response?.data?.message || 'Could not load assessment report.';
      setError(msg);
      setReportData(null);
    } finally {
      setLoading(false);
    }
  }, [assessmentId]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto space-y-5">
        <Skeleton className="h-12 w-64" />
        <Skeleton className="h-44 w-full" />
        <Skeleton className="h-80 w-full" />
      </div>
    );
  }

  if (error || !reportData?.result) {
    return (
      <div className="max-w-3xl mx-auto space-y-5">
        <Link
          to={backUrl}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-600 dark:text-zinc-400 hover:text-indigo-600 dark:hover:text-indigo-400"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Skill-Gap Matrix</span>
        </Link>
        <Card className="space-y-4 border-red-200 dark:border-red-900/50 bg-red-50/40 dark:bg-red-950/10">
          <div className="flex items-start gap-3 text-red-700 dark:text-red-300">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h1 className="text-base font-bold">Unable to Load Assessment Report</h1>
              <p className="text-xs">{error || 'This assessment record was not found or belongs to another account.'}</p>
            </div>
          </div>
          <div className="flex gap-3">
            <Button type="button" variant="secondary" onClick={loadReport} className="text-xs">
              Retry
            </Button>
            <Button type="button" variant="primary" onClick={() => navigate(backUrl)} className="text-xs">
              Return to Skill-Gap Matrix
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  const { result, previousComparison } = reportData;
  const skillSlug = toSkillSlug(result.skillName);
  const qs = roleSlug ? `?role=${encodeURIComponent(roleSlug)}` : '';

  const handleRetake = (res) => {
    const mode = res.assessmentType === 'coding' ? 'code' : res.assessmentType === 'conceptual' ? 'concept' : 'quiz';
    navigate(`/skill-assessment/${toSkillSlug(res.skillName)}/${mode}${qs}`);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Top Navigation & Cross Links */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to={backUrl}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-600 dark:text-zinc-400 hover:text-indigo-600 dark:hover:text-indigo-400"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Skill-Gap Matrix</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            onClick={() => navigate(`/skill-assessment/${skillSlug}/concept${qs}`)}
            className="text-xs flex items-center gap-1"
          >
            <BookOpen className="w-3.5 h-3.5" /> Concept Curriculum
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={() => navigate(`/skill-assessment/${skillSlug}/quiz${qs}`)}
            className="text-xs flex items-center gap-1"
          >
            <ListChecks className="w-3.5 h-3.5" /> Quiz Check
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={() => navigate(`/skill-assessment/${skillSlug}/code${qs}`)}
            className="text-xs flex items-center gap-1"
          >
            <Code2 className="w-3.5 h-3.5" /> Practical Code
          </Button>
        </div>
      </div>

      {/* Report Metadata Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-gray-500 dark:text-zinc-400">
        <div className="flex items-center gap-2 font-semibold text-gray-700 dark:text-zinc-300">
          <FileBarChart2 className="w-4 h-4 text-indigo-500" />
          <span>Verified Assessment Report</span>
          <span className="text-gray-400">• ID: {result._id}</span>
        </div>
        {result.createdAt && (
          <span>Completed on {new Date(result.createdAt).toLocaleString()}</span>
        )}
      </div>

      <AssessmentResultsDashboard
        result={result}
        previousComparison={previousComparison}
        onClose={() => navigate(backUrl)}
        onRetake={handleRetake}
        onOpenPrevious={(prevId) => navigate(`/assessment-report/${prevId}${qs}`)}
      />
    </div>
  );
};
