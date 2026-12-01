/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { BookmarkItem, BookmarkRevisionStatus } from '../types';
import {
  getFlashcardSession,
  saveFlashcardSession,
  clearFlashcardSession,
  logRevisionActivity,
} from '../services/bookmarkService';
import MathText from './MathText';
import {
  X,
  Eye,
  EyeOff,
  ChevronLeft,
  ChevronRight,
  Shuffle,
  RotateCcw,
  CheckCircle2,
  Lightbulb,
  Flame,
  Sparkles,
  StickyNote,
  Keyboard,
  Award,
  ThumbsUp,
  AlertCircle,
  BookOpen,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface BookmarkFlashcardModeProps {
  isOpen: boolean;
  onClose: () => void;
  bookmarks: BookmarkItem[];
  title?: string;
  filterKey?: string;
  userId?: string;
  onRateBookmark: (bookmarkId: string, status: BookmarkRevisionStatus) => Promise<void>;
  onSaveNote: (bookmarkId: string, note: string) => Promise<void>;
}

function shuffleIds(ids: string[]): string[] {
  const copy = [...ids];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const BookmarkFlashcardMode: React.FC<BookmarkFlashcardModeProps> = ({
  isOpen,
  onClose,
  bookmarks,
  title = 'Flashcard Revision Mode',
  filterKey = 'default',
  userId,
  onRateBookmark,
  onSaveNote,
}) => {
  const mcqBookmarks = useMemo(
    () => bookmarks.filter((b) => b.itemType === 'mcq' && b.question),
    [bookmarks]
  );

  const mcqMap = useMemo(() => {
    const map = new Map<string, BookmarkItem>();
    mcqBookmarks.forEach((b) => map.set(b.id, b));
    return map;
  }, [mcqBookmarks]);

  const [orderedIds, setOrderedIds] = useState<string[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isShuffled, setIsShuffled] = useState(false);
  const [hideOptionsInitially, setHideOptionsInitially] = useState(true);
  const [isAnswerRevealed, setIsAnswerRevealed] = useState(false);
  const [isExplanationOpen, setIsExplanationOpen] = useState(false);
  const [revisedIds, setRevisedIds] = useState<string[]>([]);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [showNoteDrawer, setShowNoteDrawer] = useState(false);
  const [noteDraft, setNoteDraft] = useState('');
  const [noteSaveState, setNoteSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [restoredNotice, setRestoredNotice] = useState(false);

  const noteTimerRef = useRef<number | null>(null);
  const initializedRef = useRef<string | null>(null);

  // Initialize or restore persisted flashcard session when opened
  useEffect(() => {
    if (!isOpen) {
      initializedRef.current = null;
      return;
    }
    const baseIds = mcqBookmarks.map((b) => b.id);
    if (baseIds.length === 0) {
      setOrderedIds([]);
      setCurrentIndex(0);
      return;
    }

    const sessionSignature = `${filterKey}_${baseIds.length}`;
    if (initializedRef.current === sessionSignature) return;
    initializedRef.current = sessionSignature;

    const saved = getFlashcardSession(filterKey, userId);
    if (saved && saved.shuffledIds.length > 0) {
      const validSavedIds = saved.shuffledIds.filter((id) => mcqMap.has(id));
      const missingIds = baseIds.filter((id) => !validSavedIds.includes(id));
      const mergedIds = [...validSavedIds, ...missingIds];
      const safeIdx = Math.min(saved.index, Math.max(0, mergedIds.length - 1));
      setOrderedIds(mergedIds);
      setCurrentIndex(safeIdx);
      setRevisedIds(saved.revisedIds.filter((id) => mcqMap.has(id)));
      setHideOptionsInitially(saved.hideOptions);
      setIsShuffled(saved.isShuffled);
      setRestoredNotice(safeIdx > 0 || saved.revisedIds.length > 0);
    } else {
      setOrderedIds(baseIds);
      setCurrentIndex(0);
      setRevisedIds([]);
      setIsShuffled(false);
      setRestoredNotice(false);
    }

    setIsAnswerRevealed(false);
    setIsExplanationOpen(false);
    setShowNoteDrawer(false);
  }, [isOpen, filterKey, mcqBookmarks, mcqMap, userId]);

  const currentBookmark = useMemo(() => {
    const id = orderedIds[currentIndex];
    return id ? mcqMap.get(id) || null : null;
  }, [orderedIds, currentIndex, mcqMap]);

  // Sync note draft whenever current card changes
  useEffect(() => {
    setNoteDraft(currentBookmark?.notes || '');
    setNoteSaveState('idle');
  }, [currentBookmark?.id]);

  // Persist session progress safely whenever index, shuffle, or revisedIds change
  useEffect(() => {
    if (!isOpen || orderedIds.length === 0) return;
    saveFlashcardSession(
      {
        index: currentIndex,
        shuffledIds: orderedIds,
        revisedIds,
        hideOptions: hideOptionsInitially,
        isShuffled,
        filterKey,
        updatedAt: new Date().toISOString(),
      },
      userId
    );
  }, [isOpen, currentIndex, orderedIds, revisedIds, hideOptionsInitially, isShuffled, filterKey, userId]);

  const markCurrentRevised = useCallback(
    (id: string) => {
      setRevisedIds((prev) => {
        if (prev.includes(id)) return prev;
        logRevisionActivity({ revisedDelta: 1 }, userId);
        return [...prev, id];
      });
    },
    [userId]
  );

  const handleRevealToggle = useCallback(() => {
    if (!currentBookmark) return;
    setIsAnswerRevealed((prev) => {
      const next = !prev;
      if (next) {
        markCurrentRevised(currentBookmark.id);
      }
      return next;
    });
  }, [currentBookmark, markCurrentRevised]);

  const handlePrev = useCallback(() => {
    setCurrentIndex((prev) => Math.max(0, prev - 1));
    setIsAnswerRevealed(false);
    setIsExplanationOpen(false);
  }, []);

  const handleNext = useCallback(() => {
    setCurrentIndex((prev) => Math.min(Math.max(0, orderedIds.length - 1), prev + 1));
    setIsAnswerRevealed(false);
    setIsExplanationOpen(false);
  }, [orderedIds.length]);

  const handleToggleShuffle = useCallback(() => {
    const baseIds = mcqBookmarks.map((b) => b.id);
    if (!isShuffled) {
      setOrderedIds(shuffleIds(baseIds));
      setIsShuffled(true);
    } else {
      setOrderedIds(baseIds);
      setIsShuffled(false);
    }
    setCurrentIndex(0);
    setIsAnswerRevealed(false);
    setIsExplanationOpen(false);
  }, [isShuffled, mcqBookmarks]);

  const handleResetSession = useCallback(() => {
    const baseIds = mcqBookmarks.map((b) => b.id);
    setOrderedIds(baseIds);
    setCurrentIndex(0);
    setRevisedIds([]);
    setIsShuffled(false);
    setIsAnswerRevealed(false);
    setIsExplanationOpen(false);
    setRestoredNotice(false);
    clearFlashcardSession(userId);
  }, [mcqBookmarks, userId]);

  const handleRate = useCallback(
    async (status: BookmarkRevisionStatus) => {
      if (!currentBookmark) return;
      markCurrentRevised(currentBookmark.id);
      if (status === 'mastered' && currentBookmark.revisionStatus !== 'mastered') {
        logRevisionActivity({ masteredDelta: 1 }, userId);
      }
      await onRateBookmark(currentBookmark.id, status);
      if (currentIndex < orderedIds.length - 1) {
        setTimeout(() => {
          setCurrentIndex((prev) => Math.min(orderedIds.length - 1, prev + 1));
          setIsAnswerRevealed(false);
          setIsExplanationOpen(false);
        }, 180);
      }
    },
    [currentBookmark, markCurrentRevised, onRateBookmark, currentIndex, orderedIds.length, userId]
  );

  const handleNoteChange = (val: string) => {
    setNoteDraft(val);
    if (!currentBookmark) return;
    setNoteSaveState('saving');
    if (noteTimerRef.current) window.clearTimeout(noteTimerRef.current);
    const targetId = currentBookmark.id;
    noteTimerRef.current = window.setTimeout(async () => {
      await onSaveNote(targetId, val);
      setNoteSaveState('saved');
    }, 550);
  };

  useEffect(() => {
    return () => {
      if (noteTimerRef.current) window.clearTimeout(noteTimerRef.current);
    };
  }, []);

  // Desktop keyboard shortcuts (disabled while typing inside textarea)
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName?.toLowerCase();
      if (tag === 'textarea' || tag === 'input') return;

      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        handleRevealToggle();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handlePrev();
      } else if (e.key.toLowerCase() === 'e') {
        e.preventDefault();
        setIsExplanationOpen((prev) => !prev);
      } else if (e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleToggleShuffle();
      } else if (e.key === '1') {
        e.preventDefault();
        handleRate('easy');
      } else if (e.key === '2') {
        e.preventDefault();
        handleRate('difficult');
      } else if (e.key === '3') {
        e.preventDefault();
        handleRate('mastered');
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose, handleRevealToggle, handleNext, handlePrev, handleToggleShuffle, handleRate]);

  if (!isOpen) return null;

  const totalCards = orderedIds.length;
  const revisedPct = totalCards > 0 ? Math.round((revisedIds.length / totalCards) * 100) : 0;
  const q = currentBookmark?.question;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.97, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: 12 }}
        transition={{ duration: 0.2 }}
        className="w-full max-w-4xl bg-white border border-slate-200 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[94vh]"
      >
        {/* Top Studio Bar */}
        <div className="px-4 sm:px-6 py-3.5 border-b border-slate-200 bg-gradient-to-r from-indigo-50/90 via-white to-amber-50/70 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white flex items-center justify-center shadow-sm shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-extrabold text-slate-900 truncate">
                {title}
              </h2>
              <div className="flex items-center gap-2 text-xs text-slate-500 tabular-nums">
                <span>
                  Card {totalCards > 0 ? currentIndex + 1 : 0} of {totalCards}
                </span>
                <span aria-hidden="true">·</span>
                <span className="text-emerald-700 font-semibold">
                  {revisedIds.length} Revised ({revisedPct}%)
                </span>
                {restoredNotice && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-indigo-600 font-medium">Progress Restored</span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* Hide Options Toggle */}
            <button
              type="button"
              onClick={() => setHideOptionsInitially((v) => !v)}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-bold border transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                hideOptionsInitially
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
              title="Toggle hiding answer options before reveal"
            >
              {hideOptionsInitially ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{hideOptionsInitially ? 'Options Hidden' : 'Options Visible'}</span>
            </button>

            {/* Shuffle */}
            <button
              type="button"
              onClick={handleToggleShuffle}
              className={`p-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                isShuffled
                  ? 'bg-amber-500 text-slate-950 border-amber-500'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
              title="Shuffle flashcards (S)"
            >
              <Shuffle className="w-4 h-4" />
            </button>

            {/* Reset session */}
            <button
              type="button"
              onClick={handleResetSession}
              className="p-2 rounded-xl bg-[#EEF3FF] text-slate-600 hover:text-slate-900 border border-indigo-200 hover:bg-indigo-100/70 transition-colors cursor-pointer"
              title="Restart flashcard progress"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            {/* Desktop Shortcuts Popover Toggle */}
            <button
              type="button"
              onClick={() => setShowShortcuts((s) => !s)}
              className={`hidden md:inline-flex p-2 rounded-xl border transition-colors cursor-pointer ${
                showShortcuts
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-[#EEF3FF] text-slate-600 border-indigo-200 hover:bg-indigo-100/70'
              }`}
              title="Keyboard shortcuts"
            >
              <Keyboard className="w-4 h-4" />
            </button>

            {/* Close */}
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
              aria-label="Close flashcard mode"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Thin Linear Progress Track */}
        <div className="h-1.5 w-full bg-slate-100 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-indigo-500 via-violet-500 to-emerald-500 transition-all duration-300"
            style={{ width: `${totalCards > 0 ? ((currentIndex + 1) / totalCards) * 100 : 0}%` }}
          />
        </div>

        {/* Optional Desktop Keyboard Legend */}
        {showShortcuts && (
          <div className="hidden md:flex flex-wrap items-center gap-x-5 gap-y-1.5 px-6 py-2.5 bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
            <span className="font-bold text-slate-800">Shortcuts:</span>
            <span><kbd className="px-1.5 py-0.5 bg-white border border-slate-300 rounded text-[11px] font-mono">Space</kbd> Reveal Answer</span>
            <span><kbd className="px-1.5 py-0.5 bg-white border border-slate-300 rounded text-[11px] font-mono">E</kbd> Explanation</span>
            <span><kbd className="px-1.5 py-0.5 bg-white border border-slate-300 rounded text-[11px] font-mono">← / →</kbd> Navigate</span>
            <span><kbd className="px-1.5 py-0.5 bg-white border border-slate-300 rounded text-[11px] font-mono">1 / 2 / 3</kbd> Easy / Difficult / Mastered</span>
            <span><kbd className="px-1.5 py-0.5 bg-white border border-slate-300 rounded text-[11px] font-mono">S</kbd> Shuffle</span>
          </div>
        )}

        {/* Main Flashcard Stage */}
        {!currentBookmark || !q ? (
          <div className="p-12 text-center space-y-4">
            <BookOpen className="w-12 h-12 text-indigo-400 mx-auto" />
            <h3 className="text-lg font-bold text-slate-900">No MCQ Bookmarks to Revise</h3>
            <p className="text-sm text-slate-600 max-w-md mx-auto">
              Bookmark MCQs during practice or adjust your active filters to launch Flashcard Revision Mode.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 bg-indigo-600 text-white rounded-xl text-sm font-bold cursor-pointer"
            >
              Return to Library
            </button>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 bg-slate-50/70">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentBookmark.id}
                initial={{ opacity: 0, x: 14 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -14 }}
                transition={{ duration: 0.18 }}
                className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-7 shadow-sm space-y-5"
              >
                {/* Clean Unboxed Metadata Line */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                    <span className="font-mono font-bold text-indigo-700">#{currentIndex + 1}</span>
                    {currentBookmark.subjectName && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-slate-700">{currentBookmark.subjectName}</span>
                      </>
                    )}
                    {currentBookmark.unitName && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{currentBookmark.unitName}</span>
                      </>
                    )}
                    {currentBookmark.topicName && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{currentBookmark.topicName}</span>
                      </>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {currentBookmark.revisionStatus && currentBookmark.revisionStatus !== 'none' && (
                      <span
                        className={`text-xs font-bold capitalize ${
                          currentBookmark.revisionStatus === 'mastered'
                            ? 'text-emerald-700'
                            : currentBookmark.revisionStatus === 'difficult' || currentBookmark.revisionStatus === 'needs_revision'
                            ? 'text-rose-700'
                            : 'text-sky-700'
                        }`}
                      >
                        {currentBookmark.revisionStatus.replace('_', ' ')}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => setShowNoteDrawer((n) => !n)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors flex items-center gap-1 cursor-pointer ${
                        showNoteDrawer || currentBookmark.notes
                          ? 'bg-amber-50 border-amber-200 text-amber-800'
                          : 'bg-slate-50 border-slate-200 text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <StickyNote className="w-3.5 h-3.5" />
                      <span>{currentBookmark.notes ? 'Note' : 'Add Note'}</span>
                    </button>
                  </div>
                </div>

                {/* Question Prompt */}
                <div className="text-base sm:text-lg font-bold text-slate-900 leading-relaxed">
                  <MathText text={q.questionText} />
                </div>

                {/* Options Area (Hidden in active-recall mode until revealed) */}
                {(!hideOptionsInitially || isAnswerRevealed) && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {(['A', 'B', 'C', 'D'] as const).map((key) => {
                      const optText = q.options?.[key];
                      if (!optText || !optText.trim()) return null;
                      const isCorrect = String(q.correctOption || '').toUpperCase().trim() === key;
                      const isUserPrevWrong =
                        isAnswerRevealed &&
                        currentBookmark.lastUserAnswer === key &&
                        !isCorrect;

                      return (
                        <div
                          key={key}
                          onClick={() => !isAnswerRevealed && handleRevealToggle()}
                          className={`p-3.5 rounded-2xl border transition-all flex items-start gap-3 ${
                            isAnswerRevealed && isCorrect
                              ? 'bg-emerald-50 border-emerald-400 text-emerald-950 shadow-2xs'
                              : isUserPrevWrong
                              ? 'bg-rose-50 border-rose-300 text-rose-900'
                              : 'bg-slate-50/80 border-slate-200 text-slate-800 hover:border-indigo-300 cursor-pointer'
                          }`}
                        >
                          <span
                            className={`w-6 h-6 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 mt-0.5 ${
                              isAnswerRevealed && isCorrect
                                ? 'bg-emerald-600 text-white'
                                : isUserPrevWrong
                                ? 'bg-rose-600 text-white'
                                : 'bg-slate-200 text-slate-700'
                            }`}
                          >
                            {key}
                          </span>
                          <div className="text-sm leading-relaxed flex-1">
                            <MathText text={optText} />
                          </div>
                          {isAnswerRevealed && isCorrect && (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Tap-to-Reveal Active Recall Bar */}
                {!isAnswerRevealed ? (
                  <button
                    type="button"
                    onClick={handleRevealToggle}
                    className="w-full py-4 px-5 rounded-2xl bg-gradient-to-r from-indigo-600 via-violet-600 to-indigo-600 hover:brightness-105 text-white font-bold text-sm shadow-md flex items-center justify-center gap-2 transition-all cursor-pointer"
                  >
                    <Eye className="w-4 h-4" />
                    <span>Tap to Reveal Correct Answer</span>
                    <span className="hidden sm:inline text-xs font-normal text-indigo-100 ml-1">(Space)</span>
                  </button>
                ) : (
                  <div className="space-y-3">
                    <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 text-emerald-900">
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                        <div className="text-sm font-bold">
                          Correct Answer: Option {q.correctOption}
                          {q.options?.[q.correctOption] && (
                            <span className="font-medium text-emerald-800 ml-1.5">
                              — <MathText text={q.options[q.correctOption]} />
                            </span>
                          )}
                        </div>
                      </div>

                      {q.explanation && (
                        <button
                          type="button"
                          onClick={() => setIsExplanationOpen((v) => !v)}
                          className="px-3 py-1.5 rounded-xl bg-white hover:bg-emerald-100/60 border border-emerald-300 text-emerald-900 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
                        >
                          <Lightbulb className="w-3.5 h-3.5 text-amber-600" />
                          <span>{isExplanationOpen ? 'Hide Explanation' : 'Show Explanation'}</span>
                        </button>
                      )}
                    </div>

                    {/* Explanation On Demand */}
                    {isExplanationOpen && q.explanation && (
                      <motion.div
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="p-4 rounded-2xl bg-amber-50/80 border border-amber-200 text-sm text-slate-800 leading-relaxed space-y-1.5"
                      >
                        <div className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
                          <Lightbulb className="w-3.5 h-3.5 text-amber-600" />
                          <span>Concept Explanation</span>
                        </div>
                        <MathText text={q.explanation} />
                      </motion.div>
                    )}
                  </div>
                )}

                {/* Inline Personal Note Drawer */}
                {showNoteDrawer && (
                  <div className="p-4 rounded-2xl bg-amber-50/50 border border-amber-200/90 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-amber-900 flex items-center gap-1.5">
                        <StickyNote className="w-3.5 h-3.5 text-amber-600" />
                        Private Revision Note
                      </span>
                      <span className="text-slate-500">
                        {noteSaveState === 'saving'
                          ? 'Saving...'
                          : noteSaveState === 'saved'
                          ? 'Saved automatically'
                          : 'Private to your account'}
                      </span>
                    </div>
                    <textarea
                      value={noteDraft}
                      onChange={(e) => handleNoteChange(e.target.value)}
                      rows={3}
                      maxLength={2000}
                      placeholder="Write memory hooks, formulas, tricks, or page references..."
                      className="w-full rounded-xl border border-amber-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 outline-none focus:ring-2 focus:ring-amber-400"
                    />
                  </div>
                )}
              </motion.div>
            </AnimatePresence>

            {/* Confidence / Mastery Rating Strip */}
            <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs font-semibold text-slate-600">
                How well did you recall this question?
              </div>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => handleRate('easy')}
                  className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                    currentBookmark.revisionStatus === 'easy'
                      ? 'bg-sky-600 text-white border-sky-600 shadow-xs'
                      : 'bg-sky-50 hover:bg-sky-100 text-sky-800 border-sky-200'
                  }`}
                >
                  <ThumbsUp className="w-3.5 h-3.5" />
                  <span>Easy</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleRate('difficult')}
                  className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                    currentBookmark.revisionStatus === 'difficult'
                      ? 'bg-rose-600 text-white border-rose-600 shadow-xs'
                      : 'bg-rose-50 hover:bg-rose-100 text-rose-800 border-rose-200'
                  }`}
                >
                  <AlertCircle className="w-3.5 h-3.5" />
                  <span>Difficult</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleRate('mastered')}
                  className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                    currentBookmark.revisionStatus === 'mastered'
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                      : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-200'
                  }`}
                >
                  <Award className="w-3.5 h-3.5" />
                  <span>Mastered</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Footer Navigation Bar */}
        {totalCards > 0 && (
          <div className="px-4 sm:px-6 py-3.5 border-t border-slate-200 bg-white flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={handlePrev}
              disabled={currentIndex === 0}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-slate-800 text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Previous</span>
            </button>

            <div className="hidden sm:flex items-center gap-1.5 text-xs text-slate-500 font-medium">
              <Flame className="w-4 h-4 text-amber-500" />
              <span>Progress saves automatically when you leave</span>
            </div>

            {currentIndex < totalCards - 1 ? (
              <button
                type="button"
                onClick={handleNext}
                className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <span>Next</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Finish Session</span>
              </button>
            )}
          </div>
        )}
      </motion.div>
    </div>
  );
};
