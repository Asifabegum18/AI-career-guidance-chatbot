import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { CareerDnaEditor } from '../components/profile/CareerDnaEditor';
import {
  CAREER_PERSONAS,
  resolveCanonicalStage,
  validateCareerDnaByStage,
} from '../utils/careerPersonas';
import {
  Compass,
  GraduationCap,
  Award,
  Briefcase,
  Repeat,
  Sparkles,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';

const PERSONA_ICONS = {
  'College Student': GraduationCap,
  'Recent Graduate / Fresher': Award,
  'Working Professional': Briefcase,
  'Career Switcher': Repeat,
  'Self-Taught / Independent Learner': Sparkles,
};

export const Onboarding = () => {
  const { saveCareerDna, profile } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [selectedStage, setSelectedStage] = useState(() =>
    profile ? resolveCanonicalStage(profile.careerStage, profile.experienceLevel) : 'College Student'
  );
  const [stageConfirmed, setStageConfirmed] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (payload) => {
    const check = validateCareerDnaByStage(payload);
    if (!check.valid) {
      return addToast(check.errors[0] || 'Please complete the required background fields for your career stage.', 'error');
    }

    setLoading(true);
    try {
      await saveCareerDna(payload);
      addToast('Career DNA calibrated successfully!');
      navigate('/dashboard');
    } catch (err) {
      addToast(err.response?.data?.message || 'Unable to save Career DNA. Please check your inputs.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] dark:bg-[#121214] py-10 px-4 flex items-center justify-center">
      <Card className="max-w-4xl w-full p-6 md:p-8 shadow-xl bg-white dark:bg-zinc-950">
        <div className="text-center mb-6">
          <div className="inline-flex p-3 bg-[#E8E8FD] dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 rounded-2xl mb-3">
            <Compass className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-zinc-100 tracking-tight">
            {stageConfirmed ? 'Build Your Career DNA' : 'Select Your Career Stage'}
          </h1>
          <p className="text-sm text-gray-500 dark:text-zinc-400 mt-1 max-w-xl mx-auto">
            {stageConfirmed
              ? 'Your structured intelligence profile separates self-reported skills from verified evidence and powers career mapping, skill gaps, and adaptive roadmaps.'
              : 'Choose the stage that best describes where you are today. We tailor onboarding fields to your background while giving every user the full Career Intelligence engine.'}
          </p>
        </div>

        {!stageConfirmed ? (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5" role="radiogroup" aria-label="Career Stage Selection">
              {CAREER_PERSONAS.map((persona) => {
                const Icon = PERSONA_ICONS[persona.id] || Compass;
                const isSelected = selectedStage === persona.id;
                return (
                  <button
                    key={persona.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => setSelectedStage(persona.id)}
                    className={`text-left p-4 rounded-2xl border transition-all flex items-start gap-3.5 ${
                      isSelected
                        ? 'bg-[#E8E8FD]/70 border-indigo-400 ring-2 ring-indigo-500/20 dark:bg-indigo-950/40 dark:border-indigo-500'
                        : 'bg-gray-50/70 border-gray-200/80 hover:border-gray-300 dark:bg-zinc-900/60 dark:border-zinc-800 dark:hover:border-zinc-700'
                    }`}
                  >
                    <div
                      className={`p-2.5 rounded-xl shrink-0 ${
                        isSelected
                          ? 'bg-indigo-600 text-white'
                          : 'bg-white dark:bg-zinc-800 text-gray-600 dark:text-zinc-300 border border-gray-200 dark:border-zinc-700'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-sm text-gray-900 dark:text-zinc-100">{persona.title}</span>
                        {isSelected && <CheckCircle2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />}
                      </div>
                      <p className="text-xs text-gray-600 dark:text-zinc-400 mt-1">{persona.subtitle}</p>
                      <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px]">
                        <span className="px-2 py-0.5 rounded-md bg-white/80 dark:bg-zinc-800 text-indigo-700 dark:text-indigo-300 font-medium border border-indigo-100 dark:border-zinc-700">
                          {persona.requiresEducation ? 'Academic + Projects' : 'College Fields Optional'}
                        </span>
                        <span className="text-gray-400 dark:text-zinc-500 truncate">{persona.collects}</span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex justify-end pt-4 border-t border-gray-100 dark:border-zinc-800">
              <Button
                type="button"
                variant="primary"
                onClick={() => setStageConfirmed(true)}
                className="flex items-center gap-2"
              >
                <span>Continue as {selectedStage}</span>
                <ArrowRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        ) : (
          <CareerDnaEditor
            initialProfile={profile}
            selectedStage={selectedStage}
            onChangeStageRequest={() => setStageConfirmed(false)}
            mode="onboarding"
            onSubmit={handleSubmit}
            saving={loading}
            submitLabel="Complete Career DNA Assessment"
          />
        )}
      </Card>
    </div>
  );
};
