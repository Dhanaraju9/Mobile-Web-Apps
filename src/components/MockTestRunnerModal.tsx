import React, { useState, useEffect, useRef } from 'react';
import { MockTest, Question, MockTestAttempt, AppConfig } from '../types';
import { 
  X, Clock, Award, CheckCircle, AlertCircle, HelpCircle, 
  ChevronLeft, ChevronRight, Check, RotateCcw, Eye, EyeOff, 
  BarChart3, ShieldCheck, Play, ArrowLeft, Bookmark, BookmarkCheck, Zap, Languages
} from 'lucide-react';
import { isBookmarked, toggleBookmarkMCQ, fetchBookmarks } from '../services/bookmarkService';
import { BookmarkItem } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import MathText from './MathText';
import { saveMockAttemptToFirestore as saveMockTestAttemptToFirestore } from '../services/mockTestService';
import { recordLeaderboardActivity } from '../services/leaderboardService';
import { useMcqFontSize } from '../lib/mcqFontStore';
import { McqFontControls } from './McqFontControls';
import { useMcqAppearance } from '../lib/mcqAppearanceStore';
import { getExamLanguageInfo, getLocalizedMcq, getSupportedLanguagesForApp } from '../lib/examLanguages';

interface MockTestRunnerModalProps {
  isOpen?: boolean;
  onClose: () => void;
  mockTest?: MockTest;
  test?: MockTest;
  activeApp?: AppConfig;
  userEmail?: string;
  userName?: string;
  userId?: string;
  existingAttempt?: MockTestAttempt | null;
  onAttemptCompleted?: (attempt: MockTestAttempt) => void;
  onFinish?: (attempt: MockTestAttempt) => void;
  selectedLanguage?: string;
  onLanguageChange?: (lang: string) => void;
}

