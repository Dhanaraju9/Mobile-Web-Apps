import React, { useState, useEffect } from 'react';
import { 
  X, 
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

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeApp?: AppConfig;
  subjects?: Subject[];
  onResetSubjectProgress?: (subjectIds: string[]) => void;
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
}: SettingsModalProps) {
  const [settings, setSettings] = useState<FontSettings>(getSavedFontSettings);
  const { settings: appearance } = useMcqAppearance();
  const [activeTab, setActiveTab] = useState<'font' | 'size' | 'theme' | 'spacing' | 'screensize' | 'reset'>('font');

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
    }
  }, [isOpen]);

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
    const appId = activeApp?.id || 'andhra-pradesh-appsc-group-2-en';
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

    const appId = activeApp?.id || 'andhra-pradesh-appsc-group-2-en';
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

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 8 }}
      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
      className="fixed inset-0 z-50 w-screen h-[100dvh] bg-[#F8FAFC] flex flex-col overflow-hidden font-sans"
    >
      {/* COMPACT FULL-SCREEN TOP BAR */}
      <header className="shrink-0 bg-white border-b border-slate-200 px-4 sm:px-8 py-2.5 sm:py-3">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
              title="Back"
            >
              <X className="h-3.5 w-3.5" />
              <span>Back</span>
            </button>

            <div className="min-w-0">
              <h3 className="text-base sm:text-lg font-black text-slate-900 tracking-tight leading-tight truncate">
                Display & Typography
              </h3>
              <p className="text-[11px] text-slate-500 font-medium truncate tabular-nums">
                {activePreset.name} · {sizeLabels[settings.fontSize].px} · {lineHeightLabels[settings.lineHeight].val} line spacing
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleReset}
              className="px-3 py-1.5 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-slate-200 transition-colors text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              title="Reset to Default Settings"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Reset</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
            >
              Done & Save
            </button>
          </div>
        </div>
      </header>

      {/* COMPACT TAB NAVIGATION BAR */}
      <nav className="shrink-0 bg-white border-b border-slate-200/80 px-4 sm:px-8 py-2">
        <div className="max-w-6xl mx-auto flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {[
            { id: 'font' as const, label: `Fonts (${FONT_PRESETS.length})`, icon: Type },
            { id: 'size' as const, label: `Text Size · ${sizeLabels[settings.fontSize].px}`, icon: ZoomIn, domId: 'tab-size' },
            { id: 'theme' as const, label: 'Q&A Themes', icon: Palette, domId: 'tab-theme' },
            { id: 'spacing' as const, label: 'Spacing', icon: AlignLeft },
            { id: 'screensize' as const, label: `Screen · ${screenSize.toUpperCase()}`, icon: Monitor },
            { id: 'reset' as const, label: selectedSubjectIds.length > 0 ? `Reset Progress (${selectedSubjectIds.length})` : 'Reset Progress', icon: RotateCcw, danger: true },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                id={tab.domId}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                  tab.danger
                    ? isActive
                      ? 'bg-rose-600 text-white'
                      : 'text-rose-700 hover:bg-rose-50'
                    : isActive
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Success Toast Banner */}
      {resetToastMessage && (
        <div className="shrink-0 px-4 sm:px-8 pt-3">
          <div className="max-w-6xl mx-auto p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-950 text-xs font-semibold flex items-center justify-between">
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

      {/* TWO-ZONE FULL-SCREEN CONTENT: CONTROLS + LIVE STUDY PREVIEW */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-8 py-4 sm:py-5">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">

          {/* LEFT ZONE: COMPACT SETTINGS CONTROLS */}
          <div className="lg:col-span-7 space-y-4">

            {/* TAB 1: FONT FAMILIES */}
            {activeTab === 'font' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">Exam Reading Font</h4>
                    <p className="text-xs text-slate-500">Choose a typeface built for extended MCQ sessions</p>
                  </div>
                  <span className="text-xs font-semibold text-orange-700">
                    Active: {activePreset.name}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {FONT_PRESETS.map((preset) => {
                    const isSelected = settings.fontFamily === preset.id;
                    return (
                      <div
                        key={preset.id}
                        onClick={() => updateSetting('fontFamily', preset.id)}
                        className={`p-3.5 rounded-xl border transition-colors cursor-pointer flex flex-col justify-between gap-2.5 ${
                          isSelected
                            ? 'border-orange-500 bg-orange-50/40 ring-1 ring-orange-500/30'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="text-sm font-bold text-slate-900 truncate">{preset.name}</span>
                              {isSelected && <CheckCircle2 className="h-4 w-4 text-orange-600 shrink-0" />}
                            </div>
                            <span className="text-[11px] font-medium text-slate-500 shrink-0">
                              {preset.tag}
                            </span>
                          </div>

                          <div
                            className="px-2.5 py-2 rounded-lg bg-slate-50 border border-slate-200/70"
                            style={{ fontFamily: preset.fontFamilyCSS }}
                          >
                            <p className="text-xs font-semibold text-slate-800 line-clamp-2">
                              {preset.sampleEn}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1 border-t border-slate-100">
                          <span className="truncate">{preset.nativeName}</span>
                          <span className="font-semibold text-slate-700 shrink-0 ml-2">{preset.recommendedFor}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* TAB 2: TEXT SIZE & SCALING */}
            {activeTab === 'size' && (
              <div className="space-y-4">
                <div className="p-3.5 rounded-xl bg-white border border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <div>
                    <span className="text-xs font-bold text-slate-900 block">Quick MCQ Scale (A− / A+)</span>
                    <span className="text-[11px] text-slate-500">Applies immediately across questions, options & explanations</span>
                  </div>
                  <McqFontControls variant="light" />
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {(Object.keys(sizeLabels) as FontSizeScale[]).map((scaleKey) => {
                    const isSelected = settings.fontSize === scaleKey;
                    const item = sizeLabels[scaleKey];
                    return (
                      <button
                        key={scaleKey}
                        type="button"
                        onClick={() => updateSetting('fontSize', scaleKey)}
                        className={`p-3 rounded-xl border text-left transition-colors cursor-pointer flex flex-col justify-between ${
                          isSelected
                            ? 'border-orange-500 bg-orange-50/40 ring-1 ring-orange-500/30'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-900">{item.name}</span>
                          {isSelected && <Check className="h-3.5 w-3.5 text-orange-600" />}
                        </div>
                        <div className="my-1.5 text-center py-1.5 bg-slate-50 rounded-lg border border-slate-100">
                          <span
                            className="font-bold text-slate-800"
                            style={{
                              fontSize: scaleKey === 'small' ? '13px' : scaleKey === 'default' ? '15px' : scaleKey === 'medium' ? '17px' : scaleKey === 'large' ? '19px' : '21px'
                            }}
                          >
                            Aa
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-500 font-semibold text-center tabular-nums">{item.px}</p>
                      </button>
                    );
                  })}
                </div>

                <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                      <Bold className="h-3.5 w-3.5 text-orange-600" />
                      Text Weight
                    </span>
                    <span className="text-xs font-medium text-slate-500 capitalize">{settings.fontWeight}</span>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: 'regular', name: 'Regular · 400', desc: 'Light strokes' },
                      { id: 'medium', name: 'Medium · 500', desc: 'Balanced clarity' },
                      { id: 'bold', name: 'Strong · 600', desc: 'Crisp visibility' },
                    ].map((w) => (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() => updateSetting('fontWeight', w.id as FontWeightPreference)}
                        className={`p-2.5 rounded-lg border text-center transition-colors cursor-pointer ${
                          settings.fontWeight === w.id
                            ? 'border-orange-500 bg-orange-50/40 text-orange-950'
                            : 'border-slate-200 bg-slate-50/60 text-slate-700 hover:bg-white'
                        }`}
                      >
                        <p className="text-xs font-bold tabular-nums">{w.name}</p>
                        <p className="text-[10px] text-slate-500 mt-0.5">{w.desc}</p>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: Q&A APPEARANCE THEMES */}
            {activeTab === 'theme' && (
              <div className="bg-white rounded-xl p-4 border border-slate-200">
                <McqThemeCustomizer />
              </div>
            )}

            {/* TAB 4: SPACING & CONTRAST */}
            {activeTab === 'spacing' && (
              <div className="space-y-4">
                <div className="bg-white rounded-xl p-4 border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-slate-900">Line Height & Vertical Rhythm</h4>
                    <span className="text-xs font-semibold text-orange-700 tabular-nums">{lineHeightLabels[settings.lineHeight].val}</span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {(Object.keys(lineHeightLabels) as LineHeightScale[]).map((lhKey) => {
                      const isSelected = settings.lineHeight === lhKey;
                      const item = lineHeightLabels[lhKey];
                      return (
                        <button
                          key={lhKey}
                          type="button"
                          onClick={() => updateSetting('lineHeight', lhKey)}
                          className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                            isSelected
                              ? 'border-orange-500 bg-orange-50/40 ring-1 ring-orange-500/30'
                              : 'border-slate-200 bg-slate-50/50 hover:bg-white'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-xs font-bold text-slate-900">{item.name}</span>
                            <span className="text-[11px] font-bold text-orange-700 tabular-nums">{item.val}</span>
                          </div>
                          <p className="text-[11px] text-slate-500 mt-1">{item.desc}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-white border border-slate-200 flex items-center justify-between gap-4">
                  <div className="space-y-0.5">
                    <span className="text-xs font-bold text-slate-900 block">High-Contrast Text Mode</span>
                    <p className="text-xs text-slate-500">
                      Maximizes foreground/background contrast for daylight or outdoor reading.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => updateSetting('highContrastText', !settings.highContrastText)}
                    className={`w-11 h-6 rounded-full p-0.5 transition-colors cursor-pointer shrink-0 ${
                      settings.highContrastText ? 'bg-orange-600' : 'bg-slate-300'
                    }`}
                    aria-label="Toggle High-Contrast Text Mode"
                  >
                    <div
                      className={`w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                        settings.highContrastText ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              </div>
            )}

            {/* TAB 5: MCQ PRACTICE SCREEN SIZE */}
            {activeTab === 'screensize' && (
              <div className="space-y-4 animate-in fade-in duration-150">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    {
                      id: 'small' as const,
                      title: 'Small Screen',
                      badge: 'S',
                      width: 'Max 576px',
                      desc: 'Compact phone-width layout with tighter margins and focused vertical reading.',
                      icon: Smartphone,
                    },
                    {
                      id: 'medium' as const,
                      title: 'Medium Screen',
                      badge: 'M',
                      width: 'Max 768px',
                      desc: 'Balanced tablet-width layout with natural line length and comfortable touch targets.',
                      icon: Tablet,
                    },
                    {
                      id: 'large' as const,
                      title: 'Large Screen',
                      badge: 'L',
                      width: 'Max 1024px',
                      desc: 'Spacious desktop-width layout with prominent question and option cards.',
                      icon: Laptop,
                    },
                    {
                      id: 'xl' as const,
                      title: 'XL Screen',
                      badge: 'XL',
                      width: 'Max 1560px',
                      desc: 'Expansive widescreen canvas with maximum breathing room and grand typography.',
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
                        className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer flex flex-col justify-between gap-2.5 ${
                          isSelected
                            ? 'border-indigo-600 bg-indigo-50/40 ring-1 ring-indigo-500/30'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <span className={`p-2 rounded-lg ${isSelected ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-700'}`}>
                              <Icon className="h-4 w-4" />
                            </span>
                            <div>
                              <h5 className="text-xs font-bold text-slate-900">{item.title}</h5>
                              <span className="text-[11px] font-medium text-slate-500 tabular-nums">{item.width}</span>
                            </div>
                          </div>
                          <span className={`text-xs font-bold ${isSelected ? 'text-indigo-700' : 'text-slate-400'}`}>
                            {item.badge}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-600 leading-relaxed">{item.desc}</p>
                      </button>
                    );
                  })}
                </div>

                <div className="p-3.5 rounded-xl bg-white border border-slate-200 flex items-center gap-3">
                  <span className="p-2 rounded-lg bg-amber-50 text-amber-700 shrink-0">
                    <Columns2 className="h-4 w-4" />
                  </span>
                  <div className="space-y-0.5">
                    <h5 className="text-xs font-bold text-slate-900">
                      Desktop Split Explanations · Active
                    </h5>
                    <p className="text-[11px] text-slate-500 leading-relaxed">
                      Explanations render on the left while questions and options stay anchored on the right in desktop practice mode.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 6: RESET SUBJECT PROGRESS */}
            {activeTab === 'reset' && (
              <div className="space-y-4 animate-in fade-in duration-150">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">Reset Subject Progress</h4>
                    <p className="text-xs text-slate-500">
                      Select subjects to clear practice history and completed set markers.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={handleSelectAllSubjects}
                      className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-slate-800 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <CheckSquare className="h-3.5 w-3.5 text-slate-600" />
                      <span>Select All</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleDeselectAllSubjects}
                      className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-slate-800 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Square className="h-3.5 w-3.5 text-slate-600" />
                      <span>Clear</span>
                    </button>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-rose-50/70 border border-rose-200 flex items-start gap-2.5">
                  <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                  <p className="text-xs text-rose-900 leading-relaxed">
                    Resetting permanently clears practice attempt records and completion flags for selected subjects. Your subscription and account remain untouched.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {availableSubjects.map((subj) => {
                    const isSelected = selectedSubjectIds.includes(subj.id);
                    const hasHistory = checkSubjectHasHistory(subj.id);
                    const unitCount = subj.units?.length || 0;

                    return (
                      <div
                        key={subj.id}
                        onClick={() => handleToggleSubjectSelect(subj.id)}
                        className={`p-3 rounded-xl border transition-colors cursor-pointer flex items-center justify-between gap-2.5 ${
                          isSelected
                            ? 'border-rose-500 bg-rose-50/50'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            className={`h-5 w-5 rounded-md flex items-center justify-center shrink-0 border transition-colors ${
                              isSelected
                                ? 'bg-rose-600 border-rose-600 text-white'
                                : 'bg-slate-50 border-slate-300 text-transparent'
                            }`}
                          >
                            <Check className="h-3.5 w-3.5 stroke-[3]" />
                          </div>
                          <div className="min-w-0">
                            <h5 className="text-xs font-bold text-slate-900 truncate">{subj.name}</h5>
                            <p className="text-[11px] text-slate-500 tabular-nums">
                              {unitCount} {unitCount === 1 ? 'unit' : 'units'} · {hasHistory ? 'Has recorded progress' : 'Clean history'}
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="pt-2 flex items-center justify-between gap-3 border-t border-slate-200">
                  <span className="text-xs font-medium text-slate-500 tabular-nums">
                    {selectedSubjectIds.length === 0
                      ? 'Select at least 1 subject'
                      : `${selectedSubjectIds.length} ${selectedSubjectIds.length === 1 ? 'subject' : 'subjects'} selected`}
                  </span>

                  <button
                    type="button"
                    disabled={selectedSubjectIds.length === 0}
                    onClick={() => setIsConfirmModalOpen(true)}
                    className={`px-4 py-2 rounded-lg font-bold text-xs transition-colors flex items-center gap-1.5 cursor-pointer ${
                      selectedSubjectIds.length > 0
                        ? 'bg-rose-600 hover:bg-rose-700 text-white'
                        : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Reset Progress ({selectedSubjectIds.length})</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* RIGHT ZONE: STICKY LIVE STUDY CARD PREVIEW */}
          <div className="lg:col-span-5 lg:sticky lg:top-0">
            <div className="p-4 rounded-2xl bg-slate-900 text-white border border-slate-800 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
                <div className="flex items-center gap-2">
                  <Eye className="h-4 w-4 text-amber-400" />
                  <span className="text-xs font-bold text-slate-100">
                    Live Study Card Preview
                  </span>
                </div>
                <span className="text-[11px] text-slate-400 font-medium tabular-nums">
                  {activePreset.name} · {sizeLabels[settings.fontSize].px}
                </span>
              </div>

              <div
                className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 space-y-3"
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
                        opt.correct ? 'bg-emerald-950/60 border-emerald-500/50 text-emerald-200' : ''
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
