import React from 'react';
import { Link } from 'react-router-dom';
import { Compass, ArrowRight, CheckCircle2, Layers, Briefcase, FileText, Map, BrainCircuit, Sun, Moon } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { Button } from '../components/common/Button';
import { Card } from '../components/common/Card';

export const LandingPage = () => {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#09090B] text-slate-900 dark:text-zinc-100">
      <header className="sticky top-0 z-50 bg-white/85 dark:bg-zinc-950/85 backdrop-blur-md border-b border-slate-200/80 dark:border-zinc-800">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5 font-bold text-base tracking-tight">
            <span className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center">
              <Compass className="w-4 h-4" />
            </span>
            <span>CareerPilot AI</span>
          </Link>

          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              onClick={toggleTheme}
              className="p-2 rounded-xl border border-slate-200 dark:border-zinc-800 text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-900"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            {user ? (
              <Link to="/dashboard">
                <Button variant="primary" className="text-xs">Open Platform</Button>
              </Link>
            ) : (
              <>
                <Link to="/login" className="text-xs font-semibold text-slate-600 dark:text-zinc-300 hover:text-slate-900 dark:hover:text-white px-3 py-2">
                  Sign In
                </Link>
                <Link to="/register">
                  <Button variant="primary" className="text-xs">Get Started</Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <section className="pt-20 pb-16 px-6 max-w-5xl mx-auto text-center">
        <div className="inline-flex items-center gap-2 bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200/80 dark:border-indigo-900 text-indigo-700 dark:text-indigo-300 text-xs px-3.5 py-1.5 rounded-full font-semibold mb-6">
          <span>Evidence-Based Career Intelligence Platform</span>
        </div>

        <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-slate-900 dark:text-zinc-50 mb-5 leading-tight">
          Make career decisions backed by <span className="text-indigo-600 dark:text-indigo-400">competency evidence</span>, not guesswork.
        </h1>

        <p className="text-base md:text-lg text-slate-600 dark:text-zinc-400 max-w-2xl mx-auto mb-8 leading-relaxed">
          CareerPilot AI maps your structured Career DNA against 12 entry-level technology roles, verifies proficiency via practical assessments, compares real job descriptions, and builds prerequisite-aware roadmaps.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link to={user ? '/dashboard' : '/register'}>
            <Button variant="primary" className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-3">
              <span>Build Your Career DNA</span>
              <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
          <a href="#capabilities">
            <Button variant="secondary" className="w-full sm:w-auto px-6 py-3">Inspect Platform Architecture</Button>
          </a>
        </div>
      </section>

      <section id="capabilities" className="py-16 px-6 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[
            {
              icon: Compass,
              title: 'Deterministic Career Mapping',
              desc: 'Transparent 4-pillar scoring (Interest, Technical Fit, Evidence Strength, Entry Readiness) across 12 roles—plus side-by-side comparison and What-If simulation.',
            },
            {
              icon: Layers,
              title: '0–5 Competency & Gap Engine',
              desc: 'Separates self-reported skills from verified knowledge using quizzes, conceptual prompts, sandboxed coding checks, and artifact evidence.',
            },
            {
              icon: Briefcase,
              title: 'Job Market Compatibility',
              desc: 'Extracts required vs. preferred skills from real job postings, flags experience gaps, and tracks source provenance and freshness.',
            },
            {
              icon: Map,
              title: 'Prerequisite-Aware Roadmaps',
              desc: 'Orders foundations before specialized frameworks, tracks logged hours and mastery proof, and adapts as your competency ledger evolves.',
            },
            {
              icon: FileText,
              title: 'Resume & Portfolio Intelligence',
              desc: 'Genuine PDF/DOCX text extraction, heuristic rubric analysis, unsupported-claim detection, and portfolio completeness auditing.',
            },
            {
              icon: BrainCircuit,
              title: 'Context-Grounded AI Mentor',
              desc: 'Advises directly from your verified profile, gaps, roadmap, resume, and mock interview scores with strict schema validation.',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.title} className="space-y-3">
                <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                  <Icon className="w-4 h-4" />
                </div>
                <h2 className="text-base font-bold text-slate-900 dark:text-zinc-100">{item.title}</h2>
                <p className="text-xs text-slate-600 dark:text-zinc-400 leading-relaxed">{item.desc}</p>
              </Card>
            );
          })}
        </div>
      </section>

      <section className="py-14 px-6 max-w-5xl mx-auto">
        <Card className="space-y-4">
          <h2 className="text-lg font-bold text-slate-900 dark:text-zinc-100">Five Questions Every User Can Answer Objectively</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-700 dark:text-zinc-300">
            {[
              'Where am I professionally right now? (Career DNA & Readiness Index)',
              'Which careers genuinely align with my capabilities and interests?',
              'What exactly separates me from becoming qualified for my target role?',
              'What should I learn or build next, in what prerequisite order, and why?',
              'How can I objectively demonstrate improvement over time?',
            ].map((q) => (
              <div key={q} className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                <span>{q}</span>
              </div>
            ))}
          </div>
        </Card>
      </section>

      <footer className="py-8 text-center text-xs text-slate-400 dark:text-zinc-500 border-t border-slate-200/70 dark:border-zinc-900">
        &copy; {new Date().getFullYear()} CareerPilot AI — Evidence-Based Career Intelligence Platform.
      </footer>
    </div>
  );
};
