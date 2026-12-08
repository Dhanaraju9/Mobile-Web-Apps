import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  ArrowLeft, 
  ArrowRight, 
  RotateCcw, 
  Bookmark, 
  Flag, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  HelpCircle, 
  ChevronLeft, 
  ChevronRight, 
  Sparkles, 
  Edit3, 
  Check, 
  Languages, 
  ZoomIn, 
  ZoomOut,
  Palette
} from 'lucide-react';
import { AppConfig, Question } from '../../types';
import MathText from '../MathText';
import { getLocalizedMcq, getSupportedLanguagesForApp } from '../../lib/examLanguages';
import { useMcqFontSize } from '../../lib/mcqFontStore';
import ScratchpadModal from '../ScratchpadModal';

interface DesktopPracticeArenaProps {
  activeApp?: AppConfig;
  subjectId: string;
  unitId: string;
  topicId: string;
  subtopic?: string;
  setId?: number;
  setName?: string;
  customQuestions?: Question[];
  questions?: Question[];
  practiceMode?: 'sets' | 'subtopics';
  shuffleOptions?: boolean;
  countdownMinutes?: number;
  onQuestionAnswered?: (qId: string, selectedOpt: 'A' | 'B' | 'C' | 'D', isCorrect: boolean) => void;
  onBackToHome: () => void;
  selectedLanguage?: string;
  onLanguageChange?: (lang: string) => void;
}

