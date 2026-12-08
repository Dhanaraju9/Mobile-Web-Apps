import React, { useState, useRef, useEffect, memo } from 'react';
import { createPortal } from 'react-dom';
import { AppConfig } from '../types';
import { 
  getSavedFontSettings, 
  FontSettings 
} from '../lib/fontSettings';
import { 
  GraduationCap, RefreshCw, ShieldCheck, Menu, X, Home, User, 
  CreditCard, BarChart2, Newspaper, Info, Trophy, Lock, HelpCircle, 
  MessageSquare, Shield, FileText, Type, Sliders, Mail, AlertTriangle, 
  Sun, Moon, BookmarkCheck, LogOut, Sparkles, ChevronRight, Compass, Crown, Copy, Check,
  Palette, ZoomIn, ZoomOut, RotateCcw, Languages, Monitor
} from 'lucide-react';

import { LanguageCode, getTranslation } from '../lib/i18n';
import { getSupportedLanguagesForApp } from '../lib/examLanguages';
import AppNetworkSelectorModal from './AppNetworkSelectorModal';
import AboutAppScreen from './AboutAppScreen';
import { getStoredSupportConfig, SupportConfig } from './SupportCenterModal';
import { useMcqFontSize } from '../lib/mcqFontStore';

interface HeaderProps {
  apps: AppConfig[];
  activeApp: AppConfig;
  setActiveAppId: (id: string) => void;
  onRefresh: () => void;
  isSaving: boolean;
  onOpenAdmin: () => void;
  isAdminLoggedIn?: boolean;
  onOpenLegal?: (type: 'privacy' | 'terms') => void;
  onOpenSubscriptions?: () => void;
  onOpenSettings?: () => void;
  onOpenPracticeAppearance?: () => void;
  onLogout?: () => void;
  currentView: 'home' | 'profile' | 'performance' | 'leaderboard' | 'syllabus' | 'current-affairs' | 'mock-tests' | 'bookmarks';
  onSelectView: (view: 'home' | 'profile' | 'performance' | 'leaderboard' | 'syllabus' | 'current-affairs' | 'mock-tests' | 'bookmarks') => void;
  selectedLanguage: LanguageCode;
  practiceLanguage?: string;
  onPracticeLanguageChange?: (langCode: string) => void;
  onOpenSupport?: () => void;
  onSwitchExperience?: () => void;
  showFullHeader?: boolean;
  isPracticeMode?: boolean;
}

