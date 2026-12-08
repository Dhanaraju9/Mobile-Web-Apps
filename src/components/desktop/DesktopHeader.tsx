import React, { useState } from 'react';
import { 
  Search, 
  RefreshCw, 
  Smartphone, 
  Monitor, 
  Languages, 
  User, 
  Flame, 
  ChevronDown, 
  Sparkles,
  BookOpen,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Palette
} from 'lucide-react';
import { AppConfig } from '../../types';
import { getSupportedLanguagesForApp } from '../../lib/examLanguages';
import { useMcqFontSize } from '../../lib/mcqFontStore';

interface DesktopHeaderProps {
  apps: AppConfig[];
  activeApp: AppConfig;
  onSelectApp: (appId: string) => void;
  onRefresh: () => void;
  isSaving: boolean;
  currentView: string;
  onSelectView: (view: any) => void;
  selectedLanguage: string;
  onLanguageChange: (lang: string) => void;
  onSwitchExperience: () => void;
  onOpenPracticeAppearance: () => void;
  onOpenSettings: () => void;
  isPracticeMode?: boolean;
  userName?: string;
  userEmail?: string;
  isLoggedIn: boolean;
  onLogout: () => void;
}

export default function DesktopHeader({
  apps = [],
  activeApp,
  onSelectApp,
  onRefresh,
  isSaving,
  currentView,
  onSelectView,
  selectedLanguage,
  onLanguageChange,
  onSwitchExperience,
  onOpenPracticeAppearance,
  onOpenSettings,
  isPracticeMode = false,
  userName = 'Aspirant',
  userEmail = '',
  isLoggedIn,
  onLogout,
}: DesktopHeaderProps) {
  const [isAppDropdownOpen, setIsAppDropdownOpen] = useState(false);
  const [isProfileDropdownOpen, setIsProfileDropdownOpen] = useState(false);
  const supportedLanguages = getSupportedLanguagesForApp(activeApp);

  const {
    percentage: mcqFontPct,
    isModified: isMcqFontModified,
    isMin: isMcqFontMin,
    isMax: isMcqFontMax,
    increase: increaseMcqFont,
    decrease: decreaseMcqFont,
    reset: resetMcqFont,
  } = useMcqFontSize();

  const viewTitles: Record<string, string> = {
    'home': 'Dashboard & Syllabus Subjects',
    'syllabus': 'Syllabus Hierarchy & Units',
    'mock-tests': 'Official Mock Test Arena',
    'current-affairs': 'Current Affairs Studio & Magazine',
    'performance': 'Analytics & Performance Heatmap',
    'bookmarks': 'Saved Bookmarks & Quiz',
    'leaderboard': 'State & All-India Leaderboard',
  };

  return (
    <header className="h-16 px-6 bg-gradient-to-r from-[#F5F3FF] via-[#EEF4FF] to-[#F1FAF6] border-b border-indigo-200/80 sticky top-0 z-20 flex items-center justify-between gap-4 select-none shadow-xs">
      {/* Left Area: View Breadcrumb & Active Examination Switcher */}
      <div className="flex items-center gap-3 min-w-0">
        <div className="relative">
          <button
            type="button"
            onClick={() => setIsAppDropdownOpen(!isAppDropdownOpen)}
            className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white hover:bg-indigo-50 border border-indigo-200/80 shadow-2xs text-slate-800 text-xs font-bold transition-all cursor-pointer"
            title="Switch Target Examination App"
          >
            <div 
              className="w-5 h-5 rounded-md flex items-center justify-center font-black text-[10px] text-white"
              style={{ backgroundColor: activeApp.accentColor || '#6366F1' }}
            >
              {activeApp.name.substring(0, 2).toUpperCase()}
            </div>
            <span className="truncate max-w-[160px]">{activeApp.name}</span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
          </button>

          {/* Exam Switcher Dropdown */}
          {isAppDropdownOpen && (
            <>
              <div 
                className="fixed inset-0 z-30" 
                onClick={() => setIsAppDropdownOpen(false)} 
              />
              <div className="absolute left-0 top-full mt-2 w-72 max-h-80 overflow-y-auto bg-white rounded-2xl border border-indigo-200/90 shadow-xl p-2 z-40 space-y-1">
                <div className="px-2.5 py-1 text-[10px] font-black uppercase text-slate-400">
                  Select Examination App ({apps.length})
                </div>
                {apps.slice(0, 30).map((app) => (
                  <button
                    key={app.id}
                    type="button"
                    onClick={() => {
                      onSelectApp(app.id);
                      setIsAppDropdownOpen(false);
                    }}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-left transition-colors cursor-pointer ${
                      app.id === activeApp.id
                        ? 'bg-indigo-600 text-white'
                        : 'text-slate-800 hover:bg-indigo-50'
                    }`}
                  >
                    <div 
                      className={`w-5 h-5 rounded-md flex items-center justify-center font-black text-[10px] ${
                        app.id === activeApp.id ? 'bg-white/20 text-white' : 'text-white'
                      }`}
                      style={{ backgroundColor: app.id === activeApp.id ? undefined : app.accentColor || '#6366F1' }}
                    >
                      {app.name.substring(0, 2).toUpperCase()}
                    </div>
                    <span className="truncate">{app.name}</span>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>

        <span className="text-slate-300 font-light text-sm" aria-hidden="true">/</span>

        <h2 className="text-xs sm:text-sm font-black text-slate-800 truncate">
          {isPracticeMode ? 'Active MCQ Practice Arena' : (viewTitles[currentView] || 'Learning Portal')}
        </h2>
      </div>

      {/* Center Streak & Study Goal Metric */}
      <div className="hidden xl:flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/80 border border-amber-300/80 shadow-2xs">
        <Flame className="w-4 h-4 text-amber-500 fill-amber-500 animate-bounce" />
        <span className="text-xs font-black text-amber-950">Daily Study Streak: 7 Days</span>
        <span className="text-slate-300 font-light">·</span>
        <span className="text-[11px] text-amber-800 font-semibold">125 MCQs Completed</span>
      </div>

      {/* Right Area: Controls, Language, Mode, Profile */}
      <div className="flex items-center gap-2.5 shrink-0">
        {/* Practice Mode Zoom Controls */}
        {isPracticeMode && (
          <div className="flex items-center gap-1 px-2 py-1 rounded-xl bg-white border border-indigo-200/80 shadow-2xs">
            <button
              type="button"
              onClick={decreaseMcqFont}
              disabled={isMcqFontMin}
              className="p-1 rounded-lg hover:bg-indigo-50 text-slate-700 disabled:opacity-35 cursor-pointer"
              title="Zoom Out Question Text"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="text-xs font-mono font-black text-indigo-700 px-1">{mcqFontPct}</span>
            <button
              type="button"
              onClick={increaseMcqFont}
              disabled={isMcqFontMax}
              className="p-1 rounded-lg hover:bg-indigo-50 text-slate-700 disabled:opacity-35 cursor-pointer"
              title="Zoom In Question Text"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            {isMcqFontModified && (
              <button
                type="button"
                onClick={resetMcqFont}
                className="p-1 rounded-lg bg-indigo-100 hover:bg-indigo-200 text-indigo-800 cursor-pointer"
                title="Reset Font Size"
              >
                <RotateCcw className="w-3 h-3" />
              </button>
            )}
          </div>
        )}

        {/* Practice Appearance Quick Button */}
        {isPracticeMode && (
          <button
            type="button"
            onClick={onOpenPracticeAppearance}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white hover:bg-purple-50 border border-purple-200 text-purple-900 text-xs font-bold shadow-2xs transition-all cursor-pointer"
            title="MCQ Appearance & Themes"
          >
            <Palette className="w-3.5 h-3.5 text-purple-600" />
            <span className="hidden sm:inline">Theme</span>
          </button>
        )}

        {/* Language Switcher (Full Native Names) */}
        {supportedLanguages.length > 1 && (
          <div className="flex items-center p-0.5 rounded-xl bg-white border border-indigo-200/80 shadow-2xs">
            {supportedLanguages.map((lang) => {
              const isActive = (selectedLanguage || 'en').toLowerCase() === lang.code.toLowerCase();
              return (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => onLanguageChange(lang.code)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-black transition-all cursor-pointer ${
                    isActive
                      ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-indigo-50'
                  }`}
                  title={`Switch language to ${lang.name}`}
                >
                  {lang.nativeName}
                </button>
              );
            })}
          </div>
        )}

        {/* Experience Switcher Button */}
        <button
          type="button"
          onClick={onSwitchExperience}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-purple-100 via-indigo-100 to-teal-100 hover:from-purple-200 hover:to-teal-200 border border-indigo-300/80 text-indigo-950 text-xs font-black shadow-2xs transition-all cursor-pointer"
          title="Switch between Desktop & Mobile/Tablet experiences"
        >
          <Monitor className="w-3.5 h-3.5 text-purple-700" />
          <span>Desktop</span>
          <span className="text-[10px] text-slate-500 font-normal">| Switch</span>
        </button>

        {/* Database Refresh */}
        <button
          type="button"
          onClick={onRefresh}
          disabled={isSaving}
          className="p-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 shadow-2xs transition-all cursor-pointer"
          title="Refresh application data from database"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isSaving ? 'animate-spin' : ''}`} />
        </button>

        {/* User Profile Pill */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setIsProfileDropdownOpen(!isProfileDropdownOpen)}
            className="flex items-center gap-2 p-1 pl-2.5 rounded-xl bg-white hover:bg-indigo-50 border border-indigo-200/80 shadow-2xs text-slate-800 text-xs font-bold transition-all cursor-pointer"
          >
            <div className="text-left hidden md:block">
              <div className="text-[11px] font-black text-slate-900 leading-none truncate max-w-[100px]">
                {userName || 'Student'}
              </div>
              <div className="text-[9px] text-slate-500 leading-none mt-0.5">
                {isLoggedIn ? 'Online' : 'Guest'}
              </div>
            </div>
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-indigo-600 to-purple-600 text-white flex items-center justify-center font-black text-xs shadow-xs">
              {(userName || 'A').substring(0, 1).toUpperCase()}
            </div>
          </button>

          {isProfileDropdownOpen && (
            <>
              <div className="fixed inset-0 z-30" onClick={() => setIsProfileDropdownOpen(false)} />
              <div className="absolute right-0 top-full mt-2 w-56 bg-white rounded-2xl border border-indigo-200/90 shadow-xl p-2 z-40 space-y-1">
                <div className="p-2.5 border-b border-slate-100">
                  <div className="font-black text-slate-900 text-xs truncate">{userName}</div>
                  <div className="text-[10px] text-slate-500 truncate">{userEmail || 'Guest Mode'}</div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onSelectView('profile');
                    setIsProfileDropdownOpen(false);
                  }}
                  className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 hover:bg-indigo-50 transition-colors"
                >
                  View Profile & Statistics
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onOpenSettings();
                    setIsProfileDropdownOpen(false);
                  }}
                  className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 hover:bg-indigo-50 transition-colors"
                >
                  Settings & Preferences
                </button>

                {isLoggedIn && (
                  <button
                    type="button"
                    onClick={() => {
                      onLogout();
                      setIsProfileDropdownOpen(false);
                    }}
                    className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold text-rose-700 hover:bg-rose-50 transition-colors border-t border-slate-100 mt-1"
                  >
                    Sign Out
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
