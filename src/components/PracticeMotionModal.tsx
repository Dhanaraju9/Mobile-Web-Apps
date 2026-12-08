import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  PracticeAnimationStyle,
  PracticeMotionConfig,
  saveMotionConfig,
  getQuestionMotionVariants,
} from '../utils/practiceMotion';
import {
  Sparkles,
  Layers,
  Zap,
  MoveRight,
  Check,
  ArrowLeft,
  ArrowRight,
  Smartphone,
  Rotate3d,
  Sliders,
  Play,
  CheckCircle2,
  Gauge,
} from 'lucide-react';

interface PracticeMotionModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: PracticeMotionConfig;
  onChange: (newConfig: PracticeMotionConfig) => void;
  title?: string;
  allowFlashcardModeToggle?: boolean;
  fullViewport?: boolean;
}

const PREVIEW_CARDS = [
  {
    badge: 'Indian Polity',
    question: 'Which Article of the Indian Constitution deals with the Finance Commission?',
    options: ['Article 265', 'Article 280', 'Article 312', 'Article 324'],
    correctIndex: 1,
    gradient: 'from-violet-600 via-indigo-600 to-blue-600',
  },
  {
    badge: 'Geography',
    question: 'Which river is popularly known as the Dakshin Ganga in Peninsular India?',
    options: ['Krishna', 'Cauvery', 'Godavari', 'Mahanadi'],
    correctIndex: 2,
    gradient: 'from-teal-600 via-cyan-600 to-sky-600',
  },
  {
    badge: 'Economy',
    question: 'Which institution acts as the monetary policy authority of India?',
    options: ['SEBI', 'NITI Aayog', 'Ministry of Finance', 'Reserve Bank of India'],
    correctIndex: 3,
    gradient: 'from-rose-500 via-orange-500 to-amber-500',
  },
];