function Header({
  apps,
  activeApp,
  setActiveAppId,
  onRefresh,
  isSaving,
  isAdminLoggedIn,
  onOpenAdmin,
  onOpenLegal,
  onOpenSubscriptions,
  onOpenSettings,
  onOpenPracticeAppearance,
  onLogout,
  currentView,
  onSelectView,
  selectedLanguage,
  practiceLanguage,
  onPracticeLanguageChange,
  onOpenSupport,
  onSwitchExperience,
  showFullHeader = true,
  isPracticeMode = false,
}: HeaderProps) {
  const supportedPracticeLanguages = getSupportedLanguagesForApp(activeApp);
  const activePracticeLang = (practiceLanguage || selectedLanguage || 'en').toLowerCase();
  const {
    percentage: mcqFontPct,
    isModified: isMcqFontModified,
    isMin: isMcqFontMin,
    isMax: isMcqFontMax,
    increase: increaseMcqFont,
    decrease: decreaseMcqFont,
    reset: resetMcqFont,
  } = useMcqFontSize();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isAboutModalOpen, setIsAboutModalOpen] = useState(false);
  const [isAppNetworkModalOpen, setIsAppNetworkModalOpen] = useState(false);
  const [activeModalSection, setActiveModalSection] = useState<string | null>(null);
  const [supportConfig, setSupportConfig] = useState<SupportConfig>(getStoredSupportConfig);
  const [issueFeedbackText, setIssueFeedbackText] = useState('');
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleSupportUpdate = () => setSupportConfig(getStoredSupportConfig());
    window.addEventListener('support_config_updated', handleSupportUpdate);
    return () => window.removeEventListener('support_config_updated', handleSupportUpdate);
  }, []);

  const t = getTranslation(selectedLanguage);

  // Font and Language Settings State
  const [fontSettings, setFontSettings] = useState<FontSettings>(getSavedFontSettings);

  useEffect(() => {
    const handleSettingsChange = (e: any) => {
      if (e?.detail) {
        setFontSettings(e.detail);
      } else {
        setFontSettings(getSavedFontSettings());
      }
    };

    window.addEventListener('aspirant_font_settings_changed' as any, handleSettingsChange);
    window.addEventListener('storage', handleSettingsChange);
    return () => {
      window.removeEventListener('aspirant_font_settings_changed' as any, handleSettingsChange);
      window.removeEventListener('storage', handleSettingsChange);
    };
  }, []);


  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) {
      return { text: selectedLanguage === 'en' ? "Good morning!" : "नमस्ते / ਸ਼ੁਭ ਸਵੇਰ", icon: "☀️" };
    } else if (hour < 17) {
      return { text: selectedLanguage === 'en' ? "Good afternoon!" : "नमस्ते / ਸ਼ੁਭ ਦੁਪਹਿਰ", icon: "🌤️" };
    } else {
      return { text: selectedLanguage === 'en' ? "Good evening!" : "नमस्ते / ਸ਼ੁਭ ਸ਼ਾਮ", icon: "🌙" };
    }
  };
  const greeting = getGreeting();

  // Close menu on Escape key and handle body scroll lock
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isMenuOpen) {
        setIsMenuOpen(false);
      }
    };

    if (isMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isMenuOpen]);

  const isCurrentAffairsScreen = !isPracticeMode && currentView === 'current-affairs';

  return (
    <>
      {showFullHeader ? (
        <header className="sticky top-0 z-50 w-full border-b border-indigo-200/75 bg-[#F3F6FF]/95 backdrop-blur-md shadow-xs">
          <div className="mx-auto flex max-w-[1720px] 2xl:max-w-[1920px] h-13 sm:h-16 items-center justify-between px-2.5 sm:px-6 lg:px-10 xl:px-12">
            
            {/* Left Side: 3 Lines Hamburger Menu & App Branding */}
            <div className="flex items-center gap-2 sm:gap-4 min-w-0">
              <div className="relative" ref={menuRef}>
                <button
                  type="button"
                  onClick={() => setIsMenuOpen(!isMenuOpen)}
                  className="h-9 w-9 sm:h-10 sm:w-10 rounded-xl bg-slate-100 hover:bg-slate-200 active:scale-95 text-slate-800 transition-all flex items-center justify-center shadow-2xs cursor-pointer touch-manipulation"
                  title="Toggle Menu"
                  aria-label="Toggle navigation menu"
                >
                  <Menu className="h-4.5 w-4.5" />
                </button>
              </div>

              <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                <div 
                  className="flex h-9 w-9 sm:h-11 sm:w-11 items-center justify-center rounded-xl text-white shadow-md transition-all duration-300 font-black text-xs sm:text-sm shrink-0"
                  style={{ backgroundColor: activeApp.accentColor }}
                >
                  {activeApp.id.includes('tspsc') ? 'TS' : activeApp.id.includes('andhra-pradesh') || activeApp.id === 'india-psc' ? 'AP' : activeApp.name.substring(0, 2).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <h1 
                      className="text-sm sm:text-lg font-black text-slate-900 tracking-tight flex items-center gap-1.5 truncate max-w-[140px] xs:max-w-[200px] sm:max-w-none"
                      title={activeApp.name}
                    >
                      <span className="truncate">{activeApp.name}</span>
                    </h1>
                    <span className="px-1.5 py-0.5 rounded text-[10px] font-black bg-amber-500/20 text-amber-700 border border-amber-500/30 shrink-0">
                      {activeApp.name.includes('TM') ? 'TM' : activeApp.name.includes('HM') ? 'HM' : activeApp.name.includes('UM') ? 'UM' : 'EM'}
                    </span>
                  </div>
                  <p className="text-[10px] sm:text-[11px] text-amber-600 font-bold flex items-center gap-1 truncate">
                    <span>{greeting.icon}</span> <span className="truncate">{greeting.text}</span>
                  </p>
                </div>
              </div>
            </div>

            {/* Desktop Navigation Links (Responsive Desktop Nav Bar) */}
            <nav className="hidden lg:flex items-center gap-1 xl:gap-2 mx-4">
              <button
                type="button"
                onClick={() => onSelectView('home')}
                className={`px-3 py-2 rounded-xl text-xs xl:text-sm font-black transition-all cursor-pointer flex items-center gap-1.5 ${
                  currentView === 'home'
                    ? 'bg-purple-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <Home className="w-4 h-4" />
                <span>{t.home || 'Home'}</span>
              </button>

              <button
                type="button"
                onClick={() => onSelectView('syllabus')}
                className={`px-3 py-2 rounded-xl text-xs xl:text-sm font-black transition-all cursor-pointer flex items-center gap-1.5 ${
                  currentView === 'syllabus'
                    ? 'bg-purple-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <Compass className="w-4 h-4" />
                <span>Syllabus & Practice</span>
              </button>

              <button
                type="button"
                onClick={() => onSelectView('mock-tests')}
                className={`px-3 py-2 rounded-xl text-xs xl:text-sm font-black transition-all cursor-pointer flex items-center gap-1.5 ${
                  currentView === 'mock-tests'
                    ? 'bg-purple-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <Trophy className="w-4 h-4" />
                <span>Mock Tests</span>
              </button>

              <button
                type="button"
                onClick={() => onSelectView('current-affairs')}
                className={`px-3 py-2 rounded-xl text-xs xl:text-sm font-black transition-all cursor-pointer flex items-center gap-1.5 ${
                  currentView === 'current-affairs'
                    ? 'bg-purple-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <Newspaper className="w-4 h-4" />
                <span>Current Affairs</span>
              </button>

              <button
                type="button"
                onClick={() => onSelectView('bookmarks')}
                className={`px-3 py-2 rounded-xl text-xs xl:text-sm font-black transition-all cursor-pointer flex items-center gap-1.5 ${
                  currentView === 'bookmarks'
                    ? 'bg-purple-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <BookmarkCheck className="w-4 h-4" />
                <span>Bookmarks</span>
              </button>

              <button
                type="button"
                onClick={() => onSelectView('profile')}
                className={`px-3 py-2 rounded-xl text-xs xl:text-sm font-black transition-all cursor-pointer flex items-center gap-1.5 ${
                  currentView === 'profile'
                    ? 'bg-purple-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <User className="w-4 h-4" />
                <span>{t.profile || 'Profile'}</span>
              </button>
            </nav>

            {/* Top Actions: Orange Security Button & Data Sync */}
            <div className="flex items-center gap-2 shrink-0">
              {/* Quick Admin Panel Trigger (if logged in) */}
              {isAdminLoggedIn && (
                <button
                  onClick={onOpenAdmin}
                  className="flex items-center gap-1.5 px-3 py-2 bg-indigo-700 hover:bg-indigo-800 text-white rounded-xl text-xs font-black shadow-sm transition-all cursor-pointer active:scale-95"
                >
                  <ShieldCheck className="h-4 w-4 text-amber-400" />
                  <span className="hidden sm:inline">ADMIN</span>
                </button>
              )}

              {/* Luxurious VIP / Premium Subscription Crown Button */}
              <button
                onClick={onOpenSubscriptions}
                className="relative group flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-2xl bg-gradient-to-tr from-amber-700 via-amber-500 to-yellow-300 hover:from-amber-600 hover:to-yellow-200 text-slate-950 shadow-md shadow-amber-500/30 border border-amber-200/80 transition-all duration-200 cursor-pointer active:scale-95 touch-manipulation overflow-hidden"
                title="VIP Pro Pass & Subscriptions"
                aria-label="VIP Pro Pass and Subscriptions"
              >
                {/* Shimmer / Glow Effect */}
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700" />
                <div className="relative flex items-center justify-center">
                  <Crown className="h-5 w-5 fill-slate-950 text-slate-950 drop-shadow-sm group-hover:scale-110 transition-transform" />
                  <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-yellow-200 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-yellow-300"></span>
                  </span>
                </div>
              </button>

              {/* Switch to Desktop Experience Button */}
              {onSwitchExperience && (
                <button
                  type="button"
                  onClick={onSwitchExperience}
                  className="hidden sm:flex items-center gap-1.5 h-10 px-3 rounded-xl bg-purple-100/90 hover:bg-purple-200 text-purple-950 border border-purple-300/80 text-xs font-bold transition-all cursor-pointer active:scale-95 shadow-2xs"
                  title="Switch to Desktop Experience"
                >
                  <Monitor className="h-4 w-4 text-purple-700" />
                  <span>Desktop</span>
                </button>
              )}

              {/* Refresh Button */}
              <button
                id="sync-db-btn"
                onClick={onRefresh}
                disabled={isSaving}
                className="flex h-10 w-10 sm:h-9 sm:w-9 items-center justify-center rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 border border-stone-200/80 transition-all duration-200 shadow-2xs cursor-pointer active:scale-95 touch-manipulation"
                title="Reload database state from server"
                aria-label="Sync data from server"
              >
                <RefreshCw className={`h-4 w-4 ${isSaving ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>
        </header>
      ) : isCurrentAffairsScreen ? (
        /* Common Main Side Navigation Trigger aligned seamlessly into Current Affairs top-left reserved slot */
        <div
          ref={menuRef}
          className="sticky top-0 z-40 h-0 overflow-visible pointer-events-none w-full px-3 sm:px-5"
        >
          <div className="max-w-3xl mx-auto pt-3">
            <button
              type="button"
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="pointer-events-auto h-10 w-10 sm:h-11 sm:w-11 rounded-full bg-[#FCF6E8]/95 hover:bg-[#F5E9CE] active:scale-95 border border-[#E9D9B9] shadow-[0_2px_8px_rgba(120,90,35,0.12)] backdrop-blur-sm flex items-center justify-center text-[#0A4137] transition-all cursor-pointer touch-manipulation"
              title="Toggle Menu"
              aria-label="Toggle navigation menu"
            >
              <Menu className="h-5 w-5" strokeWidth={2.2} />
            </button>
          </div>
        </div>
      ) : (
        /* Common Main Side Navigation Trigger Only (plus Practice Appearance, Font Zoom & Language Switcher on Practice Screen) */
        <div
          ref={menuRef}
          className={`sticky top-0 z-40 w-full pointer-events-none flex items-center justify-between gap-1.5 sm:gap-2 ${
            isPracticeMode
              ? 'px-2 sm:px-4 pt-2.5 pb-0.5'
              : 'px-3 sm:px-4 pt-3 pb-2.5'
          }`}
        >
          <div className="pointer-events-auto flex items-center gap-1 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className={`${
                isPracticeMode
                  ? 'h-8.5 w-8.5 sm:h-10 sm:w-10'
                  : 'h-10 w-10'
              } rounded-xl bg-slate-100/95 hover:bg-slate-200 active:scale-95 text-slate-800 border border-slate-200/80 shadow-sm backdrop-blur-md transition-all flex items-center justify-center cursor-pointer touch-manipulation shrink-0`}
              title="Toggle Menu"
              aria-label="Toggle navigation menu"
            >
              <Menu className={isPracticeMode ? 'h-4 w-4 sm:h-4.5 sm:w-4.5' : 'h-5 w-5'} />
            </button>

            {isPracticeMode && (
              /* Practice Appearance Settings Icon */
              <button
                type="button"
                onClick={onOpenPracticeAppearance || onOpenSettings}
                className="h-8.5 w-8.5 sm:h-10 sm:w-10 rounded-xl bg-gradient-to-br from-indigo-50 via-white to-purple-50 hover:from-indigo-100 hover:to-purple-100 active:scale-95 text-indigo-700 border border-indigo-200/90 shadow-sm backdrop-blur-md transition-all flex items-center justify-center cursor-pointer touch-manipulation shrink-0"
                title="Practice Appearance Settings (Colors & Themes)"
                aria-label="Practice Appearance Settings"
              >
                <Palette className="h-4 w-4 sm:h-4.5 sm:w-4.5 stroke-[2.2]" />
              </button>
            )}
          </div>

          {isPracticeMode && (
            <div className="pointer-events-auto flex items-center gap-1 sm:gap-2 ml-auto shrink-0">
              {/* Font Zoom Out / Zoom In for Questions, Options & Explanations */}
              <div
                className="inline-flex items-center gap-0.5 sm:gap-1 h-8.5 sm:h-10 px-1 sm:px-1.5 rounded-xl bg-[#F3F6FF]/95 border border-indigo-200/90 shadow-sm backdrop-blur-md select-none"
                aria-label="Question, Options & Explanation Font Size Controls"
              >
                <button
                  type="button"
                  onClick={decreaseMcqFont}
                  disabled={isMcqFontMin}
                  className="h-6.5 w-6.5 sm:h-8 sm:w-8 rounded-lg bg-slate-100 hover:bg-indigo-50 active:scale-95 disabled:opacity-35 disabled:cursor-not-allowed text-slate-800 hover:text-indigo-700 flex items-center justify-center transition-all cursor-pointer touch-manipulation"
                  title="Zoom Out Text (Questions, Options & Explanations)"
                  aria-label="Zoom out MCQ font size"
                >
                  <ZoomOut className="h-3.5 w-3.5 sm:h-4 sm:w-4 stroke-[2.3]" />
                </button>

                <span className="text-[10px] sm:text-xs font-black text-indigo-700 min-w-[28px] sm:min-w-[34px] text-center tabular-nums px-0.5">
                  {mcqFontPct}
                </span>

                <button
                  type="button"
                  onClick={increaseMcqFont}
                  disabled={isMcqFontMax}
                  className="h-6.5 w-6.5 sm:h-8 sm:w-8 rounded-lg bg-slate-100 hover:bg-indigo-50 active:scale-95 disabled:opacity-35 disabled:cursor-not-allowed text-slate-800 hover:text-indigo-700 flex items-center justify-center transition-all cursor-pointer touch-manipulation"
                  title="Zoom In Text (Questions, Options & Explanations)"
                  aria-label="Zoom in MCQ font size"
                >
                  <ZoomIn className="h-3.5 w-3.5 sm:h-4 sm:w-4 stroke-[2.3]" />
                </button>

                {isMcqFontModified && (
                  <button
                    type="button"
                    onClick={resetMcqFont}
                    className="h-6.5 w-6.5 sm:h-8 sm:w-8 rounded-lg bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white flex items-center justify-center transition-all cursor-pointer shadow-2xs touch-manipulation"
                    title="Reset Font Size to 100%"
                    aria-label="Reset MCQ font size"
                  >
                    <RotateCcw className="h-3 w-3 sm:h-3.5 sm:w-3.5 stroke-[2.5]" />
                  </button>
                )}
              </div>

              {/* Instant Language Switcher beside Zoom In / Zoom Out at Top-Right (Full Language Names) */}
              {supportedPracticeLanguages.length > 1 && onPracticeLanguageChange && (
                <div
                  className="inline-flex items-center gap-0.5 h-8.5 sm:h-10 p-0.5 sm:p-1 rounded-xl bg-[#F3F6FF]/95 border border-indigo-200/90 shadow-sm backdrop-blur-md select-none shrink-0"
                  role="group"
                  aria-label="Switch MCQ practice language"
                >
                  <Languages className="h-3.5 w-3.5 text-indigo-600 ml-1 mr-0.5 hidden sm:block shrink-0" />
                  {supportedPracticeLanguages.map((lang) => {
                    const isActive = activePracticeLang === lang.code;
                    return (
                      <button
                        key={lang.code}
                        type="button"
                        onClick={() => onPracticeLanguageChange(lang.code)}
                        className={`h-7 sm:h-8 px-2 sm:px-2.5 rounded-lg text-[11px] sm:text-xs font-black transition-all cursor-pointer touch-manipulation leading-none whitespace-nowrap flex items-center justify-center active:scale-95 ${
                          isActive
                            ? 'bg-indigo-600 text-white shadow-xs'
                            : 'text-slate-700 hover:bg-indigo-50 hover:text-indigo-700'
                        }`}
                        title={`Switch to ${lang.name} (${lang.nativeName})`}
                      >
                        {lang.nativeName}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Common Main Left Slide-in Navigation Drawer rendered via Portal across ALL screens */}
      {typeof document !== 'undefined' && createPortal(
        <div 
          className={`fixed inset-0 z-[9999] transition-all duration-200 ${
            isMenuOpen ? 'opacity-100 pointer-events-auto visible' : 'opacity-0 pointer-events-none invisible'
          }`}
          aria-hidden={!isMenuOpen}
        >
          {/* Dark Overlay Backdrop */}
          <div
            onClick={() => setIsMenuOpen(false)}
            className={`fixed inset-0 bg-slate-950/60 transition-opacity duration-200 ease-out ${
              isMenuOpen ? 'opacity-100' : 'opacity-0'
            }`}
          />

                  {/* Left Slide-in Drawer Container */}
                  <aside
                    className={`fixed top-0 left-0 bottom-0 z-[10000] w-[88vw] max-w-[320px] bg-gradient-to-b from-[#FFEAD6] via-[#F7E5FF] to-[#DCF3FF] border-r-2 border-orange-200/80 shadow-2xl flex flex-col h-full overflow-hidden text-slate-800 transform transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform ${
                      isMenuOpen ? 'translate-x-0' : '-translate-x-full'
                    }`}
                  >
                        {/* Drawer Header Banner */}
                        <div className="p-2.5 sm:p-3 border-b border-white/25 bg-gradient-to-r from-[#FF5E2B] via-[#E11D48] to-[#6D28D9] text-white flex items-center justify-between shrink-0 shadow-xs">
                          <div className="flex items-center gap-2 min-w-0">
                            <div 
                              className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl flex items-center justify-center font-black text-xs text-white shadow-md border border-white/30 shrink-0"
                              style={{ backgroundColor: activeApp.accentColor || '#EA580C' }}
                            >
                              {activeApp.name.substring(0, 2).toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <span className="text-[8px] sm:text-[9px] font-extrabold uppercase tracking-widest text-amber-100 block truncate">Exam Prep Portal</span>
                              <h2 className="text-xs sm:text-sm font-black text-white truncate leading-tight">{activeApp.name}</h2>
                            </div>
                          </div>

                          <button
                            onClick={() => setIsMenuOpen(false)}
                            className="p-1 sm:p-1.5 rounded-lg bg-white/15 hover:bg-white/25 active:scale-95 text-white transition-all cursor-pointer shrink-0"
                            aria-label="Close navigation drawer"
                          >
                            <X className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
                          </button>
                        </div>

                        {/* Navigation Items List - Category-Ordered Colourful Jewel Cards */}
                        <div className="flex-1 overflow-y-auto overscroll-contain py-2 px-2 sm:px-2.5 space-y-2.5 sm:space-y-3 custom-scrollbar">
                          {/* SECTION 1: STUDY & PRACTICE */}
                          <div>
                            <div className="px-1 pb-1 text-[10px] font-black uppercase tracking-wider text-rose-900/75 flex items-center justify-between">
                              <span className="flex items-center gap-1.5">
                                <Compass className="w-3 h-3 text-orange-600" />
                                Study &amp; Practice
                              </span>
                              <span className="text-[8px] bg-white/80 text-orange-900 px-1.5 py-0.5 rounded font-extrabold border border-orange-200/70">4 Hubs</span>
                            </div>

                            <div className="space-y-1 sm:space-y-1.5 mt-0.5">
                              {/* Home Card — Sunset Orange */}
                              <button
                                onClick={() => { setIsMenuOpen(false); onSelectView('home'); }}
                                className={`w-full py-1.5 sm:py-2 px-2 sm:px-2.5 rounded-lg sm:rounded-xl border text-left hover:translate-x-0.5 active:scale-[0.98] transition-all duration-100 cursor-pointer group flex items-center justify-between shadow-xs ${
                                  currentView === 'home'
                                    ? 'bg-gradient-to-r from-[#FF5E2B] to-[#F59E0B] text-white border-transparent shadow-md'
                                    : 'bg-gradient-to-r from-[#FFE5D0] to-[#FFF1DF] border-orange-200 text-orange-950 hover:brightness-97'
                                }`}
                              >
                                <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1">
                                  <div className={`w-6.5 h-6.5 sm:w-8 sm:h-8 rounded-md sm:rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                                    currentView === 'home' ? 'bg-white/25 text-white' : 'bg-gradient-to-br from-[#FF6B2B] to-[#F59E0B] text-white'
                                  }`}>
                                    <Home className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                                  </div>
                                  <div className="min-w-0 flex-1">
                                    <h3 className={`text-[11px] sm:text-xs font-black truncate leading-tight ${currentView === 'home' ? 'text-white' : 'text-orange-950'}`}>
                                      {t.home}
                                    </h3>
                                    <p className={`text-[9px] sm:text-[10px] font-medium truncate leading-tight ${currentView === 'home' ? 'text-white/85' : 'text-orange-800/80'}`}>Main dashboard &amp; practice arena</p>
                                  </div>
                                </div>
                                <ChevronRight className={`w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0 transition-transform ${currentView === 'home' ? 'text-white translate-x-0.5' : 'text-orange-600 group-hover:translate-x-0.5'}`} />
                              </button>

                              {/* Syllabus & Units Card — Mint Emerald */}
                              <button
                                onClick={() => { setIsMenuOpen(false); onSelectView('syllabus'); }}
                                className={`w-full py-1.5 sm:py-2 px-2 sm:px-2.5 rounded-lg sm:rounded-xl border text-left hover:translate-x-0.5 active:scale-[0.98] transition-all duration-100 cursor-pointer group flex items-center justify-between shadow-xs ${
                                  currentView === 'syllabus'
                                    ? 'bg-gradient-to-r from-[#059669] to-[#0891B2] text-white border-transparent shadow-md'
                                    : 'bg-gradient-to-r from-[#D5FAEA] to-[#DCF8F6] border-teal-200 text-teal-950 hover:brightness-97'
                                }`}
                              >
                                <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1">
                                  <div className={`w-6.5 h-6.5 sm:w-8 sm:h-8 rounded-md sm:rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                                    currentView === 'syllabus' ? 'bg-white/25 text-white' : 'bg-gradient-to-br from-[#059669] to-[#0891B2] text-white'
                                  }`}>
                                    <Compass className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                                  </div>
                                  <div className="min-w-0 flex-1">
                                    <h3 className={`text-[11px] sm:text-xs font-black truncate leading-tight ${currentView === 'syllabus' ? 'text-white' : 'text-teal-950'}`}>
                                      Syllabus &amp; Units
                                    </h3>
                                    <p className={`text-[9px] sm:text-[10px] font-medium truncate leading-tight ${currentView === 'syllabus' ? 'text-white/85' : 'text-teal-800/80'}`}>Subjects, units, topics &amp; sets</p>
                                  </div>
                                </div>
                                <ChevronRight className={`w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0 transition-transform ${currentView === 'syllabus' ? 'text-white translate-x-0.5' : 'text-teal-600 group-hover:translate-x-0.5'}`} />
                              </button>

                              {/* Current Affairs Card — Sky Blue */}
                              <button
                                onClick={() => { setIsMenuOpen(false); onSelectView('current-affairs'); }}
                                className={`w-full py-1.5 sm:py-2 px-2 sm:px-2.5 rounded-lg sm:rounded-xl border text-left hover:translate-x-0.5 active:scale-[0.98] transition-all duration-100 cursor-pointer group flex items-center justify-between shadow-xs ${
                                  currentView === 'current-affairs'
                                    ? 'bg-gradient-to-r from-[#0284C7] to-[#2563EB] text-white border-transparent shadow-md'
                                    : 'bg-gradient-to-r from-[#D9F1FF] to-[#E1EBFF] border-sky-200 text-sky-950 hover:brightness-97'
                                }`}
                              >
                                <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1">
                                  <div className={`w-6.5 h-6.5 sm:w-8 sm:h-8 rounded-md sm:rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                                    currentView === 'current-affairs' ? 'bg-white/25 text-white' : 'bg-gradient-to-br from-[#0284C7] to-[#2563EB] text-white'
                                  }`}>
                                    <Newspaper className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                                  </div>
                                  <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-1">
                                      <h3 className={`text-[11px] sm:text-xs font-black truncate leading-tight ${currentView === 'current-affairs' ? 'text-white' : 'text-sky-950'}`}>
                                        {t.currentAffairs}
                                      </h3>
                                      <span className={`text-[7px] sm:text-[8px] px-1 py-0.2 rounded font-black shrink-0 ${currentView === 'current-affairs' ? 'bg-white/25 text-white' : 'bg-sky-200 text-sky-900'}`}>DAILY</span>
                                    </div>
                                    <p className={`text-[9px] sm:text-[10px] font-medium truncate leading-tight ${currentView === 'current-affairs' ? 'text-white/85' : 'text-sky-800/80'}`}>Daily news, capsules &amp; exam updates</p>
                                  </div>
                                </div>
                                <ChevronRight className={`w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0 transition-transform ${currentView === 'current-affairs' ? 'text-white translate-x-0.5' : 'text-sky-600 group-hover:translate-x-0.5'}`} />
                              </button>

                              {/* My Saved Bookmarks Card — Golden Amber */}
                              <button
                                onClick={() => { setIsMenuOpen(false); onSelectView('bookmarks'); }}
                                className={`w-full py-1.5 sm:py-2 px-2 sm:px-2.5 rounded-lg sm:rounded-xl border text-left hover:translate-x-0.5 active:scale-[0.98] transition-all duration-100 cursor-pointer group flex items-center justify-between shadow-xs ${
                                  currentView === 'bookmarks'
                                    ? 'bg-gradient-to-r from-[#D97706] to-[#EA580C] text-white border-transparent shadow-md'
                                    : 'bg-gradient-to-r from-[#FEF0C7] to-[#FFE8CC] border-amber-200 text-amber-950 hover:brightness-97'
                                }`}
                              >
                                <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1">
                                  <div className={`w-6.5 h-6.5 sm:w-8 sm:h-8 rounded-md sm:rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                                    currentView === 'bookmarks' ? 'bg-white/25 text-white' : 'bg-gradient-to-br from-[#D97706] to-[#EA580C] text-white'
                                  }`}>
                                    <BookmarkCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                                  </div>
                                  <div className="min-w-0 flex-1">
                                    <h3 className={`text-[11px] sm:text-xs font-black truncate leading-tight ${currentView === 'bookmarks' ? 'text-white' : 'text-amber-950'}`}>
                                      My Saved Bookmarks
                                    </h3>
                                    <p className={`text-[9px] sm:text-[10px] font-medium truncate leading-tight ${currentView === 'bookmarks' ? 'text-white/85' : 'text-amber-800/80'}`}>Saved questions &amp; custom revision</p>
                                  </div>
                                </div>
                                <ChevronRight className={`w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0 transition-transform ${currentView === 'bookmarks' ? 'text-white translate-x-0.5' : 'text-amber-600 group-hover:translate-x-0.5'}`} />
                              </button>
                            </div>
                          </div>

                          {/* SECTION 2: EXAMS & ANALYTICS */}
                          <div className="pt-1.5 border-t border-rose-200/70">
                            <div className="px-1 pb-1 text-[10px] font-black uppercase tracking-wider text-indigo-900/75 flex items-center justify-between">
                              <span className="flex items-center gap-1.5">
                                <Trophy className="w-3 h-3 text-violet-600" />
                                Exams &amp; Analytics
                              </span>
                            </div>

                            <div className="space-y-1 sm:space-y-1.5 mt-0.5">
                              {/* Mock Test Center Card — Royal Violet */}
                              <button
                                onClick={() => { setIsMenuOpen(false); onSelectView('mock-tests'); }}
                                className={`w-full py-1.5 sm:py-2 px-2 sm:px-2.5 rounded-lg sm:rounded-xl border text-left hover:translate-x-0.5 active:scale-[0.98] transition-all duration-100 cursor-pointer group flex items-center justify-between shadow-xs ${
                                  currentView === 'mock-tests'
                                    ? 'bg-gradient-to-r from-[#7C3AED] to-[#4F46E5] text-white border-transparent shadow-md'
                                    : 'bg-gradient-to-r from-[#EDE3FF] to-[#E5E8FF] border-violet-200 text-violet-950 hover:brightness-97'
                                }`}
                              >
                                <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1">
                                  <div className={`w-6.5 h-6.5 sm:w-8 sm:h-8 rounded-md sm:rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                                    currentView === 'mock-tests' ? 'bg-white/25 text-white' : 'bg-gradient-to-br from-[#7C3AED] to-[#4F46E5] text-white'
                                  }`}>
                                    <Trophy className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                                  </div>
                                  <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-1">
                                      <h3 className={`text-[11px] sm:text-xs font-black truncate leading-tight ${currentView === 'mock-tests' ? 'text-white' : 'text-violet-950'}`}>
                                        Mock Test Center
                                      </h3>
                                      <span className={`text-[7px] sm:text-[8px] px-1 py-0.2 rounded font-black shrink-0 ${currentView === 'mock-tests' ? 'bg-white/25 text-white' : 'bg-violet-200 text-violet-900'}`}>HOT</span>
                                    </div>
                                    <p className={`text-[9px] sm:text-[10px] font-medium truncate leading-tight ${currentView === 'mock-tests' ? 'text-white/85' : 'text-violet-800/80'}`}>Timed full-length exam simulator</p>
                                  </div>
                                </div>
                                <ChevronRight className={`w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0 transition-transform ${currentView === 'mock-tests' ? 'text-white translate-x-0.5' : 'text-violet-600 group-hover:translate-x-0.5'}`} />
                              </button>

                              {/* Performance Analytics Card — Magenta Rose */}
                              <button
                                onClick={() => { setIsMenuOpen(false); onSelectView('performance'); }}
                                className={`w-full py-1.5 sm:py-2 px-2 sm:px-2.5 rounded-lg sm:rounded-xl border text-left hover:translate-x-0.5 active:scale-[0.98] transition-all duration-100 cursor-pointer group flex items-center justify-between shadow-xs ${
                                  currentView === 'performance'
                                    ? 'bg-gradient-to-r from-[#DB2777] to-[#E11D48] text-white border-transparent shadow-md'
                                    : 'bg-gradient-to-r from-[#FCE1F0] to-[#FFE4EA] border-pink-200 text-rose-950 hover:brightness-97'
                                }`}
                              >
                                <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1">
                                  <div className={`w-6.5 h-6.5 sm:w-8 sm:h-8 rounded-md sm:rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                                    currentView === 'performance' ? 'bg-white/25 text-white' : 'bg-gradient-to-br from-[#DB2777] to-[#E11D48] text-white'
                                  }`}>
                                    <BarChart2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                                  </div>
                                  <div className="min-w-0 flex-1">
                                    <h3 className={`text-[11px] sm:text-xs font-black truncate leading-tight ${currentView === 'performance' ? 'text-white' : 'text-rose-950'}`}>
                                      {t.performance}
                                    </h3>
                                    <p className={`text-[9px] sm:text-[10px] font-medium truncate leading-tight ${currentView === 'performance' ? 'text-white/85' : 'text-rose-800/80'}`}>Accuracy breakdown &amp; test statistics</p>
                                  </div>
                                </div>
                                <ChevronRight className={`w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0 transition-transform ${currentView === 'performance' ? 'text-white translate-x-0.5' : 'text-rose-600 group-hover:translate-x-0.5'}`} />
                              </button>

                              {/* Leaderboard Card — Cobalt Indigo */}
                              <button
                                onClick={() => { setIsMenuOpen(false); onSelectView('leaderboard'); }}
                                className={`w-full py-1.5 sm:py-2 px-2 sm:px-2.5 rounded-lg sm:rounded-xl border text-left hover:translate-x-0.5 active:scale-[0.98] transition-all duration-100 cursor-pointer group flex items-center justify-between shadow-xs ${
                                  currentView === 'leaderboard'
                                    ? 'bg-gradient-to-r from-[#4338CA] to-[#0891B2] text-white border-transparent shadow-md'
                                    : 'bg-gradient-to-r from-[#E0E6FF] to-[#D9F4FA] border-indigo-200 text-indigo-950 hover:brightness-97'
                                }`}
                              >
                                <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1">
                                  <div className={`w-6.5 h-6.5 sm:w-8 sm:h-8 rounded-md sm:rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                                    currentView === 'leaderboard' ? 'bg-white/25 text-white' : 'bg-gradient-to-br from-[#4338CA] to-[#0891B2] text-white'
                                  }`}>
                                    <Trophy className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                                  </div>
                                  <div className="min-w-0 flex-1">
                                    <h3 className={`text-[11px] sm:text-xs font-black truncate leading-tight ${currentView === 'leaderboard' ? 'text-white' : 'text-indigo-950'}`}>
                                      {t.leaderboard}
                                    </h3>
                                    <p className={`text-[9px] sm:text-[10px] font-medium truncate leading-tight ${currentView === 'leaderboard' ? 'text-white/85' : 'text-indigo-800/80'}`}>Aspirant rank comparison</p>
                                  </div>
                                </div>
                                <ChevronRight className={`w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0 transition-transform ${currentView === 'leaderboard' ? 'text-white translate-x-0.5' : 'text-indigo-600 group-hover:translate-x-0.5'}`} />
                              </button>
                            </div>
                          </div>

                          {/* SECTION 3: ACCOUNT & PLANS */}
                          <div className="pt-1.5 border-t border-rose-200/70">
                            <div className="px-1 pb-1 text-[10px] font-black uppercase tracking-wider text-amber-900/80 flex items-center justify-between">
                              <span className="flex items-center gap-1.5">
                                <Sparkles className="w-3 h-3 text-amber-600" />
                                Account &amp; Plans
                              </span>
                            </div>

                            <div className="space-y-1 sm:space-y-1.5 mt-0.5">
                              {/* Profile Card — Ocean Blue */}
                              <button
                                onClick={() => { setIsMenuOpen(false); onSelectView('profile'); }}
                                className={`w-full py-1.5 sm:py-2 px-2 sm:px-2.5 rounded-lg sm:rounded-xl border text-left hover:translate-x-0.5 active:scale-[0.98] transition-all duration-100 cursor-pointer group flex items-center justify-between shadow-xs ${
                                  currentView === 'profile'
                                    ? 'bg-gradient-to-r from-[#0284C7] to-[#2563EB] text-white border-transparent shadow-md'
                                    : 'bg-gradient-to-r from-[#DCF0FF] to-[#E2EAFF] border-sky-200 text-sky-950 hover:brightness-97'
                                }`}
                              >
                                <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1">
                                  <div className={`w-6.5 h-6.5 sm:w-8 sm:h-8 rounded-md sm:rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                                    currentView === 'profile' ? 'bg-white/25 text-white' : 'bg-gradient-to-br from-[#0284C7] to-[#2563EB] text-white'
                                  }`}>
                                    <User className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                                  </div>
                                  <div className="min-w-0 flex-1">
                                    <h3 className={`text-[11px] sm:text-xs font-black truncate leading-tight ${currentView === 'profile' ? 'text-white' : 'text-sky-950'}`}>
                                      {t.profile}
                                    </h3>
                                    <p className={`text-[9px] sm:text-[10px] font-medium truncate leading-tight ${currentView === 'profile' ? 'text-white/85' : 'text-sky-800/80'}`}>Account, exam &amp; goal setup</p>
                                  </div>
                                </div>
                                <ChevronRight className={`w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0 transition-transform ${currentView === 'profile' ? 'text-white translate-x-0.5' : 'text-sky-600 group-hover:translate-x-0.5'}`} />
                              </button>

                              {/* Subscriptions Card — Gold Tangerine */}
                              <button
                                onClick={() => { setIsMenuOpen(false); onOpenSubscriptions?.(); }}
                                className="w-full py-1.5 sm:py-2 px-2 sm:px-2.5 rounded-lg sm:rounded-xl border border-amber-300 bg-gradient-to-r from-[#FEF0B8] to-[#FFD699] hover:brightness-97 text-left hover:translate-x-0.5 active:scale-[0.98] transition-all duration-100 cursor-pointer group flex items-center justify-between shadow-xs"
                              >
                                <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1">
                                  <div className="w-6.5 h-6.5 sm:w-8 sm:h-8 rounded-md sm:rounded-lg bg-gradient-to-br from-[#D97706] to-[#B45309] text-white flex items-center justify-center shrink-0">
                                    <CreditCard className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                                  </div>
                                  <div className="min-w-0 flex-1">
                                    <h3 className="text-[11px] sm:text-xs font-black text-amber-950 truncate leading-tight">
                                      {t.subscriptions}
                                    </h3>
                                    <p className="text-[9px] sm:text-[10px] font-medium text-amber-800 truncate leading-tight">Unlock premium test passes</p>
                                  </div>
                                </div>
                                <ChevronRight className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0 text-amber-700 group-hover:translate-x-0.5 transition-transform" />
                              </button>

                              {/* Admin Dashboard Card — Violet Plum */}
                              <button
                                onClick={() => { setIsMenuOpen(false); onOpenAdmin(); }}
                                className={`w-full py-1.5 sm:py-2 px-2 sm:px-2.5 rounded-lg sm:rounded-xl border text-left hover:translate-x-0.5 active:scale-[0.98] transition-all duration-100 cursor-pointer group flex items-center justify-between shadow-xs ${
                                  isAdminLoggedIn
                                    ? 'bg-gradient-to-r from-[#7C3AED] to-[#4338CA] text-white border-transparent shadow-md'
                                    : 'bg-gradient-to-r from-[#EDE9FE] to-[#F3E8FF] border-violet-200 text-violet-950 hover:brightness-97'
                                }`}
                              >
                                <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1">
                                  <div className={`w-6.5 h-6.5 sm:w-8 sm:h-8 rounded-md sm:rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                                    isAdminLoggedIn ? 'bg-white/25 text-white' : 'bg-gradient-to-br from-[#7C3AED] to-[#4338CA] text-white'
                                  }`}>
                                    <ShieldCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                                  </div>
                                  <div className="min-w-0 flex-1">
                                    <h3 className={`text-[11px] sm:text-xs font-black truncate leading-tight ${isAdminLoggedIn ? 'text-white' : 'text-violet-950'}`}>
                                      {t.adminDashboard}
                                    </h3>
                                    <p className={`text-[9px] sm:text-[10px] font-medium truncate leading-tight ${isAdminLoggedIn ? 'text-white/85' : 'text-violet-800/80'}`}>Question Bank &amp; Admin Controls</p>
                                  </div>
                                </div>
                                {isAdminLoggedIn ? (
                                  <span className="text-[7px] sm:text-[8px] bg-white/25 text-white px-1 sm:px-1.5 py-0.2 rounded-full font-black shrink-0">
                                    Unlocked
                                  </span>
                                ) : (
                                  <span className="text-[7px] sm:text-[8px] bg-violet-200 text-violet-900 px-1 sm:px-1.5 py-0.2 rounded-full font-bold flex items-center gap-0.5 shrink-0">
                                    <Lock className="w-2 h-2 sm:w-2.5 sm:h-2.5" /> Pin
                                  </span>
                                )}
                              </button>
                            </div>
                          </div>

                          {/* SECTION 4: EXPERIENCE & PREFERENCES */}
                          <div className="pt-1.5 border-t border-rose-200/70">
                            <div className="px-1 pb-1 text-[10px] font-black uppercase tracking-wider text-purple-900/75 flex items-center justify-between">
                              <span className="flex items-center gap-1.5">
                                <Sliders className="w-3 h-3 text-purple-600" />
                                Experience &amp; Preferences
                              </span>
                            </div>

                            <div className="space-y-1 sm:space-y-1.5 mt-0.5">
                              {/* Dual Experience UI Mode Switcher */}
                              {onSwitchExperience && (
                                <button
                                  onClick={() => { setIsMenuOpen(false); onSwitchExperience(); }}
                                  className="w-full py-1.5 sm:py-2 px-2 sm:px-2.5 rounded-lg sm:rounded-xl border border-cyan-300 bg-gradient-to-r from-[#D7F7FF] via-[#E1ECFF] to-[#DFFAEE] hover:brightness-97 text-left hover:translate-x-0.5 active:scale-[0.98] transition-all duration-100 cursor-pointer group flex items-center justify-between shadow-xs"
                                >
                                  <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1">
                                    <div className="w-6.5 h-6.5 sm:w-8 sm:h-8 rounded-md sm:rounded-lg bg-gradient-to-br from-[#0284C7] to-[#0D9488] text-white flex items-center justify-center shrink-0 shadow-xs">
                                      <Monitor className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                                    </div>
                                    <div className="min-w-0 flex-1">
                                      <h3 className="text-[11px] sm:text-xs font-black text-cyan-950 truncate leading-tight">
                                        Dual Experience UI
                                      </h3>
                                      <p className="text-[9px] sm:text-[10px] font-medium text-cyan-800 truncate leading-tight">Switch Desktop / Mobile layout</p>
                                    </div>
                                  </div>
                                  <ChevronRight className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0 text-cyan-700 group-hover:translate-x-0.5 transition-transform" />
                                </button>
                              )}

                              {/* Practice Appearance */}
                              {onOpenPracticeAppearance && (
                                <button
                                  onClick={() => { setIsMenuOpen(false); onOpenPracticeAppearance(); }}
                                  className="w-full py-1.5 sm:py-2 px-2 sm:px-2.5 rounded-lg sm:rounded-xl border border-purple-200/90 bg-gradient-to-r from-[#F5E4FF] to-[#FCE7F3] hover:brightness-97 text-left hover:translate-x-0.5 active:scale-[0.98] transition-all duration-100 cursor-pointer group flex items-center justify-between shadow-2xs"
                                >
                                  <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1">
                                    <div className="w-6.5 h-6.5 sm:w-8 sm:h-8 rounded-md sm:rounded-lg bg-gradient-to-br from-[#9333EA] to-[#EC4899] text-white flex items-center justify-center shrink-0 shadow-xs">
                                      <Palette className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                                    </div>
                                    <div className="min-w-0 flex-1">
                                      <h3 className="text-[11px] sm:text-xs font-black text-purple-950 truncate leading-tight">
                                        Practice Appearance
                                      </h3>
                                      <p className="text-[9px] sm:text-[10px] font-medium text-purple-800/80 truncate leading-tight">MCQ card themes &amp; visual styles</p>
                                    </div>
                                  </div>
                                  <ChevronRight className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0 text-purple-700 group-hover:translate-x-0.5 transition-transform" />
                                </button>
                              )}

                              {/* Settings & Fonts */}
                              {onOpenSettings && (
                                <button
                                  onClick={() => { setIsMenuOpen(false); onOpenSettings(); }}
                                  className="w-full py-1.5 sm:py-2 px-2 sm:px-2.5 rounded-lg sm:rounded-xl border border-indigo-200/90 bg-gradient-to-r from-[#E4E8FF] to-[#DCF0FF] hover:brightness-97 text-left hover:translate-x-0.5 active:scale-[0.98] transition-all duration-100 cursor-pointer group flex items-center justify-between shadow-2xs"
                                >
                                  <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1">
                                    <div className="w-6.5 h-6.5 sm:w-8 sm:h-8 rounded-md sm:rounded-lg bg-gradient-to-br from-[#4F46E5] to-[#2563EB] text-white flex items-center justify-center shrink-0 shadow-xs">
                                      <Type className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                                    </div>
                                    <div className="min-w-0 flex-1">
                                      <h3 className="text-[11px] sm:text-xs font-black text-indigo-950 truncate leading-tight">
                                        Settings &amp; Fonts
                                      </h3>
                                      <p className="text-[9px] sm:text-[10px] font-medium text-indigo-800/80 truncate leading-tight">Text scale, language &amp; app settings</p>
                                    </div>
                                  </div>
                                  <ChevronRight className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0 text-indigo-700 group-hover:translate-x-0.5 transition-transform" />
                                </button>
                              )}

                              {/* Help & Support */}
                              <button
                                onClick={() => { setIsMenuOpen(false); onOpenSupport?.(); }}
                                className="w-full py-1.5 sm:py-2 px-2 sm:px-2.5 rounded-lg sm:rounded-xl border border-[#E5CFA3] bg-gradient-to-r from-[#FFFDF9] via-[#FAF3E3] to-[#F4E6C8] hover:border-[#C59B27] text-left hover:translate-x-0.5 active:scale-[0.98] transition-all duration-100 cursor-pointer group flex items-center justify-between shadow-2xs"
                              >
                                <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1">
                                  <div className="w-6.5 h-6.5 sm:w-8 sm:h-8 rounded-md sm:rounded-lg bg-gradient-to-br from-[#B8860B] to-[#9A6B13] text-white flex items-center justify-center shrink-0 shadow-xs">
                                    <HelpCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                                  </div>
                                  <div className="min-w-0 flex-1">
                                    <h3 className="text-[11px] sm:text-xs font-black text-[#2C2013] truncate leading-tight">
                                      Help &amp; Support
                                    </h3>
                                    <p className="text-[9px] sm:text-[10px] font-medium text-[#7A5A1E] truncate leading-tight">FAQs, Contact &amp; Support Desk</p>
                                  </div>
                                </div>
                                <ChevronRight className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0 text-[#9A6B13] group-hover:translate-x-0.5 transition-transform" />
                              </button>

                              {/* Privacy Policy */}
                              <button
                                onClick={() => { setIsMenuOpen(false); onOpenLegal?.('privacy'); }}
                                className="w-full py-1.5 sm:py-2 px-2 sm:px-2.5 rounded-lg sm:rounded-xl border border-slate-200/80 bg-slate-50/70 hover:bg-slate-100/80 hover:border-slate-300 text-left hover:translate-x-0.5 active:scale-[0.98] transition-all duration-100 cursor-pointer group flex items-center justify-between shadow-xs"
                              >
                                <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1">
                                  <div className="w-6.5 h-6.5 sm:w-8 sm:h-8 rounded-md sm:rounded-lg bg-slate-200/80 text-slate-700 group-hover:bg-purple-600 group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
                                    <Shield className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                                  </div>
                                  <div className="min-w-0 flex-1">
                                    <h3 className="text-[11px] sm:text-xs font-black text-slate-800 truncate leading-tight">Privacy Policy</h3>
                                    <p className="text-[9px] sm:text-[10px] font-medium text-slate-500 truncate leading-tight">Data protection &amp; user privacy terms</p>
                                  </div>
                                </div>
                                <ChevronRight className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0 text-slate-400 group-hover:text-slate-600 group-hover:translate-x-0.5 transition-transform" />
                              </button>

                              {/* Terms & Conditions */}
                              <button
                                onClick={() => { setIsMenuOpen(false); onOpenLegal?.('terms'); }}
                                className="w-full py-1.5 sm:py-2 px-2 sm:px-2.5 rounded-lg sm:rounded-xl border border-slate-200/80 bg-slate-50/70 hover:bg-slate-100/80 hover:border-slate-300 text-left hover:translate-x-0.5 active:scale-[0.98] transition-all duration-100 cursor-pointer group flex items-center justify-between shadow-xs"
                              >
                                <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1">
                                  <div className="w-6.5 h-6.5 sm:w-8 sm:h-8 rounded-md sm:rounded-lg bg-slate-200/80 text-slate-700 group-hover:bg-purple-600 group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
                                    <FileText className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                                  </div>
                                  <div className="min-w-0 flex-1">
                                    <h3 className="text-[11px] sm:text-xs font-black text-slate-800 truncate leading-tight">Terms &amp; Conditions</h3>
                                    <p className="text-[9px] sm:text-[10px] font-medium text-slate-500 truncate leading-tight">Terms of service agreement</p>
                                  </div>
                                </div>
                                <ChevronRight className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0 text-slate-400 group-hover:text-slate-600 group-hover:translate-x-0.5 transition-transform" />
                              </button>

                              {/* About the App */}
                              <button
                                onClick={() => { setIsMenuOpen(false); setActiveModalSection('about'); setIsAboutModalOpen(true); }}
                                className="w-full py-1.5 sm:py-2 px-2 sm:px-2.5 rounded-lg sm:rounded-xl border border-slate-200/80 bg-slate-50/70 hover:bg-slate-100/80 hover:border-slate-300 text-left hover:translate-x-0.5 active:scale-[0.98] transition-all duration-100 cursor-pointer group flex items-center justify-between shadow-xs"
                              >
                                <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1">
                                  <div className="w-6.5 h-6.5 sm:w-8 sm:h-8 rounded-md sm:rounded-lg bg-blue-100/70 text-blue-700 group-hover:bg-purple-600 group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
                                    <Info className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                                  </div>
                                  <div className="min-w-0 flex-1">
                                    <h3 className="text-[11px] sm:text-xs font-black text-slate-800 truncate leading-tight">About the App</h3>
                                    <p className="text-[9px] sm:text-[10px] font-medium text-slate-500 truncate leading-tight">Platform version, details &amp; credits</p>
                                  </div>
                                </div>
                                <ChevronRight className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0 text-slate-400 group-hover:text-slate-600 group-hover:translate-x-0.5 transition-transform" />
                              </button>
                            </div>
                          </div>
                        </div>

                        {/* Drawer Footer Banner */}
                        <div className="p-2 bg-slate-50 border-t border-slate-100 shrink-0 space-y-1">
                          {onLogout && (
                            <button
                              onClick={() => { setIsMenuOpen(false); onLogout(); }}
                              className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[11px] font-bold text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                            >
                              <LogOut className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                              <span>Log Out / Switch Account</span>
                            </button>
                          )}
                          <div className="text-center py-0.5">
                            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">App Version: 2.4.0-Stable</p>
                          </div>
                        </div>
                      </aside>
                    </div>,
                document.body
              )}

      {/* Full-Screen About the App Experience */}
      <AboutAppScreen
        isOpen={isAboutModalOpen}
        onClose={() => {
          setIsAboutModalOpen(false);
          setActiveModalSection(null);
        }}
        activeApp={activeApp}
        supportConfig={supportConfig}
        onOpenSupport={onOpenSupport}
        onOpenLegal={onOpenLegal}
      />

      {/* All India Exam Apps Network Switcher Modal (Admins only) */}
      {isAdminLoggedIn && isAppNetworkModalOpen && (
        <AppNetworkSelectorModal
          isOpen={isAppNetworkModalOpen}
          onClose={() => setIsAppNetworkModalOpen(false)}
          apps={apps}
          activeAppId={activeApp.id}
          onSelectApp={(id) => setActiveAppId(id)}
        />
      )}
    </>
  );
}
export default memo(Header);
