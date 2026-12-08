import React, { useState, useMemo, useEffect } from 'react';
import {
  Search,
  RefreshCw,
  Monitor,
  ChevronDown,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Palette,
  Star,
  Clock,
  Crown,
  LayoutGrid,
  CheckCircle2,
  X,
  Lock,
} from 'lucide-react';
import { AppConfig } from '../../types';
import { getSupportedLanguagesForApp } from '../../lib/examLanguages';
import { useMcqFontSize } from '../../lib/mcqFontStore';
import {
  getAllActiveSubscribedAppIds,
  getFavoriteAppIds,
  getRecentAppIds,
  toggleFavoriteAppId,
  normalizeSubscriptionAppId,
  SUBSCRIPTION_ENTITLEMENTS_UPDATED_EVENT,
} from '../../lib/subscriptionAccess';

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
  userUid?: string;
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
  userUid = '',
  isLoggedIn,
  onLogout,
}: DesktopHeaderProps) {
  const [isAppDropdownOpen, setIsAppDropdownOpen] = useState(false);
  const [isProfileDropdownOpen, setIsProfileDropdownOpen] = useState(false);
  const [switcherQuery, setSwitcherQuery] = useState('');
  const [switcherTab, setSwitcherTab] = useState<'all' | 'recent' | 'favorites' | 'subscribed'>('all');
  const [switcherCategory, setSwitcherCategory] = useState<string>('All');
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => getFavoriteAppIds());
  const [recentIds, setRecentIds] = useState<string[]>(() => getRecentAppIds());
  const [entitlementVersion, setEntitlementVersion] = useState(0);

  useEffect(() => {
    const sync = () => {
      setFavoriteIds(getFavoriteAppIds());
      setRecentIds(getRecentAppIds());
      setEntitlementVersion((v) => v + 1);
    };
    window.addEventListener(SUBSCRIPTION_ENTITLEMENTS_UPDATED_EVENT, sync);
    return () => window.removeEventListener(SUBSCRIPTION_ENTITLEMENTS_UPDATED_EVENT, sync);
  }, []);

  useEffect(() => {
    if (isAppDropdownOpen) {
      setFavoriteIds(getFavoriteAppIds());
      setRecentIds(getRecentAppIds());
      setEntitlementVersion((v) => v + 1);
    }
  }, [isAppDropdownOpen]);

  const subscribedSet = useMemo(() => {
    void entitlementVersion;
    return new Set(getAllActiveSubscribedAppIds(userUid, userEmail));
  }, [entitlementVersion, userUid, userEmail]);

  const activeNormId = normalizeSubscriptionAppId(activeApp?.id);
  const isActiveSubscribed = subscribedSet.has(activeNormId);
  const supportedLanguages = getSupportedLanguagesForApp(activeApp);

  const switcherCategories = useMemo(() => {
    const set = new Set<string>(['All']);
    apps.forEach((a) => {
      if (a.examCategory) set.add(a.examCategory);
    });
    return Array.from(set);
  }, [apps]);

  const filteredSwitcherApps = useMemo(() => {
    const q = switcherQuery.trim().toLowerCase();
    const favSet = new Set(favoriteIds);
    const recOrder = new Map(recentIds.map((id, i) => [id, i]));

    const list = apps.filter((app) => {
      if (app.isActive === false) return false;
      const normId = normalizeSubscriptionAppId(app.id);
      if (switcherTab === 'recent' && !recOrder.has(normId)) return false;
      if (switcherTab === 'favorites' && !favSet.has(normId)) return false;
      if (switcherTab === 'subscribed' && !subscribedSet.has(normId)) return false;
      if (switcherCategory !== 'All' && (app.examCategory || 'State PSC') !== switcherCategory) {
        return false;
      }
      if (!q) return true;
      const langs = getSupportedLanguagesForApp(app)
        .map((l) => `${l.name} ${l.nativeName}`)
        .join(' ');
      return `${app.name} ${app.id} ${app.examCategory || ''} ${app.jurisdiction || ''} ${langs}`
        .toLowerCase()
        .includes(q);
    });

    if (switcherTab === 'recent') {
      list.sort(
        (a, b) =>
          (recOrder.get(normalizeSubscriptionAppId(a.id)) ?? 999) -
          (recOrder.get(normalizeSubscriptionAppId(b.id)) ?? 999)
      );
    }

    return list;
  }, [apps, switcherQuery, switcherTab, switcherCategory, favoriteIds, recentIds, subscribedSet]);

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
    'apps-hub': `All ${apps.length} Examination Applications`,
    'home': 'Dashboard & Syllabus Subjects',
    'syllabus': 'Subjects, Units & Topics',
    'mock-tests': 'My Custom Mock Tests & History',
    'current-affairs': 'Current Affairs Studio & Magazine',
    'performance': 'Analytics & Performance Heatmap',
    'bookmarks': 'Saved Bookmarks & Quiz',
    'leaderboard': 'State & All-India Leaderboard',
    'profile': 'My Profile & Billing History',
  };

  return (
    <header className="h-16 px-6 bg-gradient-to-r from-[#F5F3FF] via-[#EEF4FF] to-[#F1FAF6] border-b border-indigo-200/80 sticky top-0 z-20 flex items-center justify-between gap-4 select-none shadow-xs">
      {/* Left Area: Searchable Desktop Application Switcher & Breadcrumb */}
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="relative">
          <button
            type="button"
            onClick={() => setIsAppDropdownOpen(!isAppDropdownOpen)}
            className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white hover:bg-indigo-50 border border-indigo-200/90 shadow-2xs text-slate-800 text-xs font-bold transition-all cursor-pointer"
            title="Switch Target Examination App (All 271 Apps)"
          >
            <div
              className="w-5 h-5 rounded-md flex items-center justify-center font-black text-[10px] text-white shrink-0"
              style={{ backgroundColor: activeApp.accentColor || '#6366F1' }}
            >
              {activeApp.name.substring(0, 2).toUpperCase()}
            </div>
            <span className="truncate max-w-[170px] font-black">{activeApp.name}</span>
            {isActiveSubscribed ? (
              <span className="px-1.5 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[9px] font-black uppercase shrink-0">
                Active
              </span>
            ) : (
              <span className="px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-900 text-[9px] font-black uppercase shrink-0">
                Free
              </span>
            )}
            <ChevronDown className="w-3.5 h-3.5 text-slate-500 shrink-0" />
          </button>

          {/* Searchable 271-App Switcher Popover */}
          {isAppDropdownOpen && (
            <>
              <div
                className="fixed inset-0 z-30"
                onClick={() => setIsAppDropdownOpen(false)}
              />
              <div className="absolute left-0 top-full mt-2 w-[390px] sm:w-[440px] max-h-[540px] flex flex-col bg-gradient-to-b from-[#FAF8FF] via-white to-[#F4F9FF] rounded-2xl border-2 border-indigo-200/95 shadow-2xl z-40 overflow-hidden">
                {/* Popover Header + Search */}
                <div className="p-3 border-b border-indigo-100 bg-gradient-to-r from-[#EEF2FF] via-[#F5F3FF] to-[#ECFEFF] space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-black uppercase tracking-wider text-indigo-950">
                      Desktop Application Switcher ({apps.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setIsAppDropdownOpen(false);
                        onSelectView('apps-hub');
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-gradient-to-r from-indigo-600 to-purple-600 hover:brightness-105 text-white text-[10.5px] font-black shadow-xs cursor-pointer"
                    >
                      <LayoutGrid className="w-3 h-3" />
                      <span>All {apps.length} Marketplace</span>
                    </button>
                  </div>

                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-indigo-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={switcherQuery}
                      onChange={(e) => setSwitcherQuery(e.target.value)}
                      placeholder="Search exam, state, UPSC, SSC, Banking, language..."
                      autoFocus
                      className="w-full pl-8 pr-8 py-2 rounded-xl bg-white border border-indigo-200 text-xs font-bold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500"
                    />
                    {switcherQuery && (
                      <button
                        type="button"
                        onClick={() => setSwitcherQuery('')}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {/* Quick Scope Tabs */}
                  <div className="grid grid-cols-4 gap-1 bg-white/80 p-1 rounded-xl border border-indigo-200/70">
                    {[
                      { id: 'all' as const, label: 'All', count: apps.length },
                      { id: 'recent' as const, label: 'Recent', count: recentIds.length },
                      { id: 'favorites' as const, label: 'Saved', count: favoriteIds.length },
                      { id: 'subscribed' as const, label: 'Passes', count: subscribedSet.size },
                    ].map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setSwitcherTab(t.id)}
                        className={`py-1 px-1.5 rounded-lg text-[10.5px] font-black transition-all cursor-pointer flex items-center justify-center gap-1 ${
                          switcherTab === t.id
                            ? 'bg-indigo-600 text-white shadow-2xs'
                            : 'text-slate-600 hover:bg-indigo-50'
                        }`}
                      >
                        <span>{t.label}</span>
                        <span className={`text-[9px] tabular-nums ${switcherTab === t.id ? 'text-indigo-100' : 'text-slate-400'}`}>
                          {t.count}
                        </span>
                      </button>
                    ))}
                  </div>

                  {/* Category Chips */}
                  <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
                    {switcherCategories.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setSwitcherCategory(cat)}
                        className={`shrink-0 px-2 py-0.5 rounded-md text-[10px] font-extrabold border transition-colors cursor-pointer ${
                          switcherCategory === cat
                            ? 'bg-amber-500 text-white border-amber-500'
                            : 'bg-white text-slate-600 border-slate-200 hover:border-indigo-300'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>

                {/* App List */}
                <div className="flex-1 overflow-y-auto p-2 space-y-1 max-h-[300px]">
                  {filteredSwitcherApps.length === 0 ? (
                    <div className="py-8 text-center text-xs font-semibold text-slate-500">
                      No matching examination apps found.
                    </div>
                  ) : (
                    filteredSwitcherApps.slice(0, 60).map((app) => {
                      const normId = normalizeSubscriptionAppId(app.id);
                      const isCurrent = normId === activeNormId;
                      const isSub = subscribedSet.has(normId);
                      const isFav = favoriteIds.includes(normId);
                      return (
                        <div
                          key={app.id}
                          onClick={() => {
                            onSelectApp(app.id);
                            setIsAppDropdownOpen(false);
                          }}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              onSelectApp(app.id);
                              setIsAppDropdownOpen(false);
                            }
                          }}
                          className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                            isCurrent
                              ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-sm'
                              : 'text-slate-800 hover:bg-indigo-50/90'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0 flex-1">
                            <div
                              className={`w-7 h-7 rounded-lg flex items-center justify-center font-black text-[10px] shrink-0 ${
                                isCurrent ? 'bg-white/20 text-white' : 'text-white'
                              }`}
                              style={{ backgroundColor: isCurrent ? undefined : app.accentColor || '#6366F1' }}
                            >
                              {app.name.substring(0, 2).toUpperCase()}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="truncate font-black leading-tight">{app.name}</div>
                              <div
                                className={`text-[10px] truncate leading-tight mt-0.5 ${
                                  isCurrent ? 'text-indigo-100' : 'text-slate-500'
                                }`}
                              >
                                {app.jurisdiction || 'India'} • {app.examCategory || 'Exam'}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {isSub ? (
                              <span
                                className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[9px] font-black ${
                                  isCurrent
                                    ? 'bg-emerald-400/25 text-emerald-100'
                                    : 'bg-emerald-100 text-emerald-800'
                                }`}
                              >
                                <Crown className="w-2.5 h-2.5" />
                                Pass
                              </span>
                            ) : (
                              <span
                                className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[9px] font-bold ${
                                  isCurrent ? 'bg-white/15 text-white/90' : 'bg-slate-100 text-slate-500'
                                }`}
                              >
                                <Lock className="w-2.5 h-2.5" />
                              </span>
                            )}

                            {isCurrent && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300" />}

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setFavoriteIds(toggleFavoriteAppId(app.id));
                              }}
                              className={`p-1 rounded-md transition-colors cursor-pointer ${
                                isFav
                                  ? 'text-amber-400'
                                  : isCurrent
                                    ? 'text-white/60 hover:text-amber-300'
                                    : 'text-slate-300 hover:text-amber-500'
                              }`}
                              title={isFav ? 'Remove Favorite' : 'Add Favorite'}
                            >
                              <Star className={`w-3.5 h-3.5 ${isFav ? 'fill-amber-400' : ''}`} />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                  {filteredSwitcherApps.length > 60 && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsAppDropdownOpen(false);
                        onSelectView('apps-hub');
                      }}
                      className="w-full py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-800 text-[11px] font-black cursor-pointer"
                    >
                      View all {filteredSwitcherApps.length} results in Marketplace →
                    </button>
                  )}
                </div>

                {/* Footer Notice */}
                <div className="px-3 py-2 border-t border-indigo-100 bg-slate-50/90 text-[10px] font-semibold text-slate-500 flex items-center justify-between">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3 text-indigo-500" />
                    Independent subscription per exam
                  </span>
                  <span className="font-mono font-bold text-indigo-700">{filteredSwitcherApps.length} shown</span>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Direct 271 Apps Marketplace Shortcut */}
        <button
          type="button"
          onClick={() => onSelectView('apps-hub')}
          className={`hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-black transition-all cursor-pointer shrink-0 ${
            currentView === 'apps-hub' && !isPracticeMode
              ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white border-transparent shadow-sm'
              : 'bg-white/90 hover:bg-indigo-50 border-indigo-200/80 text-indigo-900'
          }`}
          title="Explore all 271 Educational Applications"
        >
          <LayoutGrid className="w-3.5 h-3.5" />
          <span>{apps.length} Apps</span>
        </button>

        <span className="text-slate-300 font-light text-sm" aria-hidden="true">/</span>

        <h2 className="text-xs sm:text-sm font-black text-slate-800 truncate">
          {isPracticeMode ? 'Active MCQ Practice Arena' : (viewTitles[currentView] || 'Learning Portal')}
        </h2>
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
        <button
          type="button"
          onClick={onOpenPracticeAppearance}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white hover:bg-purple-50 border border-purple-200 text-purple-900 text-xs font-bold shadow-2xs transition-all cursor-pointer"
          title="Practice Appearance & MCQ Themes"
        >
          <Palette className="w-3.5 h-3.5 text-purple-600" />
          <span className="hidden sm:inline">Appearance</span>
        </button>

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
