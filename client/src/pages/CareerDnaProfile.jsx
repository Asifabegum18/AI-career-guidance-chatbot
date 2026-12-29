import React, { useEffect, useState, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { profileAPI } from '../services/api';
import { Card } from '../components/common/Card';
import { Skeleton } from '../components/common/Loader';
import { CareerDnaEditor } from '../components/profile/CareerDnaEditor';
import { resolveCanonicalStage } from '../utils/careerPersonas';
import { Dna, ShieldCheck, AlertCircle, HelpCircle, CheckCircle2 } from 'lucide-react';

export const CareerDnaProfile = () => {
  const { saveCareerDna } = useAuth();
  const { addToast } = useToast();

  const [dnaData, setDnaData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeSection, setActiveSection] = useState('background');

  const loadDna = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await profileAPI.getDna();
      setDnaData(data);
    } catch (err) {
      addToast(err.response?.data?.message || 'Could not load Career DNA profile.', 'error');
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    loadDna();
  }, [loadDna]);

  const handleSave = async (payload) => {
    setSaving(true);
    try {
      const result = await saveCareerDna(payload);
      setDnaData(result);
      addToast('Career DNA updated and completeness recalculated.');
    } catch (err) {
      addToast(err.response?.data?.message || 'Error saving Career DNA changes.', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  const completeness = dnaData?.completeness || { overallScore: 0, sectionScores: {}, evidenceCoverageRatio: 0, missingFields: [] };
  const evidenceSummary = dnaData?.evidenceSummary || { totalSkills: 0, demonstratedCount: 0, selfReportedOnlyCount: 0 };
  const followUps = dnaData?.followUpQuestions || [];
  const activeStage = resolveCanonicalStage(dnaData?.profile?.careerStage, dnaData?.profile?.experienceLevel);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-gray-900 dark:text-zinc-100 flex items-center gap-2.5">
            <Dna className="w-7 h-7 text-indigo-600 dark:text-indigo-400" />
            <span>Career DNA Profile</span>
          </h1>
          <p className="text-sm text-gray-500 dark:text-zinc-400 mt-1">
            Maintain your structured capabilities, verifiable evidence, career constraints, and work preferences.
          </p>
        </div>
        <span className="self-start sm:self-auto px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#E8E8FD] text-indigo-900 dark:bg-indigo-950/60 dark:text-indigo-200 border border-indigo-200/80 dark:border-indigo-800">
          Stage: {activeStage}
        </span>
      </div>

      {/* Summary Intelligence Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <Card>
          <div className="text-xs font-semibold uppercase tracking-wider text-gray-400 dark:text-zinc-500">
            DNA Completeness
          </div>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-3xl font-black text-indigo-700 dark:text-indigo-400">{completeness.overallScore}%</span>
            <span className="text-xs text-gray-500 dark:text-zinc-400">profile coverage</span>
          </div>
          <div className="w-full bg-gray-100 dark:bg-zinc-800 rounded-full h-2 mt-3">
            <div className="bg-indigo-600 h-2 rounded-full transition-all" style={{ width: `${completeness.overallScore}%` }} />
          </div>
        </Card>

        <Card>
          <div className="text-xs font-semibold uppercase tracking-wider text-gray-400 dark:text-zinc-500 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-500" />
            <span>Evidence-Backed Skills</span>
          </div>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-3xl font-black text-emerald-600 dark:text-emerald-400">
              {evidenceSummary.demonstratedCount}/{evidenceSummary.totalSkills}
            </span>
            <span className="text-xs text-gray-500 dark:text-zinc-400">
              ({completeness.evidenceCoverageRatio}% backed)
            </span>
          </div>
          <p className="text-xs text-gray-500 dark:text-zinc-400 mt-2">
            {evidenceSummary.selfReportedOnlyCount} self-reported skill(s) still need project or assessment evidence.
          </p>
        </Card>

        <Card>
          <div className="text-xs font-semibold uppercase tracking-wider text-gray-400 dark:text-zinc-500">
            Section Breakdown
          </div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 mt-2 text-xs">
            {Object.entries(completeness.sectionScores || {}).map(([key, score]) => (
              <div key={key} className="flex justify-between">
                <span className="capitalize text-gray-600 dark:text-zinc-400">{key}</span>
                <span className="font-semibold text-gray-900 dark:text-zinc-200">{score}%</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Targeted Follow-Up Questions */}
      {followUps.length > 0 && (
        <Card className="border-amber-200/70 dark:border-amber-900/40 bg-amber-50/40 dark:bg-amber-950/10">
          <div className="flex items-center gap-2 text-sm font-bold text-gray-900 dark:text-zinc-100 mb-3">
            <HelpCircle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            <span>Targeted Follow-up Questions ({followUps.length})</span>
          </div>
          <div className="space-y-2">
            {followUps.map((item, idx) => (
              <div
                key={`${item.field}-${idx}`}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-xl bg-white/80 dark:bg-zinc-900/80 border border-gray-100 dark:border-zinc-800 text-xs"
              >
                <div className="flex items-start gap-2">
                  <AlertCircle className={`w-4 h-4 shrink-0 mt-0.5 ${item.priority === 'high' ? 'text-red-500' : 'text-amber-500'}`} />
                  <div>
                    <span className="uppercase text-[10px] font-bold tracking-wider text-gray-400 mr-2">
                      [{item.priority}] {item.section}
                    </span>
                    <span className="text-gray-700 dark:text-zinc-300">{item.question}</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveSection(item.section)}
                  className="text-indigo-600 dark:text-indigo-400 font-semibold hover:underline shrink-0 text-left sm:text-right"
                >
                  Update section
                </button>
              </div>
            ))}
          </div>
        </Card>
      )}

      {followUps.length === 0 && (
        <Card className="border-emerald-200/60 dark:border-emerald-900/40 bg-emerald-50/30 dark:bg-emerald-950/10 flex items-center gap-3 text-xs text-emerald-800 dark:text-emerald-300">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span>Your Career DNA profile covers all foundational intelligence sections. Keep adding projects and verified assessments as you grow.</span>
        </Card>
      )}

      {/* Editable Career DNA Form */}
      <Card>
        <CareerDnaEditor
          initialProfile={dnaData?.profile}
          mode="editor"
          activeSection={activeSection}
          onSectionChange={setActiveSection}
          onSubmit={handleSave}
          saving={saving}
        />
      </Card>
    </div>
  );
};
