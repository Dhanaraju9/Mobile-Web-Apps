import React, { useState, useEffect } from 'react';
import { 
  X, 
  ArrowLeft,
  Type, 
  RotateCcw, 
  Check, 
  Eye, 
  CheckCircle2, 
  ZoomIn, 
  AlignLeft,
  Bold,
  Trash2,
  AlertTriangle,
  CheckSquare,
  Square,
  History,
  Smartphone,
  Tablet,
  Laptop,
  Monitor,
  Columns2,
  Palette
} from 'lucide-react';
import { motion } from 'motion/react';
import { AppConfig, Subject } from '../types';
import { McqFontControls } from './McqFontControls';
import { McqThemeCustomizer } from './McqThemeCustomizer';
import { useMcqFontSize } from '../lib/mcqFontStore';
import { 
  FontSettings, 
  FONT_PRESETS, 
  FontSizeScale, 
  FontWeightPreference, 
  LineHeightScale, 
  getSavedFontSettings, 
  saveFontSettings, 
  DEFAULT_FONT_SETTINGS 
} from '../lib/fontSettings';
import { useMcqAppearance } from '../lib/mcqAppearanceStore';
import { 
  UiExperienceMode, 
  getStoredExperienceMode, 
  setStoredExperienceMode, 
  detectDeviceDefaultExperience,
  EXPERIENCE_CHANGED_EVENT
} from '../lib/experienceMode';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeApp?: AppConfig;
  subjects?: Subject[];
  onResetSubjectProgress?: (subjectIds: string[]) => void;
  initialTab?: 'font' | 'size' | 'theme' | 'spacing' | 'screensize' | 'reset';
  isDesktopMode?: boolean;
}

const defaultSubjects: Subject[] = [
  {
    id: 'history',
    name: 'Indian History & Cultural Heritage',
    icon: 'BookOpen',
    units: [
      { id: 'u1', name: 'Ancient India & Indus Valley Civilization', topics: [] },
      { id: 'u2', name: 'Medieval India & Art Architecture', topics: [] },
      { id: 'u3', name: 'Modern India & Freedom Struggle', topics: [] },
    ],
  },
  {
    id: 'polity',
    name: 'Indian Polity & Constitutional Governance',
    icon: 'Shield',
    units: [
      { id: 'u4', name: 'Constitutional Framework & Rights', topics: [] },
      { id: 'u5', name: 'Union Executive & Parliament', topics: [] },
    ],
  },
  {
    id: 'geography',
    name: 'Geography & Environmental Ecology',
    icon: 'Globe',
    units: [
      { id: 'u6', name: 'Physical & Indian Geography', topics: [] },
      { id: 'u7', name: 'Environment, Climate & Biodiversity', topics: [] },
    ],
  },
  {
    id: 'economy',
    name: 'Indian Economy & Economic Development',
    icon: 'TrendingUp',
    units: [
      { id: 'u8', name: 'Economic Planning & National Income', topics: [] },
      { id: 'u9', name: 'Banking, Money & Inflation', topics: [] },
    ],
  },
  {
    id: 'science',
    name: 'General Science & Technology',
    icon: 'Zap',
    units: [
      { id: 'u10', name: 'Physics, Chemistry & Life Sciences', topics: [] },
      { id: 'u11', name: 'Space, IT, AI & Defense Tech', topics: [] },
    ],
  },
];

