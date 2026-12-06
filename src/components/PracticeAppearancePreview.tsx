import React, { useState } from 'react';
import {
  Clock,
  Bookmark,
  BookmarkCheck,
  Check,
  X,
  ArrowLeft,
  ArrowRight,
  Layers,
  Eye,
  RotateCcw,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { motion } from 'motion/react';
import {
  McqAppearanceSettings,
  getAppearanceRuntimeStyles,
  colorWithAlpha,
  playPracticeSound,
  triggerPracticeHaptic,
} from '../lib/mcqAppearanceStore';

export type PreviewStateMode = 'normal' | 'selected' | 'correct' | 'incorrect' | 'explanation';

interface PracticeAppearancePreviewProps {
  settings: McqAppearanceSettings;
  compact?: boolean;
}

const SAMPLE_OPTIONS = [
  { id: 'A' as const, text: 'Article 352 — National Emergency' },
  { id: 'B' as const, text: 'Article 356 — President’s Rule' },
  { id: 'C' as const, text: 'Article 360 — Financial Emergency' },
  { id: 'D' as const, text: 'Article 368 — Constitutional Amendment' },
];

export const PracticeAppearancePreview: React.FC<PracticeAppearancePreviewProps> = ({
  settings,
  compact = false,
}) => {
  const [previewMode, setPreviewMode] = useState<PreviewStateMode>('explanation');
  const [interactiveChoice, setInteractiveChoice] = useState<'A' | 'B' | 'C' | 'D' | null>(null);
  const [isBookmarked, setIsBookmarked] = useState<boolean>(true);
  const [explanationOpen, setExplanationOpen] = useState<boolean>(true);
  const [shakeKey, setShakeKey] = useState<number>(0);

  const rt = getAppearanceRuntimeStyles(settings);

  // Derive active preview choice from either interactive tap or selected preview state tab
  const effectiveSelected: 'A' | 'B' | 'C' | 'D' | null =
    interactiveChoice !== null
      ? interactiveChoice
      : previewMode === 'normal'
        ? null
        : previewMode === 'selected'
          ? 'B'
          : previewMode === 'correct' || previewMode === 'explanation'
            ? 'A'
            : 'B';

  const isRevealed =
    interactiveChoice !== null ||
    previewMode === 'correct' ||
    previewMode === 'incorrect' ||
    previewMode === 'explanation';

  const showExplanation =
    (previewMode === 'explanation' ||
      (interactiveChoice !== null && settings.autoShowExplanation) ||
      (previewMode === 'correct' && settings.autoShowExplanation)) &&
    explanationOpen;

  const handlePreviewTap = (optId: 'A' | 'B' | 'C' | 'D') => {
    setInteractiveChoice(optId);
    const isCorrect = optId === 'A';
    playPracticeSound(isCorrect ? 'correct' : 'incorrect', settings.soundEffects);
    triggerPracticeHaptic(isCorrect ? 'correct' : 'incorrect', settings.hapticFeedback);
    if (!isCorrect && settings.wrongShakeAnimation && !settings.reducedMotion) {
      setShakeKey((k) => k + 1);
    }
    setPreviewMode(isCorrect ? 'explanation' : 'incorrect');
    setExplanationOpen(settings.autoShowExplanation);
  };

  const handleSwitchMode = (mode: PreviewStateMode) => {
    setInteractiveChoice(null);
    setPreviewMode(mode);
    if (mode === 'explanation') {
      setExplanationOpen(true);
    }
    if (mode === 'incorrect' && settings.wrongShakeAnimation && !settings.reducedMotion) {
      setShakeKey((k) => k + 1);
    }
  };

  const progressBarEl =
    settings.progressBarPlacement !== 'hidden' ? (
      <div className="w-full space-y-1">
        <div className="h-1.5 w-full rounded-full overflow-hidden" style={{ background: colorWithAlpha(settings.borderColor, 0.35) }}>
          <div
            className="h-full rounded-full transition-all"
            style={{
              width: '68%',
              background: `linear-gradient(90deg, ${settings.progressColor}, ${settings.secondaryAccent})`,
              transitionDuration: rt.transitionDuration,
            }}
          />
        </div>
      </div>
    ) : null;

  const timerChipEl =
    settings.timerPlacement !== 'hidden' ? (
      <span
        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-mono text-[11px] font-bold tabular-nums border"
        style={{
          color: settings.timerColor,
          borderColor: colorWithAlpha(settings.timerColor, 0.28),
          background: colorWithAlpha(settings.timerColor, 0.08),
        }}
      >
        <Clock className="h-3 w-3 shrink-0" />
        01:42
      </span>
    ) : null;

  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white shadow-sm overflow-hidden flex flex-col">
      {/* Studio Preview Header */}
      <div className="px-3.5 py-2.5 bg-slate-50/90 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="h-6 w-6 rounded-lg flex items-center justify-center text-white shrink-0"
            style={{ background: settings.accentColor }}
          >
            <Eye className="h-3.5 w-3.5" />
          </span>
          <div className="min-w-0">
            <h4 className="text-xs font-bold text-slate-900 leading-tight truncate">
              Live Practice Preview
            </h4>
            <p className="text-[10px] text-slate-500 truncate">
              Click any option to test live feedback · Safe sandbox
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setInteractiveChoice(null);
            setPreviewMode('normal');
          }}
          className="px-2 py-1 rounded-md text-[10px] font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-200/70 transition-colors flex items-center gap-1 cursor-pointer"
          title="Reset preview state"
        >
          <RotateCcw className="h-3 w-3" />
          Reset
        </button>
      </div>

      {/* Preview State Switcher */}
      <div className="px-3 py-2 bg-white border-b border-slate-100 flex items-center gap-1 overflow-x-auto no-scrollbar">
        {(
          [
            { id: 'normal', label: 'Normal' },
            { id: 'selected', label: 'Selected' },
            { id: 'correct', label: 'Correct' },
            { id: 'incorrect', label: 'Incorrect' },
            { id: 'explanation', label: 'Explanation' },
          ] as { id: PreviewStateMode; label: string }[]
        ).map((tab) => {
          const active = previewMode === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleSwitchMode(tab.id)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                active
                  ? 'text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 bg-slate-100/80 hover:bg-slate-200/70'
              }`}
              style={active ? { background: settings.accentColor } : undefined}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Live Rendered Practice Canvas */}
      <div
        className={`relative overflow-hidden transition-all ${compact ? 'p-3' : 'p-3.5 sm:p-4'}`}
        style={{
          backgroundColor: rt.screenBgResolved.includes('gradient') ? settings.screenBg : rt.screenBgResolved,
          backgroundImage: rt.patternBgImage
            ? `${rt.patternBgImage}${rt.screenBgResolved.includes('gradient') ? `, ${rt.screenBgResolved}` : ''}`
            : rt.screenBgResolved.includes('gradient')
            ? rt.screenBgResolved
            : 'none',
          backgroundSize: rt.patternBgSize || 'auto',
          fontFamily: rt.fontFamilyCSS,
          transitionDuration: rt.transitionDuration,
        }}
      >
        {/* Optional Ambient Glow */}
        {settings.ambientGlow && (
          <div
            className="pointer-events-none absolute -top-12 -right-12 h-40 w-40 rounded-full opacity-25 blur-2xl"
            style={{ background: settings.accentColor }}
          />
        )}
        {settings.floatingElements && (
          <div
            className="pointer-events-none absolute bottom-4 -left-10 h-28 w-28 rounded-full opacity-20 blur-xl"
            style={{ background: settings.secondaryAccent }}
          />
        )}

        <div className="relative z-10 flex flex-col" style={{ gap: rt.cardSpacingCss }}>
          {/* Top Progress Bar */}
          {settings.progressBarPlacement === 'top' && progressBarEl}

          {/* Mini Practice Header */}
          <div
            className={`rounded-xl border flex items-center justify-between gap-2 ${
              settings.headerStyle === 'expanded' ? 'px-3 py-2' : 'px-2.5 py-1.5'
            }`}
            style={{
              background: rt.isGlass ? colorWithAlpha('#ffffff', 0.72) : colorWithAlpha(settings.optionsBg, 0.85),
              backdropFilter: rt.glassBackdrop,
              borderColor: colorWithAlpha(settings.borderColor, 0.7),
              borderWidth: `${Math.max(1, settings.borderWidth)}px`,
            }}
          >
            <div className="flex items-center gap-1.5 min-w-0">
              {settings.timerPlacement === 'left' && timerChipEl}
              {settings.questionNumberPlacement === 'header' && (
                <span
                  className="text-[11px] font-bold font-mono tabular-nums px-1.5 py-0.5 rounded-md"
                  style={{
                    color: settings.accentColor,
                    background: colorWithAlpha(settings.accentColor, 0.12),
                  }}
                >
                  Q 14/25
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {settings.timerPlacement === 'right' && timerChipEl}
              <span
                className="px-2 py-0.5 rounded-md text-[10px] font-bold text-white"
                style={{ background: settings.accentColor }}
              >
                Submit
              </span>
            </div>
          </div>

          {/* Question Card */}
          <div
            className="relative overflow-hidden transition-all"
            style={{
              background: rt.questionBgResolved,
              color: settings.questionText,
              borderRadius: `${settings.questionRadius}px`,
              padding: rt.questionPaddingCss,
              boxShadow: rt.boxShadow,
              borderWidth: `${settings.borderWidth}px`,
              borderStyle: 'solid',
              borderColor: settings.animatedAccentBorder
                ? settings.accentColor
                : colorWithAlpha(settings.borderColor, 0.45),
              backdropFilter: rt.glassBackdrop,
              textAlign: settings.questionAlignment,
              transitionDuration: rt.transitionDuration,
            }}
          >
            {/* Optional animated top accent bar */}
            {settings.animatedAccentBorder && (
              <div
                className="absolute top-0 inset-x-0 h-1"
                style={{
                  background: `linear-gradient(90deg, ${settings.accentColor}, ${settings.secondaryAccent}, ${settings.accentColor})`,
                }}
              />
            )}

            {/* Bookmark Toggle */}
            <button
              type="button"
              onClick={() => setIsBookmarked((b) => !b)}
              className="absolute top-2.5 right-2.5 h-7 w-7 rounded-lg flex items-center justify-center transition-transform active:scale-90 cursor-pointer border"
              style={{
                background: isBookmarked ? settings.bookmarkColor : 'rgba(0,0,0,0.16)',
                borderColor: isBookmarked ? settings.bookmarkColor : 'rgba(255,255,255,0.2)',
                color: isBookmarked ? '#0f172a' : settings.questionText,
              }}
              title="Preview bookmark accent"
            >
              {isBookmarked ? <BookmarkCheck className="h-3.5 w-3.5" /> : <Bookmark className="h-3.5 w-3.5" />}
            </button>

            <div className="space-y-1.5 pr-8">
              {(settings.questionNumberPlacement === 'inline-badge' || settings.showMarksAndLabels) && (
                <div
                  className={`flex items-center flex-wrap gap-2 text-[10px] font-semibold opacity-80 ${
                    settings.questionAlignment === 'center' ? 'justify-center' : 'justify-start'
                  }`}
                >
                  {settings.questionNumberPlacement === 'inline-badge' && <span>Q14</span>}
                  {settings.showMarksAndLabels && <span>+1 / -0.33 Marks</span>}
                </div>
              )}

              <p
                style={{
                  fontSize: `${Math.round(13.5 * settings.questionFontScale)}px`,
                  fontWeight: settings.mcqFontWeight,
                  lineHeight: settings.mcqLineHeight,
                  letterSpacing: rt.letterSpacingCss,
                }}
              >
                Under which Article of the Indian Constitution can the President proclaim a National Emergency?
              </p>
            </div>
          </div>

          {/* Options Container */}
          <div
            className="space-y-2 transition-all"
            style={{
              background: rt.optionsBgResolved,
              borderRadius: `${settings.optionRadius + 4}px`,
              padding: settings.density === 'compact' ? '0.625rem' : settings.density === 'spacious' ? '1rem' : '0.75rem',
              borderWidth: `${settings.borderWidth}px`,
              borderStyle: 'solid',
              borderColor: colorWithAlpha(settings.borderColor, 0.55),
              boxShadow: rt.boxShadow,
              backdropFilter: rt.glassBackdrop,
              transitionDuration: rt.transitionDuration,
            }}
          >
            {settings.showMarksAndLabels && (
              <div className="flex items-center justify-between text-[10px] font-bold opacity-75 px-0.5" style={{ color: settings.optionsText }}>
                <span className="inline-flex items-center gap-1">
                  <Layers className="h-3 w-3" style={{ color: settings.accentColor }} />
                  Select one option
                </span>
                {isRevealed && (
                  <span style={{ color: effectiveSelected === 'A' ? settings.correctColor : settings.incorrectColor }}>
                    {effectiveSelected === 'A' ? 'Correct' : 'Incorrect'}
                  </span>
                )}
              </div>
            )}

            <div className="space-y-1.5">
              {SAMPLE_OPTIONS.map((opt) => {
                const isSelected = effectiveSelected === opt.id;
                const isCorrectOpt = opt.id === 'A';
                const showAsCorrect = isRevealed && isCorrectOpt && previewMode !== 'selected';
                const showAsWrong = isRevealed && isSelected && !isCorrectOpt && previewMode !== 'selected';
                const showAsPicked = previewMode === 'selected' && isSelected;

                let bg = rt.optionsBgResolved;
                let text = settings.optionsText;
                let border = colorWithAlpha(settings.borderColor, 0.55);
                let badgeBg = colorWithAlpha(settings.accentColor, 0.14);
                let badgeText = settings.accentColor;

                if (showAsCorrect) {
                  bg = settings.correctColor;
                  text = '#ffffff';
                  border = settings.correctColor;
                  badgeBg = 'rgba(255,255,255,0.24)';
                  badgeText = '#ffffff';
                } else if (showAsWrong) {
                  bg = settings.incorrectColor;
                  text = '#ffffff';
                  border = settings.incorrectColor;
                  badgeBg = 'rgba(255,255,255,0.24)';
                  badgeText = '#ffffff';
                } else if (showAsPicked) {
                  bg = settings.selectedOptionBg;
                  border = settings.accentColor;
                  badgeBg = settings.accentColor;
                  badgeText = '#ffffff';
                }

                return (
                  <motion.button
                    key={`${opt.id}-${showAsWrong ? shakeKey : 0}`}
                    type="button"
                    onClick={() => handlePreviewTap(opt.id)}
                    animate={
                      showAsWrong && settings.wrongShakeAnimation && !settings.reducedMotion
                        ? { x: [0, -5, 5, -4, 4, 0] }
                        : showAsCorrect && settings.correctRevealAnimation === 'bounce' && !settings.reducedMotion
                          ? { scale: [1, 1.025, 1] }
                          : {}
                    }
                    transition={{ duration: 0.3 }}
                    className={`w-full text-left flex items-center justify-between gap-2 cursor-pointer transition-all ${rt.hoverClass} ${rt.tapClass}`}
                    style={{
                      background: bg,
                      color: text,
                      borderRadius: `${settings.optionRadius}px`,
                      padding: rt.optionPaddingCss,
                      borderWidth: `${Math.max(1, settings.borderWidth)}px`,
                      borderStyle: 'solid',
                      borderColor: border,
                      boxShadow:
                        showAsCorrect && settings.correctRevealAnimation === 'glow'
                          ? `0 0 0 3px ${colorWithAlpha(settings.correctColor, 0.3)}`
                          : showAsPicked && settings.selectionAnimation === 'glow'
                            ? `0 0 0 3px ${colorWithAlpha(settings.accentColor, 0.25)}`
                            : undefined,
                      transitionDuration: rt.transitionDuration,
                    }}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="h-5 w-5 rounded-md text-[10px] font-black flex items-center justify-center shrink-0"
                        style={{ background: badgeBg, color: badgeText }}
                      >
                        {opt.id}
                      </span>
                      <span
                        className="truncate"
                        style={{
                          fontSize: `${Math.round(12.5 * settings.optionFontScale)}px`,
                          fontWeight: isSelected || showAsCorrect ? 700 : Math.min(600, settings.mcqFontWeight),
                          lineHeight: settings.mcqLineHeight,
                          letterSpacing: rt.letterSpacingCss,
                        }}
                      >
                        {opt.text}
                      </span>
                    </div>

                    {showAsCorrect && (
                      <span className="h-4 w-4 rounded-full bg-white/95 flex items-center justify-center shrink-0" style={{ color: settings.correctColor }}>
                        <Check className="h-2.5 w-2.5 stroke-[3.5]" />
                      </span>
                    )}
                    {showAsWrong && (
                      <span className="h-4 w-4 rounded-full bg-white/95 flex items-center justify-center shrink-0" style={{ color: settings.incorrectColor }}>
                        <X className="h-2.5 w-2.5 stroke-[3.5]" />
                      </span>
                    )}
                  </motion.button>
                );
              })}
            </div>
          </div>

          {/* Explanation Panel */}
          {(previewMode === 'explanation' || isRevealed) && (
            <div
              className="overflow-hidden transition-all"
              style={{
                background: rt.explanationBgResolved,
                color: settings.explanationText,
                borderRadius: `${settings.questionRadius}px`,
                padding: settings.density === 'compact' ? '0.65rem 0.85rem' : '0.85rem 1rem',
                borderWidth: `${Math.max(1, settings.borderWidth)}px`,
                borderStyle: 'solid',
                borderColor: colorWithAlpha(settings.accentColor, 0.35),
                boxShadow: rt.boxShadow,
                backdropFilter: rt.glassBackdrop,
                transitionDuration: rt.transitionDuration,
              }}
            >
              <button
                type="button"
                onClick={() => setExplanationOpen((o) => !o)}
                className="w-full flex items-center justify-between gap-2 text-left cursor-pointer"
              >
                <span className="text-xs font-extrabold flex items-center gap-1.5" style={{ color: settings.accentColor }}>
                  <Check className="h-3.5 w-3.5" />
                  Explanation ({settings.explanationDisplayStyle})
                </span>
                {explanationOpen ? (
                  <ChevronUp className="h-3.5 w-3.5 opacity-60" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5 opacity-60" />
                )}
              </button>

              {showExplanation && (
                <p
                  className="mt-1.5 pt-1.5 border-t"
                  style={{
                    borderColor: colorWithAlpha(settings.explanationText, 0.14),
                    fontSize: `${Math.round(12 * settings.explanationFontScale)}px`,
                    lineHeight: settings.mcqLineHeight,
                    letterSpacing: rt.letterSpacingCss,
                  }}
                >
                  Article 352 empowers the President to proclaim a National Emergency on grounds of war, external aggression, or armed rebellion.
                </p>
              )}
            </div>
          )}

          {/* Bottom Progress Bar */}
          {settings.progressBarPlacement === 'bottom' && progressBarEl}

          {/* Bottom Nav Preview */}
          <div
            className={`flex items-center justify-between gap-2 pt-1 ${
              settings.stickyBottomNav ? 'px-2 py-1.5 rounded-xl border shadow-xs' : ''
            }`}
            style={
              settings.stickyBottomNav
                ? {
                    background: colorWithAlpha('#ffffff', 0.9),
                    borderColor: colorWithAlpha(settings.borderColor, 0.6),
                  }
                : undefined
            }
          >
            <span
              className="px-2.5 py-1.5 rounded-lg text-[10px] font-bold border inline-flex items-center gap-1"
              style={{
                borderColor: colorWithAlpha(settings.borderColor, 0.7),
                color: settings.optionsText,
                background: colorWithAlpha(settings.optionsBg, 0.9),
              }}
            >
              <ArrowLeft className="h-3 w-3" /> Previous
            </span>
            <span
              className="px-3 py-1.5 rounded-lg text-[10px] font-bold text-white inline-flex items-center gap-1 shadow-xs"
              style={{ background: settings.accentColor }}
            >
              Next <ArrowRight className="h-3 w-3" />
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
