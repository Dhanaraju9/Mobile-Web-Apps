import React, { useState, useMemo } from 'react';
import {
  Palette,
  RotateCcw,
  Check,
  Sparkles,
  Type,
  Layout,
  Sliders,
  Zap,
  Eye,
  Plus,
  Copy,
  Trash2,
  Star,
  Download,
  Upload,
  Edit3,
  Volume2,
  Vibrate,
  ChevronDown,
  ChevronUp,
  Layers,
  X,
  Minus,
} from 'lucide-react';
import {
  useMcqAppearance,
  DEFAULT_MCQ_APPEARANCE,
  GRADIENT_PRESETS,
  MCQ_FONT_FAMILY_MAP,
  McqAppearanceSettings,
  McqAppearancePreset,
  McqFontFamilyChoice,
  CardShadowIntensity,
  CardSpacingScale,
  CardPaddingScale,
  DensityMode,
  CardVisualStyle,
  CardBgMode,
  OptionHoverEffect,
  LetterSpacingMode,
  TypographyModePreset,
  QuestionAlignment,
  QuestionNumberPlacement,
  TimerPlacement,
  ProgressBarPlacement,
  ExplanationPlacement,
  HeaderStyleMode,
  BackgroundPattern,
  CelebrationIntensity,
  TapFeedbackStyle,
  SelectionAnimationStyle,
  CorrectRevealStyle,
  ExplanationDisplayStyle,
  hexToRgb,
  rgbToHex,
  isGradientValue,
  extractPrimaryHex,
  playPracticeSound,
  triggerPracticeHaptic,
} from '../lib/mcqAppearanceStore';
import { PracticeAppearancePreview } from './PracticeAppearancePreview';

type StudioTab = 'themes' | 'colors' | 'layout' | 'typography' | 'interactions' | 'effects' | 'preview';

interface McqThemeCustomizerProps {
  isCompact?: boolean;
  isDesktopMode?: boolean;
}

interface ColorTokenConfig {
  key: keyof McqAppearanceSettings;
  label: string;
  desc: string;
  group: 'surfaces' | 'feedback' | 'chrome';
  supportsGradient?: boolean;
  quickSwatches: string[];
}

const COLOR_TOKENS: ColorTokenConfig[] = [
  {
    key: 'accentColor',
    label: 'Primary Accent',
    desc: 'Active buttons, indicators & highlights',
    group: 'chrome',
    quickSwatches: ['#4f46e5', '#7c3aed', '#2563eb', '#059669', '#ea580c', '#e11d48', '#0891b2', '#eab308'],
  },
  {
    key: 'secondaryAccent',
    label: 'Secondary Accent',
    desc: 'Gradient companions & progress shimmer',
    group: 'chrome',
    quickSwatches: ['#ec4899', '#d946ef', '#0ea5e9', '#14b8a6', '#f59e0b', '#a855f7', '#fb7185'],
  },
  {
    key: 'screenBg',
    label: 'Practice Screen Background',
    desc: 'Canvas behind MCQ cards',
    group: 'surfaces',
    supportsGradient: true,
    quickSwatches: ['#f8fafc', '#ffffff', '#f5f3ff', '#f0f9ff', '#f0fdf4', '#fffaf5', '#09090b', '#030712'],
  },
  {
    key: 'questionBg',
    label: 'Question Card Background',
    desc: 'Prompt surface color or gradient',
    group: 'surfaces',
    supportsGradient: true,
    quickSwatches: ['#ffffff', '#0f172a', '#4c1d95', '#1e3a8a', '#064e3b', '#ea580c', '#9f1239', '#0e7490'],
  },
  {
    key: 'questionText',
    label: 'Question Text',
    desc: 'High-contrast question foreground',
    group: 'surfaces',
    quickSwatches: ['#ffffff', '#0f172a', '#1e293b', '#fef3c7', '#f8fafc', '#3b0764'],
  },
  {
    key: 'optionsBg',
    label: 'Option Card Background',
    desc: 'Unselected option container surface',
    group: 'surfaces',
    supportsGradient: true,
    quickSwatches: ['#ffffff', '#f8fafc', '#faf5ff', '#eff6ff', '#ecfdf5', '#fff7ed', '#111827', '#1e293b'],
  },
  {
    key: 'optionsText',
    label: 'Option Text',
    desc: 'Readable answer text color',
    group: 'surfaces',
    quickSwatches: ['#0f172a', '#1e293b', '#3b0764', '#1e3a8a', '#064e3b', '#7c2d12', '#e2e8f0', '#f8fafc'],
  },
  {
    key: 'explanationBg',
    label: 'Explanation Panel Background',
    desc: 'Concept notes & solution surface',
    group: 'surfaces',
    supportsGradient: true,
    quickSwatches: ['#fffdf7', '#f8fafc', '#f5f3ff', '#f0f9ff', '#f0fdf4', '#0f172a', '#1c1917'],
  },
  {
    key: 'explanationText',
    label: 'Explanation Text',
    desc: 'Detailed solution copy color',
    group: 'surfaces',
    quickSwatches: ['#0f172a', '#1e293b', '#2e1065', '#0c4a6e', '#052e16', '#f1f5f9', '#fde68a'],
  },
  {
    key: 'selectedOptionBg',
    label: 'Selected Option Surface',
    desc: 'Highlighted state when picking an option',
    group: 'feedback',
    quickSwatches: ['#eef2ff', '#ede9fe', '#dbeafe', '#d1fae5', '#ffedd5', '#ffe4e6', '#1e1b4b'],
  },
  {
    key: 'correctColor',
    label: 'Correct Answer Color',
    desc: 'Success highlight & checkmark accent',
    group: 'feedback',
    quickSwatches: ['#10b981', '#059669', '#16a34a', '#22c55e', '#0d9488', '#15803d'],
  },
  {
    key: 'incorrectColor',
    label: 'Incorrect Answer Color',
    desc: 'Error highlight for wrong selections',
    group: 'feedback',
    quickSwatches: ['#ef4444', '#dc2626', '#e11d48', '#f43f5e', '#b91c1c', '#be123c'],
  },
  {
    key: 'bookmarkColor',
    label: 'Bookmark Color',
    desc: 'Active saved question indicator',
    group: 'chrome',
    quickSwatches: ['#f59e0b', '#eab308', '#d97706', '#f97316', '#ec4899', '#8b5cf6'],
  },
  {
    key: 'timerColor',
    label: 'Timer Color',
    desc: 'Practice stopwatch readout tint',
    group: 'chrome',
    quickSwatches: ['#334155', '#4f46e5', '#6d28d9', '#1d4ed8', '#047857', '#c2410c', '#22d3ee', '#fbbf24'],
  },
  {
    key: 'progressColor',
    label: 'Progress Indicator Color',
    desc: 'Completion bar fill tone',
    group: 'chrome',
    quickSwatches: ['#4f46e5', '#8b5cf6', '#2563eb', '#10b981', '#f97316', '#e11d48', '#06b6d4', '#eab308'],
  },
  {
    key: 'borderColor',
    label: 'Card Border Color',
    desc: 'Subtle edges around cards & options',
    group: 'chrome',
    quickSwatches: ['#cbd5e1', '#e2e8f0', '#ddd6fe', '#bfdbfe', '#a7f3d0', '#fed7aa', '#334155', '#52525b'],
  },
];