export default function DesktopPracticeArena({
  activeApp,
  subjectId,
  unitId,
  topicId,
  subtopic = '',
  setId,
  setName,
  customQuestions,
  questions = [],
  practiceMode = 'sets',
  shuffleOptions = false,
  countdownMinutes,
  onQuestionAnswered,
  onBackToHome,
  selectedLanguage = 'en',
  onLanguageChange,
}: DesktopPracticeArenaProps) {
  // Resolve relevant questions
  const activeQuestions = useMemo(() => {
    if (customQuestions && customQuestions.length > 0) {
      return customQuestions;
    }
    return questions.filter((q) => {
      if (q.subjectId !== subjectId) return false;
      if (unitId && q.unitId && q.unitId !== unitId) return false;
      if (topicId && q.topicId && q.topicId !== topicId) return false;
      return true;
    });
  }, [customQuestions, questions, subjectId, unitId, topicId]);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, 'A' | 'B' | 'C' | 'D'>>({});
  const [flaggedQuestions, setFlaggedQuestions] = useState<Record<string, boolean>>({});
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isScratchpadOpen, setIsScratchpadOpen] = useState(false);
  const [activeLang, setActiveLang] = useState<string>(selectedLanguage || 'en');

  const supportedLanguages = useMemo(() => getSupportedLanguagesForApp(activeApp), [activeApp]);

  useEffect(() => {
    if (selectedLanguage) {
      setActiveLang(selectedLanguage.toLowerCase());
    }
  }, [selectedLanguage]);

  const handleSwitchLanguage = (code: string) => {
    const clean = code.toLowerCase();
    setActiveLang(clean);
    onLanguageChange?.(clean);
  };

  // Timer
  useEffect(() => {
    const timer = setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Format Elapsed Time
  const formatTime = (totalSecs: number) => {
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const currentQ = activeQuestions[currentIndex];
  const localizedQ = useMemo(() => getLocalizedMcq(currentQ, activeLang), [currentQ, activeLang]);

  // Handle answering
  const handleSelectOption = (opt: 'A' | 'B' | 'C' | 'D') => {
    if (!currentQ) return;
    const isFirstTime = !selectedAnswers[currentQ.id];
    setSelectedAnswers((prev) => ({ ...prev, [currentQ.id]: opt }));
    if (isFirstTime && onQuestionAnswered) {
      const isCorrect = opt === currentQ.correctOption;
      onQuestionAnswered(currentQ.id, opt, isCorrect);
    }
  };

  // Keyboard Shortcuts (1, 2, 3, 4 or A, B, C, D)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const key = e.key.toUpperCase();
      if (key === 'A' || key === '1') handleSelectOption('A');
      else if (key === 'B' || key === '2') handleSelectOption('B');
      else if (key === 'C' || key === '3') handleSelectOption('C');
      else if (key === 'D' || key === '4') handleSelectOption('D');
      else if (e.key === 'ArrowRight' && currentIndex < activeQuestions.length - 1) {
        setCurrentIndex((i) => i + 1);
      } else if (e.key === 'ArrowLeft' && currentIndex > 0) {
        setCurrentIndex((i) => i - 1);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentQ, currentIndex, activeQuestions.length]);

  // Statistics
  const stats = useMemo(() => {
    let correct = 0;
    let wrong = 0;
    activeQuestions.forEach((q) => {
      const ans = selectedAnswers[q.id];
      if (!ans) return;
      if (ans === q.correctOption) correct++;
      else wrong++;
    });
    const attempted = correct + wrong;
    const accuracy = attempted > 0 ? Math.round((correct / attempted) * 100) : 0;
    return { correct, wrong, attempted, unattempted: activeQuestions.length - attempted, accuracy };
  }, [activeQuestions, selectedAnswers]);

  if (!currentQ || activeQuestions.length === 0) {
    return (
      <div className="p-12 text-center rounded-3xl bg-white border border-indigo-200/80 shadow-sm space-y-4 max-w-xl mx-auto my-12">
        <div className="w-16 h-16 rounded-2xl bg-indigo-50 border border-indigo-200 text-indigo-700 flex items-center justify-center mx-auto text-2xl font-black">
          📚
        </div>
        <h2 className="text-xl font-black text-slate-900">No Questions Found</h2>
        <p className="text-xs text-slate-600">
          This topic or set does not contain any MCQs yet. Select another topic from the syllabus hierarchy.
        </p>
        <button
          type="button"
          onClick={onBackToHome}
          className="px-6 py-2.5 rounded-xl bg-indigo-600 text-white font-bold text-xs shadow-sm hover:bg-indigo-700 transition-colors"
        >
          Return to Syllabus
        </button>
      </div>
    );
  }

  const userSelection = selectedAnswers[currentQ.id];
  const isAnswered = !!userSelection;
  const isCorrect = userSelection === currentQ.correctOption;

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto pb-12">
      {/* 1. TOP SUB-HEADER BAR */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl bg-white/90 border border-indigo-200/80 shadow-xs">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBackToHome}
            className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Exit Arena</span>
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-black uppercase text-purple-700 bg-purple-100 px-2 py-0.5 rounded-md border border-purple-200">
                {setName || (setId !== undefined ? `Set ${setId}` : 'Topic Practice')}
              </span>
              <span className="text-xs text-slate-500 font-medium truncate">
                {subtopic || currentQ.subtopic || 'Comprehensive Evaluation'}
              </span>
            </div>
            <h2 className="text-sm font-black text-slate-900 truncate mt-0.5">
              Question {currentIndex + 1} of {activeQuestions.length}
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {/* Elapsed Timer Pill */}
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-900 text-xs font-mono font-bold">
            <Clock className="w-4 h-4 text-indigo-600" />
            <span>{formatTime(elapsedSeconds)}</span>
          </div>

          {/* Instant Language Switcher (Full Native Names) */}
          {supportedLanguages.length > 1 && (
            <div className="flex items-center p-0.5 rounded-xl bg-slate-100 border border-slate-200 shadow-2xs">
              <Languages className="w-3.5 h-3.5 text-slate-500 ml-1.5 mr-1" />
              {supportedLanguages.map((lang) => {
                const isActive = activeLang.toLowerCase() === lang.code.toLowerCase();
                return (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() => handleSwitchLanguage(lang.code)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-black transition-all cursor-pointer ${
                      isActive
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'text-slate-700 hover:text-slate-900'
                    }`}
                  >
                    {lang.nativeName}
                  </button>
                );
              })}
            </div>
          )}

          {/* Scratchpad Button */}
          <button
            type="button"
            onClick={() => setIsScratchpadOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-900 border border-purple-200 text-xs font-bold transition-colors cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5 text-purple-600" />
            <span>Scratchpad</span>
          </button>
        </div>
      </div>

      {/* 2. DUAL-PANE DESKTOP WORKSPACE (Left 68% Main Question, Right 32% Palette) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* MAIN QUESTION & OPTIONS PANE (8 COLS) */}
        <div className="lg:col-span-8 space-y-6">
          {/* QUESTION BOX */}
          <div className="p-7 rounded-3xl bg-white border border-indigo-200/90 shadow-sm space-y-6">
            {/* Question Header Line */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-purple-600 to-indigo-600 text-white font-black text-xs flex items-center justify-center shadow-xs">
                  Q{currentIndex + 1}
                </span>
                <span className="text-xs font-bold text-slate-500">
                  Multiple Choice Question
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setFlaggedQuestions((prev) => ({ ...prev, [currentQ.id]: !prev[currentQ.id] }))}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 border ${
                    flaggedQuestions[currentQ.id]
                      ? 'bg-amber-100 text-amber-900 border-amber-300'
                      : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
                  }`}
                  title="Flag for revision"
                >
                  <Flag className="w-3.5 h-3.5" />
                  <span>{flaggedQuestions[currentQ.id] ? 'Flagged' : 'Flag'}</span>
                </button>
              </div>
            </div>

            {/* Question Text */}
            <div className="text-lg sm:text-xl font-bold text-slate-900 leading-relaxed font-sans">
              <MathText text={localizedQ.questionText || currentQ.questionText} />
            </div>

            {/* Answer Options Stack */}
            <div className="space-y-3 pt-2">
              {(['A', 'B', 'C', 'D'] as const).map((optKey) => {
                const optText = localizedQ.options[optKey] || currentQ.options[optKey];
                const isSelected = userSelection === optKey;
                const isCorrectOption = currentQ.correctOption === optKey;

                let stateClass = 'bg-slate-50/80 hover:bg-indigo-50/60 border-slate-200 text-slate-800 hover:border-indigo-300';
                let badgeClass = 'bg-white text-slate-700 border-slate-300';

                if (isAnswered) {
                  if (isCorrectOption) {
                    stateClass = 'bg-emerald-50/90 border-emerald-400 text-emerald-950 font-semibold shadow-xs';
                    badgeClass = 'bg-emerald-600 text-white border-emerald-600';
                  } else if (isSelected && !isCorrect) {
                    stateClass = 'bg-rose-50/90 border-rose-400 text-rose-950';
                    badgeClass = 'bg-rose-600 text-white border-rose-600';
                  } else {
                    stateClass = 'bg-slate-50/50 border-slate-200/80 text-slate-500 opacity-60';
                  }
                }

                return (
                  <button
                    key={optKey}
                    type="button"
                    onClick={() => handleSelectOption(optKey)}
                    className={`w-full p-4 rounded-2xl border text-left flex items-start gap-4 transition-all cursor-pointer ${stateClass}`}
                  >
                    <span className={`w-8 h-8 rounded-xl font-black text-xs flex items-center justify-center shrink-0 border ${badgeClass}`}>
                      {optKey}
                    </span>

                    <div className="flex-1 text-sm sm:text-base font-medium leading-relaxed pt-0.5">
                      <MathText text={optText || `Option ${optKey}`} />
                    </div>

                    {isAnswered && isCorrectOption && (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-1" />
                    )}
                    {isAnswered && isSelected && !isCorrect && (
                      <XCircle className="w-5 h-5 text-rose-600 shrink-0 mt-1" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Keyboard Shortcuts Hint */}
            <div className="flex items-center justify-between text-[11px] text-slate-400 font-medium pt-2 border-t border-slate-100">
              <span>💡 Keyboard Shortcuts: Press 1-4 or A-D to answer • Left/Right arrow keys to navigate</span>
              {isAnswered && (
                <button
                  type="button"
                  onClick={() => setSelectedAnswers((prev) => {
                    const copy = { ...prev };
                    delete copy[currentQ.id];
                    return copy;
                  })}
                  className="text-xs font-bold text-indigo-600 hover:text-indigo-800 cursor-pointer"
                >
                  Clear Selection
                </button>
              )}
            </div>
          </div>

          {/* DETAILED EXPLANATION CARD (Revealed when answered) */}
          {isAnswered && (
            <div className="p-6 rounded-3xl bg-gradient-to-br from-[#F5EEFF] via-[#FAF6FF] to-[#EDE9FE] border border-purple-200 shadow-xs space-y-3 animate-in fade-in slide-in-from-top-2 duration-200">
              <div className="flex items-center gap-2 text-purple-900 font-black text-sm">
                <Sparkles className="w-4 h-4 text-purple-600" />
                <span>Explanation & Learning Notes</span>
              </div>
              <div className="text-sm text-slate-800 leading-relaxed font-sans">
                <MathText text={localizedQ.explanation || currentQ.explanation || 'Detailed solution explanation is being compiled for this practice question.'} />
              </div>
            </div>
          )}

          {/* BOTTOM NAVIGATION ACTIONS */}
          <div className="flex items-center justify-between gap-4 p-4 rounded-2xl bg-white border border-indigo-200/80 shadow-xs">
            <button
              type="button"
              onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
              disabled={currentIndex === 0}
              className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-slate-800 font-bold text-xs flex items-center gap-2 transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Previous</span>
            </button>

            <span className="text-xs font-mono font-bold text-slate-500">
              {currentIndex + 1} / {activeQuestions.length}
            </span>

            <button
              type="button"
              onClick={() => setCurrentIndex((i) => Math.min(activeQuestions.length - 1, i + 1))}
              disabled={currentIndex === activeQuestions.length - 1}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 disabled:opacity-40 text-white font-bold text-xs flex items-center gap-2 transition-all shadow-xs cursor-pointer"
            >
              <span>Next Question</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* RIGHT PALETTE & SESSION STATS (4 COLS) */}
        <div className="lg:col-span-4 space-y-5 sticky top-20">
          {/* QUESTION MATRIX PALETTE */}
          <div className="p-5 rounded-3xl bg-white border border-indigo-200/90 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-black text-slate-900 text-xs uppercase tracking-wider">
                Question Palette
              </h3>
              <span className="text-[10px] font-mono font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded-md border border-purple-200">
                {stats.attempted} / {activeQuestions.length} Attempted
              </span>
            </div>

            {/* Matrix Grid */}
            <div className="grid grid-cols-5 gap-2 max-h-64 overflow-y-auto p-1 custom-scrollbar">
              {activeQuestions.map((q, idx) => {
                const isCurrent = idx === currentIndex;
                const ans = selectedAnswers[q.id];
                const isFlagged = flaggedQuestions[q.id];

                let bgClass = 'bg-slate-100 text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 border-slate-200';

                if (isCurrent) {
                  bgClass = 'bg-purple-600 text-white border-purple-600 ring-2 ring-purple-400/40 shadow-xs';
                } else if (ans) {
                  const correct = ans === q.correctOption;
                  bgClass = correct
                    ? 'bg-emerald-100 text-emerald-900 border-emerald-300 font-bold'
                    : 'bg-rose-100 text-rose-900 border-rose-300 font-bold';
                } else if (isFlagged) {
                  bgClass = 'bg-amber-100 text-amber-900 border-amber-300 font-bold';
                }

                return (
                  <button
                    key={q.id || idx}
                    type="button"
                    onClick={() => setCurrentIndex(idx)}
                    className={`h-9 rounded-xl font-bold text-xs flex items-center justify-center transition-all cursor-pointer border ${bgClass}`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            {/* Legend */}
            <div className="grid grid-cols-2 gap-2 pt-3 border-t border-slate-100 text-[10px] font-medium text-slate-600">
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-md bg-emerald-500 shrink-0" />
                <span>Correct</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-md bg-rose-500 shrink-0" />
                <span>Incorrect</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-md bg-amber-400 shrink-0" />
                <span>Flagged</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-md bg-purple-600 shrink-0" />
                <span>Current</span>
              </div>
            </div>
          </div>

          {/* LIVE ACCURACY & SUMMARY */}
          <div className="p-5 rounded-3xl bg-gradient-to-br from-[#EDE9FE] via-[#F5F3FF] to-[#E0F2FE] border border-purple-200 shadow-sm space-y-4">
            <h3 className="font-black text-purple-950 text-xs uppercase tracking-wider">
              Live Session Performance
            </h3>

            <div className="grid grid-cols-2 gap-2 text-center">
              <div className="p-3 rounded-2xl bg-white/90 border border-purple-100">
                <span className="text-[10px] font-black uppercase text-slate-400 block">Accuracy</span>
                <span className="text-xl font-black text-purple-900">{stats.accuracy}%</span>
              </div>
              <div className="p-3 rounded-2xl bg-white/90 border border-purple-100">
                <span className="text-[10px] font-black uppercase text-slate-400 block">Correct</span>
                <span className="text-xl font-black text-emerald-700">{stats.correct}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={onBackToHome}
              className="w-full py-2.5 px-4 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-black text-xs shadow-sm transition-all cursor-pointer"
            >
              Finish & Return to Dashboard
            </button>
          </div>
        </div>
      </div>

      {/* Scratchpad Modal */}
      {isScratchpadOpen && (
        <ScratchpadModal
          isOpen={isScratchpadOpen}
          onClose={() => setIsScratchpadOpen(false)}
        />
      )}
    </div>
  );
}
