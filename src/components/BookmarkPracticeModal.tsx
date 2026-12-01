/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect } from 'react';
import {
  BookmarkItem,
  BookmarkCollection,
  BookmarkQuizLaunchConfig,
  Question,
} from '../types';
import {
  X,
  Play,
  Shuffle,
  Clock,
  Layers,
  CheckCircle2,
  BookmarkCheck,
  Sliders,
  Sparkles,
  FolderHeart,
} from 'lucide-react';
import { motion } from 'motion/react';

interface BookmarkPracticeModalProps {
  isOpen: boolean;
  onClose: () => void;
  bookmarks: BookmarkItem[];
  allBookmarks?: BookmarkItem[];
  selectedBookmarks?: BookmarkItem[];
  collections?: BookmarkCollection[];
  initialScope?: 'filtered' | 'all' | 'selected' | 'collection';
  initialCollectionId?: string;
  title?: string;
  onLaunchQuiz?: (config: BookmarkQuizLaunchConfig) => void;
}

function shuffleArray<T>(list: T[]): T[] {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export const BookmarkPracticeModal: React.FC<BookmarkPracticeModalProps> = ({
  isOpen,
  onClose,
  bookmarks,
  allBookmarks,
  selectedBookmarks = [],
  collections = [],
  initialScope = 'filtered',
  initialCollectionId = '',
  title = 'Create Bookmark Practice Quiz',
  onLaunchQuiz,
}) => {
  const fullPool = allBookmarks && allBookmarks.length > 0 ? allBookmarks : bookmarks;

  const allMcqs = useMemo(
    () => fullPool.filter((b) => b.itemType === 'mcq' && b.question),
    [fullPool]
  );
  const filteredMcqs = useMemo(
    () => bookmarks.filter((b) => b.itemType === 'mcq' && b.question),
    [bookmarks]
  );
  const selectedMcqs = useMemo(
    () => selectedBookmarks.filter((b) => b.itemType === 'mcq' && b.question),
    [selectedBookmarks]
  );

  const [scope, setScope] = useState<'all' | 'filtered' | 'selected' | 'collection'>(initialScope);
  const [collectionId, setCollectionId] = useState<string>(initialCollectionId);
  const [shuffleQuestions, setShuffleQuestions] = useState<boolean>(true);
  const [shuffleOptions, setShuffleOptions] = useState<boolean>(true);
  const [timerMinutes, setTimerMinutes] = useState<number>(0); // 0 = untimed

  // Reset scope when modal opens with specific intent
  useEffect(() => {
    if (!isOpen) return;
    if (initialScope === 'selected' && selectedMcqs.length > 0) {
      setScope('selected');
    } else if (initialScope === 'collection' && initialCollectionId) {
      setScope('collection');
      setCollectionId(initialCollectionId);
    } else if (filteredMcqs.length > 0) {
      setScope('filtered');
    } else {
      setScope('all');
    }
  }, [isOpen, initialScope, initialCollectionId, selectedMcqs.length, filteredMcqs.length]);

  const activePool = useMemo(() => {
    if (scope === 'selected' && selectedMcqs.length > 0) return selectedMcqs;
    if (scope === 'collection' && collectionId) {
      return allMcqs.filter((b) => Array.isArray(b.collections) && b.collections.includes(collectionId));
    }
    if (scope === 'filtered') return filteredMcqs;
    return allMcqs;
  }, [scope, selectedMcqs, collectionId, allMcqs, filteredMcqs]);

  const [questionCount, setQuestionCount] = useState<number>(Math.min(15, Math.max(1, activePool.length)));

  useEffect(() => {
    if (activePool.length === 0) {
      setQuestionCount(0);
    } else {
      setQuestionCount((prev) => {
        if (prev <= 0 || prev > activePool.length) {
          return Math.min(20, activePool.length);
        }
        return prev;
      });
    }
  }, [activePool.length]);

  if (!isOpen) return null;

  const handleStartQuiz = () => {
    if (activePool.length === 0) return;
    const rawQuestions: Question[] = activePool
      .map((b) => b.question!)
      .filter(Boolean);

    const ordered = shuffleQuestions ? shuffleArray(rawQuestions) : rawQuestions;
    const finalQuestions = ordered.slice(0, Math.max(1, Math.min(questionCount, ordered.length)));

    const activeCollectionName =
      scope === 'collection'
        ? collections.find((c) => c.id === collectionId)?.name || 'Collection'
        : scope === 'selected'
        ? 'Selected Bookmarks'
        : scope === 'filtered'
        ? 'Filtered Bookmarks'
        : 'All Bookmarks';

    if (onLaunchQuiz) {
      onLaunchQuiz({
        questions: finalQuestions,
        title: `Bookmark Quiz · ${activeCollectionName}`,
        shuffleOptions,
        countdownMinutes: timerMinutes > 0 ? timerMinutes : undefined,
        sourceLabel: activeCollectionName,
      });
      onClose();
    }
  };

  const quickCounts = [5, 10, 15, 25, activePool.length].filter(
    (n, idx, arr) => n > 0 && n <= activePool.length && arr.indexOf(n) === idx
  );

  const timerPresets = [
    { label: 'No Timer', value: 0 },
    { label: '5 min', value: 5 },
    { label: '10 min', value: 10 },
    { label: '15 min', value: 15 },
    { label: '30 min', value: 30 },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 12 }}
        transition={{ duration: 0.18 }}
        className="w-full max-w-2xl bg-white border border-slate-200 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
      >
        {/* Modal Header */}
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200 bg-gradient-to-r from-amber-50/90 via-white to-indigo-50/80 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-500 text-white flex items-center justify-center shadow-sm shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900 truncate">{title}</h2>
              <p className="text-xs text-slate-500">
                Runs inside the full Practice Engine with score tracking, timer & detailed review
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors cursor-pointer shrink-0"
            aria-label="Close quiz setup"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        {allMcqs.length === 0 ? (
          <div className="p-10 text-center space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center mx-auto">
              <BookmarkCheck className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">No Bookmarked MCQs Available</h3>
            <p className="text-sm text-slate-600 max-w-md mx-auto">
              Bookmark MCQs while practicing any subject or mock test, then return here to launch custom revision quizzes.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 bg-slate-900 text-white rounded-xl text-sm font-bold cursor-pointer"
            >
              Close
            </button>
          </div>
        ) : (
          <div className="p-5 sm:p-6 overflow-y-auto space-y-6">
            {/* 1. Question Source Selection */}
            <div className="space-y-2.5">
              <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-indigo-600" />
                <span>Select Question Source</span>
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setScope('filtered')}
                  disabled={filteredMcqs.length === 0}
                  className={`p-3 rounded-2xl border text-left transition-all cursor-pointer disabled:opacity-40 ${
                    scope === 'filtered'
                      ? 'bg-indigo-50 border-indigo-500 ring-1 ring-indigo-500/40'
                      : 'bg-slate-50/70 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900">Current Filtered View</span>
                    <span className="text-xs font-mono font-bold text-indigo-700 tabular-nums">
                      {filteredMcqs.length} MCQs
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Use bookmarks matching your active filters
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setScope('all')}
                  className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                    scope === 'all'
                      ? 'bg-indigo-50 border-indigo-500 ring-1 ring-indigo-500/40'
                      : 'bg-slate-50/70 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900">All Bookmarked MCQs</span>
                    <span className="text-xs font-mono font-bold text-indigo-700 tabular-nums">
                      {allMcqs.length} MCQs
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Draw from your entire revision library
                  </p>
                </button>

                {selectedMcqs.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setScope('selected')}
                    className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                      scope === 'selected'
                        ? 'bg-amber-50 border-amber-500 ring-1 ring-amber-500/40'
                        : 'bg-slate-50/70 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-900">Selected Questions</span>
                      <span className="text-xs font-mono font-bold text-amber-700 tabular-nums">
                        {selectedMcqs.length} MCQs
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Practice only your checked bookmarks
                    </p>
                  </button>
                )}

                {collections.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setScope('collection');
                      if (!collectionId && collections[0]) setCollectionId(collections[0].id);
                    }}
                    className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                      scope === 'collection'
                        ? 'bg-violet-50 border-violet-500 ring-1 ring-violet-500/40'
                        : 'bg-slate-50/70 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-900 flex items-center gap-1">
                        <FolderHeart className="w-3.5 h-3.5 text-violet-600" />
                        From a Collection
                      </span>
                      <span className="text-xs font-mono font-bold text-violet-700 tabular-nums">
                        {collections.length} lists
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Target one specific revision list
                    </p>
                  </button>
                )}
              </div>

              {scope === 'collection' && collections.length > 0 && (
                <select
                  value={collectionId}
                  onChange={(e) => setCollectionId(e.target.value)}
                  className="w-full mt-2 px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-800 outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  {collections.map((col) => {
                    const count = allMcqs.filter((b) => b.collections?.includes(col.id)).length;
                    return (
                      <option key={col.id} value={col.id}>
                        {col.name} ({count} MCQs)
                      </option>
                    );
                  })}
                </select>
              )}
            </div>

            {/* 2. Question Count */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <Sliders className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Number of Questions</span>
                </label>
                <span className="text-sm font-mono font-extrabold text-indigo-700 tabular-nums">
                  {questionCount} / {activePool.length}
                </span>
              </div>

              {activePool.length > 1 && (
                <input
                  type="range"
                  min={1}
                  max={activePool.length}
                  value={questionCount}
                  onChange={(e) => setQuestionCount(Number(e.target.value))}
                  className="w-full accent-indigo-600 cursor-pointer"
                />
              )}

              <div className="flex flex-wrap gap-2">
                {quickCounts.map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setQuestionCount(n)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer tabular-nums ${
                      questionCount === n
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {n === activePool.length ? `All (${n})` : `${n} Qs`}
                  </button>
                ))}
              </div>
            </div>

            {/* 3. Shuffle Preferences */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setShuffleQuestions((v) => !v)}
                className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 transition-all cursor-pointer ${
                  shuffleQuestions
                    ? 'bg-emerald-50/70 border-emerald-300 text-emerald-950'
                    : 'bg-slate-50 border-slate-200 text-slate-700'
                }`}
              >
                <div className="flex items-center gap-2.5 text-left">
                  <Shuffle className="w-4 h-4 text-emerald-600 shrink-0" />
                  <div>
                    <div className="text-xs font-bold">Shuffle Questions</div>
                    <div className="text-[11px] text-slate-500">Randomize question sequence</div>
                  </div>
                </div>
                <CheckCircle2
                  className={`w-5 h-5 shrink-0 ${
                    shuffleQuestions ? 'text-emerald-600' : 'text-slate-300'
                  }`}
                />
              </button>

              <button
                type="button"
                onClick={() => setShuffleOptions((v) => !v)}
                className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 transition-all cursor-pointer ${
                  shuffleOptions
                    ? 'bg-emerald-50/70 border-emerald-300 text-emerald-950'
                    : 'bg-slate-50 border-slate-200 text-slate-700'
                }`}
              >
                <div className="flex items-center gap-2.5 text-left">
                  <Shuffle className="w-4 h-4 text-emerald-600 shrink-0" />
                  <div>
                    <div className="text-xs font-bold">Shuffle Options (A–D)</div>
                    <div className="text-[11px] text-slate-500">Prevent positional guessing</div>
                  </div>
                </div>
                <CheckCircle2
                  className={`w-5 h-5 shrink-0 ${
                    shuffleOptions ? 'text-emerald-600' : 'text-slate-300'
                  }`}
                />
              </button>
            </div>

            {/* 4. Optional Countdown Timer */}
            <div className="space-y-2.5">
              <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-amber-600" />
                <span>Optional Countdown Timer</span>
              </label>
              <div className="flex flex-wrap gap-2">
                {timerPresets.map((preset) => (
                  <button
                    key={preset.value}
                    type="button"
                    onClick={() => setTimerMinutes(preset.value)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap ${
                      timerMinutes === preset.value
                        ? 'bg-amber-500 text-slate-950 border-amber-500'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Footer CTA */}
        {allMcqs.length > 0 && (
          <div className="px-5 sm:px-6 py-4 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-slate-600 font-medium">
              {activePool.length === 0 ? (
                <span className="text-rose-600 font-bold">No MCQs in the chosen source.</span>
              ) : (
                <span>
                  Ready: <strong className="text-slate-900">{questionCount} questions</strong>
                  {timerMinutes > 0 ? ` · ${timerMinutes}m countdown` : ' · Untimed'}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 text-xs sm:text-sm font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleStartQuiz}
                disabled={activePool.length === 0 || questionCount <= 0}
                className="px-5 py-2 rounded-xl bg-gradient-to-r from-indigo-600 via-violet-600 to-indigo-600 hover:brightness-105 disabled:opacity-40 text-white text-xs sm:text-sm font-bold shadow-md flex items-center gap-2 cursor-pointer transition-all"
              >
                <Play className="w-4 h-4 fill-white" />
                <span>Start Practice Quiz</span>
              </button>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
};