// Reusable Toggle Row (Daylight Premium Pastel Card — Zero White, Zero Dark)
const StudioToggle: React.FC<{
  label: string;
  description: string;
  checked: boolean;
  onChange: (val: boolean) => void;
  accentColor: string;
  darkStudio?: boolean;
}> = ({ label, description, checked, onChange, accentColor }) => (
  <div className="p-2.5 sm:p-3 rounded-xl border border-indigo-200/90 bg-gradient-to-br from-[#F0F4FF] via-[#E9EEFF] to-[#E3EAFF] flex items-center justify-between gap-2.5 transition-colors hover:border-indigo-300">
    <div className="min-w-0">
      <p className="text-[11px] sm:text-xs font-bold leading-snug text-slate-900">
        {label}
      </p>
      <p className="text-[10px] sm:text-[11px] leading-snug mt-0.5 text-slate-600 line-clamp-2">
        {description}
      </p>
    </div>
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="w-10 sm:w-11 h-5.5 sm:h-6 rounded-full p-0.5 transition-colors cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500"
      style={{ background: checked ? accentColor : '#b8c7f2' }}
    >
      <div
        className={`w-4.5 sm:w-5 h-4.5 sm:h-5 rounded-full bg-[#F8FAFF] shadow-xs transition-transform duration-150 ${
          checked ? 'translate-x-4.5 sm:translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  </div>
);

// Reusable Segmented Control (Daylight Pastel Rail)
function SegmentedControl<T extends string | number>({
  label,
  options,
  value,
  onChange,
  accentColor,
}: {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (val: T) => void;
  accentColor: string;
  darkStudio?: boolean;
}) {
  return (
    <div className="space-y-1.5">
      <span className="text-xs font-bold block text-slate-800">
        {label}
      </span>
      <div
        className="grid gap-1 p-1 rounded-xl border bg-[#DCE5FF]/85 border-indigo-200/90"
        style={{ gridTemplateColumns: `repeat(${Math.min(options.length, 4)}, minmax(0, 1fr))` }}
      >
        {options.map((opt) => {
          const active = value === opt.value;
          return (
            <button
              key={String(opt.value)}
              type="button"
              onClick={() => onChange(opt.value)}
              className={`px-2 py-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer truncate ${
                active
                  ? 'text-white shadow-xs'
                  : 'text-slate-700 hover:text-indigo-950 hover:bg-[#EEF3FF]'
              }`}
              style={active ? { background: accentColor } : undefined}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// High-Visibility Interactive Slider Row (Clearly Visible Bar, Gradient Fill, Thumb & -/+ Step Buttons)
const StudioSlider: React.FC<{
  label: string;
  valueDisplay: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (val: number) => void;
  accentColor: string;
  secondaryAccent?: string;
  darkStudio?: boolean;
}> = ({ label, valueDisplay, min, max, step, value, onChange, accentColor, secondaryAccent }) => {
  const pct = max > min ? Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100)) : 0;
  const fillEnd = secondaryAccent || '#7c3aed';
  const clamp = (n: number) => {
    const decimals = String(step).includes('.') ? String(step).split('.')[1].length : 0;
    const clamped = Math.max(min, Math.min(max, n));
    return Number(clamped.toFixed(decimals));
  };

  return (
    <div className="space-y-2 p-2.5 rounded-xl bg-[#E4ECFF]/80 border border-indigo-200/85">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-extrabold text-slate-900">{label}</span>
        <span
          className="text-[11px] font-mono font-black tabular-nums px-2 py-0.5 rounded-md text-white shadow-2xs"
          style={{ background: `linear-gradient(135deg, ${accentColor}, ${fillEnd})` }}
        >
          {valueDisplay}
        </span>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onChange(clamp(value - step))}
          disabled={value <= min}
          className="h-7 w-7 rounded-lg bg-[#D3DFFF] hover:bg-indigo-200 active:scale-95 disabled:opacity-35 disabled:cursor-not-allowed text-indigo-950 border border-indigo-300/80 flex items-center justify-center shrink-0 cursor-pointer transition-all"
          title={`Decrease ${label}`}
          aria-label={`Decrease ${label}`}
        >
          <Minus className="h-3.5 w-3.5 stroke-[2.5]" />
        </button>

        <div className="relative flex-1 h-7 flex items-center">
          {/* Clearly visible base track bar */}
          <div className="absolute inset-x-0 h-2.5 rounded-full bg-[#C2D1FF] border border-indigo-300/90 shadow-inner overflow-hidden pointer-events-none">
            <div
              className="h-full rounded-full transition-[width] duration-75"
              style={{
                width: `${pct}%`,
                background: `linear-gradient(90deg, ${accentColor}, ${fillEnd})`,
              }}
            />
          </div>

          <input
            type="range"
            min={min}
            max={max}
            step={step}
            value={value}
            onChange={(e) => onChange(parseFloat(e.target.value))}
            aria-label={label}
            className="studio-range-slider relative z-10 w-full"
          />
        </div>

        <button
          type="button"
          onClick={() => onChange(clamp(value + step))}
          disabled={value >= max}
          className="h-7 w-7 rounded-lg bg-[#D3DFFF] hover:bg-indigo-200 active:scale-95 disabled:opacity-35 disabled:cursor-not-allowed text-indigo-950 border border-indigo-300/80 flex items-center justify-center shrink-0 cursor-pointer transition-all"
          title={`Increase ${label}`}
          aria-label={`Increase ${label}`}
        >
          <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
        </button>
      </div>
    </div>
  );
};

// Individual Color Token Card with Picker, HEX, RGB, Gradient Presets & Reset
const ColorTokenEditor: React.FC<{
  token: ColorTokenConfig;
  value: string;
  onChange: (val: string) => void;
  onReset: () => void;
  darkStudio?: boolean;
}> = ({ token, value, onChange, onReset }) => {
  const isGrad = isGradientValue(value);
  const primaryHex = extractPrimaryHex(value, '#4f46e5');
  const rgb = hexToRgb(primaryHex) || { r: 79, g: 70, b: 229 };
  const [hexDraft, setHexDraft] = useState(isGrad ? '' : value);
  const [showGradients, setShowGradients] = useState(false);

  const handleHexInput = (next: string) => {
    setHexDraft(next);
    const trimmed = next.trim();
    if (/^#[0-9a-fA-F]{6}$/.test(trimmed) || /^#[0-9a-fA-F]{3}$/.test(trimmed)) {
      onChange(trimmed);
    }
  };

  const handleRgbChange = (channel: 'r' | 'g' | 'b', raw: string) => {
    const num = parseInt(raw, 10);
    if (isNaN(num)) return;
    const nextRgb = { ...rgb, [channel]: Math.max(0, Math.min(255, num)) };
    const nextHex = rgbToHex(nextRgb.r, nextRgb.g, nextRgb.b);
    setHexDraft(nextHex);
    onChange(nextHex);
  };

  return (
    <div className="p-3 rounded-xl border border-indigo-200/85 bg-[#EEF2FF]/90 space-y-2.5 transition-colors">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-bold truncate text-slate-900">
              {token.label}
            </span>
          </div>
          <p className="text-[10px] truncate mt-0.5 text-slate-600">
            {token.desc}
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {/* Interactive Native Color Picker */}
          <label
            className="relative h-7 w-9 rounded-lg overflow-hidden border border-indigo-300/80 shadow-2xs cursor-pointer block shrink-0"
            title={`Pick color for ${token.label}`}
          >
            <input
              type="color"
              value={primaryHex.length === 4 ? `#${primaryHex[1]}${primaryHex[1]}${primaryHex[2]}${primaryHex[2]}${primaryHex[3]}${primaryHex[3]}` : primaryHex}
              onChange={(e) => {
                setHexDraft(e.target.value);
                onChange(e.target.value);
              }}
              className="absolute -inset-2 w-[160%] h-[160%] opacity-0 cursor-pointer"
            />
            <div className="w-full h-full" style={{ background: value }} />
          </label>

          {/* Individual Reset */}
          <button
            type="button"
            onClick={() => {
              onReset();
              const defVal = String(DEFAULT_MCQ_APPEARANCE[token.key]);
              setHexDraft(isGradientValue(defVal) ? '' : defVal);
            }}
            className="h-7 w-7 rounded-lg flex items-center justify-center transition-colors cursor-pointer bg-[#DDE5FF] hover:bg-indigo-200 text-indigo-800"
            title={`Reset ${token.label}`}
          >
            <RotateCcw className="h-3 w-3" />
          </button>
        </div>
      </div>

      {/* HEX & RGB Controls */}
      <div className="grid grid-cols-12 gap-1.5 items-center">
        <div className="col-span-5">
          <input
            type="text"
            value={isGrad ? 'Gradient' : hexDraft || primaryHex}
            onChange={(e) => handleHexInput(e.target.value)}
            placeholder="#4f46e5"
            aria-label={`${token.label} HEX`}
            className="w-full px-2 py-1 rounded-lg border text-[11px] font-mono font-semibold uppercase focus:outline-none focus:ring-1 focus:ring-indigo-500 bg-[#E4ECFF] border-indigo-200/90 text-slate-900"
          />
        </div>

        <div className="col-span-7 grid grid-cols-3 gap-1">
          {(['r', 'g', 'b'] as const).map((ch) => (
            <div key={ch} className="relative">
              <input
                type="number"
                min={0}
                max={255}
                value={rgb[ch]}
                onChange={(e) => handleRgbChange(ch, e.target.value)}
                aria-label={`${token.label} ${ch.toUpperCase()}`}
                className="w-full pl-3.5 pr-1 py-1 rounded-lg border text-[10px] font-mono font-semibold tabular-nums focus:outline-none focus:ring-1 focus:ring-indigo-500 bg-[#E4ECFF] border-indigo-200/90 text-slate-800"
              />
              <span className="absolute left-1.5 top-1/2 -translate-y-1/2 text-[9px] font-bold uppercase text-indigo-500 pointer-events-none">
                {ch}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Quick Swatches + Optional Gradient Picker */}
      <div className="flex items-center justify-between gap-2 pt-0.5">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
          {token.quickSwatches.map((swatch) => (
            <button
              key={swatch}
              type="button"
              onClick={() => {
                setHexDraft(swatch);
                onChange(swatch);
              }}
              className={`h-5 w-5 rounded-full border shrink-0 transition-transform active:scale-90 cursor-pointer ${
                value.toLowerCase() === swatch.toLowerCase()
                  ? 'ring-2 ring-indigo-500 ring-offset-1 border-white'
                  : 'border-indigo-300/80'
              }`}
              style={{ background: swatch }}
              title={swatch}
            />
          ))}
        </div>

        {token.supportsGradient && (
          <button
            type="button"
            onClick={() => setShowGradients((s) => !s)}
            className="px-2 py-0.5 rounded-md text-[10px] font-bold shrink-0 cursor-pointer transition-colors bg-[#DCE5FF] hover:bg-indigo-200 text-indigo-800"
          >
            {showGradients ? 'Hide Gradients' : 'Gradients'}
          </button>
        )}
      </div>

      {token.supportsGradient && showGradients && (
        <div className="grid grid-cols-5 gap-1.5 pt-1 border-t border-slate-200/40">
          {GRADIENT_PRESETS.map((g) => (
            <button
              key={g.name}
              type="button"
              onClick={() => onChange(g.value)}
              className="h-6 rounded-md border border-white/40 shadow-2xs cursor-pointer transition-transform hover:scale-105 active:scale-95"
              style={{ background: g.value }}
              title={g.name}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export const McqThemeCustomizer: React.FC<McqThemeCustomizerProps> = ({ isCompact = false, isDesktopMode = false }) => {
  const {
    settings,
    updateSetting,
    resetField,
    resetToDefault,
    resetFactoryDefault,
    applyPreset,
    presets,
    customThemes,
    defaultThemeId,
    saveAsCustomTheme,
    updateCustomTheme,
    duplicateTheme,
    deleteCustomTheme,
    markAsDefaultTheme,
    exportAppearanceJson,
    importAppearanceJson,
  } = useMcqAppearance();

  const [studioTab, setStudioTab] = useState<StudioTab>('themes');
  const [studioBackdrop, setStudioBackdrop] = useState<'lavender' | 'sky' | 'mint' | 'champagne' | 'rose'>('lavender');
  const darkStudio = false;
  const [paletteFilter, setPaletteFilter] = useState<'all' | 'vibrant' | 'editorial' | 'dark' | 'minimal'>('all');
  const [colorGroupOpen, setColorGroupOpen] = useState<{ surfaces: boolean; feedback: boolean; chrome: boolean }>({
    surfaces: true,
    feedback: true,
    chrome: true,
  });

  // Custom Theme Profile Manager states
  const [newThemeName, setNewThemeName] = useState('');
  const [newThemeTagline, setNewThemeTagline] = useState('');
  const [showSaveForm, setShowSaveForm] = useState(false);
  const [editingThemeId, setEditingThemeId] = useState<string | null>(null);
  const [editNameDraft, setEditNameDraft] = useState('');
  const [showImportExport, setShowImportExport] = useState(false);
  const [importText, setImportText] = useState('');
  const [studioToast, setStudioToast] = useState<string | null>(null);

  const notify = (msg: string) => {
    setStudioToast(msg);
    setTimeout(() => setStudioToast(null), 3200);
  };

  const filteredPresets = useMemo(() => {
    if (paletteFilter === 'all') return presets;
    return presets.filter((p) => p.category === paletteFilter);
  }, [presets, paletteFilter]);

  const activePresetMatch = useMemo(() => {
    const all = [...customThemes, ...presets];
    return all.find(
      (p) =>
        p.settings.questionBg === settings.questionBg &&
        p.settings.optionsBg === settings.optionsBg &&
        p.settings.accentColor === settings.accentColor
    );
  }, [customThemes, presets, settings]);

  const applyDensityPreset = (density: DensityMode) => {
    if (density === 'compact') {
      updateSetting({
        density: 'compact',
        cardSpacing: 'tight',
        questionPadding: 'compact',
        optionPadding: 'compact',
      });
    } else if (density === 'spacious') {
      updateSetting({
        density: 'spacious',
        cardSpacing: 'relaxed',
        questionPadding: 'spacious',
        optionPadding: 'spacious',
      });
    } else {
      updateSetting({
        density: 'comfortable',
        cardSpacing: 'normal',
        questionPadding: 'normal',
        optionPadding: 'normal',
      });
    }
  };

  const applyTypographyPreset = (preset: TypographyModePreset) => {
    if (preset === 'reading-comfort') {
      updateSetting({
        typographyPreset: 'reading-comfort',
        questionFontScale: 1.15,
        optionFontScale: 1.08,
        explanationFontScale: 1.08,
        mcqLineHeight: 1.75,
        mcqLetterSpacing: 'wide',
        mcqFontWeight: 500,
      });
    } else if (preset === 'compact') {
      updateSetting({
        typographyPreset: 'compact',
        questionFontScale: 0.95,
        optionFontScale: 0.92,
        explanationFontScale: 0.92,
        mcqLineHeight: 1.4,
        mcqLetterSpacing: 'tight',
        mcqFontWeight: 600,
      });
    } else {
      updateSetting({
        typographyPreset: 'standard',
        questionFontScale: 1.05,
        optionFontScale: 1.0,
        explanationFontScale: 1.0,
        mcqLineHeight: 1.55,
        mcqLetterSpacing: 'normal',
        mcqFontWeight: 600,
      });
    }
  };

  const handleSaveCustomTheme = (e: React.FormEvent) => {
    e.preventDefault();
    const created = saveAsCustomTheme(newThemeName, newThemeTagline);
    setNewThemeName('');
    setNewThemeTagline('');
    setShowSaveForm(false);
    notify(`Saved custom theme "${created.name}"`);
  };

  const handleCopyExport = async () => {
    const json = exportAppearanceJson();
    try {
      await navigator.clipboard.writeText(json);
      notify('Theme JSON copied to clipboard');
    } catch {
      setImportText(json);
      notify('Theme JSON ready below to copy');
    }
  };

  const handleDownloadExport = () => {
    const json = exportAppearanceJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `practice-appearance-theme.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Downloaded theme JSON file');
  };

  const handleImportSubmit = () => {
    const res = importAppearanceJson(importText);
    notify(res.message);
    if (res.ok) {
      setImportText('');
      setShowImportExport(false);
    }
  };

  const studioTabs: { id: StudioTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'themes', label: 'Themes', icon: Sparkles },
    { id: 'colors', label: 'Colors', icon: Palette },
    { id: 'layout', label: 'Cards & Layout', icon: Layout },
    { id: 'typography', label: 'Typography', icon: Type },
    { id: 'interactions', label: 'Interactions', icon: Zap },
    { id: 'effects', label: 'Effects', icon: Sliders },
    { id: 'preview', label: 'Preview', icon: Eye },
  ];

  const supportsHaptics = typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';

  const STUDIO_BACKDROPS = [
    {
      id: 'lavender' as const,
      label: 'Lavender Mist',
      swatch: 'linear-gradient(135deg, #c7d2fe, #ddd6fe)',
      shellClass: 'bg-gradient-to-br from-[#E2E8FF] via-[#ECE7FF] to-[#DFECFF] border-indigo-200/90',
      headerClass: 'bg-[#E5ECFF]/95 border-indigo-200/90',
      tabBarClass: 'bg-[#E9EEFF]/85 border-indigo-200/80',
    },
    {
      id: 'sky' as const,
      label: 'Ocean Breeze',
      swatch: 'linear-gradient(135deg, #bae6fd, #bfdbfe)',
      shellClass: 'bg-gradient-to-br from-[#D8F0FF] via-[#E5F4FF] to-[#E1ECFF] border-sky-200/90',
      headerClass: 'bg-[#E0F2FF]/95 border-sky-200/90',
      tabBarClass: 'bg-[#E7F5FF]/85 border-sky-200/80',
    },
    {
      id: 'mint' as const,
      label: 'Mint Dew',
      swatch: 'linear-gradient(135deg, #a7f3d0, #99f6e4)',
      shellClass: 'bg-gradient-to-br from-[#D7F9EC] via-[#E6FDF4] to-[#DFF5FF] border-emerald-200/90',
      headerClass: 'bg-[#DEF9EE]/95 border-emerald-200/90',
      tabBarClass: 'bg-[#E6FBF3]/85 border-emerald-200/80',
    },
    {
      id: 'champagne' as const,
      label: 'Champagne Silk',
      swatch: 'linear-gradient(135deg, #fde68a, #fed7aa)',
      shellClass: 'bg-gradient-to-br from-[#FFF0CC] via-[#FFF6E0] to-[#FFEBE2] border-amber-200/90',
      headerClass: 'bg-[#FFF2D4]/95 border-amber-200/90',
      tabBarClass: 'bg-[#FFF5DE]/85 border-amber-200/80',
    },
    {
      id: 'rose' as const,
      label: 'Rose Quartz',
      swatch: 'linear-gradient(135deg, #fbcfe8, #ddd6fe)',
      shellClass: 'bg-gradient-to-br from-[#FCE2F0] via-[#F5EAFF] to-[#E5EEFF] border-pink-200/90',
      headerClass: 'bg-[#FDE8F3]/95 border-pink-200/90',
      tabBarClass: 'bg-[#FCEEF6]/85 border-pink-200/80',
    },
  ];
  const activeBackdrop = STUDIO_BACKDROPS.find((b) => b.id === studioBackdrop) || STUDIO_BACKDROPS[0];

  return (
    <div
      className={`rounded-2xl border transition-colors overflow-hidden text-slate-900 shadow-sm ${activeBackdrop.shellClass}`}
    >
      {/* Top Studio Banner */}
      {!isCompact && (
        <div
          className={`px-4 sm:px-5 py-3.5 border-b flex flex-wrap items-center justify-between gap-3 backdrop-blur-md ${activeBackdrop.headerClass}`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="h-9 w-9 rounded-xl flex items-center justify-center text-white shadow-sm shrink-0"
              style={{
                background: `linear-gradient(135deg, ${settings.accentColor}, ${settings.secondaryAccent})`,
              }}
            >
              <Palette className="h-4.5 w-4.5" />
            </div>
            <div className="min-w-0">
              <h4 className="text-sm sm:text-base font-black tracking-tight leading-tight truncate text-slate-900">
                Practice Appearance Studio
              </h4>
              <p className="text-[11px] font-medium truncate text-slate-600">
                {activePresetMatch ? `Active: ${activePresetMatch.name}` : 'Custom Studio Configuration'} · Changes apply live
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            {/* Premium Daylight Screen Background Swatches */}
            <div className="flex items-center gap-1.5 px-2 py-1 rounded-xl bg-[#DCE5FF]/80 border border-indigo-200/90">
              <span className="text-[10px] font-bold text-indigo-900 hidden sm:inline pr-0.5">Backdrop:</span>
              {STUDIO_BACKDROPS.map((bg) => (
                <button
                  key={bg.id}
                  type="button"
                  onClick={() => setStudioBackdrop(bg.id)}
                  className={`h-5 w-5 rounded-full border transition-transform cursor-pointer ${
                    studioBackdrop === bg.id
                      ? 'ring-2 ring-indigo-600 ring-offset-1 border-indigo-500 scale-110'
                      : 'border-indigo-300/80 hover:scale-105'
                  }`}
                  style={{ background: bg.swatch }}
                  title={`${bg.label} screen backdrop`}
                  aria-label={`${bg.label} screen backdrop`}
                />
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                resetToDefault();
                notify('Restored default appearance settings');
              }}
              className="h-8 px-2.5 rounded-lg border text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer bg-[#DCE5FF] border-indigo-300/80 text-indigo-950 hover:bg-indigo-200"
              title="Reset to default theme"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Reset All</span>
            </button>
          </div>
        </div>
      )}

      {/* Toast Feedback */}
      {studioToast && (
        <div className="px-4 pt-3">
          <div className="px-3 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center justify-between gap-2 shadow-sm">
            <span className="flex items-center gap-1.5">
              <Check className="h-3.5 w-3.5 stroke-[3]" />
              {studioToast}
            </span>
            <button type="button" onClick={() => setStudioToast(null)} className="cursor-pointer opacity-80 hover:opacity-100">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* 7-Tab Studio Navigation — 2-Column Premium Pastel Card Grid on Mobile */}
      <div
        className={`px-3 sm:px-5 py-2.5 border-b grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-1.5 sm:gap-2 ${activeBackdrop.tabBarClass}`}
      >
        {studioTabs.map((tab) => {
          const Icon = tab.icon;
          const active = studioTab === tab.id;
          const idleTintMap: Record<StudioTab, string> = {
            themes: 'bg-gradient-to-br from-[#EFEAFF] to-[#E3E7FF] border-indigo-200/80 text-indigo-950',
            colors: 'bg-gradient-to-br from-[#FCE8F4] to-[#EFE8FF] border-pink-200/80 text-pink-950',
            layout: 'bg-gradient-to-br from-[#E3F1FF] to-[#E6ECFF] border-sky-200/80 text-sky-950',
            typography: 'bg-gradient-to-br from-[#FFF3DF] to-[#FFEAD6] border-amber-200/80 text-amber-950',
            interactions: 'bg-gradient-to-br from-[#E2FAEE] to-[#E1F7F4] border-emerald-200/80 text-emerald-950',
            effects: 'bg-gradient-to-br from-[#F3E8FF] to-[#E8EBFF] border-purple-200/80 text-purple-950',
            preview: 'bg-gradient-to-br from-[#E4EEFF] to-[#DFF5FF] border-blue-200/80 text-blue-950',
          };
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStudioTab(tab.id)}
              className={`px-2.5 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer min-w-0 ${
                active
                  ? 'text-white border-transparent shadow-sm'
                  : `${idleTintMap[tab.id]} hover:brightness-97`
              }`}
              style={
                active
                  ? { background: `linear-gradient(135deg, ${settings.accentColor}, ${settings.secondaryAccent})` }
                  : undefined
              }
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Studio Main Split Workspace: Controls (Left) + Persistent Live Preview (Right on Desktop) */}
      <div className="p-3 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-start">
        {/* LEFT CONTROLS PANE */}
        <div className={`${studioTab === 'preview' ? 'lg:col-span-12' : isDesktopMode ? 'lg:col-span-7 xl:col-span-7' : 'lg:col-span-7'} space-y-5`}>
          {/* ===================================================== */}
          {/* TAB 1: THEMES & PERSONALIZATION PROFILES              */}
          {/* ===================================================== */}
          {studioTab === 'themes' && (
            <div className="space-y-5">
              {/* Filter Bar + Save Custom Theme CTA */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                  {(['all', 'vibrant', 'editorial', 'dark', 'minimal'] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setPaletteFilter(cat)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold capitalize transition-colors cursor-pointer whitespace-nowrap ${
                        paletteFilter === cat
                          ? 'text-white'
                          : darkStudio
                            ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                      style={paletteFilter === cat ? { background: settings.accentColor } : undefined}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setShowSaveForm((s) => !s)}
                    className="px-3 py-1.5 rounded-lg text-white text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer transition-transform active:scale-95"
                    style={{ background: settings.accentColor }}
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Save Custom Theme</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowImportExport((s) => !s)}
                    className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors ${
                      darkStudio
                        ? 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                    title="Import or export theme JSON"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Import / Export</span>
                  </button>
                </div>
              </div>

              {/* Save Current Theme Inline Form */}
              {showSaveForm && (
                <form
                  onSubmit={handleSaveCustomTheme}
                  className={`p-3.5 rounded-xl border space-y-3 ${
                    darkStudio ? 'bg-slate-900 border-slate-700' : 'bg-indigo-50/50 border-indigo-200'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold">Save Current Appearance as Personal Profile</span>
                    <button type="button" onClick={() => setShowSaveForm(false)} className="cursor-pointer opacity-60 hover:opacity-100">
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      required
                      value={newThemeName}
                      onChange={(e) => setNewThemeName(e.target.value)}
                      placeholder="Theme name (e.g., Night Polity Focus)"
                      className={`px-3 py-2 rounded-lg border text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                        darkStudio ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-200 text-slate-900'
                      }`}
                    />
                    <input
                      type="text"
                      value={newThemeTagline}
                      onChange={(e) => setNewThemeTagline(e.target.value)}
                      placeholder="Short note (optional)"
                      className={`px-3 py-2 rounded-lg border text-xs font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                        darkStudio ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-200 text-slate-900'
                      }`}
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowSaveForm(false)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                        darkStudio ? 'bg-slate-800 text-slate-300' : 'bg-white text-slate-600 border border-slate-200'
                      }`}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-3.5 py-1.5 rounded-lg text-white text-xs font-bold cursor-pointer"
                      style={{ background: settings.accentColor }}
                    >
                      Save Theme
                    </button>
                  </div>
                </form>
              )}

              {/* Import / Export Panel */}
              {showImportExport && (
                <div
                  className={`p-3.5 rounded-xl border space-y-3 ${
                    darkStudio ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-extrabold">Export / Import Theme Configuration</span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={handleCopyExport}
                        className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Copy className="h-3 w-3" /> Copy JSON
                      </button>
                      <button
                        type="button"
                        onClick={handleDownloadExport}
                        className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold flex items-center gap-1 cursor-pointer ${
                          darkStudio ? 'bg-slate-800 border-slate-700 text-slate-200' : 'bg-slate-100 border-slate-200 text-slate-800'
                        }`}
                      >
                        <Download className="h-3 w-3" /> Download
                      </button>
                    </div>
                  </div>
                  <textarea
                    rows={3}
                    value={importText}
                    onChange={(e) => setImportText(e.target.value)}
                    placeholder="Paste exported JSON here to import a theme..."
                    className={`w-full p-2.5 rounded-lg border text-[11px] font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                      darkStudio ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'
                    }`}
                  />
                  <div className="flex justify-end">
                    <button
                      type="button"
                      disabled={!importText.trim()}
                      onClick={handleImportSubmit}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Upload className="h-3.5 w-3.5" /> Import Theme
                    </button>
                  </div>
                </div>
              )}

              {/* Saved Custom Theme Profiles */}
              {customThemes.length > 0 && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h5 className={`text-xs font-extrabold ${darkStudio ? 'text-slate-200' : 'text-slate-800'}`}>
                      Your Saved Profiles ({customThemes.length})
                    </h5>
                  </div>

                  <div className="grid grid-cols-2 gap-2 sm:gap-2.5">
                    {customThemes.map((theme) => {
                      const isActive = activePresetMatch?.id === theme.id;
                      const isDefault = defaultThemeId === theme.id;
                      const isEditing = editingThemeId === theme.id;

                      return (
                        <div
                          key={theme.id}
                          className={`p-2.5 sm:p-3 rounded-xl border transition-all space-y-2 ${
                            isActive
                              ? 'ring-2 ring-indigo-500 border-indigo-400 bg-gradient-to-br from-[#E2E8FF] via-[#EAE2FF] to-[#DFECFF]'
                              : 'bg-gradient-to-br from-[#F1F4FF] via-[#EEF0FF] to-[#E8EDFF] border-indigo-200/85 hover:border-indigo-300'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                applyPreset(theme.id);
                                notify(`Switched to "${theme.name}"`);
                              }}
                              className="flex items-center gap-2.5 text-left min-w-0 flex-1 cursor-pointer"
                            >
                              <div
                                className="h-9 w-9 rounded-lg shrink-0 border border-white/30 shadow-xs flex flex-col overflow-hidden"
                              >
                                <div className="flex-1" style={{ background: theme.settings.questionBg }} />
                                <div className="h-2.5" style={{ background: theme.settings.optionsBg }} />
                              </div>
                              <div className="min-w-0">
                                {isEditing ? (
                                  <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                                    <input
                                      type="text"
                                      value={editNameDraft}
                                      onChange={(e) => setEditNameDraft(e.target.value)}
                                      className={`px-2 py-0.5 rounded border text-xs font-bold w-28 ${
                                        darkStudio ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'
                                      }`}
                                      autoFocus
                                    />
                                    <button
                                      type="button"
                                      onClick={() => {
                                        updateCustomTheme(theme.id, { name: editNameDraft });
                                        setEditingThemeId(null);
                                        notify('Theme renamed');
                                      }}
                                      className="p-1 rounded bg-emerald-600 text-white cursor-pointer"
                                    >
                                      <Check className="h-3 w-3" />
                                    </button>
                                  </div>
                                ) : (
                                  <p className="text-xs font-extrabold truncate flex items-center gap-1.5">
                                    <span>{theme.name}</span>
                                    {isDefault && <Star className="h-3 w-3 fill-amber-400 text-amber-500 shrink-0" />}
                                  </p>
                                )}
                                <p className={`text-[10px] truncate ${darkStudio ? 'text-slate-400' : 'text-slate-500'}`}>
                                  {theme.tagline || 'Custom profile'}
                                </p>
                              </div>
                            </button>

                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  markAsDefaultTheme(isDefault ? null : theme.id);
                                  notify(isDefault ? 'Cleared default theme' : `"${theme.name}" set as default`);
                                }}
                                className={`p-1.5 rounded-lg cursor-pointer transition-colors ${
                                  isDefault
                                    ? 'bg-amber-100 text-amber-700'
                                    : darkStudio
                                      ? 'hover:bg-slate-800 text-slate-400'
                                      : 'hover:bg-slate-100 text-slate-500'
                                }`}
                                title="Set as default theme"
                              >
                                <Star className={`h-3.5 w-3.5 ${isDefault ? 'fill-amber-500' : ''}`} />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingThemeId(theme.id);
                                  setEditNameDraft(theme.name);
                                }}
                                className={`p-1.5 rounded-lg cursor-pointer ${
                                  darkStudio ? 'hover:bg-slate-800 text-slate-400' : 'hover:bg-slate-100 text-slate-500'
                                }`}
                                title="Rename theme"
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  duplicateTheme(theme);
                                  notify(`Duplicated "${theme.name}"`);
                                }}
                                className={`p-1.5 rounded-lg cursor-pointer ${
                                  darkStudio ? 'hover:bg-slate-800 text-slate-400' : 'hover:bg-slate-100 text-slate-500'
                                }`}
                                title="Duplicate theme"
                              >
                                <Copy className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  deleteCustomTheme(theme.id);
                                  notify(`Deleted "${theme.name}"`);
                                }}
                                className="p-1.5 rounded-lg hover:bg-rose-100 text-rose-600 cursor-pointer"
                                title="Delete theme"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Built-In Curated Palette Gallery */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h5 className={`text-xs font-extrabold ${darkStudio ? 'text-slate-200' : 'text-slate-800'}`}>
                    Curated Premium Palettes ({filteredPresets.length})
                  </h5>
                  <span className={`text-[11px] ${darkStudio ? 'text-slate-400' : 'text-slate-500'}`}>
                    Instant live preview
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 sm:gap-2.5">
                  {filteredPresets.map((preset: McqAppearancePreset) => {
                    const isActive = activePresetMatch?.id === preset.id;
                    const isDefault = defaultThemeId === preset.id;
                    return (
                      <div
                        key={preset.id}
                        className={`group rounded-xl border overflow-hidden transition-all ${
                          isActive
                            ? 'ring-2 ring-indigo-500 border-indigo-400 bg-gradient-to-br from-[#E2E8FF] to-[#EAE2FF] shadow-md'
                            : 'bg-gradient-to-br from-[#F2F5FF] via-[#EEF1FF] to-[#E8ECFF] border-indigo-200/85 hover:border-indigo-300 shadow-2xs'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            applyPreset(preset.id);
                            notify(`Applied "${preset.name}"`);
                          }}
                          className="w-full text-left cursor-pointer"
                        >
                          {/* Mini Color Band Preview */}
                          <div
                            className="h-14 p-2.5 flex items-end justify-between relative overflow-hidden"
                            style={{ background: preset.settings.questionBg }}
                          >
                            <span
                              className="text-xs font-black tracking-tight truncate pr-2"
                              style={{ color: preset.settings.questionText }}
                            >
                              {preset.name}
                            </span>
                            <div className="flex items-center gap-1 shrink-0">
                              <span className="h-3.5 w-3.5 rounded-full border border-white/60 shadow-2xs" style={{ background: preset.settings.accentColor }} />
                              <span className="h-3.5 w-3.5 rounded-full border border-white/60 shadow-2xs" style={{ background: preset.settings.optionsBg }} />
                              <span className="h-3.5 w-3.5 rounded-full border border-white/60 shadow-2xs" style={{ background: preset.settings.correctColor }} />
                            </div>
                            {isActive && (
                              <span className="absolute top-2 right-2 h-5 w-5 rounded-full bg-white text-indigo-600 flex items-center justify-center shadow-sm">
                                <Check className="h-3 w-3 stroke-[3]" />
                              </span>
                            )}
                          </div>
                        </button>

                        <div className="px-3 py-2 flex items-center justify-between gap-2">
                          <span className={`text-[11px] font-medium truncate ${darkStudio ? 'text-slate-400' : 'text-slate-500'}`}>
                            {preset.tagline}
                          </span>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                markAsDefaultTheme(isDefault ? null : preset.id);
                                notify(isDefault ? 'Cleared default theme' : `"${preset.name}" set as default`);
                              }}
                              className={`p-1 rounded-md cursor-pointer transition-colors ${
                                isDefault
                                  ? 'text-amber-500'
                                  : darkStudio
                                    ? 'text-slate-500 hover:text-amber-400'
                                    : 'text-slate-400 hover:text-amber-500'
                              }`}
                              title="Set as default theme"
                            >
                              <Star className={`h-3.5 w-3.5 ${isDefault ? 'fill-amber-400' : ''}`} />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                duplicateTheme(preset);
                                notify(`Saved copy of "${preset.name}"`);
                              }}
                              className={`p-1 rounded-md cursor-pointer transition-colors ${
                                darkStudio ? 'text-slate-500 hover:text-slate-200' : 'text-slate-400 hover:text-slate-700'
                              }`}
                              title="Duplicate to custom profile"
                            >
                              <Copy className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ===================================================== */}
          {/* TAB 2: ADVANCED COLOR STUDIO                          */}
          {/* ===================================================== */}
          {studioTab === 'colors' && (
            <div className="space-y-4">
              {/* Opacity & Global Reset Bar */}
              <div className="p-3.5 rounded-xl border border-indigo-200/90 bg-[#EFF3FF]/90 space-y-3">
                <StudioSlider
                  label="Card Surface Opacity"
                  valueDisplay={`${Math.round(settings.cardOpacity * 100)}%`}
                  min={0.7}
                  max={1}
                  step={0.02}
                  value={settings.cardOpacity}
                  onChange={(v) => updateSetting({ cardOpacity: v })}
                  accentColor={settings.accentColor}
                  secondaryAccent={settings.secondaryAccent}
                  darkStudio={darkStudio}
                />
                <div className="flex items-center justify-between pt-1 border-t border-slate-200/40">
                  <span className={`text-[11px] ${darkStudio ? 'text-slate-400' : 'text-slate-500'}`}>
                    Reset all colors & styles back to factory defaults
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      resetFactoryDefault();
                      notify('All appearance settings reset to factory defaults');
                    }}
                    className="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="h-3 w-3" /> Factory Reset
                  </button>
                </div>
              </div>

              {/* Grouped Color Sections */}
              {(
                [
                  { id: 'surfaces' as const, title: 'Question, Options & Explanation Surfaces' },
                  { id: 'feedback' as const, title: 'Selection, Correct & Incorrect Feedback' },
                  { id: 'chrome' as const, title: 'Accents, Bookmark, Timer, Progress & Borders' },
                ] as const
              ).map((section) => {
                const isOpen = colorGroupOpen[section.id];
                const items = COLOR_TOKENS.filter((t) => t.group === section.id);
                return (
                  <div key={section.id} className="space-y-2.5">
                    <button
                      type="button"
                      onClick={() => setColorGroupOpen((prev) => ({ ...prev, [section.id]: !prev[section.id] }))}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-xl border cursor-pointer transition-colors ${
                        darkStudio
                          ? 'bg-slate-900 border-slate-800 text-slate-100 hover:bg-slate-800/80'
                          : 'bg-slate-100/80 border-slate-200/80 text-slate-800 hover:bg-slate-100'
                      }`}
                    >
                      <span className="text-xs font-extrabold">{section.title}</span>
                      <span className="flex items-center gap-1.5 text-[11px] opacity-70">
                        {items.length} colors
                        {isOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                      </span>
                    </button>

                    {isOpen && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {items.map((token) => (
                          <ColorTokenEditor
                            key={token.key}
                            token={token}
                            value={String(settings[token.key])}
                            onChange={(val) => updateSetting({ [token.key]: val } as Partial<McqAppearanceSettings>)}
                            onReset={() => resetField(token.key)}
                            darkStudio={darkStudio}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* ===================================================== */}
          {/* TAB 3: CARDS & PRACTICE LAYOUT STUDIO                 */}
          {/* ===================================================== */}
          {studioTab === 'layout' && (
            <div className="space-y-5">
              {/* Card Geometry & Surface */}
              <div className="p-4 rounded-xl border border-indigo-200/90 bg-[#EFF3FF]/90 space-y-4">
                <div className="flex items-center justify-between">
                  <h5 className="text-xs font-extrabold flex items-center gap-1.5 text-slate-900">
                    <Layers className="h-3.5 w-3.5" style={{ color: settings.accentColor }} />
                    Question & Answer Card Geometry
                  </h5>
                </div>

                <SegmentedControl<DensityMode>
                  label="Overall Density"
                  value={settings.density}
                  onChange={applyDensityPreset}
                  options={[
                    { value: 'compact', label: 'Compact' },
                    { value: 'comfortable', label: 'Comfortable' },
                    { value: 'spacious', label: 'Spacious' },
                  ]}
                  accentColor={settings.accentColor}
                  darkStudio={darkStudio}
                />

                <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5">
                  <StudioSlider
                    label="Question Corner Radius"
                    valueDisplay={`${settings.questionRadius}px`}
                    min={6}
                    max={28}
                    step={2}
                    value={settings.questionRadius}
                    onChange={(v) => updateSetting({ questionRadius: v })}
                    accentColor={settings.accentColor}
                    secondaryAccent={settings.secondaryAccent}
                    darkStudio={darkStudio}
                  />
                  <StudioSlider
                    label="Option Corner Radius"
                    valueDisplay={`${settings.optionRadius}px`}
                    min={6}
                    max={24}
                    step={2}
                    value={settings.optionRadius}
                    onChange={(v) => updateSetting({ optionRadius: v })}
                    accentColor={settings.accentColor}
                    secondaryAccent={settings.secondaryAccent}
                    darkStudio={darkStudio}
                  />
                  <StudioSlider
                    label="Border Thickness"
                    valueDisplay={`${settings.borderWidth}px`}
                    min={0}
                    max={3}
                    step={1}
                    value={settings.borderWidth}
                    onChange={(v) => updateSetting({ borderWidth: v })}
                    accentColor={settings.accentColor}
                    secondaryAccent={settings.secondaryAccent}
                    darkStudio={darkStudio}
                  />
                  <SegmentedControl<CardShadowIntensity>
                    label="Card Shadow Depth"
                    value={settings.shadowIntensity}
                    onChange={(v) => updateSetting({ shadowIntensity: v })}
                    options={[
                      { value: 'none', label: 'None' },
                      { value: 'soft', label: 'Soft' },
                      { value: 'medium', label: 'Medium' },
                      { value: 'dramatic', label: 'Deep' },
                    ]}
                    accentColor={settings.accentColor}
                    darkStudio={darkStudio}
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5">
                  <SegmentedControl<CardVisualStyle>
                    label="Card Appearance"
                    value={settings.cardStyle}
                    onChange={(v) => updateSetting({ cardStyle: v, glassmorphism: v === 'glass' ? true : settings.glassmorphism })}
                    options={[
                      { value: 'minimal', label: 'Minimal' },
                      { value: 'soft', label: 'Soft' },
                      { value: 'elevated', label: 'Elevated' },
                      { value: 'glass', label: 'Glass' },
                    ]}
                    accentColor={settings.accentColor}
                    darkStudio={darkStudio}
                  />
                  <SegmentedControl<CardBgMode>
                    label="Card Background Fill"
                    value={settings.cardBgMode}
                    onChange={(v) => updateSetting({ cardBgMode: v })}
                    options={[
                      { value: 'solid', label: 'Solid' },
                      { value: 'gradient', label: 'Gradient' },
                      { value: 'transparent', label: 'Translucent' },
                    ]}
                    accentColor={settings.accentColor}
                    darkStudio={darkStudio}
                  />
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3">
                  <SegmentedControl<CardSpacingScale>
                    label="Card Spacing"
                    value={settings.cardSpacing}
                    onChange={(v) => updateSetting({ cardSpacing: v })}
                    options={[
                      { value: 'tight', label: 'Tight' },
                      { value: 'normal', label: 'Normal' },
                      { value: 'relaxed', label: 'Wide' },
                    ]}
                    accentColor={settings.accentColor}
                    darkStudio={darkStudio}
                  />
                  <SegmentedControl<CardPaddingScale>
                    label="Question Padding"
                    value={settings.questionPadding}
                    onChange={(v) => updateSetting({ questionPadding: v })}
                    options={[
                      { value: 'compact', label: 'S' },
                      { value: 'normal', label: 'M' },
                      { value: 'spacious', label: 'L' },
                    ]}
                    accentColor={settings.accentColor}
                    darkStudio={darkStudio}
                  />
                  <SegmentedControl<CardPaddingScale>
                    label="Option Padding"
                    value={settings.optionPadding}
                    onChange={(v) => updateSetting({ optionPadding: v })}
                    options={[
                      { value: 'compact', label: 'S' },
                      { value: 'normal', label: 'M' },
                      { value: 'spacious', label: 'L' },
                    ]}
                    accentColor={settings.accentColor}
                    darkStudio={darkStudio}
                  />
                </div>

                <SegmentedControl<OptionHoverEffect>
                  label="Option Card Hover Effect"
                  value={settings.optionHoverEffect}
                  onChange={(v) => updateSetting({ optionHoverEffect: v })}
                  options={[
                    { value: 'none', label: 'None' },
                    { value: 'lift', label: 'Lift Up' },
                    { value: 'glow', label: 'Accent Ring' },
                    { value: 'slide', label: 'Nudge Right' },
                  ]}
                  accentColor={settings.accentColor}
                  darkStudio={darkStudio}
                />
              </div>

              {/* Practice Screen Layout Studio */}
              <div className="p-3 sm:p-4 rounded-xl border border-indigo-200/90 bg-gradient-to-br from-[#EFF3FF] via-[#ECF0FF] to-[#E6ECFF] space-y-3.5">
                <h5 className="text-xs font-extrabold flex items-center gap-1.5">
                  <Layout className="h-3.5 w-3.5" style={{ color: settings.accentColor }} />
                  Practice Screen Layout Studio
                </h5>

                <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5">
                  <SegmentedControl<QuestionAlignment>
                    label="Question Text Alignment"
                    value={settings.questionAlignment}
                    onChange={(v) => updateSetting({ questionAlignment: v })}
                    options={[
                      { value: 'center', label: 'Centered' },
                      { value: 'left', label: 'Left Aligned' },
                    ]}
                    accentColor={settings.accentColor}
                    darkStudio={darkStudio}
                  />
                  <SegmentedControl<QuestionNumberPlacement>
                    label="Question Number Placement"
                    value={settings.questionNumberPlacement}
                    onChange={(v) => updateSetting({ questionNumberPlacement: v })}
                    options={[
                      { value: 'header', label: 'Top Bar' },
                      { value: 'inline-badge', label: 'Inside Card' },
                      { value: 'hidden', label: 'Hidden' },
                    ]}
                    accentColor={settings.accentColor}
                    darkStudio={darkStudio}
                  />
                  <SegmentedControl<TimerPlacement>
                    label="Timer Placement"
                    value={settings.timerPlacement}
                    onChange={(v) => updateSetting({ timerPlacement: v })}
                    options={[
                      { value: 'left', label: 'Header Left' },
                      { value: 'right', label: 'Header Right' },
                      { value: 'hidden', label: 'Hidden' },
                    ]}
                    accentColor={settings.accentColor}
                    darkStudio={darkStudio}
                  />
                  <SegmentedControl<ProgressBarPlacement>
                    label="Progress Bar Placement"
                    value={settings.progressBarPlacement}
                    onChange={(v) => updateSetting({ progressBarPlacement: v })}
                    options={[
                      { value: 'top', label: 'Top' },
                      { value: 'bottom', label: 'Bottom' },
                      { value: 'hidden', label: 'Hidden' },
                    ]}
                    accentColor={settings.accentColor}
                    darkStudio={darkStudio}
                  />
                  <SegmentedControl<ExplanationPlacement>
                    label="Explanation Placement"
                    value={settings.explanationPlacement}
                    onChange={(v) => updateSetting({ explanationPlacement: v })}
                    options={[
                      { value: 'below', label: 'Below Options' },
                      { value: 'split-desktop', label: 'Desktop Split' },
                    ]}
                    accentColor={settings.accentColor}
                    darkStudio={darkStudio}
                  />
                  <SegmentedControl<HeaderStyleMode>
                    label="Question Header Style"
                    value={settings.headerStyle}
                    onChange={(v) => updateSetting({ headerStyle: v })}
                    options={[
                      { value: 'compact', label: 'Compact' },
                      { value: 'expanded', label: 'Expanded' },
                    ]}
                    accentColor={settings.accentColor}
                    darkStudio={darkStudio}
                  />
                </div>

                <div className="space-y-2 pt-1">
                  <StudioToggle
                    label="Sticky Bottom Navigation"
                    description="Keep Previous / Next controls anchored while scrolling long explanations"
                    checked={settings.stickyBottomNav}
                    onChange={(v) => updateSetting({ stickyBottomNav: v })}
                    accentColor={settings.accentColor}
                    darkStudio={darkStudio}
                  />
                  <StudioToggle
                    label="Show Marks & Option Labels"
                    description="Show marking scheme (+1 / -1) and selection prompt headers"
                    checked={settings.showMarksAndLabels}
                    onChange={(v) => updateSetting({ showMarksAndLabels: v })}
                    accentColor={settings.accentColor}
                    darkStudio={darkStudio}
                  />
                </div>
              </div>
            </div>
          )}

          {/* ===================================================== */}
          {/* TAB 4: TYPOGRAPHY STUDIO                              */}
          {/* ===================================================== */}
          {studioTab === 'typography' && (
            <div className="space-y-4">
              {/* Quick Reading Mode Presets */}
              <div className="p-4 rounded-xl border border-indigo-200/90 bg-[#EFF3FF]/90 space-y-3">
                <SegmentedControl<TypographyModePreset>
                  label="Typography Comfort Mode"
                  value={settings.typographyPreset}
                  onChange={applyTypographyPreset}
                  options={[
                    { value: 'standard', label: 'Standard' },
                    { value: 'reading-comfort', label: 'Reading Comfort' },
                    { value: 'compact', label: 'Compact Mode' },
                  ]}
                  accentColor={settings.accentColor}
                  darkStudio={darkStudio}
                />

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-1">
                  <StudioSlider
                    label="Question Font Size"
                    valueDisplay={`${Math.round(settings.questionFontScale * 100)}%`}
                    min={0.85}
                    max={1.45}
                    step={0.05}
                    value={settings.questionFontScale}
                    onChange={(v) => updateSetting({ questionFontScale: v })}
                    accentColor={settings.accentColor}
                    secondaryAccent={settings.secondaryAccent}
                    darkStudio={darkStudio}
                  />
                  <StudioSlider
                    label="Option Font Size"
                    valueDisplay={`${Math.round(settings.optionFontScale * 100)}%`}
                    min={0.85}
                    max={1.35}
                    step={0.05}
                    value={settings.optionFontScale}
                    onChange={(v) => updateSetting({ optionFontScale: v })}
                    accentColor={settings.accentColor}
                    secondaryAccent={settings.secondaryAccent}
                    darkStudio={darkStudio}
                  />
                  <StudioSlider
                    label="Explanation Size"
                    valueDisplay={`${Math.round(settings.explanationFontScale * 100)}%`}
                    min={0.85}
                    max={1.35}
                    step={0.05}
                    value={settings.explanationFontScale}
                    onChange={(v) => updateSetting({ explanationFontScale: v })}
                    accentColor={settings.accentColor}
                    secondaryAccent={settings.secondaryAccent}
                    darkStudio={darkStudio}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-1">
                  <SegmentedControl<400 | 500 | 600 | 700>
                    label="Font Weight"
                    value={settings.mcqFontWeight}
                    onChange={(v) => updateSetting({ mcqFontWeight: v })}
                    options={[
                      { value: 400, label: '400' },
                      { value: 500, label: '500' },
                      { value: 600, label: '600' },
                      { value: 700, label: '700' },
                    ]}
                    accentColor={settings.accentColor}
                    darkStudio={darkStudio}
                  />
                  <StudioSlider
                    label="Line Height"
                    valueDisplay={`${settings.mcqLineHeight.toFixed(2)}×`}
                    min={1.35}
                    max={1.9}
                    step={0.05}
                    value={settings.mcqLineHeight}
                    onChange={(v) => updateSetting({ mcqLineHeight: v })}
                    accentColor={settings.accentColor}
                    secondaryAccent={settings.secondaryAccent}
                    darkStudio={darkStudio}
                  />
                  <SegmentedControl<LetterSpacingMode>
                    label="Letter Spacing"
                    value={settings.mcqLetterSpacing}
                    onChange={(v) => updateSetting({ mcqLetterSpacing: v })}
                    options={[
                      { value: 'tight', label: 'Tight' },
                      { value: 'normal', label: 'Normal' },
                      { value: 'wide', label: 'Wide' },
                    ]}
                    accentColor={settings.accentColor}
                    darkStudio={darkStudio}
                  />
                </div>
              </div>

              {/* Visual Font Family Cards */}
              <div className="space-y-2">
                <h5 className="text-xs font-extrabold text-slate-800">
                  Practice Font Family
                </h5>
                <div className="grid grid-cols-2 gap-2 sm:gap-2.5">
                  {(Object.keys(MCQ_FONT_FAMILY_MAP) as McqFontFamilyChoice[]).map((famKey) => {
                    const item = MCQ_FONT_FAMILY_MAP[famKey];
                    const active = settings.mcqFontFamily === famKey;
                    return (
                      <button
                        key={famKey}
                        type="button"
                        onClick={() => updateSetting({ mcqFontFamily: famKey })}
                        className={`p-2.5 sm:p-3 rounded-xl border text-left transition-all cursor-pointer space-y-1.5 ${
                          active
                            ? 'ring-2 ring-indigo-500 border-indigo-500 bg-gradient-to-br from-[#DDE5FF] via-[#E4DCFF] to-[#D6EBFF]'
                            : 'bg-gradient-to-br from-[#F2F5FF] via-[#EEF1FF] to-[#E8EDFF] border-indigo-200/85 hover:border-indigo-300'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="text-xs font-extrabold truncate text-slate-900">{item.label}</span>
                          {active && <Check className="h-3.5 w-3.5 text-indigo-600 stroke-[3] shrink-0" />}
                        </div>
                        <p
                          className="text-[11px] sm:text-xs leading-snug text-slate-700 line-clamp-2"
                          style={{ fontFamily: item.css }}
                        >
                          {item.sample}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ===================================================== */}
          {/* TAB 5: ANSWER INTERACTION STUDIO                      */}
          {/* ===================================================== */}
          {studioTab === 'interactions' && (
            <div className="space-y-3.5">
              <div className="p-3 sm:p-4 rounded-xl border border-indigo-200/90 bg-gradient-to-br from-[#EFF3FF] via-[#EDE9FF] to-[#E8F1FF] space-y-3.5">
                <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5">
                  <SegmentedControl<TapFeedbackStyle>
                    label="Tap Feedback Style"
                    value={settings.tapFeedback}
                    onChange={(v) => updateSetting({ tapFeedback: v })}
                    options={[
                      { value: 'scale', label: 'Scale' },
                      { value: 'ripple', label: 'Crisp' },
                      { value: 'subtle', label: 'Subtle' },
                      { value: 'none', label: 'None' },
                    ]}
                    accentColor={settings.accentColor}
                    darkStudio={darkStudio}
                  />
                  <SegmentedControl<SelectionAnimationStyle>
                    label="Selection Animation"
                    value={settings.selectionAnimation}
                    onChange={(v) => updateSetting({ selectionAnimation: v })}
                    options={[
                      { value: 'pop', label: 'Pop' },
                      { value: 'slide', label: 'Slide' },
                      { value: 'glow', label: 'Glow' },
                      { value: 'none', label: 'None' },
                    ]}
                    accentColor={settings.accentColor}
                    darkStudio={darkStudio}
                  />
                  <SegmentedControl<CorrectRevealStyle>
                    label="Correct Answer Reveal"
                    value={settings.correctRevealAnimation}
                    onChange={(v) => updateSetting({ correctRevealAnimation: v })}
                    options={[
                      { value: 'pulse', label: 'Pulse' },
                      { value: 'bounce', label: 'Bounce' },
                      { value: 'glow', label: 'Glow' },
                      { value: 'none', label: 'None' },
                    ]}
                    accentColor={settings.accentColor}
                    darkStudio={darkStudio}
                  />
                  <SegmentedControl<ExplanationDisplayStyle>
                    label="Explanation Display Style"
                    value={settings.explanationDisplayStyle}
                    onChange={(v) => updateSetting({ explanationDisplayStyle: v })}
                    options={[
                      { value: 'card', label: 'Full Card' },
                      { value: 'collapsible', label: 'Collapsible' },
                      { value: 'drawer', label: 'Compact Bar' },
                    ]}
                    accentColor={settings.accentColor}
                    darkStudio={darkStudio}
                  />
                </div>
              </div>

              <div className="space-y-2.5">
                <StudioToggle
                  label="Wrong Answer Shake Animation"
                  description="Gentle horizontal shake when an incorrect option is chosen"
                  checked={settings.wrongShakeAnimation}
                  onChange={(v) => updateSetting({ wrongShakeAnimation: v })}
                  accentColor={settings.accentColor}
                  darkStudio={darkStudio}
                />

                <div className="p-3 rounded-xl border border-indigo-200/85 bg-gradient-to-br from-[#F1F5FF] via-[#ECF1FF] to-[#E6ECFF] space-y-2">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-bold flex items-center gap-1.5 text-slate-900">
                        <Volume2 className="h-3.5 w-3.5" style={{ color: settings.accentColor }} />
                        Sound Effects
                      </p>
                      <p className="text-[11px] mt-0.5 text-slate-600">
                        Soft Web Audio chime on correct answers and subtle tone on mistakes
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={settings.soundEffects}
                      onClick={() => updateSetting({ soundEffects: !settings.soundEffects })}
                      className="w-11 h-6 rounded-full p-0.5 transition-colors cursor-pointer shrink-0"
                      style={{ background: settings.soundEffects ? settings.accentColor : '#b8c7f2' }}
                    >
                      <div
                        className={`w-5 h-5 rounded-full bg-[#F8FAFF] shadow-xs transition-transform ${
                          settings.soundEffects ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => playPracticeSound('correct', true)}
                      className="px-2.5 py-1 rounded-lg bg-emerald-100/80 hover:bg-emerald-200/80 text-emerald-800 text-[11px] font-bold cursor-pointer"
                    >
                      Test Correct Tone
                    </button>
                    <button
                      type="button"
                      onClick={() => playPracticeSound('incorrect', true)}
                      className="px-2.5 py-1 rounded-lg bg-rose-100/80 hover:bg-rose-200/80 text-rose-800 text-[11px] font-bold cursor-pointer"
                    >
                      Test Wrong Tone
                    </button>
                  </div>
                </div>

                <StudioToggle
                  label="Haptic Feedback"
                  description={
                    supportsHaptics
                      ? 'Subtle tactile vibration when selecting answers on mobile'
                      : 'Automatically activates on mobile devices that support vibration'
                  }
                  checked={settings.hapticFeedback}
                  onChange={(v) => {
                    updateSetting({ hapticFeedback: v });
                    if (v) triggerPracticeHaptic('select', true);
                  }}
                  accentColor={settings.accentColor}
                  darkStudio={darkStudio}
                />

                <StudioToggle
                  label="Auto-Show Explanation"
                  description="Automatically expand concept explanation immediately after answering"
                  checked={settings.autoShowExplanation}
                  onChange={(v) => updateSetting({ autoShowExplanation: v })}
                  accentColor={settings.accentColor}
                  darkStudio={darkStudio}
                />

                <div className="p-3 rounded-xl border border-indigo-200/85 bg-gradient-to-br from-[#F1F5FF] via-[#ECF1FF] to-[#E6ECFF] space-y-2.5">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-bold text-slate-900">Auto-Advance After Correct Answer</p>
                      <p className="text-[11px] mt-0.5 text-slate-600">
                        Smoothly move to the next question after a short pause
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={settings.autoAdvance}
                      onClick={() => updateSetting({ autoAdvance: !settings.autoAdvance })}
                      className="w-11 h-6 rounded-full p-0.5 transition-colors cursor-pointer shrink-0"
                      style={{ background: settings.autoAdvance ? settings.accentColor : '#b8c7f2' }}
                    >
                      <div
                        className={`w-5 h-5 rounded-full bg-[#F8FAFF] shadow-xs transition-transform ${
                          settings.autoAdvance ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>

                  {settings.autoAdvance && (
                    <SegmentedControl<1200 | 2000 | 3000>
                      label="Auto-Advance Delay"
                      value={settings.autoAdvanceDelayMs}
                      onChange={(v) => updateSetting({ autoAdvanceDelayMs: v })}
                      options={[
                        { value: 1200, label: '1.2s Fast' },
                        { value: 2000, label: '2.0s Balanced' },
                        { value: 3000, label: '3.0s Relaxed' },
                      ]}
                      accentColor={settings.accentColor}
                      darkStudio={darkStudio}
                    />
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ===================================================== */}
          {/* TAB 6: PREMIUM VISUAL EFFECTS                         */}
          {/* ===================================================== */}
          {studioTab === 'effects' && (
            <div className="space-y-3.5">
              <div className="p-3 sm:p-4 rounded-xl border border-indigo-200/90 bg-gradient-to-br from-[#EFF3FF] via-[#EDE9FF] to-[#E8F1FF] space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <SegmentedControl<BackgroundPattern>
                    label="Canvas Background Pattern"
                    value={settings.backgroundPattern}
                    onChange={(v) => updateSetting({ backgroundPattern: v })}
                    options={[
                      { value: 'none', label: 'Clean' },
                      { value: 'dots', label: 'Dot Grid' },
                      { value: 'grid', label: 'Blueprint' },
                      { value: 'mesh', label: 'Soft Mesh' },
                    ]}
                    accentColor={settings.accentColor}
                    darkStudio={darkStudio}
                  />

                  <SegmentedControl<CelebrationIntensity>
                    label="Celebration Confetti Intensity"
                    value={settings.celebrationIntensity}
                    onChange={(v) => updateSetting({ celebrationIntensity: v })}
                    options={[
                      { value: 'subtle', label: 'Subtle' },
                      { value: 'normal', label: 'Balanced' },
                      { value: 'festive', label: 'Festive' },
                    ]}
                    accentColor={settings.accentColor}
                    darkStudio={darkStudio}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:gap-2.5">
                <StudioToggle
                  label="Gradient Backgrounds"
                  description="Enable multi-tone gradients on cards & canvas"
                  checked={settings.gradientBackgrounds}
                  onChange={(v) => updateSetting({ gradientBackgrounds: v })}
                  accentColor={settings.accentColor}
                  darkStudio={darkStudio}
                />
                <StudioToggle
                  label="Ambient Glow"
                  description="Soft radial color aura behind the question card"
                  checked={settings.ambientGlow}
                  onChange={(v) => updateSetting({ ambientGlow: v })}
                  accentColor={settings.accentColor}
                  darkStudio={darkStudio}
                />
                <StudioToggle
                  label="Subtle Floating Accents"
                  description="Lightweight atmospheric bokeh depth orbs"
                  checked={settings.floatingElements}
                  onChange={(v) => updateSetting({ floatingElements: v })}
                  accentColor={settings.accentColor}
                  darkStudio={darkStudio}
                />
                <StudioToggle
                  label="Glassmorphism"
                  description="Frosted translucent backdrop blur on surfaces"
                  checked={settings.glassmorphism}
                  onChange={(v) => updateSetting({ glassmorphism: v, cardStyle: v ? 'glass' : 'soft' })}
                  accentColor={settings.accentColor}
                  darkStudio={darkStudio}
                />
                <StudioToggle
                  label="Accent Top Border"
                  description="Vibrant gradient highlight bar along question cards"
                  checked={settings.animatedAccentBorder}
                  onChange={(v) => updateSetting({ animatedAccentBorder: v })}
                  accentColor={settings.accentColor}
                  darkStudio={darkStudio}
                />
                <StudioToggle
                  label="Smooth Transitions"
                  description="Fluid 200ms state transitions on cards & buttons"
                  checked={settings.smoothTransitions}
                  onChange={(v) => updateSetting({ smoothTransitions: v })}
                  accentColor={settings.accentColor}
                  darkStudio={darkStudio}
                />
                <StudioToggle
                  label="Correct Answer Confetti"
                  description="Celebratory burst effect on correct selections"
                  checked={settings.confettiEnabled}
                  onChange={(v) => updateSetting({ confettiEnabled: v })}
                  accentColor={settings.accentColor}
                  darkStudio={darkStudio}
                />
                <StudioToggle
                  label="Reduced Motion"
                  description="Disable motion animations for accessibility & battery"
                  checked={settings.reducedMotion}
                  onChange={(v) => updateSetting({ reducedMotion: v })}
                  accentColor={settings.accentColor}
                  darkStudio={darkStudio}
                />
              </div>
            </div>
          )}

          {/* ===================================================== */}
          {/* TAB 7: DEDICATED FULL-WIDTH PREVIEW (Mobile & Desktop)*/}
          {/* ===================================================== */}
          {studioTab === 'preview' && (
            <div data-practice-appearance-zone="true" className={isDesktopMode ? 'w-full max-w-4xl mx-auto' : 'max-w-2xl mx-auto'}>
              <PracticeAppearancePreview settings={settings} />
            </div>
          )}
        </div>

        {/* RIGHT STICKY LIVE PREVIEW PANE (Visible beside controls on Desktop when not in dedicated Preview tab) */}
        {studioTab !== 'preview' && (
          <div data-practice-appearance-zone="true" className="lg:col-span-5 lg:sticky lg:top-0">
            <PracticeAppearancePreview settings={settings} compact />
          </div>
        )}
      </div>
    </div>
  );
};