export default function PracticeMotionModal({
  isOpen,
  onClose,
  config,
  onChange,
  title = '3D Motion & Transition Studio',
  fullViewport = false,
}: PracticeMotionModalProps) {
  const [previewIdx, setPreviewIdx] = useState(0);
  const [previewDir, setPreviewDir] = useState(1);

  if (!isOpen) return null;

  const triggerPreviewStep = (dir: number) => {
    setPreviewDir(dir);
    setPreviewIdx((prev) => (prev + dir + PREVIEW_CARDS.length) % PREVIEW_CARDS.length);
  };

  const handleSelectStyle = (style: PracticeAnimationStyle) => {
    const updated = saveMotionConfig({ style, reducedMotion: style === 'minimal' });
    onChange(updated);
    triggerPreviewStep(1);
  };

  const handleToggle3dDepth = () => {
    const updated = saveMotionConfig({ enable3dDepth: !config.enable3dDepth });
    onChange(updated);
  };

  const handleUltra3dPreset = () => {
    const updated = saveMotionConfig({
      style: '3d-flip',
      enable3dDepth: true,
      reducedMotion: false,
    });
    onChange(updated);
    triggerPreviewStep(1);
  };

  const handleFluidPreset = () => {
    const updated = saveMotionConfig({
      style: 'hero-slide',
      enable3dDepth: true,
      reducedMotion: false,
    });
    onChange(updated);
    triggerPreviewStep(1);
  };

  const handleLowEndPreset = () => {
    const updated = saveMotionConfig({
      style: 'minimal',
      enable3dDepth: false,
      reducedMotion: true,
    });
    onChange(updated);
    triggerPreviewStep(1);
  };

  const stylesList: {
    id: PracticeAnimationStyle;
    title: string;
    description: string;
    badge: string;
    icon: React.ReactNode;
    cardIdleBg: string;
    cardActiveBg: string;
    iconTileBg: string;
    badgeCls: string;
    checkBg: string;
  }[] = [
    {
      id: '3d-flip',
      title: '3D Flashcard Flip & Depth',
      description: 'Tactile 3D page-turn motion with rich perspective depth between MCQ cards.',
      badge: 'Premium 3D',
      icon: <Rotate3d className="w-5 h-5 text-white" />,
      cardIdleBg:
        'bg-gradient-to-br from-[#F3ECFF]/95 via-[#EDE9FE]/90 to-[#E5EEFF]/90 border-violet-200/90 hover:border-violet-400',
      cardActiveBg:
        'bg-gradient-to-br from-[#EAE0FF] via-[#E5DCFF] to-[#DCE8FF] border-violet-600 ring-2 ring-violet-400/45 shadow-lg shadow-violet-500/15',
      iconTileBg: 'bg-gradient-to-br from-violet-600 to-indigo-600 shadow-md shadow-violet-500/25',
      badgeCls: 'bg-violet-600/15 text-violet-900 border border-violet-300/80',
      checkBg: 'bg-gradient-to-br from-violet-600 to-indigo-600 border-violet-500',
    },
    {
      id: 'hero-slide',
      title: 'Hero Motion Slide',
      description: 'Cinematic directional glide with fluid spring easing and balanced scale.',
      badge: 'Fluid Glide',
      icon: <MoveRight className="w-5 h-5 text-white" />,
      cardIdleBg:
        'bg-gradient-to-br from-[#E2F4FF]/95 via-[#E4FAFE]/90 to-[#DCF7F1]/90 border-sky-200/90 hover:border-sky-400',
      cardActiveBg:
        'bg-gradient-to-br from-[#D4EEFF] via-[#D8F8FE] to-[#D1F5EC] border-sky-600 ring-2 ring-sky-400/45 shadow-lg shadow-sky-500/15',
      iconTileBg: 'bg-gradient-to-br from-sky-500 to-teal-500 shadow-md shadow-sky-500/25',
      badgeCls: 'bg-sky-600/15 text-sky-900 border border-sky-300/80',
      checkBg: 'bg-gradient-to-br from-sky-500 to-teal-500 border-sky-500',
    },
    {
      id: 'fade-scale',
      title: 'Fade & Scale Zoom',
      description: 'Gentle vertical focus cross-fade without horizontal card shift.',
      badge: 'Balanced',
      icon: <Sparkles className="w-5 h-5 text-white" />,
      cardIdleBg:
        'bg-gradient-to-br from-[#FFF4DE]/95 via-[#FFECE4]/90 to-[#FFE6EE]/90 border-amber-200/90 hover:border-amber-400',
      cardActiveBg:
        'bg-gradient-to-br from-[#FFECCB] via-[#FFE2D6] to-[#FFDCE8] border-orange-500 ring-2 ring-amber-400/45 shadow-lg shadow-orange-500/15',
      iconTileBg: 'bg-gradient-to-br from-amber-500 to-rose-500 shadow-md shadow-orange-500/25',
      badgeCls: 'bg-amber-600/15 text-amber-900 border border-amber-300/80',
      checkBg: 'bg-gradient-to-br from-amber-500 to-rose-500 border-orange-500',
    },
    {
      id: 'minimal',
      title: 'Minimal / Instant Snap',
      description: 'Zero-lag instant transition tuned for speed reading and battery saving.',
      badge: '0-Lag Speed',
      icon: <Zap className="w-5 h-5 text-white" />,
      cardIdleBg:
        'bg-gradient-to-br from-[#DDFBEE]/95 via-[#E6FCF5]/90 to-[#E2F5FF]/90 border-emerald-200/90 hover:border-emerald-400',
      cardActiveBg:
        'bg-gradient-to-br from-[#CCF8E4] via-[#D8FAEE] to-[#D6F0FF] border-emerald-600 ring-2 ring-emerald-400/45 shadow-lg shadow-emerald-500/15',
      iconTileBg: 'bg-gradient-to-br from-emerald-500 to-teal-600 shadow-md shadow-emerald-500/25',
      badgeCls: 'bg-emerald-600/15 text-emerald-900 border border-emerald-300/80',
      checkBg: 'bg-gradient-to-br from-emerald-500 to-teal-600 border-emerald-500',
    },
  ];

  const activeStyleMeta = stylesList.find((s) => s.id === config.style) || stylesList[0];
  const previewCard = PREVIEW_CARDS[previewIdx];
  const previewVariants = getQuestionMotionVariants(config.style, previewDir, config.reducedMotion);

  const outerWrapperClass = fullViewport
    ? 'fixed inset-0 z-50 overflow-y-auto bg-gradient-to-br from-[#D8EAFF] via-[#F2DEFF] to-[#FFE7D1] p-3 sm:p-6 lg:p-8'
    : 'relative w-full min-h-[82vh] rounded-3xl overflow-hidden bg-gradient-to-br from-[#D8EAFF] via-[#F2DEFF] to-[#FFE7D1] border-2 border-white/80 shadow-[0_24px_64px_-16px_rgba(99,102,241,0.22)] p-4 sm:p-6 lg:p-8';

  return (
    <div className={`${outerWrapperClass} text-slate-900 font-sans`}>
      {/* Unique Multi-Hue Prism Aurora Decorative Washes */}
      <div className="pointer-events-none absolute -top-24 -left-20 w-80 h-80 rounded-full bg-gradient-to-br from-cyan-300/45 via-sky-300/35 to-transparent blur-3xl" />
      <div className="pointer-events-none absolute top-1/3 -right-24 w-96 h-96 rounded-full bg-gradient-to-bl from-fuchsia-300/35 via-violet-300/35 to-transparent blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 left-1/4 w-96 h-80 rounded-full bg-gradient-to-tr from-emerald-300/35 via-amber-200/40 to-transparent blur-3xl" />

      <div className="relative z-10 max-w-6xl mx-auto space-y-6">
        {/* ================================================================ */}
        {/* 1. FULL-SCREEN HEADER BAR (NO POPUP / NO MODAL CHROME)           */}
        {/* ================================================================ */}
        <div className="bg-white/75 backdrop-blur-xl rounded-2xl sm:rounded-3xl border border-white/90 shadow-sm px-4 py-3.5 sm:px-6 sm:py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 sm:gap-4 min-w-0">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 px-3 py-2 sm:px-3.5 sm:py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white text-xs sm:text-sm font-black shadow-md shadow-indigo-500/20 transition-all active:scale-95 cursor-pointer shrink-0"
              aria-label="Back to MCQ Practice"
            >
              <ArrowLeft className="w-4 h-4 stroke-[2.5]" />
              <span>Back to Practice</span>
            </button>

            <div className="flex items-center gap-3 min-w-0">
              <div className="hidden sm:flex w-11 h-11 rounded-2xl bg-gradient-to-br from-violet-600 via-fuchsia-500 to-amber-500 text-white items-center justify-center shadow-lg shadow-violet-500/25 shrink-0">
                <Rotate3d className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h2 className="text-base sm:text-xl font-black text-slate-900 tracking-tight truncate">
                  {title}
                </h2>
                <p className="text-[11px] sm:text-xs font-semibold text-slate-600 truncate">
                  Customize MCQ transition physics, 3D depth shadows &amp; performance presets
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 ml-auto">
            <span className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200/90 text-emerald-800 text-xs font-extrabold">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>Active: {activeStyleMeta.title}</span>
            </span>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 sm:px-5 sm:py-2.5 rounded-xl bg-gradient-to-r from-teal-600 via-cyan-600 to-indigo-600 hover:from-teal-500 hover:to-indigo-500 text-white font-black text-xs sm:text-sm shadow-md shadow-cyan-600/20 transition-all active:scale-95 cursor-pointer"
            >
              Apply &amp; Resume
            </button>
          </div>
        </div>

        {/* ================================================================ */}
        {/* 2. QUICK PRESETS STRIP (3 VIBRANT COLOUR-CODED MODES)            */}
        {/* ================================================================ */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
          <button
            type="button"
            onClick={handleUltra3dPreset}
            className={`p-4 rounded-2xl border-2 text-left transition-all cursor-pointer flex items-center gap-3.5 ${
              config.style === '3d-flip' && config.enable3dDepth
                ? 'bg-gradient-to-br from-[#EBE0FF] via-[#F4E3FF] to-[#E3ECFF] border-violet-600 shadow-lg shadow-violet-500/15 ring-2 ring-violet-400/40'
                : 'bg-gradient-to-br from-[#F4EEFF]/90 to-[#EDF2FF]/90 border-white/90 hover:border-violet-300 shadow-sm'
            }`}
          >
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-violet-600 to-fuchsia-600 text-white flex items-center justify-center shadow-md shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <span className="text-[10px] font-black uppercase tracking-wider text-violet-700 block">
                Ultra 3D Mode
              </span>
              <span className="text-sm font-black text-slate-900 leading-tight block">
                Rich 3D Flips &amp; Depth
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={handleFluidPreset}
            className={`p-4 rounded-2xl border-2 text-left transition-all cursor-pointer flex items-center gap-3.5 ${
              config.style === 'hero-slide' && config.enable3dDepth
                ? 'bg-gradient-to-br from-[#D6F0FF] via-[#DCF9FE] to-[#D6F7F0] border-sky-600 shadow-lg shadow-sky-500/15 ring-2 ring-sky-400/40'
                : 'bg-gradient-to-br from-[#E7F5FF]/90 to-[#E3FAF6]/90 border-white/90 hover:border-sky-300 shadow-sm'
            }`}
          >
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-sky-500 to-teal-500 text-white flex items-center justify-center shadow-md shrink-0">
              <Gauge className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <span className="text-[10px] font-black uppercase tracking-wider text-sky-700 block">
                Fluid Cinematic
              </span>
              <span className="text-sm font-black text-slate-900 leading-tight block">
                Smooth Spring Glide
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={handleLowEndPreset}
            className={`p-4 rounded-2xl border-2 text-left transition-all cursor-pointer flex items-center gap-3.5 ${
              config.style === 'minimal'
                ? 'bg-gradient-to-br from-[#D0F9E4] via-[#DEFBEE] to-[#D9F3FF] border-emerald-600 shadow-lg shadow-emerald-500/15 ring-2 ring-emerald-400/40'
                : 'bg-gradient-to-br from-[#E5FCF0]/90 to-[#E8F8FF]/90 border-white/90 hover:border-emerald-300 shadow-sm'
            }`}
          >
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-md shrink-0">
              <Smartphone className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <span className="text-[10px] font-black uppercase tracking-wider text-emerald-700 block">
                Android / Saver
              </span>
              <span className="text-sm font-black text-slate-900 leading-tight block">
                Instant 0-Lag Smooth
              </span>
            </div>
          </button>
        </div>

        {/* ================================================================ */}
        {/* 3. MAIN SPLIT: STYLE SELECTOR GRID + LIVE INTERACTIVE PREVIEW    */}
        {/* ================================================================ */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
          {/* LEFT 7 COLS: TRANSITION STYLES + DEPTH TOGGLE */}
          <div className="lg:col-span-7 space-y-5">
            <div className="bg-white/70 backdrop-blur-xl rounded-3xl border border-white/90 shadow-sm p-4 sm:p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white flex items-center justify-center shadow-xs">
                    <Sliders className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-base font-black text-slate-900">
                      Question Transition Style
                    </h3>
                    <p className="text-[11px] font-semibold text-slate-600">
                      Select how each MCQ animates when moving Next or Previous
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {stylesList.map((item) => {
                  const isSelected = config.style === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectStyle(item.id)}
                      className={`w-full p-4 rounded-2xl border-2 text-left transition-all cursor-pointer flex flex-col justify-between gap-3 relative ${
                        isSelected ? item.cardActiveBg : item.cardIdleBg
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className={`p-2.5 rounded-xl shrink-0 ${item.iconTileBg}`}>
                          {item.icon}
                        </div>
                        <div className="flex items-center gap-2">
                          <span
                            className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-lg ${item.badgeCls}`}
                          >
                            {item.badge}
                          </span>
                          <div
                            className={`w-5 h-5 rounded-full flex items-center justify-center border-2 transition-all shrink-0 ${
                              isSelected
                                ? `${item.checkBg} text-white`
                                : 'border-slate-300 bg-white/80'
                            }`}
                          >
                            {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                          </div>
                        </div>
                      </div>

                      <div>
                        <h4 className="text-sm font-black text-slate-900 leading-snug">
                          {item.title}
                        </h4>
                        <p className="text-xs text-slate-700 font-medium mt-1 leading-relaxed">
                          {item.description}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3D Depth & Perspective Tilt Card */}
            <div className="bg-gradient-to-r from-[#ECEBFF]/95 via-[#F7EAFF]/95 to-[#FFF0E2]/95 backdrop-blur-xl border-2 border-white/90 rounded-3xl p-4 sm:p-5 shadow-sm flex items-center justify-between gap-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-fuchsia-500 via-purple-600 to-indigo-600 text-white flex items-center justify-center shadow-md shrink-0">
                  <Layers className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h4 className="text-sm sm:text-base font-black text-slate-900">
                    Subtle 3D Depth &amp; Tilt Shadows
                  </h4>
                  <p className="text-xs text-slate-700 font-medium leading-snug mt-0.5">
                    Adds layered perspective elevation and soft dimensional shadows to MCQ cards
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleToggle3dDepth}
                className={`w-14 h-7 rounded-full transition-all relative cursor-pointer shrink-0 p-1 shadow-inner ${
                  config.enable3dDepth
                    ? 'bg-gradient-to-r from-violet-600 to-fuchsia-600'
                    : 'bg-slate-300'
                }`}
                aria-label="Toggle 3D Depth"
              >
                <div
                  className={`w-5 h-5 rounded-full bg-white shadow-md transition-transform ${
                    config.enable3dDepth ? 'translate-x-7' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>

          {/* RIGHT 5 COLS: INTERACTIVE LIVE MOTION PREVIEW STAGE */}
          <div className="lg:col-span-5 bg-white/75 backdrop-blur-xl rounded-3xl border border-white/90 shadow-sm p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm sm:text-base font-black text-slate-900 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-amber-500" />
                  <span>Live Motion Preview</span>
                </h3>
                <p className="text-[11px] font-semibold text-slate-600">
                  Tap Play or switch cards to test your selected effect
                </p>
              </div>
              <button
                type="button"
                onClick={() => triggerPreviewStep(1)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-white text-xs font-black shadow-sm transition-all active:scale-95 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-white" />
                <span>Test</span>
              </button>
            </div>

            {/* Animated Preview Stage */}
            <div
              className="relative rounded-2xl bg-gradient-to-br from-[#DDE8FF] via-[#F2E4FF] to-[#FFEAD6] border border-white/90 p-3.5 sm:p-4 overflow-hidden min-h-[270px] flex flex-col justify-center"
              style={config.enable3dDepth ? { perspective: '1000px' } : undefined}
            >
              <AnimatePresence mode="wait">
                <motion.div
                  key={`${previewIdx}-${config.style}`}
                  variants={previewVariants}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                  className={`w-full rounded-2xl bg-white/95 border border-white overflow-hidden transition-shadow ${
                    config.enable3dDepth
                      ? 'shadow-[0_22px_40px_-12px_rgba(99,102,241,0.32)] ring-1 ring-violet-200/80'
                      : 'shadow-md'
                  }`}
                >
                  <div className={`bg-gradient-to-r ${previewCard.gradient} px-4 py-3 text-white`}>
                    <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-wider opacity-90 mb-1">
                      <span>{previewCard.badge}</span>
                      <span>Sample Q{previewIdx + 1}/3</span>
                    </div>
                    <p className="text-xs sm:text-sm font-bold leading-snug">
                      {previewCard.question}
                    </p>
                  </div>
                  <div className="p-3 space-y-1.5">
                    {previewCard.options.map((opt, idx) => {
                      const isCorrect = idx === previewCard.correctIndex;
                      return (
                        <div
                          key={opt}
                          className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-between border ${
                            isCorrect
                              ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                              : 'bg-slate-50/90 border-slate-200/80 text-slate-700'
                          }`}
                        >
                          <span className="flex items-center gap-2">
                            <span
                              className={`w-5 h-5 rounded-md text-[10px] font-black flex items-center justify-center ${
                                isCorrect
                                  ? 'bg-emerald-500 text-white'
                                  : 'bg-slate-200 text-slate-700'
                              }`}
                            >
                              {String.fromCharCode(65 + idx)}
                            </span>
                            <span>{opt}</span>
                          </span>
                          {isCorrect && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
                        </div>
                      );
                    })}
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Preview Navigation Controls */}
            <div className="flex items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={() => triggerPreviewStep(-1)}
                className="flex-1 py-2 px-3 rounded-xl bg-white hover:bg-indigo-50 border border-indigo-200 text-indigo-900 text-xs font-black flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Prev Card</span>
              </button>
              <button
                type="button"
                onClick={() => triggerPreviewStep(1)}
                className="flex-1 py-2 px-3 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white text-xs font-black flex items-center justify-center gap-1.5 shadow-sm transition-colors cursor-pointer"
              >
                <span>Next Card</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="pt-2 border-t border-slate-200/80 flex items-center justify-between text-[11px] font-semibold text-slate-600">
              <span>Auto-saved instantly for all MCQs</span>
              <span className="text-emerald-700 font-black">
                {config.enable3dDepth ? '3D Depth ON' : 'Flat Mode'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
