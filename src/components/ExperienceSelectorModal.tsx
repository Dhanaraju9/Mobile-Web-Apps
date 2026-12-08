import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Monitor, Smartphone, Check, Sparkles, ArrowRight, Laptop, Tablet, X, Compass, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { UiExperienceMode, detectDeviceDefaultExperience, setStoredExperienceMode } from '../lib/experienceMode';

interface ExperienceSelectorModalProps {
  isOpen: boolean;
  onSelect: (mode: UiExperienceMode) => void;
  onClose?: () => void;
  isInitialChoice?: boolean;
  currentMode?: UiExperienceMode;
}

export default function ExperienceSelectorModal({
  isOpen,
  onSelect,
  onClose,
  isInitialChoice = false,
  currentMode,
}: ExperienceSelectorModalProps) {
  const [detectedMode, setDetectedMode] = useState<UiExperienceMode>('desktop');
  const [hoveredMode, setHoveredMode] = useState<UiExperienceMode | null>(null);

  useEffect(() => {
    setDetectedMode(detectDeviceDefaultExperience());
  }, []);

  if (!isOpen) return null;

  const handleChoose = (mode: UiExperienceMode) => {
    setStoredExperienceMode(mode);
    onSelect(mode);
  };

  return (
    <AnimatePresence>
      <div 
        className="fixed inset-0 z-[10020] flex items-center justify-center p-3 sm:p-6 md:p-8 bg-slate-950/65 backdrop-blur-md overflow-y-auto"
        role="dialog"
        aria-modal="true"
        aria-labelledby="experience-selection-title"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 16 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="relative w-full max-w-4xl my-auto rounded-3xl md:rounded-[2.5rem] bg-gradient-to-br from-[#FAF8FF] via-[#F4F7FE] to-[#F1FAF6] border border-indigo-200/90 shadow-2xl overflow-hidden p-5 sm:p-8 md:p-10"
        >
          {/* Subtle decorative background watermarks */}
          <div className="absolute -top-16 -right-16 w-64 h-64 rounded-full bg-purple-300/25 blur-3xl pointer-events-none" />
          <div className="absolute -bottom-16 -left-16 w-64 h-64 rounded-full bg-teal-300/25 blur-3xl pointer-events-none" />

          {/* Close button if optional */}
          {!isInitialChoice && onClose && (
            <button
              type="button"
              onClick={onClose}
              className="absolute top-4 right-4 sm:top-6 sm:right-6 p-2 rounded-xl bg-white/80 hover:bg-white text-slate-600 hover:text-slate-900 border border-slate-200/80 shadow-xs transition-colors cursor-pointer"
              title="Close"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          )}

          {/* Header Title Section */}
          <div className="text-center max-w-2xl mx-auto space-y-2.5 mb-8">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-100/90 border border-indigo-200/80 text-indigo-900 text-xs font-bold tracking-wide">
              <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
              <span>Learning Academy • Unified 271-Exam Ecosystem</span>
            </div>

            <h2 id="experience-selection-title" className="text-2xl sm:text-3xl md:text-4xl font-black text-slate-900 tracking-tight leading-tight">
              Choose Your Learning Experience
            </h2>

            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-medium">
              Select the interface built for how you study today. Your choice is remembered automatically, and you can switch anytime from Settings.
            </p>
          </div>

          {/* 2-Column Experience Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
            {/* CARD 1: DESKTOP EXPERIENCE */}
            <div
              onMouseEnter={() => setHoveredMode('desktop')}
              onMouseLeave={() => setHoveredMode(null)}
              onClick={() => handleChoose('desktop')}
              className={`group relative rounded-2xl sm:rounded-3xl p-6 sm:p-7 flex flex-col justify-between transition-all duration-200 cursor-pointer border ${
                currentMode === 'desktop'
                  ? 'bg-gradient-to-br from-[#EDE9FE] via-[#F5F3FF] to-[#E0E7FF] border-purple-500 ring-2 ring-purple-500/30 shadow-lg'
                  : 'bg-gradient-to-br from-[#F5F3FF] via-[#FAF8FF] to-[#EEF2FF] hover:bg-gradient-to-br hover:from-[#EDE9FE] hover:to-[#E0E7FF] border-purple-200/90 hover:border-purple-400 shadow-sm hover:shadow-md'
              }`}
            >
              {/* Recommendation pill */}
              <div className="flex items-center justify-between gap-2 mb-4 flex-wrap">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider bg-purple-100 text-purple-900 border border-purple-300">
                  <Monitor className="w-3.5 h-3.5 text-purple-700" />
                  Desktop Experience
                </span>

                {detectedMode === 'desktop' && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                    <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                    Recommended for your screen
                  </span>
                )}
              </div>

              {/* Graphical Illustration Container */}
              <div className="h-36 sm:h-40 rounded-2xl bg-gradient-to-br from-indigo-900 via-purple-900 to-slate-900 p-3.5 flex flex-col justify-between text-white shadow-inner relative overflow-hidden mb-5">
                {/* Simulated Desktop App Wireframe */}
                <div className="flex items-center justify-between border-b border-white/15 pb-2">
                  <div className="flex items-center gap-1.5">
                    <div className="w-2.5 h-2.5 rounded-full bg-rose-400/90" />
                    <div className="w-2.5 h-2.5 rounded-full bg-amber-400/90" />
                    <div className="w-2.5 h-2.5 rounded-full bg-emerald-400/90" />
                    <div className="ml-2 h-2.5 w-24 bg-white/20 rounded-full" />
                  </div>
                  <span className="text-[9px] font-bold text-amber-200 bg-amber-500/20 px-2 py-0.5 rounded border border-amber-400/30">
                    271 Apps Hub
                  </span>
                </div>
                
                <div className="flex-1 flex gap-2 pt-2">
                  {/* Mini Sidebar */}
                  <div className="w-16 bg-white/10 rounded-lg p-1.5 flex flex-col gap-1.5">
                    <div className="h-2 w-10 bg-purple-300/90 rounded" />
                    <div className="h-1.5 w-11 bg-white/30 rounded" />
                    <div className="h-1.5 w-9 bg-white/30 rounded" />
                    <div className="h-1.5 w-10 bg-white/30 rounded" />
                  </div>
                  
                  {/* Multi-column grid */}
                  <div className="flex-1 grid grid-cols-3 gap-1.5">
                    <div className="rounded-lg bg-indigo-500/25 border border-indigo-400/30 p-2 flex flex-col justify-between">
                      <div className="h-2 w-8 bg-indigo-200 rounded" />
                      <div className="h-2.5 w-10 bg-purple-300 rounded" />
                    </div>
                    <div className="rounded-lg bg-sky-500/25 border border-sky-400/30 p-2 flex flex-col justify-between">
                      <div className="h-2 w-8 bg-sky-200 rounded" />
                      <div className="h-2.5 w-10 bg-sky-300 rounded" />
                    </div>
                    <div className="rounded-lg bg-emerald-500/25 border border-emerald-400/30 p-2 flex flex-col justify-between">
                      <div className="h-2 w-8 bg-emerald-200 rounded" />
                      <div className="h-2.5 w-10 bg-emerald-300 rounded" />
                    </div>
                  </div>
                </div>

                <div className="absolute right-2 bottom-2 text-right">
                  <span className="text-[10px] font-mono text-purple-200 font-bold bg-purple-950/80 px-2 py-0.5 rounded border border-purple-500/40">
                    All 271 Exams • Switcher
                  </span>
                </div>
              </div>

              {/* Content description */}
              <div className="space-y-3 mb-6">
                <div>
                  <h3 className="text-lg font-black text-slate-900 group-hover:text-purple-900 transition-colors">
                    All 271 Educational Apps Workspace
                  </h3>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    Full desktop marketplace for monitors and laptops — search, browse, and switch across all 271 Central & State exam apps with one unified account.
                  </p>
                </div>

                <ul className="text-xs text-slate-700 space-y-1.5 pt-1">
                  <li className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-purple-600 shrink-0 stroke-[2.5]" />
                    <span>Access & search all 271 Central and State exam apps</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-purple-600 shrink-0 stroke-[2.5]" />
                    <span>Instant searchable exam switcher with recents & favorites</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-purple-600 shrink-0 stroke-[2.5]" />
                    <span>Independent subscription access & progress per exam</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-purple-600 shrink-0 stroke-[2.5]" />
                    <span>Spacious multi-column dashboard & two-pane MCQ arena</span>
                  </li>
                </ul>
              </div>

              {/* Action Button */}
              <button
                type="button"
                className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-purple-600 via-indigo-600 to-blue-600 hover:from-purple-700 hover:to-indigo-700 text-white font-black text-xs sm:text-sm shadow-md transition-all flex items-center justify-center gap-2 group-hover:gap-3 cursor-pointer"
              >
                <span>Launch Desktop Experience</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            {/* CARD 2: MOBILE / TABLET EXPERIENCE */}
            <div
              onMouseEnter={() => setHoveredMode('mobile')}
              onMouseLeave={() => setHoveredMode(null)}
              onClick={() => handleChoose('mobile')}
              className={`group relative rounded-2xl sm:rounded-3xl p-6 sm:p-7 flex flex-col justify-between transition-all duration-200 cursor-pointer border ${
                currentMode === 'mobile'
                  ? 'bg-gradient-to-br from-[#E6F4EA] via-[#F0FDF4] to-[#E0F2FE] border-teal-500 ring-2 ring-teal-500/30 shadow-lg'
                  : 'bg-gradient-to-br from-[#F0FDF4] via-[#F6FCF7] to-[#EBF8F5] hover:bg-gradient-to-br hover:from-[#E6F4EA] hover:to-[#E0F2FE] border-teal-200/90 hover:border-teal-400 shadow-sm hover:shadow-md'
              }`}
            >
              {/* Recommendation pill */}
              <div className="flex items-center justify-between gap-2 mb-4 flex-wrap">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider bg-teal-100 text-teal-900 border border-teal-300">
                  <Smartphone className="w-3.5 h-3.5 text-teal-700" />
                  Mobile / Tablet Experience
                </span>

                {detectedMode === 'mobile' && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                    <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                    Recommended for your screen
                  </span>
                )}
              </div>

              {/* Graphical Illustration Container */}
              <div className="h-36 sm:h-40 rounded-2xl bg-gradient-to-br from-teal-950 via-emerald-900 to-slate-900 p-3.5 flex items-center justify-center text-white shadow-inner relative overflow-hidden mb-5">
                {/* Simulated Mobile Device Wireframe */}
                <div className="w-28 h-32 rounded-xl bg-slate-900/90 border border-teal-400/40 p-2 flex flex-col justify-between shadow-md">
                  <div className="flex items-center justify-between pb-1 border-b border-white/10">
                    <div className="w-2 h-2 rounded-full bg-teal-400" />
                    <div className="h-1.5 w-12 bg-white/30 rounded" />
                    <div className="w-2 h-1 bg-white/30 rounded" />
                  </div>
                  <div className="space-y-1 py-1">
                    <div className="h-5 rounded bg-emerald-500/30 p-1 flex items-center">
                      <div className="h-1.5 w-14 bg-emerald-200 rounded" />
                    </div>
                    <div className="h-5 rounded bg-teal-500/30 p-1 flex items-center">
                      <div className="h-1.5 w-12 bg-teal-200 rounded" />
                    </div>
                  </div>
                  <div className="h-2 w-10 mx-auto rounded-full bg-white/25" />
                </div>

                <div className="absolute right-2 bottom-2 text-right">
                  <span className="text-[10px] font-mono text-teal-200 font-bold bg-teal-950/80 px-2 py-0.5 rounded border border-teal-500/40">
                    Dedicated Exam App
                  </span>
                </div>
              </div>

              {/* Content description */}
              <div className="space-y-3 mb-6">
                <div>
                  <h3 className="text-lg font-black text-slate-900 group-hover:text-teal-900 transition-colors">
                    Dedicated Single-Exam App Mode
                  </h3>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    Compact, distraction-free mobile & tablet interface dedicated strictly to your configured examination — no switching to other exam apps.
                  </p>
                </div>

                <ul className="text-xs text-slate-700 space-y-1.5 pt-1">
                  <li className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-teal-600 shrink-0 stroke-[2.5]" />
                    <span>Focused exclusively on your dedicated examination</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-teal-600 shrink-0 stroke-[2.5]" />
                    <span>Compact thumb-friendly slide-in navigation drawer</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-teal-600 shrink-0 stroke-[2.5]" />
                    <span>Distraction-free single-column MCQ practice arena</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-teal-600 shrink-0 stroke-[2.5]" />
                    <span>Same unified account & synced exam progress</span>
                  </li>
                </ul>
              </div>

              {/* Action Button */}
              <button
                type="button"
                className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-teal-600 via-emerald-600 to-cyan-600 hover:from-teal-700 hover:to-emerald-700 text-white font-black text-xs sm:text-sm shadow-md transition-all flex items-center justify-center gap-2 group-hover:gap-3 cursor-pointer"
              >
                <span>Launch Mobile / Tablet Experience</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Footer Persistence Note */}
          <div className="mt-6 text-center flex items-center justify-center gap-2 text-[11px] text-slate-500 font-medium">
            <ShieldCheck className="w-4 h-4 text-indigo-600 shrink-0" />
            <span>Your preference is saved automatically in browser storage. Switch anytime in Settings.</span>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