export default function MockTestRunnerModal({
  isOpen = true,
  onClose,
  mockTest: propMockTest,
  test: propTest,
  activeApp,
  userEmail,
  userName,
  userId = 'user-guest',
  existingAttempt,
  onAttemptCompleted,
  onFinish,
  selectedLanguage = 'en',
  onLanguageChange,
}: MockTestRunnerModalProps) {
  const { scaledTextStyle } = useMcqFontSize();
  const mockTest = propMockTest || propTest!;
  const handleFinish = onFinish || onAttemptCompleted;
  const supportedLanguages = React.useMemo(() => getSupportedLanguagesForApp(activeApp), [activeApp]);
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
  const [currentIdx, setCurrentIdx] = useState<number>(0);
  const [answers, setAnswers] = useState<Record<string, 'A' | 'B' | 'C' | 'D'>>({});
  const [markedForReview, setMarkedForReview] = useState<Record<string, boolean>>({});
  const [visited, setVisited] = useState<Record<string, boolean>>({});

  // Bookmarks state
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>([]);

  useEffect(() => {
    fetchBookmarks(userId, activeApp?.id).then((bList) => {
      if (bList) setBookmarks(bList);
    });
  }, [userId, activeApp?.id]);

  const handleToggleBookmarkCurrent = async () => {
    if (!currentQ) return;
    const { updatedBookmarks } = await toggleBookmarkMCQ({
      userId,
      appId: activeApp?.id || mockTest?.appId || 'default',
      question: currentQ,
      currentBookmarks: bookmarks,
      appConfig: activeApp
    });
    setBookmarks(updatedBookmarks);
  };

  // Timer state
  const durationSecs = (mockTest?.durationMinutes || 30) * 60;
  const [timeLeftSecs, setTimeLeftSecs] = useState<number>(durationSecs);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [timeSpentSeconds, setTimeSpentSeconds] = useState<number>(0);

  // Status: 'running' | 'submitting' | 'result'
  const [testState, setTestState] = useState<'running' | 'confirm_submit' | 'result'>('running');
  const [completedAttempt, setCompletedAttempt] = useState<MockTestAttempt | null>(null);

  const questions: Question[] = mockTest?.questions || [];
  const currentQ = questions[currentIdx];
  const localizedCurrentQ = React.useMemo(() => getLocalizedMcq(currentQ, activeLang), [currentQ, activeLang]);

  // Derive custom examination sections when questions carry section tags
  const sectionGroups = React.useMemo(() => {
    const groups: Array<{ id: string; name: string; startIndex: number; count: number }> = [];
    questions.forEach((q, idx) => {
      if (!q.sectionName) return;
      const secId = q.sectionId || q.sectionName;
      const existing = groups.find((g) => g.id === secId);
      if (existing) {
        existing.count += 1;
      } else {
        groups.push({ id: secId, name: q.sectionName, startIndex: idx, count: 1 });
      }
    });
    return groups;
  }, [questions]);

  // Initialize from existing attempt if resuming or reviewing
  useEffect(() => {
    if (existingAttempt) {
      setAnswers(existingAttempt.answers || {});
      if (existingAttempt.status === 'completed' || existingAttempt.status === 'submitted') {
        setCompletedAttempt(existingAttempt);
        setTestState('result');
      }
    } else {
      setAnswers({});
      setMarkedForReview({});
      setVisited({ [questions[0]?.id || '0']: true });
      setTimeLeftSecs((mockTest?.durationMinutes || 30) * 60);
      setTestState('running');
    }
  }, [existingAttempt, mockTest]);

  // Mark current question as visited
  useEffect(() => {
    if (currentQ?.id) {
      setVisited(prev => ({ ...prev, [currentQ.id]: true }));
    }
  }, [currentIdx, currentQ]);

  const calculateEvaluation = () => {
    let attempted = 0;
    let correct = 0;
    let incorrect = 0;

    questions.forEach(q => {
      const userOpt = answers[q.id];
      if (userOpt) {
        attempted++;
        if (userOpt === q.correctOption) {
          correct++;
        } else {
          incorrect++;
        }
      }
    });

    const unattempted = questions.length - attempted;
    const posMarks = mockTest?.positiveMarks || 1;
    const negMarks = mockTest?.negativeMarks || 0.25;

    const posAwarded = correct * posMarks;
    const negDeducted = incorrect * negMarks;
    const rawScore = Math.max(0, posAwarded - negDeducted);
    const maxMarks = mockTest?.totalMarks || (questions.length * posMarks);
    const percentage = maxMarks > 0 ? (rawScore / maxMarks) * 100 : 0;
    const accuracy = attempted > 0 ? (correct / attempted) * 100 : 0;

    return {
      attempted,
      correct,
      incorrect,
      unattempted,
      posAwarded,
      negDeducted,
      score: Math.round(rawScore * 100) / 100,
      maxMarks,
      percentage: Math.round(percentage * 10) / 10,
      accuracy: Math.round(accuracy * 10) / 10,
      passed: percentage >= 40
    };
  };

  const finalizeSubmission = async () => {
    const evalResult = calculateEvaluation();
    const attemptId = existingAttempt?.id || `mta-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;

    const attemptData: MockTestAttempt = {
      id: attemptId,
      mockTestId: mockTest?.id || 'mt-custom',
      mockTestTitle: mockTest?.title || 'Mock Test',
      appId: activeApp?.id || 'default',
      userId,
      userEmail,
      userName,
      status: 'completed',
      answers,
      timeSpentSeconds,
      totalQuestions: questions.length,
      attemptedCount: evalResult.attempted,
      correctCount: evalResult.correct,
      incorrectCount: evalResult.incorrect,
      unattemptedCount: evalResult.unattempted,
      score: evalResult.score,
      maxMarks: evalResult.maxMarks,
      percentage: evalResult.percentage,
      accuracyPercentage: evalResult.accuracy,
      positiveMarksAwarded: evalResult.posAwarded,
      negativeMarksDeducted: evalResult.negDeducted,
      startedAt: new Date(Date.now() - timeSpentSeconds * 1000).toISOString(),
      completedAt: new Date().toISOString(),
      passed: evalResult.passed
    };

    setCompletedAttempt(attemptData);
    setTestState('result');

    saveMockTestAttemptToFirestore(attemptData).catch(() => {});
    if (attemptData.attemptedCount > 0) {
      recordLeaderboardActivity({
        sessionId: `mock_${attemptData.id}`,
        source: 'mock',
        appId: attemptData.appId || 'all',
        attemptedCount: attemptData.attemptedCount,
        correctCount: attemptData.correctCount,
        incorrectCount: attemptData.incorrectCount,
        totalQuestions: attemptData.totalQuestions,
        timeSpentSeconds: attemptData.timeSpentSeconds,
        scorePct: attemptData.percentage,
        answers: attemptData.answers,
        completedAt: attemptData.completedAt,
      }).catch(() => {});
    }
    if (handleFinish) {
      handleFinish(attemptData);
    }
  };

  const handleAutoSubmit = async () => {
    await finalizeSubmission();
  };

  // Countdown timer effect
  useEffect(() => {
    if (testState !== 'running' || isPaused || timeLeftSecs <= 0) return;

    const timer = setInterval(() => {
      setTimeLeftSecs(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          handleAutoSubmit();
          return 0;
        }
        return prev - 1;
      });
      setTimeSpentSeconds(prev => prev + 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [testState, isPaused]);

  const formatTimer = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleSelectOption = (opt: 'A' | 'B' | 'C' | 'D') => {
    if (testState !== 'running' || !currentQ) return;
    setAnswers(prev => ({
      ...prev,
      [currentQ.id]: opt
    }));
  };

  const handleClearOption = () => {
    if (!currentQ) return;
    setAnswers(prev => {
      const copy = { ...prev };
      delete copy[currentQ.id];
      return copy;
    });
  };

  const handleToggleReview = () => {
    if (!currentQ) return;
    setMarkedForReview(prev => ({
      ...prev,
      [currentQ.id]: !prev[currentQ.id]
    }));
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-gradient-to-b from-[#FFF8E7] via-white to-[#DCEBFF]/40 flex flex-col overflow-hidden text-[#1E1B4B] font-sans">
      
      {/* TEST RUNNER HEADER */}
      <div className="px-2.5 sm:px-4 py-2 sm:py-2.5 bg-gradient-to-r from-[#FFF1CC] via-[#FFF8E7] to-[#DCEBFF] border-b border-amber-300 flex items-center justify-between gap-2 shrink-0 shadow-xs">
        <div className="flex items-center gap-2 min-w-0">
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-white hover:bg-[#FFF1CC] text-[#1E1B4B] border border-amber-300 transition-colors cursor-pointer shadow-2xs shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <h2 className="text-xs sm:text-sm font-black text-[#1E1B4B] truncate max-w-[140px] sm:max-w-md">
              {mockTest?.title}
            </h2>
            <span className="text-[10px] font-extrabold text-indigo-800 block truncate">
              {questions.length} Qs
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {supportedLanguages.length > 1 && (
            <div className="flex items-center p-0.5 rounded-lg bg-white border border-amber-300 shadow-2xs shrink-0">
              <Languages className="w-3 h-3 ml-1 mr-0.5 text-indigo-600 hidden sm:block shrink-0" />
              {supportedLanguages.map((lang) => {
                const isActive = activeLang === lang.code;
                return (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() => handleSwitchLanguage(lang.code)}
                    className={`px-1.5 sm:px-2 py-0.5 rounded-md text-[10px] sm:text-xs font-black transition-all cursor-pointer ${
                      isActive
                        ? 'bg-indigo-600 text-white shadow-2xs'
                        : 'text-[#1E1B4B] hover:bg-[#FFF8E7]'
                    }`}
                  >
                    <span className="sm:hidden">{lang.code === 'en' ? 'EN' : lang.shortLabel}</span>
                    <span className="hidden sm:inline">{lang.code === 'en' ? 'EN' : lang.nativeName}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Live Timer Badge */}
          {testState === 'running' && (
            <div className={`px-2.5 py-1 rounded-xl font-black text-[11px] sm:text-xs flex items-center gap-1 border shadow-xs shrink-0 ${
              timeLeftSecs < 300 
                ? 'bg-[#FFE0EA] text-rose-800 border-pink-400 animate-pulse' 
                : 'bg-white text-[#1E1B4B] border-amber-300'
            }`}>
              <Clock className="w-3.5 h-3.5 stroke-[2.5] text-amber-600" />
              <span className="tabular-nums">{formatTimer(timeLeftSecs)}</span>
            </div>
          )}

          {testState === 'running' && (
            <button
              onClick={() => setTestState('confirm_submit')}
              className="px-2.5 sm:px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-emerald-600 to-teal-600 hover:brightness-105 text-white font-black text-[11px] sm:text-xs shadow-sm transition-all cursor-pointer shrink-0"
            >
              Submit
            </button>
          )}
        </div>
      </div>

      {/* CUSTOM EXAMINATION SECTION SWITCHER BAR */}
      {testState === 'running' && sectionGroups.length > 0 && (
        <div className="px-4 py-2 bg-white border-b border-slate-200 flex items-center gap-2 overflow-x-auto no-scrollbar shrink-0">
          {sectionGroups.map((sec) => {
            const isActive =
              currentIdx >= sec.startIndex && currentIdx < sec.startIndex + sec.count;
            const answeredInSec = questions
              .slice(sec.startIndex, sec.startIndex + sec.count)
              .filter((q) => Boolean(answers[q.id])).length;
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => setCurrentIdx(sec.startIndex)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                  isActive
                    ? 'bg-indigo-600 text-white border-indigo-700'
                    : 'bg-slate-50 text-slate-800 border-slate-200 hover:bg-indigo-50'
                }`}
              >
                <span>{sec.name}</span>
                <span className="tabular-nums opacity-85">
                  ({answeredInSec}/{sec.count})
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* TEST RUNNER MAIN CONTENT */}
      {testState === 'running' && currentQ && (
        <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
          
          {/* Question Display Area */}
          <div className="flex-1 overflow-y-auto p-2.5 sm:p-6 space-y-3 sm:space-y-4 max-w-4xl mx-auto w-full">
            
            {/* Question Header Status */}
            <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px] sm:text-xs font-bold text-slate-700 border-b border-amber-200 pb-2">
              <div className="flex items-center gap-1.5">
                <span className="px-2 py-0.5 rounded-md bg-[#FFF1CC] text-[#1E1B4B] border border-amber-300 font-extrabold">
                  Q {currentIdx + 1} / {questions.length}
                </span>
                <McqFontControls variant="light" showLabel={false} />
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleToggleBookmarkCurrent}
                  title={isBookmarked(bookmarks, 'mcq', currentQ.id) ? 'Remove Bookmark' : 'Save to Vault'}
                  className={`px-2 py-0.5 rounded-md font-bold transition-all cursor-pointer flex items-center gap-1 text-[11px] border ${
                    isBookmarked(bookmarks, 'mcq', currentQ.id)
                      ? 'bg-[#FFF1CC] text-[#1E1B4B] border-amber-400 shadow-2xs'
                      : 'bg-white text-[#1E1B4B] border-amber-300 hover:bg-[#FFF8E7]'
                  }`}
                >
                  {isBookmarked(bookmarks, 'mcq', currentQ.id) ? (
                    <BookmarkCheck className="w-3 h-3 fill-amber-500 text-amber-600" />
                  ) : (
                    <Bookmark className="w-3 h-3 text-indigo-600" />
                  )}
                  <span>{isBookmarked(bookmarks, 'mcq', currentQ.id) ? 'Saved' : 'Save'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleToggleReview}
                  className={`px-2 py-0.5 rounded-md font-black transition-all cursor-pointer flex items-center gap-1 text-[11px] border ${
                    markedForReview[currentQ.id] 
                      ? 'bg-[#EDE7FF] text-violet-900 border-violet-400 shadow-2xs' 
                      : 'bg-white text-[#1E1B4B] border-amber-300 hover:bg-[#FFF8E7]'
                  }`}
                >
                  <span>{markedForReview[currentQ.id] ? 'Reviewed ★' : 'Review'}</span>
                </button>
              </div>
            </div>

            {/* Question Text */}
            <div className="p-3 sm:p-5 rounded-xl sm:rounded-2xl bg-gradient-to-br from-[#FFF8E7] via-white to-[#DCEBFF]/40 border border-amber-300 shadow-sm space-y-2">
              <div className="text-sm sm:text-base lg:text-lg font-bold leading-relaxed text-[#1E1B4B] break-words" style={scaledTextStyle}>
                <MathText text={localizedCurrentQ.questionText} />
              </div>
              {localizedCurrentQ.isFallback && (
                <p className="text-[11px] font-semibold text-amber-700">
                  Showing {getExamLanguageInfo(localizedCurrentQ.resolvedLanguage).name} · {getExamLanguageInfo(activeLang).nativeName} translation pending
                </p>
              )}
            </div>

            {/* Options List */}
            <div className="space-y-2">
              {(['A', 'B', 'C', 'D'] as const).map(optKey => {
                const optText = localizedCurrentQ.options[optKey] || currentQ.options[optKey];
                if (!optText) return null;
                const isSelected = answers[currentQ.id] === optKey;

                return (
                  <button
                    key={optKey}
                    type="button"
                    onClick={() => handleSelectOption(optKey)}
                    className={`w-full p-2.5 sm:p-3.5 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2.5 sm:gap-3 ${
                      isSelected 
                        ? 'bg-gradient-to-r from-[#DCEBFF] to-[#EDE7FF] border-indigo-500 text-[#1E1B4B] shadow-sm ring-1 ring-indigo-400/40' 
                        : 'bg-white hover:bg-[#FFF8E7] border-amber-200 text-[#1E1B4B] shadow-2xs'
                    }`}
                  >
                    <div className={`w-6 h-6 sm:w-7 sm:h-7 rounded-lg flex items-center justify-center font-black text-[11px] sm:text-xs shrink-0 ${
                      isSelected ? 'bg-indigo-600 text-white' : 'bg-[#FFF1CC] text-[#1E1B4B] border border-amber-300'
                    }`}>
                      {optKey}
                    </div>
                    <div className="font-semibold text-xs sm:text-sm leading-snug flex-1 break-words" style={scaledTextStyle}>
                      <MathText text={optText} />
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Question Footer Actions */}
            <div className="pt-2.5 flex items-center justify-between border-t border-amber-200">
              <button
                type="button"
                onClick={handleClearOption}
                className="text-[11px] sm:text-xs font-bold text-slate-600 hover:text-[#1E1B4B] underline cursor-pointer"
              >
                Clear
              </button>

              <div className="flex items-center gap-1.5 sm:gap-2">
                <button
                  type="button"
                  disabled={currentIdx === 0}
                  onClick={() => setCurrentIdx(prev => Math.max(0, prev - 1))}
                  className="px-3 py-1.5 sm:px-4 sm:py-2 rounded-lg bg-white hover:bg-[#FFF1CC] border border-amber-300 font-extrabold text-xs text-[#1E1B4B] disabled:opacity-40 cursor-pointer flex items-center gap-1 shadow-2xs"
                >
                  <ChevronLeft className="w-3.5 h-3.5" /> Prev
                </button>
                <button
                  type="button"
                  disabled={currentIdx === questions.length - 1}
                  onClick={() => setCurrentIdx(prev => Math.min(questions.length - 1, prev + 1))}
                  className="px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-lg bg-gradient-to-r from-indigo-600 to-blue-600 hover:brightness-105 font-black text-xs text-white shadow-sm cursor-pointer flex items-center gap-1 active:scale-95"
                >
                  <span>Next</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

          </div>

          {/* Question Palette Sidebar */}
          <div className="w-full md:w-64 bg-[#FFF8E7] border-t md:border-t-0 md:border-l border-amber-300 p-2.5 sm:p-4 shrink-0 flex flex-col justify-between">
            <div className="space-y-2.5">
              <h3 className="text-[11px] font-black uppercase tracking-wider text-[#1E1B4B]">
                Question Palette ({questions.length})
              </h3>

              <div className="grid grid-cols-6 sm:grid-cols-8 md:grid-cols-5 gap-1.5 max-h-40 md:max-h-96 overflow-y-auto p-0.5">
                {questions.map((q, idx) => {
                  const isAns = !!answers[q.id];
                  const isRev = !!markedForReview[q.id];
                  const isVis = !!visited[q.id];
                  const isCurr = idx === currentIdx;

                  let bg = 'bg-white text-slate-600 border-amber-200';
                  if (isAns) bg = 'bg-[#D9FBE8] text-emerald-900 border-emerald-400 font-black';
                  else if (isRev) bg = 'bg-[#FFF1CC] text-amber-900 border-amber-400 font-black';
                  else if (isVis) bg = 'bg-[#FFE0EA] text-rose-900 border-pink-300 font-bold';

                  if (isCurr) bg += ' ring-2 ring-indigo-600 shadow-sm';

                  return (
                    <button
                      key={q.id}
                      onClick={() => setCurrentIdx(idx)}
                      className={`h-8 rounded-lg border text-xs flex items-center justify-center transition-all cursor-pointer ${bg}`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Legend */}
            <div className="pt-2.5 border-t border-amber-200 text-[10px] font-bold text-[#1E1B4B] flex flex-wrap md:flex-col gap-x-3 gap-y-1">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" /> Answered
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-amber-400" /> Review
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#FFE0EA] border border-pink-400" /> Unanswered
              </div>
            </div>
          </div>

        </div>
      )}

      {/* CONFIRM SUBMISSION DIALOG */}
      {testState === 'confirm_submit' && (
        <div className="flex-1 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-gradient-to-b from-[#FFF8E7] via-white to-[#DCEBFF]/50 border-2 border-amber-300 rounded-3xl p-6 sm:p-8 space-y-6 text-center shadow-xl">
            <div className="w-16 h-16 rounded-full bg-[#FFF1CC] text-amber-700 border border-amber-400 flex items-center justify-center mx-auto text-2xl font-black shadow-xs">
              🏁
            </div>
            <div className="space-y-2">
              <h3 className="text-xl font-black text-[#1E1B4B]">Submit Your Mock Test?</h3>
              <p className="text-xs text-slate-600 font-semibold leading-relaxed">
                Are you sure you want to finish and view your final score breakdown?
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs font-bold bg-white p-4 rounded-2xl border border-amber-300 shadow-2xs">
              <div>
                <span className="text-slate-600 block text-[10px]">Attempted</span>
                <span className="text-emerald-700 text-base font-black">{Object.keys(answers).length}</span>
              </div>
              <div>
                <span className="text-slate-600 block text-[10px]">Unattempted</span>
                <span className="text-rose-600 text-base font-black">{questions.length - Object.keys(answers).length}</span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setTestState('running')}
                className="flex-1 py-3 rounded-xl bg-white hover:bg-[#FFF1CC] border border-amber-300 text-[#1E1B4B] text-xs font-extrabold cursor-pointer"
              >
                Return to Test
              </button>
              <button
                type="button"
                onClick={finalizeSubmission}
                className="flex-1 py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:brightness-105 text-white text-xs font-black shadow-md cursor-pointer"
              >
                Yes, Submit Now
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DETAILED EVALUATION RESULTS VIEW */}
      {testState === 'result' && completedAttempt && (
        <div className="flex-1 overflow-y-auto p-2.5 sm:p-6 space-y-4 sm:space-y-6 max-w-4xl mx-auto w-full">
          
          {/* Result Score Banner */}
          <div className="p-3 sm:p-5 rounded-xl sm:rounded-2xl bg-gradient-to-r from-[#FFF1CC] via-[#FFF8E7] to-[#DCEBFF] border border-amber-300 shadow-md text-center space-y-2.5">
            <span className={`px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider inline-block ${
              completedAttempt.passed ? 'bg-[#D9FBE8] text-emerald-900 border border-emerald-400' : 'bg-[#FFE0EA] text-rose-900 border border-pink-400'
            }`}>
              {completedAttempt.passed ? '🎉 Test Passed!' : '🎯 Keep Practicing'}
            </span>

            <h1 className="text-2xl sm:text-4xl font-black text-[#1E1B4B]">
              {completedAttempt.score} <span className="text-sm sm:text-base text-slate-600">/ {completedAttempt.maxMarks} Marks</span>
            </h1>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-xs">
              <div className="p-2 sm:p-3 rounded-xl bg-white/95 border border-amber-300 shadow-2xs">
                <span className="text-slate-600 block text-[10px] uppercase font-bold">Accuracy</span>
                <span className="text-amber-700 font-black text-sm sm:text-base">{completedAttempt.accuracyPercentage}%</span>
              </div>

              <div className="p-2 sm:p-3 rounded-xl bg-white/95 border border-sky-300 shadow-2xs">
                <span className="text-slate-600 block text-[10px] uppercase font-bold">Percentage</span>
                <span className="text-indigo-700 font-black text-sm sm:text-base">{completedAttempt.percentage}%</span>
              </div>

              <div className="p-2 sm:p-3 rounded-xl bg-white/95 border border-emerald-300 shadow-2xs">
                <span className="text-slate-600 block text-[10px] uppercase font-bold">Correct / Wrong</span>
                <span className="text-emerald-700 font-black text-sm sm:text-base">{completedAttempt.correctCount} ✓ / {completedAttempt.incorrectCount} ✗</span>
              </div>

              <div className="p-2 sm:p-3 rounded-xl bg-white/95 border border-violet-300 shadow-2xs">
                <span className="text-slate-600 block text-[10px] uppercase font-bold">Time Taken</span>
                <span className="text-[#1E1B4B] font-black text-sm sm:text-base">{Math.floor(completedAttempt.timeSpentSeconds / 60)}m {completedAttempt.timeSpentSeconds % 60}s</span>
              </div>
            </div>
          </div>

          {/* Section-Wise Breakdown (when custom sections were used) */}
          {sectionGroups.length > 0 && (
            <div className="p-3 sm:p-4 rounded-xl bg-white border border-slate-200 space-y-2">
              <h3 className="text-xs sm:text-sm font-extrabold text-slate-900">Section-Wise Summary</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {sectionGroups.map((sec) => {
                  const secQs = questions.slice(sec.startIndex, sec.startIndex + sec.count);
                  let secCorrect = 0;
                  let secWrong = 0;
                  secQs.forEach((q) => {
                    const ans = completedAttempt.answers[q.id];
                    if (!ans) return;
                    if (ans === q.correctOption) secCorrect++;
                    else secWrong++;
                  });
                  const secSkipped = secQs.length - secCorrect - secWrong;
                  return (
                    <div
                      key={sec.id}
                      className="p-2.5 rounded-lg bg-[#F8FAFC] border border-slate-200 space-y-0.5"
                    >
                      <div className="text-xs font-extrabold text-slate-900 truncate">
                        {sec.name}
                      </div>
                      <div className="text-[11px] font-bold text-slate-600 tabular-nums">
                        <span className="text-emerald-700">{secCorrect} Correct</span> ·{' '}
                        <span className="text-rose-700">{secWrong} Wrong</span> ·{' '}
                        <span>{secSkipped} Skipped</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Detailed Question Review */}
          <div className="space-y-3">
            <h3 className="text-sm sm:text-base font-black text-[#1E1B4B] flex items-center gap-1.5">
              <Zap className="w-4 h-4 text-amber-600" />
              Solution Review
            </h3>

            <div className="space-y-2.5 sm:space-y-3.5">
              {questions.map((q, idx) => {
                const userAns = completedAttempt.answers[q.id];
                const isCorrect = userAns === q.correctOption;
                const isSkipped = !userAns;
                const locQ = getLocalizedMcq(q, activeLang);

                return (
                  <div 
                    key={q.id}
                    className="p-3 sm:p-4 rounded-xl sm:rounded-2xl bg-white border border-amber-200 shadow-xs space-y-2.5"
                  >
                    <div className="flex items-center justify-between text-[11px] font-bold">
                      <span className="text-indigo-900 font-black">Q{idx + 1}</span>
                      <span className={`px-2 py-0.5 rounded-md font-black ${
                        isCorrect 
                          ? 'bg-[#D9FBE8] text-emerald-900 border border-emerald-400' 
                          : isSkipped 
                          ? 'bg-[#FFF8E7] text-slate-700 border border-amber-300' 
                          : 'bg-[#FFE0EA] text-rose-900 border border-pink-400'
                      }`}>
                        {isCorrect ? 'Correct ✓' : isSkipped ? 'Skipped' : 'Incorrect ✗'}
                      </span>
                    </div>

                    <div className="text-xs sm:text-sm font-bold text-[#1E1B4B] leading-relaxed">
                      <MathText text={locQ.questionText} />
                    </div>

                    {/* Options list in review */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px] sm:text-xs">
                      {(['A', 'B', 'C', 'D'] as const).map(optKey => {
                        const optText = locQ.options[optKey] || q.options[optKey];
                        if (!optText) return null;
                        const isUserChoice = userAns === optKey;
                        const isRightKey = q.correctOption === optKey;

                        let borderBg = 'bg-[#FFF8E7]/60 border-amber-200 text-[#1E1B4B]';
                        if (isRightKey) borderBg = 'bg-[#D9FBE8] border-emerald-500 text-emerald-950 font-bold';
                        else if (isUserChoice && !isRightKey) borderBg = 'bg-[#FFE0EA] border-rose-500 text-rose-950 font-bold';

                        return (
                          <div key={optKey} className={`p-2 sm:p-2.5 rounded-lg border flex items-center gap-1.5 ${borderBg}`}>
                            <span className="font-black opacity-80">{optKey}.</span>
                            <span className="flex-1"><MathText text={optText} /></span>
                            {isRightKey && <span className="text-emerald-700 font-black text-[10px]">Key</span>}
                            {isUserChoice && !isRightKey && <span className="text-rose-700 font-black text-[10px]">Yours</span>}
                          </div>
                        );
                      })}
                    </div>

                    {/* Explanation */}
                    {locQ.explanation && (
                      <div className="p-2.5 sm:p-3 rounded-xl bg-[#DCEBFF]/60 border border-sky-300 text-[11px] sm:text-xs text-[#1E1B4B] leading-relaxed space-y-0.5">
                        <span className="font-black uppercase tracking-wider text-[10px] text-indigo-800 block">Explanation:</span>
                        <MathText text={locQ.explanation} />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Close button */}
          <div className="text-center pt-4">
            <button
              onClick={onClose}
              className="px-8 py-3.5 rounded-2xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:brightness-105 text-white font-black text-sm shadow-xl transition-all cursor-pointer"
            >
              Close Test Review
            </button>
          </div>

        </div>
      )}

    </div>
  );
}

