import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import {
  Compass, LayoutDashboard, MessageSquare, Map,
  FileText, BrainCircuit, LogOut, Sun, Moon, X, Dna, Layers, Briefcase,
} from 'lucide-react';

export const Sidebar = ({ isOpen, toggleSidebar }) => {
  const location = useLocation();
  const { user, profile, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const links = [
    { name: 'Readiness Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { name: 'Career DNA', path: '/profile', icon: Dna },
    { name: 'Career Mapping', path: '/discover', icon: Compass },
    { name: 'Skill Gap & Tests', path: '/skills', icon: Layers },
    { name: 'Job Market', path: '/jobs', icon: Briefcase },
    { name: 'Roadmaps & Projects', path: '/roadmaps', icon: Map },
    { name: 'Resume Intelligence', path: '/resume', icon: FileText },
    { name: 'Mock Interview', path: '/interview', icon: BrainCircuit },
    { name: 'AI Career Mentor', path: '/chat', icon: MessageSquare },
  ];

  const isActive = (path) =>
    location.pathname === path
    || (path === '/discover' && location.pathname === '/career-mapping')
    || (path === '/skills' && (
      location.pathname.startsWith('/skill-assessment')
      || location.pathname.startsWith('/assessment-report')
    ));
  const dnaScore = profile?.dnaCompleteness?.overallScore ?? user?.profileCompleteness ?? 0;

  return (
    <>
      {isOpen && (
        <div
          onClick={toggleSidebar}
          className="fixed inset-0 z-40 bg-black/30 backdrop-blur-xs md:hidden"
        />
      )}

      <aside className={`fixed top-0 bottom-0 left-0 z-50 flex flex-col w-64 bg-white dark:bg-zinc-950 border-r border-slate-200/80 dark:border-zinc-800 transition-transform duration-200 md:translate-x-0 ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex items-center justify-between px-5 py-5 border-b border-slate-100 dark:border-zinc-900">
          <Link to="/" className="flex items-center gap-2.5 font-bold text-base text-slate-900 dark:text-zinc-100 tracking-tight">
            <span className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center">
              <Compass className="w-4 h-4" />
            </span>
            <span>CareerPilot AI</span>
          </Link>
          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={toggleSidebar}
            className="p-1.5 rounded-lg md:hidden hover:bg-slate-100 dark:hover:bg-zinc-900"
          >
            <X className="w-4 h-4 text-slate-500" />
          </button>
        </div>

        <nav aria-label="Primary navigation" className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {links.map((link) => {
            const Icon = link.icon;
            const active = isActive(link.path);
            return (
              <Link
                key={link.path}
                to={link.path}
                onClick={() => {
                  if (window.innerWidth < 768) toggleSidebar();
                }}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors duration-150 ${
                  active
                    ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300'
                    : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-200'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{link.name}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-100 dark:border-zinc-900 space-y-3">
          {user && (
            <div className="px-2 space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-800 dark:text-zinc-200 truncate">{user.name}</span>
                <span className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400">{dnaScore}% DNA</span>
              </div>
              <div className="w-full h-1.5 bg-slate-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                <div className="h-full bg-indigo-600 dark:bg-indigo-500 rounded-full" style={{ width: `${dnaScore}%` }} />
              </div>
            </div>
          )}

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              aria-label={theme === 'dark' ? 'Switch to Light theme' : 'Switch to Dark theme'}
              onClick={toggleTheme}
              className="flex items-center justify-center p-2.5 rounded-xl border border-slate-200 dark:border-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-900 text-slate-600 dark:text-zinc-400 w-1/2"
              title={theme === 'dark' ? 'Switch to Light' : 'Switch to Dark'}
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              aria-label="Logout"
              onClick={logout}
              className="flex items-center justify-center gap-2 p-2.5 rounded-xl border border-red-200/70 hover:bg-red-50 dark:border-red-950/40 dark:hover:bg-red-950/30 text-red-600 dark:text-red-400 w-1/2"
              title="Logout"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
};