export default function SettingsModal({
  isOpen,
  onClose,
  activeApp,
  subjects,
  onResetSubjectProgress,
  initialTab = 'font',
  isDesktopMode = false,
}: SettingsModalProps) {
  const [settings, setSettings] = useState<FontSettings>(getSavedFontSettings);
  const { settings: appearance } = useMcqAppearance();
  const [activeTab, setActiveTab] = useState<'font' | 'size' | 'theme' | 'spacing' | 'screensize' | 'reset'>(initialTab);

  // MCQ Practice Screen Size state
  const [screenSize, setScreenSize] = useState<'small' | 'medium' | 'large' | 'xl'>(() => {
    try {
      const saved = localStorage.getItem('mcq_screen_size_mode');
      if (saved && ['small', 'medium', 'large', 'xl'].includes(saved)) {
        return saved as 'small' | 'medium' | 'large' | 'xl';
      }
    } catch (e) {}
    return 'large';
  });

  // Dual Experience Mode state
  const [experienceMode, setExperienceMode] = useState<UiExperienceMode>(() => {
    return getStoredExperienceMode() || detectDeviceDefaultExperience();
  });

  const handleSelectExperienceMode = (mode: UiExperienceMode) => {
    setExperienceMode(mode);
    setStoredExperienceMode(mode);
  };

  const handleSelectScreenSize = (size: 'small' | 'medium' | 'large' | 'xl') => {
    setScreenSize(size);
    try {
      localStorage.setItem('mcq_screen_size_mode', size);
      window.dispatchEvent(new CustomEvent('mcq_screen_size_changed', { detail: size }));
    } catch (e) {}
  };

  // Reset Progress States
  const [selectedSubjectIds, setSelectedSubjectIds] = useState<string[]>([]);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState<boolean>(false);
  const [resetToastMessage, setResetToastMessage] = useState<string | null>(null);

  const availableSubjects: Subject[] = 
    (subjects && subjects.length > 0)
      ? subjects
      : (activeApp?.syllabus && activeApp.syllabus.length > 0)
        ? activeApp.syllabus
        : defaultSubjects;

  useEffect(() => {
    if (isOpen) {
      setSettings(getSavedFontSettings());
      setActiveTab(initialTab || 'font');
    }
  }, [isOpen, initialTab]);

  if (!isOpen) return null;

  const updateSetting = <K extends keyof FontSettings>(key: K, value: FontSettings[K]) => {
    const updated = { ...settings, [key]: value };
    setSettings(updated);
    saveFontSettings(updated);
  };

  const handleReset = () => {
    setSettings(DEFAULT_FONT_SETTINGS);
    saveFontSettings(DEFAULT_FONT_SETTINGS);
  };

  const checkSubjectHasHistory = (subjectId: string): boolean => {
    const appId = activeApp?.id || 'andhra-pradesh-appsc-group-2';
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && (
        key.includes(`_${subjectId}_`) ||
        key.endsWith(`_${subjectId}`) ||
        key.includes(`_${appId}_${subjectId}`)
      )) {
        return true;
      }
    }
    return false;
  };

  const handleToggleSubjectSelect = (subjectId: string) => {
    setSelectedSubjectIds(prev =>
      prev.includes(subjectId)
        ? prev.filter(id => id !== subjectId)
        : [...prev, subjectId]
    );
  };

  const handleSelectAllSubjects = () => {
    setSelectedSubjectIds(availableSubjects.map(s => s.id));
  };

  const handleDeselectAllSubjects = () => {
    setSelectedSubjectIds([]);
  };

  const handleExecuteResetProgress = () => {
    if (selectedSubjectIds.length === 0) return;

    const appId = activeApp?.id || 'andhra-pradesh-appsc-group-2';
    const keysToRemove: string[] = [];

    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key) continue;

      const isProgressKey =
        key.startsWith('completed_sub_') ||
        key.startsWith('completed_set_') ||
        key.startsWith('exam_practice_') ||
        key.startsWith('exam_practice_set_') ||
        key.startsWith('test_results_') ||
        key.startsWith('subject_performance_') ||
        key.startsWith('user_attempts_') ||
        key.startsWith('flagged_questions_');

      if (isProgressKey) {
        const isTargetSubject = selectedSubjectIds.some(
          sId => key.includes(`_${sId}_`) || key.endsWith(`_${sId}`) || key.includes(`_${appId}_${sId}`)
        );
        if (isTargetSubject) {
          keysToRemove.push(key);
        }
      }
    }

    keysToRemove.forEach(key => localStorage.removeItem(key));

    if (onResetSubjectProgress) {
      onResetSubjectProgress(selectedSubjectIds);
    }

    // Broadcast window event so active screens auto-refresh
    window.dispatchEvent(
      new CustomEvent('aspirant_progress_reset', {
        detail: { subjectIds: selectedSubjectIds, appId }
      })
    );
    window.dispatchEvent(new Event('storage'));

    const countText = selectedSubjectIds.length === 1 ? '1 subject' : `${selectedSubjectIds.length} subjects`;
    setResetToastMessage(`Performance history and practice progress cleared for ${countText}.`);
    setSelectedSubjectIds([]);
    setIsConfirmModalOpen(false);

    setTimeout(() => {
      setResetToastMessage(null);
    }, 4500);
  };

  const activePreset = FONT_PRESETS.find(p => p.id === settings.fontFamily) || FONT_PRESETS[0];

  const sizeLabels: Record<FontSizeScale, { name: string; px: string; desc: string }> = {
    small: { name: 'Small', px: '14px', desc: 'Compact for high density' },
    default: { name: 'Normal', px: '16px', desc: 'Standard platform default' },
    medium: { name: 'Medium', px: '17.5px', desc: 'Comfortable long-reading' },
    large: { name: 'Large', px: '19px', desc: 'High visibility & clarity' },
    xlarge: { name: 'Extra Large', px: '21px', desc: 'Maximum size for easy study' },
  };

  const lineHeightLabels: Record<LineHeightScale, { name: string; val: string; desc: string }> = {
    compact: { name: 'Compact', val: '1.4x', desc: 'Tight vertical lines' },
    normal: { name: 'Normal', val: '1.6x', desc: 'Standard balanced spacing' },
    relaxed: { name: 'Relaxed', val: '1.8x', desc: 'Airy line gap' },
    spacious: { name: 'Spacious', val: '2.0x', desc: 'Extra space for readability' },
  };

  const settingsScreenBg =
    activeTab === 'theme'
      ? 'bg-gradient-to-br from-[#DCE5FF] via-[#EAE2FF] to-[#D9F3FF]'
      : activeTab === 'font'
        ? 'bg-gradient-to-br from-[#FFF0D6] via-[#FFF4E6] to-[#F3E9FF]'
        : activeTab === 'size'
          ? 'bg-gradient-to-br from-[#D9F8EE] via-[#E6FCF5] to-[#DFF0FF]'
          : activeTab === 'spacing'
            ? 'bg-gradient-to-br from-[#DCEBFF] via-[#E9F4FF] to-[#EAE7FF]'
            : activeTab === 'screensize'
              ? 'bg-gradient-to-br from-[#FCE5F3] via-[#F2E9FF] to-[#E2EEFF]'
              : 'bg-gradient-to-br from-[#FFE6E9] via-[#FFF0E6] to-[#F3E9FF]';

  const screenSizeLabelMap: Record<'small' | 'medium' | 'large' | 'xl', string> = {
    small: 'S · 576px',
    medium: 'M · 768px',
    large: 'L · 1024px',
    xl: 'XL · 1560px',
  };

  const categoryCards = [
    {
      id: 'font' as const,
      title: 'Fonts',
      subtitle: `${FONT_PRESETS.length} styles · ${activePreset.name}`,
      icon: Type,
      idleClass:
        'bg-gradient-to-br from-[#FFF5DF] via-[#FFEBC9] to-[#FFE0B2] border-amber-300/85 text-amber-950 hover:border-amber-400',
      activeClass:
        'bg-gradient-to-br from-[#FFE6B3] via-[#FFD891] to-[#FFC978] border-amber-500 ring-2 ring-amber-500/35 text-amber-950 shadow-sm',
      iconIdle: 'bg-amber-500/15 text-amber-800 border-amber-300/80',
      iconActive: 'bg-amber-600 text-white border-amber-600 shadow-xs',
      subTextClass: 'text-amber-900/80',
      dotClass: 'bg-amber-600',
    },
    {
      id: 'size' as const,
      title: 'Text Size',
      subtitle: `${sizeLabels[settings.fontSize].px} · ${sizeLabels[settings.fontSize].name}`,
      icon: ZoomIn,
      domId: 'tab-size',
      idleClass:
        'bg-gradient-to-br from-[#E2FDF0] via-[#D2FAE7] to-[#CCFBF1] border-emerald-300/85 text-emerald-950 hover:border-emerald-400',
      activeClass:
        'bg-gradient-to-br from-[#C2F7DD] via-[#ADEFD1] to-[#99E9C8] border-emerald-600 ring-2 ring-emerald-500/35 text-emerald-950 shadow-sm',
      iconIdle: 'bg-emerald-500/15 text-emerald-800 border-emerald-300/80',
      iconActive: 'bg-emerald-600 text-white border-emerald-600 shadow-xs',
      subTextClass: 'text-emerald-900/80',
      dotClass: 'bg-emerald-600',
    },
    {
      id: 'theme' as const,
      title: 'Appearance Studio',
      subtitle: 'Themes, Colors & Effects',
      icon: Palette,
      domId: 'tab-theme',
      idleClass:
        'bg-gradient-to-br from-[#E4EAFF] via-[#EAE2FF] to-[#DFF0FF] border-indigo-300/85 text-indigo-950 hover:border-indigo-400',
      activeClass:
        'bg-gradient-to-br from-[#CFD9FF] via-[#DDD0FF] to-[#CBE6FF] border-indigo-600 ring-2 ring-indigo-500/35 text-indigo-950 shadow-sm',
      iconIdle: 'bg-indigo-500/15 text-indigo-800 border-indigo-300/80',
      iconActive: 'bg-indigo-600 text-white border-indigo-600 shadow-xs',
      subTextClass: 'text-indigo-900/80',
      dotClass: 'bg-indigo-600',
    },
    {
      id: 'spacing' as const,
      title: 'Spacing',
      subtitle: `${lineHeightLabels[settings.lineHeight].val} · ${lineHeightLabels[settings.lineHeight].name}`,
      icon: AlignLeft,
      idleClass:
        'bg-gradient-to-br from-[#E0F2FE] via-[#DBEAFE] to-[#E2E8FF] border-sky-300/85 text-sky-950 hover:border-sky-400',
      activeClass:
        'bg-gradient-to-br from-[#C4E6FF] via-[#BFDBFE] to-[#CBD8FF] border-sky-600 ring-2 ring-sky-500/35 text-sky-950 shadow-sm',
      iconIdle: 'bg-sky-500/15 text-sky-800 border-sky-300/80',
      iconActive: 'bg-sky-600 text-white border-sky-600 shadow-xs',
      subTextClass: 'text-sky-900/80',
      dotClass: 'bg-sky-600',
    },
    {
      id: 'screensize' as const,
      title: 'Screen',
      subtitle: screenSizeLabelMap[screenSize],
      icon: Monitor,
      idleClass:
        'bg-gradient-to-br from-[#FCE7F3] via-[#F3E8FF] to-[#E6ECFF] border-purple-300/85 text-purple-950 hover:border-purple-400',
      activeClass:
        'bg-gradient-to-br from-[#F7D1E7] via-[#E8D2FF] to-[#D6E0FF] border-purple-600 ring-2 ring-purple-500/35 text-purple-950 shadow-sm',
      iconIdle: 'bg-purple-500/15 text-purple-800 border-purple-300/80',
      iconActive: 'bg-purple-600 text-white border-purple-600 shadow-xs',
      subTextClass: 'text-purple-900/80',
      dotClass: 'bg-purple-600',
    },
    {
      id: 'reset' as const,
      title: 'Reset Progress',
      subtitle: selectedSubjectIds.length > 0 ? `${selectedSubjectIds.length} selected` : 'Clear subject history',
      icon: RotateCcw,
      idleClass:
        'bg-gradient-to-br from-[#FFE4E6] via-[#FFE9DF] to-[#FCE4EC] border-rose-300/85 text-rose-950 hover:border-rose-400',
      activeClass:
        'bg-gradient-to-br from-[#FFCCD2] via-[#FFD5C4] to-[#FAD0DF] border-rose-600 ring-2 ring-rose-500/35 text-rose-950 shadow-sm',
      iconIdle: 'bg-rose-500/15 text-rose-800 border-rose-300/80',
      iconActive: 'bg-rose-600 text-white border-rose-600 shadow-xs',
      subTextClass: 'text-rose-900/80',
      dotClass: 'bg-rose-600',
    },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 8 }}
      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
      className={`fixed inset-y-0 right-0 h-[100dvh] ${settingsScreenBg} flex flex-col overflow-hidden font-sans transition-colors duration-300 ${
        isDesktopMode ? 'left-0 lg:left-64 xl:left-[264px] z-40' : 'left-0 z-50 w-screen'
      }`}
    >
      {/* COMPACT FULL-SCREEN TOP BAR */}
      <header className="shrink-0 bg-[#E9EFFF]/95 backdrop-blur-md border-b border-indigo-200/90 px-3 sm:px-6 lg:px-8 py-2 sm:py-2.5">
        <div className={`${isDesktopMode ? 'w-full max-w-full' : 'max-w-6xl mx-auto'} flex items-center justify-between gap-2.5`}>
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onClose}
              className="px-2.5 sm:px-3 py-1.5 rounded-lg bg-[#DCE6FF] hover:bg-[#CDD9FF] text-indigo-950 border border-indigo-200/80 text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
              title="Back"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back</span>
            </button>

            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-black text-slate-900 tracking-tight leading-tight truncate">
                Practice Appearance Settings
              </h3>
              <p className="text-[11px] text-slate-600 font-medium truncate tabular-nums">
                {activePreset.name} · {sizeLabels[settings.fontSize].px} · {lineHeightLabels[settings.lineHeight].val}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={handleReset}
              className="px-2.5 sm:px-3 py-1.5 rounded-lg text-slate-700 hover:text-slate-900 bg-[#F3F6FF] hover:bg-[#E1E9FF] border border-indigo-200/80 transition-colors text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              title="Reset to Default Settings"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Reset</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-3 sm:px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
            >
              Done & Save
            </button>
          </div>
        </div>
      </header>

      {/* Success Toast Banner */}
      {resetToastMessage && (
        <div className="shrink-0 px-3 sm:px-6 lg:px-8 pt-2.5">
          <div className={`${isDesktopMode ? 'w-full max-w-full' : 'max-w-6xl mx-auto'} p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-950 text-xs font-semibold flex items-center justify-between`}>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
              <span>{resetToastMessage}</span>
            </div>
            <button
              type="button"
              onClick={() => setResetToastMessage(null)}
              className="p-1 rounded-md hover:bg-emerald-100 text-emerald-700 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* MAIN SCROLLABLE WORKSPACE */}
      <div className="flex-1 overflow-y-auto px-2.5 sm:px-6 lg:px-8 py-3 sm:py-5">
        <div className={isDesktopMode ? 'w-full max-w-full grid grid-cols-1 lg:grid-cols-12 gap-5 items-start' : 'space-y-3.5 sm:space-y-4'}>
          {/* CATEGORY SIDE NAVIGATION (Left Sticky Rail on Desktop, 2-Column Top Grid on Mobile/Tablet) */}
          <nav
            aria-label="Practice Appearance Categories"
            className={
              isDesktopMode
                ? 'lg:col-span-3 lg:sticky lg:top-0 rounded-2xl bg-gradient-to-b from-[#FFF3E0]/95 via-[#F7ECFF]/95 to-[#E4F0FF]/95 border-2 border-indigo-200/90 p-3.5 shadow-md space-y-3'
                : 'max-w-6xl mx-auto'
            }
          >
            {isDesktopMode && (
              <div className="rounded-xl bg-gradient-to-r from-[#6D28D9] via-[#4F46E5] to-[#0284C7] p-3 text-white shadow-xs">
                <div className="flex items-center gap-2">
                  <Palette className="w-4 h-4 text-amber-200 shrink-0" />
                  <span className="text-xs font-black tracking-tight">Appearance Navigation</span>
                </div>
                <p className="text-[10px] text-indigo-100 mt-0.5">Customize practice hall, fonts & layout</p>
              </div>
            )}

            <div className={isDesktopMode ? 'grid grid-cols-2 lg:grid-cols-1 gap-2' : 'grid grid-cols-2 gap-2 sm:gap-2.5'}>
              {categoryCards.map((card) => {
                const Icon = card.icon;
                const isActive = activeTab === card.id;
                return (
                  <button
                    key={card.id}
                    id={card.domId}
                    type="button"
                    onClick={() => setActiveTab(card.id)}
                    className={`p-2.5 sm:p-3 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2.5 min-w-0 active:scale-[0.98] ${
                      isActive ? card.activeClass : card.idleClass
                    }`}
                  >
                    <span
                      className={`h-8 w-8 sm:h-9 sm:w-9 rounded-lg border flex items-center justify-center shrink-0 transition-colors ${
                        isActive ? card.iconActive : card.iconIdle
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="text-xs sm:text-[13px] font-black tracking-tight truncate">
                          {card.title}
                        </span>
                        {isActive && (
                          <span className={`h-2 w-2 rounded-full shrink-0 ${card.dotClass}`} />
                        )}
                      </div>
                      <p className={`text-[10px] sm:text-[11px] font-semibold truncate tabular-nums mt-0.5 ${card.subTextClass}`}>
                        {card.subtitle}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </nav>

          {/* TWO-ZONE CONTENT: CONTROLS + LIVE STUDY PREVIEW */}
          <div className={`${isDesktopMode ? 'lg:col-span-9 w-full max-w-full' : `${activeTab === 'theme' ? 'max-w-7xl' : 'max-w-6xl'} mx-auto`} grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-start`}>

            {/* LEFT ZONE: COMPACT SETTINGS CONTROLS */}
            <div className={`${activeTab === 'theme' ? 'lg:col-span-12' : 'lg:col-span-7'} space-y-3.5`}>

            {/* TAB 1: FONT FAMILIES */}
            {activeTab === 'font' && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">Exam Reading Font</h4>
                    <p className="text-[11px] text-slate-600">Choose a typeface built for extended MCQ sessions</p>
                  </div>
                  <span className="text-[11px] font-bold text-amber-800 shrink-0">
                    Active: {activePreset.name}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 sm:gap-3">
                  {FONT_PRESETS.map((preset) => {
                    const isSelected = settings.fontFamily === preset.id;
                    return (
                      <div
                        key={preset.id}
                        onClick={() => updateSetting('fontFamily', preset.id)}
                        className={`p-2.5 sm:p-3.5 rounded-xl border transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                          isSelected
                            ? 'border-amber-500 bg-gradient-to-br from-[#FFE8BD] via-[#FFDC9E] to-[#FFD288] ring-2 ring-amber-500/30 shadow-xs'
                            : 'border-amber-200/90 bg-gradient-to-br from-[#FFF9EC] via-[#FFF1D6] to-[#FFE8C8] hover:border-amber-300'
                        }`}
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-1.5">
                            <div className="flex items-center gap-1 min-w-0">
                              <span className="text-xs sm:text-sm font-bold text-slate-900 truncate">{preset.name}</span>
                              {isSelected && <CheckCircle2 className="h-3.5 w-3.5 text-amber-700 shrink-0" />}
                            </div>
                            <span className="text-[10px] font-semibold text-amber-900/75 shrink-0 hidden sm:inline">
                              {preset.tag}
                            </span>
                          </div>

                          <div
                            className="px-2 py-1.5 rounded-lg bg-[#FFFBF3]/90 border border-amber-200/75"
                            style={{ fontFamily: preset.fontFamilyCSS }}
                          >
                            <p className="text-[11px] sm:text-xs font-semibold text-slate-800 line-clamp-2">
                              {preset.sampleEn}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center justify-between text-[10px] sm:text-[11px] text-amber-950/75 pt-1 border-t border-amber-200/70">
                          <span className="truncate">{preset.nativeName}</span>
                          <span className="font-bold text-amber-900 shrink-0 ml-1.5 truncate">{preset.recommendedFor}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* TAB 2: TEXT SIZE & SCALING */}
            {activeTab === 'size' && (
              <div className="space-y-3">
                <div className="p-3 rounded-xl bg-gradient-to-r from-[#E6FCF2] via-[#D9F9EC] to-[#D4F5F0] border border-emerald-200/90 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5">
                  <div>
                    <span className="text-xs font-bold text-slate-900 block">Quick MCQ Scale (A− / A+)</span>
                    <span className="text-[11px] text-emerald-900/80">Applies immediately across questions, options & explanations</span>
                  </div>
                  <McqFontControls variant="light" />
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {(Object.keys(sizeLabels) as FontSizeScale[]).map((scaleKey) => {
                    const isSelected = settings.fontSize === scaleKey;
                    const item = sizeLabels[scaleKey];
                    return (
                      <button
                        key={scaleKey}
                        type="button"
                        onClick={() => updateSetting('fontSize', scaleKey)}
                        className={`p-2.5 sm:p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                          isSelected
                            ? 'border-emerald-600 bg-gradient-to-br from-[#C4F7DF] via-[#AFEED3] to-[#9CE8CA] ring-2 ring-emerald-500/30 shadow-xs'
                            : 'border-emerald-200/85 bg-gradient-to-br from-[#EFFDF6] via-[#E1FAEE] to-[#D5F7EA] hover:border-emerald-300'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-bold text-slate-900 truncate">{item.name}</span>
                          {isSelected && <Check className="h-3.5 w-3.5 text-emerald-700 shrink-0" />}
                        </div>
                        <div className="my-1.5 text-center py-1 bg-[#E9FCF3]/90 rounded-lg border border-emerald-200/80">
                          <span
                            className="font-bold text-slate-900"
                            style={{
                              fontSize: scaleKey === 'small' ? '13px' : scaleKey === 'default' ? '15px' : scaleKey === 'medium' ? '17px' : scaleKey === 'large' ? '19px' : '21px'
                            }}
                          >
                            Aa
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-1 text-[10px]">
                          <span className="text-emerald-900/80 truncate">{item.desc}</span>
                          <span className="text-emerald-950 font-bold tabular-nums shrink-0">{item.px}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="p-3 sm:p-4 rounded-xl bg-gradient-to-br from-[#E6FCF2] via-[#DCF8ED] to-[#D4F5EB] border border-emerald-200/90 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                      <Bold className="h-3.5 w-3.5 text-emerald-700" />
                      Text Weight
                    </span>
                    <span className="text-xs font-semibold text-emerald-800 capitalize">{settings.fontWeight}</span>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: 'regular', name: 'Regular · 400', desc: 'Light strokes' },
                      { id: 'medium', name: 'Medium · 500', desc: 'Balanced' },
                      { id: 'bold', name: 'Strong · 600', desc: 'Crisp bold' },
                    ].map((w) => (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() => updateSetting('fontWeight', w.id as FontWeightPreference)}
                        className={`p-2 sm:p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                          settings.fontWeight === w.id
                            ? 'border-emerald-600 bg-gradient-to-br from-[#C4F7DF] to-[#A7EED0] text-emerald-950 ring-1 ring-emerald-500/30'
                            : 'border-emerald-200/80 bg-[#F0FDF7]/90 text-slate-800 hover:border-emerald-300'
                        }`}
                      >
                        <p className="text-[11px] sm:text-xs font-bold tabular-nums">{w.name}</p>
                        <p className="text-[10px] text-emerald-900/75 mt-0.5">{w.desc}</p>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: PRACTICE APPEARANCE STUDIO */}
            {activeTab === 'theme' && (
              <McqThemeCustomizer isDesktopMode={isDesktopMode} />
            )}

            {/* TAB 4: SPACING & CONTRAST */}
            {activeTab === 'spacing' && (
              <div className="space-y-3">
                <div className="bg-gradient-to-br from-[#EBF4FF] via-[#E3EFFF] to-[#E5EBFF] rounded-xl p-3 sm:p-4 border border-sky-200/90 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-slate-900">Line Height & Vertical Rhythm</h4>
                    <span className="text-xs font-bold text-sky-800 tabular-nums">{lineHeightLabels[settings.lineHeight].val}</span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 sm:gap-2.5">
                    {(Object.keys(lineHeightLabels) as LineHeightScale[]).map((lhKey) => {
                      const isSelected = settings.lineHeight === lhKey;
                      const item = lineHeightLabels[lhKey];
                      return (
                        <button
                          key={lhKey}
                          type="button"
                          onClick={() => updateSetting('lineHeight', lhKey)}
                          className={`p-2.5 sm:p-3 rounded-xl border text-left transition-all cursor-pointer ${
                            isSelected
                              ? 'border-sky-600 bg-gradient-to-br from-[#C8E4FF] via-[#BDD8FF] to-[#C8D3FF] ring-2 ring-sky-500/30 shadow-xs'
                              : 'border-sky-200/85 bg-gradient-to-br from-[#F2F8FF] via-[#E6F1FF] to-[#DFEBFF] hover:border-sky-300'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-xs font-bold text-slate-900">{item.name}</span>
                            <span className="text-[11px] font-bold text-sky-800 tabular-nums">{item.val}</span>
                          </div>
                          <p className="text-[11px] text-sky-950/75 mt-1">{item.desc}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="p-3 sm:p-4 rounded-xl bg-gradient-to-r from-[#EBF4FF] via-[#E3EFFF] to-[#EAEBFF] border border-sky-200/90 flex items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <span className="text-xs font-bold text-slate-900 block">High-Contrast Text Mode</span>
                    <p className="text-[11px] text-sky-950/75">
                      Maximizes foreground/background contrast for daylight or outdoor reading.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => updateSetting('highContrastText', !settings.highContrastText)}
                    className={`w-11 h-6 rounded-full p-0.5 transition-colors cursor-pointer shrink-0 ${
                      settings.highContrastText ? 'bg-sky-600' : 'bg-sky-300'
                    }`}
                    aria-label="Toggle High-Contrast Text Mode"
                  >
                    <div
                      className={`w-5 h-5 rounded-full bg-[#F8FAFF] shadow-xs transition-transform ${
                        settings.highContrastText ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              </div>
            )}

            {/* TAB 5: MCQ PRACTICE SCREEN SIZE */}
            {/* TAB 5: DUAL EXPERIENCE & SCREEN SIZE */}
            {activeTab === 'screensize' && (
              <div className="space-y-4 animate-in fade-in duration-150">
                {/* Dual Experience Mode Selection */}
                <div className="p-4 rounded-2xl bg-gradient-to-br from-indigo-50/80 via-purple-50/80 to-teal-50/80 border border-indigo-200/90 shadow-2xs space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-xs sm:text-sm font-black text-slate-900 tracking-tight">
                        Learning Academy – Dual Experience UI
                      </h4>
                      <p className="text-[11px] text-slate-600 mt-0.5">
                        Switch between Desktop (multi-column dashboard) and Mobile/Tablet (compact touch) interfaces anytime.
                      </p>
                    </div>
                    <span className="text-[10px] font-black uppercase text-indigo-700 bg-indigo-100/80 px-2.5 py-0.5 rounded-full border border-indigo-200 shrink-0">
                      Active: {experienceMode === 'desktop' ? 'Desktop' : 'Mobile/Tablet'}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {/* Desktop Experience Card */}
                    <button
                      type="button"
                      onClick={() => handleSelectExperienceMode('desktop')}
                      className={`p-3 rounded-xl border text-left flex items-start gap-3 transition-all cursor-pointer ${
                        experienceMode === 'desktop'
                          ? 'bg-purple-100/90 border-purple-500 ring-2 ring-purple-500/30 text-purple-950 shadow-xs'
                          : 'bg-white/80 hover:bg-white border-purple-200 text-slate-700'
                      }`}
                    >
                      <div className={`p-2 rounded-lg shrink-0 ${experienceMode === 'desktop' ? 'bg-purple-600 text-white' : 'bg-purple-100 text-purple-700'}`}>
                        <Monitor className="w-4 h-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-black text-slate-900">Desktop Experience</span>
                          {experienceMode === 'desktop' && <CheckCircle2 className="w-3.5 h-3.5 text-purple-600 shrink-0" />}
                        </div>
                        <p className="text-[10px] text-slate-600 mt-0.5 leading-snug">
                          Multi-column dashboard, persistent sidebar, spacious 2-column examination arena.
                        </p>
                      </div>
                    </button>

                    {/* Mobile / Tablet Experience Card */}
                    <button
                      type="button"
                      onClick={() => handleSelectExperienceMode('mobile')}
                      className={`p-3 rounded-xl border text-left flex items-start gap-3 transition-all cursor-pointer ${
                        experienceMode === 'mobile'
                          ? 'bg-teal-100/90 border-teal-500 ring-2 ring-teal-500/30 text-teal-950 shadow-xs'
                          : 'bg-white/80 hover:bg-white border-teal-200 text-slate-700'
                      }`}
                    >
                      <div className={`p-2 rounded-lg shrink-0 ${experienceMode === 'mobile' ? 'bg-teal-600 text-white' : 'bg-teal-100 text-teal-700'}`}>
                        <Smartphone className="w-4 h-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-black text-slate-900">Mobile / Tablet</span>
                          {experienceMode === 'mobile' && <CheckCircle2 className="w-3.5 h-3.5 text-teal-600 shrink-0" />}
                        </div>
                        <p className="text-[10px] text-slate-600 mt-0.5 leading-snug">
                          Compact touch-friendly flow, slide-in drawer, focused single-column reading.
                        </p>
                      </div>
                    </button>
                  </div>
                </div>

                <div className="text-[11px] font-black uppercase tracking-wider text-slate-400 pt-1">
                  MCQ Practice Screen Width Constraint
                </div>

                <div className="grid grid-cols-2 gap-2 sm:gap-3">
                  {[
                    {
                      id: 'small' as const,
                      title: 'Small Screen',
                      badge: 'S',
                      width: 'Max 576px',
                      desc: 'Compact phone-width layout with tighter margins.',
                      icon: Smartphone,
                    },
                    {
                      id: 'medium' as const,
                      title: 'Medium Screen',
                      badge: 'M',
                      width: 'Max 768px',
                      desc: 'Balanced tablet-width layout with comfortable targets.',
                      icon: Tablet,
                    },
                    {
                      id: 'large' as const,
                      title: 'Large Screen',
                      badge: 'L',
                      width: 'Max 1024px',
                      desc: 'Spacious desktop-width layout with clear cards.',
                      icon: Laptop,
                    },
                    {
                      id: 'xl' as const,
                      title: 'XL Screen',
                      badge: 'XL',
                      width: 'Max 1560px',
                      desc: 'Expansive widescreen canvas with wide breathing room.',
                      icon: Monitor,
                    },
                  ].map((item) => {
                    const isSelected = screenSize === item.id;
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSelectScreenSize(item.id)}
                        className={`p-2.5 sm:p-3.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                          isSelected
                            ? 'border-purple-600 bg-gradient-to-br from-[#F5D0E6] via-[#E5CCFF] to-[#D4DCFF] ring-2 ring-purple-500/30 shadow-xs'
                            : 'border-purple-200/85 bg-gradient-to-br from-[#FDF2F8] via-[#F5EEFF] to-[#ECF0FF] hover:border-purple-300'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className={`p-1.5 sm:p-2 rounded-lg shrink-0 ${isSelected ? 'bg-purple-600 text-white' : 'bg-purple-500/15 text-purple-800'}`}>
                              <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                            </span>
                            <div className="min-w-0">
                              <h5 className="text-xs font-bold text-slate-900 truncate">{item.title}</h5>
                              <span className="text-[10px] sm:text-[11px] font-semibold text-purple-900/75 tabular-nums block truncate">{item.width}</span>
                            </div>
                          </div>
                          <span className={`text-[11px] font-black shrink-0 ${isSelected ? 'text-purple-800' : 'text-purple-400'}`}>
                            {item.badge}
                          </span>
                        </div>
                        <p className="text-[10px] sm:text-[11px] text-purple-950/75 leading-snug line-clamp-2">{item.desc}</p>
                      </button>
                    );
                  })}
                </div>

                <div className="p-3 sm:p-3.5 rounded-xl bg-gradient-to-r from-[#FDF2F8] via-[#F5EEFF] to-[#ECF0FF] border border-purple-200/85 flex items-center gap-2.5">
                  <span className="p-2 rounded-lg bg-amber-100 text-amber-800 shrink-0">
                    <Columns2 className="h-4 w-4" />
                  </span>
                  <div className="space-y-0.5">
                    <h5 className="text-xs font-bold text-slate-900">
                      Desktop Split Explanations · Active
                    </h5>
                    <p className="text-[11px] text-purple-950/75 leading-snug">
                      Explanations render on the left while questions and options stay anchored on the right in desktop practice mode.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 6: RESET SUBJECT PROGRESS */}
            {activeTab === 'reset' && (
              <div className="space-y-3 animate-in fade-in duration-150">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">Reset Subject Progress</h4>
                    <p className="text-[11px] text-slate-600">
                      Select subjects to clear practice history and completed set markers.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={handleSelectAllSubjects}
                      className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#FFE8EA] to-[#FFECE5] border border-rose-200 hover:border-rose-300 text-rose-900 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <CheckSquare className="h-3.5 w-3.5 text-rose-600" />
                      <span>Select All</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleDeselectAllSubjects}
                      className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#FFE8EA] to-[#FFECE5] border border-rose-200 hover:border-rose-300 text-rose-900 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Square className="h-3.5 w-3.5 text-rose-600" />
                      <span>Clear</span>
                    </button>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-gradient-to-r from-[#FFE4E6] via-[#FFE9E2] to-[#FFE4EA] border border-rose-300/80 flex items-start gap-2.5">
                  <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                  <p className="text-xs text-rose-950 leading-relaxed">
                    Resetting permanently clears practice attempt records and completion flags for selected subjects. Your subscription and account remain untouched.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2 sm:gap-2.5">
                  {availableSubjects.map((subj) => {
                    const isSelected = selectedSubjectIds.includes(subj.id);
                    const hasHistory = checkSubjectHasHistory(subj.id);
                    const unitCount = subj.units?.length || 0;

                    return (
                      <div
                        key={subj.id}
                        onClick={() => handleToggleSubjectSelect(subj.id)}
                        className={`p-2.5 sm:p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-2 ${
                          isSelected
                            ? 'border-rose-500 bg-gradient-to-br from-[#FFD1D7] via-[#FFD9CC] to-[#FAD3E1] ring-1 ring-rose-500/30'
                            : 'border-rose-200/85 bg-gradient-to-br from-[#FFF4F6] via-[#FFECE6] to-[#FFE8EF] hover:border-rose-300'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <div
                            className={`h-4.5 w-4.5 sm:h-5 sm:w-5 rounded-md flex items-center justify-center shrink-0 border transition-colors ${
                              isSelected
                                ? 'bg-rose-600 border-rose-600 text-white'
                                : 'bg-[#FFF9FA] border-rose-300 text-transparent'
                            }`}
                          >
                            <Check className="h-3 w-3 sm:h-3.5 sm:w-3.5 stroke-[3]" />
                          </div>
                          <div className="min-w-0">
                            <h5 className="text-[11px] sm:text-xs font-bold text-slate-900 truncate">{subj.name}</h5>
                            <p className="text-[10px] sm:text-[11px] text-rose-900/75 tabular-nums truncate">
                              {unitCount} {unitCount === 1 ? 'unit' : 'units'} · {hasHistory ? 'Recorded' : 'Clean'}
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="pt-2 flex items-center justify-between gap-3 border-t border-rose-200/80">
                  <span className="text-xs font-medium text-rose-950/75 tabular-nums">
                    {selectedSubjectIds.length === 0
                      ? 'Select at least 1 subject'
                      : `${selectedSubjectIds.length} ${selectedSubjectIds.length === 1 ? 'subject' : 'subjects'} selected`}
                  </span>

                  <button
                    type="button"
                    disabled={selectedSubjectIds.length === 0}
                    onClick={() => setIsConfirmModalOpen(true)}
                    className={`px-3.5 sm:px-4 py-2 rounded-lg font-bold text-xs transition-colors flex items-center gap-1.5 cursor-pointer ${
                      selectedSubjectIds.length > 0
                        ? 'bg-rose-600 hover:bg-rose-700 text-white'
                        : 'bg-rose-200/70 text-rose-400 cursor-not-allowed'
                    }`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Reset Progress ({selectedSubjectIds.length})</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* RIGHT ZONE: STICKY LIVE STUDY CARD PREVIEW (Hidden on Appearance Studio tab which includes its own dedicated interactive studio preview) */}
          {activeTab !== 'theme' && (
          <div className="lg:col-span-5 lg:sticky lg:top-0">
            <div className="p-4 rounded-2xl bg-[#EEF3FF] text-slate-900 border border-indigo-200/90 shadow-xs space-y-3">
              <div className="flex items-center justify-between border-b border-indigo-200/80 pb-2.5">
                <div className="flex items-center gap-2">
                  <Eye className="h-4 w-4 text-indigo-600" />
                  <span className="text-xs font-bold text-slate-900">
                    Live Study Card Preview
                  </span>
                </div>
                <span className="text-[11px] text-indigo-700 font-semibold tabular-nums">
                  {activePreset.name} · {sizeLabels[settings.fontSize].px}
                </span>
              </div>

              <div
                className="bg-[#E5ECFF]/80 p-3.5 rounded-xl border border-indigo-200/80 space-y-3"
                style={{ fontFamily: activePreset.fontFamilyCSS }}
              >
                {/* Question Prompt */}
                <div
                  className="space-y-1.5 p-3.5 rounded-lg"
                  style={{ background: appearance.questionBg, color: appearance.questionText }}
                >
                  <span
                    className="text-[11px] font-bold block opacity-75"
                    style={{ color: appearance.questionText }}
                  >
                    Sample Question #14 · Indian Polity
                  </span>
                  <p className="font-bold leading-relaxed text-sm">
                    According to which Article of the Indian Constitution does the President have the power to proclaim a National Emergency?
                  </p>
                </div>

                {/* Sample Options */}
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: 'A', text: 'Article 352', correct: true },
                    { id: 'B', text: 'Article 356', correct: false },
                    { id: 'C', text: 'Article 360', correct: false },
                    { id: 'D', text: 'Article 368', correct: false },
                  ].map((opt) => (
                    <div
                      key={opt.id}
                      className={`p-2.5 rounded-lg border flex items-center gap-2 ${
                        opt.correct ? 'bg-emerald-100 border-emerald-400 text-emerald-950' : ''
                      }`}
                      style={!opt.correct ? {
                        background: appearance.optionsBg,
                        borderColor: `${appearance.optionsText}20`,
                        color: appearance.optionsText
                      } : {}}
                    >
                      <span
                        className="h-5 w-5 rounded-md text-[11px] font-bold flex items-center justify-center shrink-0"
                        style={{
                          background: opt.correct ? '#10b981' : appearance.accentColor,
                          color: '#ffffff'
                        }}
                      >
                        {opt.id}
                      </span>
                      <span className="text-xs font-semibold truncate">{opt.text}</span>
                    </div>
                  ))}
                </div>

                {/* Explanation Card */}
                <div
                  className="p-3 rounded-lg border text-xs space-y-1"
                  style={{
                    background: appearance.explanationBg,
                    color: appearance.explanationText,
                    borderColor: `${appearance.accentColor}30`
                  }}
                >
                  <p className="font-bold text-xs" style={{ color: appearance.accentColor }}>
                    Explanation · Verified Answer
                  </p>
                  <p className="leading-relaxed opacity-90">
                    Article 352 allows National Emergency on grounds of war, external aggression or armed rebellion. Article 356 deals with President's Rule and Article 360 with Financial Emergency.
                  </p>
                </div>
              </div>
            </div>
          </div>
          )}

          </div>
        </div>
      </div>

      {/* Confirmation Modal Overlay */}
      {isConfirmModalOpen && (
        <div className="fixed inset-0 z-60 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center gap-3 text-rose-600">
              <div className="h-9 w-9 rounded-xl bg-rose-100 flex items-center justify-center shrink-0">
                <Trash2 className="h-4 w-4" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-900">Confirm Resetting Progress?</h4>
                <p className="text-xs text-slate-500">This action cannot be undone.</p>
              </div>
            </div>

            <p className="text-xs text-slate-700 leading-relaxed">
              Are you sure you want to clear practice records and completion marks for <strong>{selectedSubjectIds.length}</strong> subject(s)?
            </p>

            <ul className="bg-slate-50 rounded-xl p-3 border border-slate-200 space-y-1 max-h-36 overflow-y-auto text-xs font-semibold text-slate-800">
              {selectedSubjectIds.map((sId) => {
                const subjObj = availableSubjects.find((s) => s.id === sId);
                return (
                  <li key={sId} className="truncate">
                    • {subjObj?.name || sId}
                  </li>
                );
              })}
            </ul>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setIsConfirmModalOpen(false)}
                className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleExecuteResetProgress}
                className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Confirm & Erase</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
}
