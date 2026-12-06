import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Award,
  Clock,
  Grid,
  Check,
  Sparkles,
  Languages,
} from 'lucide-react';
import { AppConfig, CurrentAffairsMcqPack } from '../types';
import { getExamLanguageInfo, getLocalizedMcq, getSupportedLanguagesForApp } from '../lib/examLanguages';
import MathText from './MathText';

interface CurrentAffairsMcqRunnerProps {
  pack: CurrentAffairsMcqPack;
  activeApp?: AppConfig;
  selectedLanguage?: string;
  onLanguageChange?: (lang: string) => void;
  onClose: () => void;
  onComplete?: (packId: string, score: number, total: number) => void;
}

export default function CurrentAffairsMcqRunner({
  pack,
  activeApp,
  selectedLanguage = 'en',
  onLanguageChange,
  onClose,
  onComplete,
}: CurrentAffairsMcqRunnerProps) {
  const questions = pack.questions || [];
  const supportedLanguages = useMemo(() => getSupportedLanguagesForApp(activeApp), [activeApp]);
  const [activeLang, setActiveLang] = useState<string>(() => {
    const codes = getSupportedLanguagesForApp(activeApp).map((l) => l.code);
    return selectedLanguage && codes.includes(selectedLanguage.toLowerCase()) ? selectedLanguage.toLowerCase() : codes[0] || 'en';
  });

  useEffect(() => {
    const codes = supportedLanguages.map((l) => l.code);
    const norm = (selectedLanguage || 'en').toLowerCase();
    if (codes.includes(norm)) setActiveLang(norm);
  }, [selectedLanguage, supportedLanguages]);

  const handleSwitchLanguage = (code: string) => {
    const clean = code.toLowerCase();
    setActiveLang(clean);
    onLanguageChange?.(clean);
  };
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, 'A' | 'B' | 'C' | 'D'>>({});
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [showPalette, setShowPalette] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  useEffect(() => {
    if (isSubmitted) return;
    const timer = setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [isSubmitted]);

  const currentQ = questions[currentIdx];
  const localizedCurrentQ = useMemo(() => getLocalizedMcq(currentQ, activeLang), [currentQ, activeLang]);

  const stats = useMemo(() => {
    let correct = 0;
    let wrong = 0;
    questions.forEach((q) => {
      const ans = selectedAnswers[q.id];
      if (!ans) return;
      if (ans === q.correctOption) correct++;
      else wrong++;
    });
    const attempted = correct + wrong;
    const accuracy = attempted > 0 ? Math.round((correct / attempted) * 100) : 0;
    return { correct, wrong, attempted, unattempted: questions.length - attempted, accuracy };
  }, [questions, selectedAnswers]);

  const handleSelectOption = (optionKey: 'A' | 'B' | 'C' | 'D') => {
    if (!currentQ || selectedAnswers[currentQ.id] || isSubmitted) return;
    setSelectedAnswers((prev) => ({ ...prev, [currentQ.id]: optionKey }));
  };

  const handleFinish = () => {
    setIsSubmitted(true);
    try {
      const storageKey = `ca_mcq_progress_${pack.id}`;
      localStorage.setItem(
        storageKey,
        JSON.stringify({
          correct: stats.correct,
          total: questions.length,
          accuracy: stats.accuracy,
          completedAt: new Date().toISOString(),
        })
      );
    } catch {}
    onComplete?.(pack.id, stats.correct, questions.length);
  };

  const handleRestart = () => {
    setSelectedAnswers({});
    setCurrentIdx(0);
    setElapsedSeconds(0);
    setIsSubmitted(false);
  };

  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  };

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={pack.title}
      className="fixed inset-0 z-[10055] w-screen h-[100dvh] bg-[#FAF6EC] text-[#1A2A22] flex flex-col overflow-hidden font-sans"
    >
      {/* Top Bar */}
      <header className="shrink-0 bg-[#073B31] text-white px-3 sm:px-6 py-2.5 border-b border-emerald-900/60">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onClose}
              className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold flex items-center gap-1 cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back</span>
            </button>
            <div className="min-w-0">
              <h2 className="text-xs sm:text-sm font-bold truncate">{pack.title}</h2>
              <p className="text-[10px] text-emerald-200/80 truncate">
                {pack.month} · {questions.length} MCQs
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {supportedLanguages.length > 1 && (
              <div className="flex items-center p-0.5 rounded-lg bg-white/10 border border-white/20 shrink-0">
                <Languages className="w-3 h-3 ml-1 mr-0.5 text-[#E6C575] hidden sm:block shrink-0" />
                {supportedLanguages.map((lang) => {
                  const isActive = activeLang === lang.code;
                  return (
                    <button
                      key={lang.code}
                      type="button"
                      onClick={() => handleSwitchLanguage(lang.code)}
                      className={`px-1.5 sm:px-2 py-0.5 rounded-md text-[10px] sm:text-xs font-black transition-all cursor-pointer ${
                        isActive
                          ? 'bg-[#E6C575] text-[#073B31] shadow-2xs'
                          : 'text-white/85 hover:text-white hover:bg-white/10'
                      }`}
                    >
                      <span className="sm:hidden">{lang.code === 'en' ? 'EN' : lang.shortLabel}</span>
                      <span className="hidden sm:inline">{lang.code === 'en' ? 'EN' : lang.nativeName}</span>
                    </button>
                  );
                })}
              </div>
            )}
            <span className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-lg bg-white/10 text-xs font-bold tabular-nums">
              <Clock className="w-3.5 h-3.5 text-[#E6C575]" />
              {formatTime(elapsedSeconds)}
            </span>
            {!isSubmitted && (
              <button
                type="button"
                onClick={() => setShowPalette((v) => !v)}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer"
                title="Question Navigator"
              >
                <Grid className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto px-3 sm:px-6 py-4 sm:py-6">
        <div className="max-w-3xl mx-auto space-y-4">
          {questions.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#E6DAC2] p-8 text-center space-y-3">
              <p className="text-sm font-bold text-[#073B31]">No MCQs in this pack yet.</p>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl bg-[#073B31] text-white text-xs font-bold cursor-pointer"
              >
                Return to Practice MCQs
              </button>
            </div>
          ) : isSubmitted ? (
            /* Result Summary View */
            <div className="space-y-4 pb-8">
              <div className="bg-white rounded-2xl border border-[#E6DAC2] p-6 text-center space-y-4 shadow-xs">
                <div className="w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-200 text-[#073B31] flex items-center justify-center mx-auto">
                  <Award className="w-7 h-7" />
                </div>
                <div>
                  <p className="text-xs font-bold text-emerald-700 uppercase tracking-wider">
                    {pack.month} Assessment Complete
                  </p>
                  <h3 className="text-xl sm:text-2xl font-black text-[#073B31] mt-1">
                    You scored {stats.correct} / {questions.length}
                  </h3>
                </div>

                <div className="grid grid-cols-3 gap-2.5 max-w-md mx-auto pt-2">
                  <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3">
                    <div className="text-lg font-black text-emerald-700 tabular-nums">{stats.correct}</div>
                    <div className="text-[11px] font-bold text-emerald-900/70">Correct</div>
                  </div>
                  <div className="rounded-xl bg-rose-50 border border-rose-200 p-3">
                    <div className="text-lg font-black text-rose-700 tabular-nums">{stats.wrong}</div>
                    <div className="text-[11px] font-bold text-rose-900/70">Wrong</div>
                  </div>
                  <div className="rounded-xl bg-amber-50 border border-amber-200 p-3">
                    <div className="text-lg font-black text-amber-800 tabular-nums">{stats.accuracy}%</div>
                    <div className="text-[11px] font-bold text-amber-900/70">Accuracy</div>
                  </div>
                </div>

                <div className="flex items-center justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={handleRestart}
                    className="px-4 py-2 rounded-xl bg-[#FAF6EC] hover:bg-[#EFE7D4] border border-[#DFD2B8] text-[#073B31] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Practice Again
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-5 py-2 rounded-xl bg-[#073B31] hover:bg-[#0A5244] text-white text-xs font-bold cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              </div>

              {/* Detailed Solution Review */}
              <div className="space-y-3">
                <h4 className="text-sm font-black text-[#073B31] px-1">Solution Review</h4>
                {questions.map((q, idx) => {
                  const chosen = selectedAnswers[q.id];
                  const isRight = chosen === q.correctOption;
                  const locQ = getLocalizedMcq(q, activeLang);
                  return (
                    <div key={q.id} className="bg-white rounded-2xl border border-[#E6DAC2] p-4 space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs sm:text-sm font-bold text-[#1A2A22] leading-snug">
                          <span className="text-[#073B31] mr-1.5">Q{idx + 1}.</span>
                          <MathText text={locQ.questionText} />
                        </p>
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-black shrink-0 ${
                            !chosen
                              ? 'bg-slate-100 text-slate-600'
                              : isRight
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {!chosen ? 'Skipped' : isRight ? 'Correct' : 'Wrong'}
                        </span>
                      </div>
                      <div className="text-xs text-emerald-800 font-bold">
                        Correct Answer: ({q.correctOption}) {locQ.options[q.correctOption]}
                      </div>
                      {locQ.explanation && (
                        <p className="text-xs text-slate-600 bg-[#FAF7EE] p-2.5 rounded-xl border border-[#EDE3CE] leading-relaxed">
                          <MathText text={locQ.explanation} />
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            /* Active Question Runner */
            <>
              {showPalette && (
                <div className="bg-white rounded-2xl border border-[#E6DAC2] p-3.5 space-y-2.5 shadow-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-[#073B31]">Question Navigator</span>
                    <span className="text-[11px] font-bold text-slate-500 tabular-nums">
                      {stats.attempted}/{questions.length} Answered
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {questions.map((q, idx) => {
                      const ans = selectedAnswers[q.id];
                      const correct = ans && ans === q.correctOption;
                      const wrong = ans && ans !== q.correctOption;
                      return (
                        <button
                          key={q.id}
                          type="button"
                          onClick={() => {
                            setCurrentIdx(idx);
                            setShowPalette(false);
                          }}
                          className={`w-8 h-8 rounded-lg text-xs font-black tabular-nums cursor-pointer transition-all ${
                            idx === currentIdx
                              ? 'ring-2 ring-[#073B31] bg-[#E6C575] text-[#1A2A22]'
                              : correct
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                              : wrong
                              ? 'bg-rose-100 text-rose-800 border border-rose-300'
                              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                          }`}
                        >
                          {idx + 1}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Progress Strip */}
              <div className="flex items-center justify-between text-xs font-bold text-[#4A5E56] px-1">
                <span className="tabular-nums">
                  Question {currentIdx + 1} of {questions.length}
                </span>
                <span className="tabular-nums">
                  Score: <strong className="text-emerald-700">{stats.correct}</strong> · Wrong:{' '}
                  <strong className="text-rose-600">{stats.wrong}</strong>
                </span>
              </div>

              <div className="h-1.5 w-full rounded-full bg-[#E8DFCC] overflow-hidden">
                <div
                  className="h-full bg-[#074036] transition-all duration-300"
                  style={{ width: `${((currentIdx + 1) / questions.length) * 100}%` }}
                />
              </div>

              {/* Question Card */}
              {currentQ && (
                <div className="bg-white rounded-2xl border border-[#E6DAC2] p-5 sm:p-6 shadow-xs space-y-5">
                  <div className="space-y-2">
                    {currentQ.category && (
                      <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                        {currentQ.category}
                      </span>
                    )}
                    <h3 className="text-sm sm:text-base font-bold text-[#1A2A22] leading-relaxed">
                      <MathText text={localizedCurrentQ.questionText} />
                    </h3>
                    {localizedCurrentQ.isFallback && (
                      <p className="text-[11px] font-semibold text-amber-700">
                        Showing {getExamLanguageInfo(localizedCurrentQ.resolvedLanguage).name} · {getExamLanguageInfo(activeLang).nativeName} translation pending
                      </p>
                    )}
                  </div>

                  {/* Options */}
                  <div className="space-y-2.5">
                    {(['A', 'B', 'C', 'D'] as const).map((optKey) => {
                      const chosen = selectedAnswers[currentQ.id];
                      const isSelected = chosen === optKey;
                      const isCorrectOpt = currentQ.correctOption === optKey;
                      let btnStyle =
                        'bg-[#FAF8F2] hover:bg-[#F3EDE0] border-[#E5DAC4] text-[#1A2A22]';
                      if (chosen) {
                        if (isCorrectOpt) {
                          btnStyle = 'bg-emerald-50 border-emerald-500 text-emerald-950 ring-1 ring-emerald-500/30';
                        } else if (isSelected) {
                          btnStyle = 'bg-rose-50 border-rose-500 text-rose-950 ring-1 ring-rose-500/30';
                        } else {
                          btnStyle = 'bg-white border-slate-200 text-slate-500 opacity-75';
                        }
                      }

                      return (
                        <button
                          key={optKey}
                          type="button"
                          onClick={() => handleSelectOption(optKey)}
                          disabled={!!chosen}
                          className={`w-full text-left px-4 py-3 rounded-xl border transition-all flex items-center justify-between gap-3 ${
                            chosen ? 'cursor-default' : 'cursor-pointer active:scale-[0.99]'
                          } ${btnStyle}`}
                        >
                          <div className="flex items-start gap-3 min-w-0">
                            <span className="w-6 h-6 rounded-full bg-white border border-current/20 flex items-center justify-center text-xs font-black shrink-0 mt-0.5">
                              {optKey}
                            </span>
                            <span className="text-xs sm:text-sm font-semibold leading-snug">
                              <MathText text={localizedCurrentQ.options[optKey]} />
                            </span>
                          </div>
                          {chosen && isCorrectOpt && (
                            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                          )}
                          {chosen && isSelected && !isCorrectOpt && (
                            <XCircle className="w-5 h-5 text-rose-600 shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Instant Explanation */}
                  {selectedAnswers[currentQ.id] && (
                    <div className="rounded-xl bg-[#F5F9F6] border border-emerald-200 p-4 space-y-1.5">
                      <div className="flex items-center gap-1.5 text-xs font-black text-[#073B31]">
                        <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                        <span>Explanation</span>
                      </div>
                      <p className="text-xs sm:text-sm text-[#2A3F38] leading-relaxed">
                        <MathText
                          text={
                            localizedCurrentQ.explanation ||
                            `Option (${currentQ.correctOption}) is the correct answer.`
                          }
                        />
                      </p>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </main>

      {/* Bottom Navigation Footer */}
      {!isSubmitted && questions.length > 0 && (
        <footer className="shrink-0 bg-white border-t border-[#E6DAC2] px-4 py-3">
          <div className="max-w-3xl mx-auto flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
              disabled={currentIdx === 0}
              className="px-4 py-2 rounded-xl bg-[#FAF6EC] hover:bg-[#EFE7D4] disabled:opacity-40 border border-[#DFD2B8] text-[#073B31] text-xs font-bold flex items-center gap-1 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" /> Prev
            </button>

            {currentIdx < questions.length - 1 ? (
              <button
                type="button"
                onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
                className="px-5 py-2 rounded-xl bg-[#073B31] hover:bg-[#0A5244] text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                Next <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleFinish}
                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer"
              >
                <Check className="w-4 h-4" /> Finish & View Score
              </button>
            )}
          </div>
        </footer>
      )}
    </div>,
    document.body
  );
}
