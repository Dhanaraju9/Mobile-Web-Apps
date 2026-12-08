/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import {
  BookmarkItem,
  BookmarkCollection,
  BookmarkRevisionStatus,
  BookmarkDifficulty,
  BookmarkQuizLaunchConfig,
  AppConfig,
} from '../types';
import {
  calculateBookmarkStats,
  calculateRevisionAnalytics,
  filterBookmarks,
  removeBookmarks,
  updateBookmarkMeta,
  bulkUpdateBookmarks,
  getBookmarkCollections,
  createBookmarkCollection,
  renameBookmarkCollection,
  deleteBookmarkCollection,
  logRevisionActivity,
  BookmarkSmartFilter,
  BookmarkSortOption,
} from '../services/bookmarkService';
import { BookmarkPracticeModal } from './BookmarkPracticeModal';
import { BookmarkFlashcardMode } from './BookmarkFlashcardMode';
import MathText from './MathText';
import {
  Bookmark,
  BookmarkCheck,
  Search,
  Trash2,
  Play,
  BookOpen,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  AlertCircle,
  X,
  Sparkles,
  Award,
  Flame,
  BarChart3,
  Layers,
  FolderPlus,
  FolderHeart,
  Pencil,
  StickyNote,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Check,
  Plus,
  SlidersHorizontal,
  LayoutList,
  AlignJustify,
  Lightbulb,
  Target,
  Clock,
  ArrowRight,
  CheckSquare,
  Square,
  RefreshCw,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

const EMPTY_ILLUSTRATION_SRC = '/src/assets/images/empty_bookmarks_library_1795976059510.jpg';
const ITEMS_PER_PAGE = 15;

const COLLECTION_COLOR_OPTIONS: Array<{
  id: string;
  label: string;
  bg: string;
  activeBg: string;
  text: string;
  border: string;
  dot: string;
}> = [
  { id: 'amber', label: 'Amber', bg: 'bg-amber-50', activeBg: 'bg-amber-500 text-slate-950 border-amber-500', text: 'text-amber-800', border: 'border-amber-200', dot: 'bg-amber-500' },
  { id: 'rose', label: 'Rose', bg: 'bg-rose-50', activeBg: 'bg-rose-600 text-white border-rose-600', text: 'text-rose-800', border: 'border-rose-200', dot: 'bg-rose-500' },
  { id: 'indigo', label: 'Indigo', bg: 'bg-indigo-50', activeBg: 'bg-indigo-600 text-white border-indigo-600', text: 'text-indigo-800', border: 'border-indigo-200', dot: 'bg-indigo-600' },
  { id: 'cyan', label: 'Cyan', bg: 'bg-cyan-50', activeBg: 'bg-cyan-600 text-white border-cyan-600', text: 'text-cyan-800', border: 'border-cyan-200', dot: 'bg-cyan-500' },
  { id: 'emerald', label: 'Emerald', bg: 'bg-emerald-50', activeBg: 'bg-emerald-600 text-white border-emerald-600', text: 'text-emerald-800', border: 'border-emerald-200', dot: 'bg-emerald-500' },
  { id: 'violet', label: 'Violet', bg: 'bg-violet-50', activeBg: 'bg-violet-600 text-white border-violet-600', text: 'text-violet-800', border: 'border-violet-200', dot: 'bg-violet-600' },
  { id: 'orange', label: 'Orange', bg: 'bg-orange-50', activeBg: 'bg-orange-500 text-white border-orange-500', text: 'text-orange-800', border: 'border-orange-200', dot: 'bg-orange-500' },
];

function getCollectionStyle(colorId: string) {
  return COLLECTION_COLOR_OPTIONS.find((c) => c.id === colorId) || COLLECTION_COLOR_OPTIONS[2];
}

interface BookmarksDashboardProps {
  bookmarks: BookmarkItem[];
  onUpdateBookmarks: (newBookmarks: BookmarkItem[]) => void;
  appConfig?: AppConfig;
  userId?: string;
  onNavigateToPractice?: () => void;
  onLaunchBookmarkQuiz?: (config: BookmarkQuizLaunchConfig) => void;
}

export const BookmarksDashboard: React.FC<BookmarksDashboardProps> = ({
  bookmarks,
  onUpdateBookmarks,
  appConfig,
  userId,
  onNavigateToPractice,
  onLaunchBookmarkQuiz,
}) => {
  // Primary tabs & smart filters
  const [itemTypeTab, setItemTypeTab] = useState<'all' | 'mcq' | 'current_affairs'>('all');
  const [smartFilter, setSmartFilter] = useState<BookmarkSmartFilter>('all');
  const [selectedCollectionId, setSelectedCollectionId] = useState<string>('');
  const [selectedExam, setSelectedExam] = useState<string>('');
  const [selectedSubject, setSelectedSubject] = useState<string>('');
  const [selectedUnit, setSelectedUnit] = useState<string>('');
  const [selectedTopic, setSelectedTopic] = useState<string>('');
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>('');
  const [selectedDateRange, setSelectedDateRange] = useState<'all' | '7d' | '30d' | '90d'>('all');
  const [selectedMonth, setSelectedMonth] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<BookmarkSortOption>('newest');

  // UI view preferences
  const [cardDensity, setCardDensity] = useState<'comfortable' | 'compact'>(() => {
    try {
      const saved = localStorage.getItem('aspirant_bookmarks_density');
      return saved === 'compact' ? 'compact' : 'comfortable';
    } catch {
      return 'comfortable';
    }
  });
  const [showAnalyticsPanel, setShowAnalyticsPanel] = useState<boolean>(false);
  const [showAdvancedFilters, setShowAdvancedFilters] = useState<boolean>(false);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [emptyImgFailed, setEmptyImgFailed] = useState<boolean>(false);

  // Collections state
  const [collections, setCollections] = useState<BookmarkCollection[]>(() =>
    getBookmarkCollections(userId)
  );
  const [collectionModalMode, setCollectionModalMode] = useState<'create' | 'edit' | null>(null);
  const [editingCollection, setEditingCollection] = useState<BookmarkCollection | null>(null);
  const [collectionNameInput, setCollectionNameInput] = useState('');
  const [collectionColorInput, setCollectionColorInput] = useState('indigo');
  const [collectionDescInput, setCollectionDescInput] = useState('');

  // Per-card interactive expanders (explanation, notes, collection picker)
  const [expandedExplanations, setExpandedExplanations] = useState<Record<string, boolean>>({});
  const [openNotesCardId, setOpenNotesCardId] = useState<string | null>(null);
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [noteSaveStatus, setNoteSaveStatus] = useState<Record<string, 'saving' | 'saved'>>({});
  const noteTimersRef = useRef<Record<string, number>>({});
  const [openColMenuCardId, setOpenColMenuCardId] = useState<string | null>(null);

  // Bulk selection state
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [showConfirmDeleteModal, setShowConfirmDeleteModal] = useState(false);
  const [showBulkCollectionModal, setShowBulkCollectionModal] = useState(false);

  // Quiz & Flashcard modals
  const [isQuizModalOpen, setIsQuizModalOpen] = useState(false);
  const [quizModalScope, setQuizModalScope] = useState<'filtered' | 'all' | 'selected' | 'collection'>('filtered');
  const [quizModalCollectionId, setQuizModalCollectionId] = useState('');
  const [isFlashcardOpen, setIsFlashcardOpen] = useState(false);
  const [flashcardSourceBookmarks, setFlashcardSourceBookmarks] = useState<BookmarkItem[] | null>(null);
  const [flashcardTitle, setFlashcardTitle] = useState('Flashcard Revision');

  // Detail modal
  const [previewBookmark, setPreviewBookmark] = useState<BookmarkItem | null>(null);

  // Activity tick so analytics recalculates immediately after rating/revision
  const [activityTick, setActivityTick] = useState(0);

  // Reload user-scoped collections if userId changes
  useEffect(() => {
    setCollections(getBookmarkCollections(userId));
  }, [userId]);

  useEffect(() => {
    try {
      localStorage.setItem('aspirant_bookmarks_density', cardDensity);
    } catch {
      // ignore
    }
  }, [cardDensity]);

  useEffect(() => {
    return () => {
      Object.values(noteTimersRef.current).forEach((t) => window.clearTimeout(t));
    };
  }, []);

  // Derived real stats & analytics
  const stats = useMemo(() => calculateBookmarkStats(bookmarks), [bookmarks]);
  const analytics = useMemo(
    () => calculateRevisionAnalytics(bookmarks, userId),
    [bookmarks, userId, activityTick]
  );

  // Dynamic cascading filter options
  const availableExams = useMemo(() => Object.keys(stats.byExam), [stats.byExam]);
  const availableSubjects = useMemo(() => Object.values(stats.bySubject), [stats.bySubject]);
  const availableUnits = useMemo(() => {
    const allUnits = Object.values(stats.byUnit);
    if (!selectedSubject) return allUnits;
    return allUnits.filter((u) => !u.subjectId || u.subjectId === selectedSubject);
  }, [stats.byUnit, selectedSubject]);
  const availableTopics = useMemo(() => {
    const allTopics = Object.values(stats.byTopic);
    return allTopics.filter((t) => {
      if (selectedSubject && t.subjectId && t.subjectId !== selectedSubject) return false;
      if (selectedUnit && t.unitId && t.unitId !== selectedUnit) return false;
      return true;
    });
  }, [stats.byTopic, selectedSubject, selectedUnit]);
  const availableMonths = useMemo(() => Object.keys(stats.byMonth), [stats.byMonth]);

  // Filtered & sorted list
  const filteredList = useMemo(() => {
    return filterBookmarks(bookmarks, {
      itemType: itemTypeTab,
      smartFilter,
      collectionId: selectedCollectionId || undefined,
      examName: selectedExam || undefined,
      subjectId: selectedSubject || undefined,
      unitId: selectedUnit || undefined,
      topicId: selectedTopic || undefined,
      difficulty: selectedDifficulty || undefined,
      dateRange: selectedDateRange,
      month: selectedMonth || undefined,
      searchQuery,
      sortBy,
    });
  }, [
    bookmarks,
    itemTypeTab,
    smartFilter,
    selectedCollectionId,
    selectedExam,
    selectedSubject,
    selectedUnit,
    selectedTopic,
    selectedDifficulty,
    selectedDateRange,
    selectedMonth,
    searchQuery,
    sortBy,
  ]);

  // Reset pagination when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [
    itemTypeTab,
    smartFilter,
    selectedCollectionId,
    selectedExam,
    selectedSubject,
    selectedUnit,
    selectedTopic,
    selectedDifficulty,
    selectedDateRange,
    selectedMonth,
    searchQuery,
    sortBy,
  ]);

  // Keep selections clean when bookmarks list shrinks
  useEffect(() => {
    const idSet = new Set(bookmarks.map((b) => b.id));
    setSelectedIds((prev) => prev.filter((id) => idSet.has(id)));
  }, [bookmarks]);

  const totalPages = Math.max(1, Math.ceil(filteredList.length / ITEMS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedList = useMemo(() => {
    const start = (safePage - 1) * ITEMS_PER_PAGE;
    return filteredList.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredList, safePage]);

  const hasActiveFilters = Boolean(
    itemTypeTab !== 'all' ||
      smartFilter !== 'all' ||
      selectedCollectionId ||
      selectedExam ||
      selectedSubject ||
      selectedUnit ||
      selectedTopic ||
      selectedDifficulty ||
      selectedDateRange !== 'all' ||
      selectedMonth ||
      searchQuery.trim()
  );

  const handleResetAllFilters = () => {
    setItemTypeTab('all');
    setSmartFilter('all');
    setSelectedCollectionId('');
    setSelectedExam('');
    setSelectedSubject('');
    setSelectedUnit('');
    setSelectedTopic('');
    setSelectedDifficulty('');
    setSelectedDateRange('all');
    setSelectedMonth('');
    setSearchQuery('');
    setSortBy('newest');
  };

  // Selection handlers
  const allFilteredSelected =
    filteredList.length > 0 && filteredList.every((item) => selectedIds.includes(item.id));

  const handleToggleSelectAllFiltered = () => {
    if (allFilteredSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredList.map((b) => b.id));
    }
  };

  const handleToggleSelectOne = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  // Single & bulk bookmark mutations
  const handleSingleDelete = async (id: string) => {
    const updated = await removeBookmarks([id], bookmarks);
    onUpdateBookmarks(updated);
    setSelectedIds((prev) => prev.filter((x) => x !== id));
  };

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    const updated = await removeBookmarks(selectedIds, bookmarks);
    onUpdateBookmarks(updated);
    setSelectedIds([]);
    setShowConfirmDeleteModal(false);
  };

  const handleSetRevisionStatus = useCallback(
    async (bookmarkId: string, status: BookmarkRevisionStatus) => {
      const target = bookmarks.find((b) => b.id === bookmarkId);
      const nowIso = new Date().toISOString();
      const nextStatus = target?.revisionStatus === status ? 'none' : status;
      const updated = await updateBookmarkMeta(
        bookmarkId,
        {
          revisionStatus: nextStatus,
          difficulty:
            nextStatus === 'difficult'
              ? 'hard'
              : nextStatus === 'easy'
              ? 'easy'
              : target?.difficulty,
          revisionCount: Number(target?.revisionCount || 0) + 1,
          lastRevisedAt: nowIso,
        },
        bookmarks
      );
      logRevisionActivity(
        {
          revisedDelta: 1,
          masteredDelta: nextStatus === 'mastered' ? 1 : 0,
        },
        userId
      );
      setActivityTick((t) => t + 1);
      onUpdateBookmarks(updated);
    },
    [bookmarks, onUpdateBookmarks, userId]
  );

  const handleSetDifficulty = async (bookmarkId: string, diff: BookmarkDifficulty) => {
    const updated = await updateBookmarkMeta(bookmarkId, { difficulty: diff }, bookmarks);
    onUpdateBookmarks(updated);
  };

  const handleSaveNoteImmediate = useCallback(
    async (bookmarkId: string, noteText: string) => {
      const updated = await updateBookmarkMeta(
        bookmarkId,
        { notes: noteText.slice(0, 2000) },
        bookmarks
      );
      onUpdateBookmarks(updated);
    },
    [bookmarks, onUpdateBookmarks]
  );

  const handleNoteInputChange = (bookmarkId: string, value: string) => {
    setNoteDrafts((prev) => ({ ...prev, [bookmarkId]: value }));
    setNoteSaveStatus((prev) => ({ ...prev, [bookmarkId]: 'saving' }));

    if (noteTimersRef.current[bookmarkId]) {
      window.clearTimeout(noteTimersRef.current[bookmarkId]);
    }
    noteTimersRef.current[bookmarkId] = window.setTimeout(async () => {
      const updated = await updateBookmarkMeta(
        bookmarkId,
        { notes: value.slice(0, 2000) },
        bookmarks
      );
      onUpdateBookmarks(updated);
      setNoteSaveStatus((prev) => ({ ...prev, [bookmarkId]: 'saved' }));
    }, 550);
  };

  const handleToggleCollectionOnCard = async (bookmarkId: string, colId: string) => {
    const target = bookmarks.find((b) => b.id === bookmarkId);
    if (!target) return;
    const currentCols = Array.isArray(target.collections) ? target.collections : [];
    const nextCols = currentCols.includes(colId)
      ? currentCols.filter((c) => c !== colId)
      : [...currentCols, colId];
    const updated = await updateBookmarkMeta(bookmarkId, { collections: nextCols }, bookmarks);
    onUpdateBookmarks(updated);
  };

  // Bulk mutations
  const handleBulkMarkStatus = async (status: BookmarkRevisionStatus) => {
    if (selectedIds.length === 0) return;
    const nowIso = new Date().toISOString();
    const updated = await bulkUpdateBookmarks(
      selectedIds,
      (item) => ({
        revisionStatus: status,
        revisionCount: Number(item.revisionCount || 0) + 1,
        lastRevisedAt: nowIso,
      }),
      bookmarks
    );
    logRevisionActivity(
      {
        revisedDelta: selectedIds.length,
        masteredDelta: status === 'mastered' ? selectedIds.length : 0,
      },
      userId
    );
    setActivityTick((t) => t + 1);
    onUpdateBookmarks(updated);
    setSelectedIds([]);
  };

  const handleBulkAddToCollection = async (colId: string) => {
    if (selectedIds.length === 0) return;
    const updated = await bulkUpdateBookmarks(
      selectedIds,
      (item) => {
        const curr = Array.isArray(item.collections) ? item.collections : [];
        return {
          collections: curr.includes(colId) ? curr : [...curr, colId],
        };
      },
      bookmarks
    );
    onUpdateBookmarks(updated);
    setShowBulkCollectionModal(false);
    setSelectedIds([]);
  };

  // Collection CRUD handlers
  const openCreateCollectionModal = () => {
    setCollectionModalMode('create');
    setEditingCollection(null);
    setCollectionNameInput('');
    setCollectionColorInput('indigo');
    setCollectionDescInput('');
  };

  const openEditCollectionModal = (col: BookmarkCollection) => {
    setCollectionModalMode('edit');
    setEditingCollection(col);
    setCollectionNameInput(col.name);
    setCollectionColorInput(col.color || 'indigo');
    setCollectionDescInput(col.description || '');
  };

  const handleSaveCollectionModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!collectionNameInput.trim()) return;
    if (collectionModalMode === 'create') {
      const next = createBookmarkCollection(
        collectionNameInput,
        collectionColorInput,
        collectionDescInput,
        collections,
        userId
      );
      setCollections(next);
    } else if (collectionModalMode === 'edit' && editingCollection) {
      const next = renameBookmarkCollection(
        editingCollection.id,
        collectionNameInput,
        collectionColorInput,
        collections,
        userId
      );
      setCollections(next);
    }
    setCollectionModalMode(null);
    setEditingCollection(null);
  };

  const handleDeleteCollection = async (colId: string) => {
    const result = await deleteBookmarkCollection(colId, collections, bookmarks, userId);
    setCollections(result.collections);
    onUpdateBookmarks(result.bookmarks);
    if (selectedCollectionId === colId) setSelectedCollectionId('');
  };

  // Launchers for Flashcards & Quiz
  const openFlashcardsFor = (items: BookmarkItem[], title: string) => {
    setFlashcardSourceBookmarks(items);
    setFlashcardTitle(title);
    setIsFlashcardOpen(true);
  };

  const openQuizSetupFor = (
    scope: 'filtered' | 'all' | 'selected' | 'collection',
    colId = ''
  ) => {
    setQuizModalScope(scope);
    setQuizModalCollectionId(colId);
    setIsQuizModalOpen(true);
  };

  const selectedBookmarksList = useMemo(
    () => bookmarks.filter((b) => selectedIds.includes(b.id)),
    [bookmarks, selectedIds]
  );

  const activeCollection = useMemo(
    () => collections.find((c) => c.id === selectedCollectionId) || null,
    [collections, selectedCollectionId]
  );

  const filteredMcqCount = useMemo(
    () => filteredList.filter((b) => b.itemType === 'mcq' && b.question).length,
    [filteredList]
  );

  const maxDailyBar = useMemo(
    () => Math.max(1, ...analytics.dailyBars.map((d) => d.count)),
    [analytics.dailyBars]
  );

  // Overview KPI Cards config
  const overviewCards: Array<{
    key: BookmarkSmartFilter;
    label: string;
    value: number;
    icon: React.ComponentType<{ className?: string }>;
    accentBg: string;
    accentBorder: string;
    accentText: string;
    iconBg: string;
  }> = [
    {
      key: 'all',
      label: 'Total Saved',
      value: stats.total,
      icon: BookmarkCheck,
      accentBg: 'bg-indigo-50/70',
      accentBorder: 'border-indigo-200',
      accentText: 'text-indigo-700',
      iconBg: 'bg-indigo-600 text-white',
    },
    {
      key: 'unattempted',
      label: 'Unattempted',
      value: stats.unattemptedCount,
      icon: Clock,
      accentBg: 'bg-sky-50/70',
      accentBorder: 'border-sky-200',
      accentText: 'text-sky-700',
      iconBg: 'bg-sky-600 text-white',
    },
    {
      key: 'correct',
      label: 'Correct',
      value: stats.correctCount,
      icon: CheckCircle2,
      accentBg: 'bg-emerald-50/70',
      accentBorder: 'border-emerald-200',
      accentText: 'text-emerald-700',
      iconBg: 'bg-emerald-600 text-white',
    },
    {
      key: 'incorrect',
      label: 'Incorrect',
      value: stats.incorrectCount,
      icon: XCircle,
      accentBg: 'bg-rose-50/70',
      accentBorder: 'border-rose-200',
      accentText: 'text-rose-700',
      iconBg: 'bg-rose-600 text-white',
    },
    {
      key: 'needs_revision',
      label: 'Needs Revision',
      value: stats.needsRevisionCount,
      icon: RefreshCw,
      accentBg: 'bg-amber-50/70',
      accentBorder: 'border-amber-200',
      accentText: 'text-amber-800',
      iconBg: 'bg-amber-500 text-slate-950',
    },
    {
      key: 'mastered',
      label: 'Mastered',
      value: stats.masteredCount,
      icon: Award,
      accentBg: 'bg-violet-50/70',
      accentBorder: 'border-violet-200',
      accentText: 'text-violet-700',
      iconBg: 'bg-violet-600 text-white',
    },
  ];

  const smartFilterChips: Array<{ id: BookmarkSmartFilter; label: string; count: number }> = [
    { id: 'all', label: 'All', count: stats.total },
    { id: 'unattempted', label: 'Unattempted', count: stats.unattemptedCount },
    { id: 'correct', label: 'Correct', count: stats.correctCount },
    { id: 'incorrect', label: 'Incorrect', count: stats.incorrectCount },
    { id: 'needs_revision', label: 'Needs Revision', count: stats.needsRevisionCount },
    { id: 'recent', label: 'Recently Bookmarked', count: stats.recentCount },
    { id: 'mastered', label: 'Mastered', count: stats.masteredCount },
  ];

  return (
    <div className="w-full max-w-full px-2 sm:px-5 py-2 sm:py-4 space-y-2.5 sm:space-y-4 pb-20 text-slate-900">
      {/* 1. Compact Mobile-Friendly Revision Library Header */}
      <motion.section
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className="relative overflow-hidden rounded-xl sm:rounded-2xl bg-gradient-to-br from-[#EAEFFF] via-[#F2EEFF] to-[#FFF4E2] border border-indigo-200/85 shadow-sm p-2.5 sm:p-4"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2 sm:gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg sm:rounded-xl bg-gradient-to-br from-indigo-600 via-violet-600 to-amber-500 text-white flex items-center justify-center shadow-sm shrink-0">
                <BookmarkCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </div>
              <div className="min-w-0">
                <h1 className="text-sm sm:text-lg font-extrabold text-slate-900 tracking-tight leading-tight">
                  Revision Library
                </h1>
                <div className="flex flex-wrap items-center gap-x-1.5 text-[10px] sm:text-xs text-slate-600 tabular-nums">
                  <span>{stats.total} Saved</span>
                  <span aria-hidden="true">·</span>
                  <span>{stats.mcqCount} MCQs</span>
                  {stats.caCount > 0 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{stats.caCount} CA</span>
                    </>
                  )}
                  <span aria-hidden="true">·</span>
                  <span className="text-amber-700 font-semibold inline-flex items-center gap-0.5">
                    <Flame className="w-3 h-3 text-amber-500" />
                    {analytics.streakDays}d
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Compact Mobile-Friendly Revision Actions */}
          <div className="flex flex-wrap items-center gap-1 sm:gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => openFlashcardsFor(filteredList.length > 0 ? filteredList : bookmarks, activeCollection ? `Flashcards · ${activeCollection.name}` : 'Flashcard Revision')}
              disabled={stats.mcqCount === 0}
              className="px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-lg bg-[#E8EEFF] hover:bg-indigo-100 disabled:opacity-40 text-indigo-800 border border-indigo-200 font-bold text-[11px] sm:text-xs shadow-2xs flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Sparkles className="w-3 h-3 text-indigo-600" />
              <span>Flashcards</span>
            </button>

            <button
              type="button"
              onClick={() => openQuizSetupFor(selectedCollectionId ? 'collection' : 'filtered', selectedCollectionId)}
              disabled={stats.mcqCount === 0}
              className="px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg bg-gradient-to-r from-indigo-600 via-violet-600 to-indigo-600 hover:brightness-105 disabled:opacity-40 text-white font-bold text-[11px] sm:text-xs shadow-sm flex items-center gap-1 transition-all cursor-pointer whitespace-nowrap"
            >
              <Play className="w-3 h-3 fill-white" />
              <span>Quiz ({filteredMcqCount || stats.mcqCount})</span>
            </button>

            <button
              type="button"
              onClick={() => setShowAnalyticsPanel((v) => !v)}
              className={`px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-lg font-bold text-[11px] sm:text-xs border flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                showAnalyticsPanel
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-[#EEF3FF] hover:bg-indigo-100/80 text-slate-700 border-indigo-200'
              }`}
            >
              <BarChart3 className="w-3 h-3" />
              <span>Stats</span>
            </button>

            {/* Density Switch */}
            <div className="inline-flex items-center p-0.5 rounded-lg bg-indigo-100/80 border border-indigo-200 ml-auto sm:ml-0">
              <button
                type="button"
                onClick={() => setCardDensity('comfortable')}
                className={`p-1 rounded-md transition-colors cursor-pointer ${
                  cardDensity === 'comfortable' ? 'bg-[#F4F7FF] text-indigo-700 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                }`}
                title="Comfortable card density"
                aria-label="Comfortable card density"
              >
                <LayoutList className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setCardDensity('compact')}
                className={`p-1 rounded-md transition-colors cursor-pointer ${
                  cardDensity === 'compact' ? 'bg-[#F4F7FF] text-indigo-700 shadow-2xs' : 'text-slate-500 hover:text-slate-800'
                }`}
                title="Compact card density"
                aria-label="Compact card density"
              >
                <AlignJustify className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* 2. Ultra-Compact Overview Strip (3 cols mobile, 6 cols desktop) */}
        <div className="grid grid-cols-3 lg:grid-cols-6 gap-1 sm:gap-2 mt-2 pt-2 border-t border-indigo-200/70">
          {overviewCards.map((card) => {
            const Icon = card.icon;
            const isActive = smartFilter === card.key;
            return (
              <button
                key={card.key}
                type="button"
                onClick={() => setSmartFilter(card.key)}
                className={`px-2 py-1.5 sm:p-2 rounded-lg sm:rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between gap-1 ${
                  isActive
                    ? `${card.accentBg} ${card.accentBorder} ring-1 ring-indigo-500/40 shadow-2xs`
                    : 'bg-[#F3F6FF]/90 border-indigo-200/75 hover:border-indigo-300'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-[9px] sm:text-[11px] font-semibold text-slate-600 truncate leading-tight">
                    {card.label}
                  </div>
                  <div className={`text-xs sm:text-base font-extrabold font-mono tabular-nums leading-tight mt-0.5 ${card.accentText}`}>
                    {card.value}
                  </div>
                </div>
                <div className={`hidden sm:flex w-6 h-6 rounded-lg items-center justify-center shrink-0 ${card.iconBg}`}>
                  <Icon className="w-3 h-3" />
                </div>
              </button>
            );
          })}
        </div>

        {/* Mini Revision Mastery Progress Bar */}
        {stats.total > 0 && (
          <div className="mt-2 flex items-center gap-2 text-[10px] sm:text-[11px]">
            <span className="font-semibold text-slate-600 shrink-0">Completion</span>
            <div className="flex-1 h-1.5 rounded-full bg-indigo-200/70 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-violet-500 to-emerald-500 transition-all duration-300"
                style={{ width: `${analytics.completionPct}%` }}
              />
            </div>
            <span className="font-mono font-bold text-indigo-700 tabular-nums shrink-0">
              {analytics.totalRevised}/{analytics.totalBookmarks} ({analytics.completionPct}%)
            </span>
          </div>
        )}
      </motion.section>

      {/* 3. Expandable Smart Revision Analytics Panel */}
      <AnimatePresence>
        {showAnalyticsPanel && (
          <motion.section
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="bg-[#F3F6FF]/95 border border-indigo-200/80 rounded-xl sm:rounded-2xl p-3 sm:p-5 shadow-sm space-y-3 sm:space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-violet-100 text-violet-700 flex items-center justify-center">
                    <BarChart3 className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-sm sm:text-base font-extrabold text-slate-900">Smart Revision Analytics</h2>
                    <p className="text-[11px] text-slate-500 hidden sm:block">
                      Real progress computed directly from your bookmark revisions and quiz attempts
                    </p>
                  </div>
                </div>

                {analytics.repeatedlyWrongItems.length > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      openFlashcardsFor(
                        analytics.repeatedlyWrongItems,
                        'Drill Repeatedly Incorrect Questions'
                      )
                    }
                    className="px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-800 text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <Target className="w-3.5 h-3.5 text-rose-600" />
                    <span>Drill {analytics.repeatedlyWrongCount} Weak</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
                {/* 5 Real KPI tiles */}
                <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-2">
                  <div className="p-2.5 sm:p-3 rounded-xl bg-indigo-50/80 border border-indigo-100">
                    <div className="text-[11px] font-semibold text-indigo-800">Revised</div>
                    <div className="text-lg sm:text-xl font-extrabold font-mono text-indigo-900 tabular-nums mt-0.5">
                      {analytics.totalRevised}
                    </div>
                    <div className="text-[10px] text-slate-600 tabular-nums">
                      {analytics.completionPct}% of library
                    </div>
                  </div>

                  <div className="p-2.5 sm:p-3 rounded-xl bg-emerald-50/80 border border-emerald-100">
                    <div className="text-[11px] font-semibold text-emerald-800">Mastered</div>
                    <div className="text-lg sm:text-xl font-extrabold font-mono text-emerald-900 tabular-nums mt-0.5">
                      {analytics.masteredCount}
                    </div>
                    <div className="text-[10px] text-slate-600">
                      Locked in memory
                    </div>
                  </div>

                  <div className="p-2.5 sm:p-3 rounded-xl bg-amber-50/80 border border-amber-100">
                    <div className="text-[11px] font-semibold text-amber-800">Awaiting</div>
                    <div className="text-lg sm:text-xl font-extrabold font-mono text-amber-900 tabular-nums mt-0.5">
                      {analytics.awaitingRevisionCount}
                    </div>
                    <div className="text-[10px] text-slate-600">
                      Priority queue
                    </div>
                  </div>

                  <div className="p-2.5 sm:p-3 rounded-xl bg-rose-50/80 border border-rose-100">
                    <div className="text-[11px] font-semibold text-rose-800">Repeat Wrong</div>
                    <div className="text-lg sm:text-xl font-extrabold font-mono text-rose-900 tabular-nums mt-0.5">
                      {analytics.repeatedlyWrongCount}
                    </div>
                    <div className="text-[10px] text-slate-600">
                      Missed 2+ / hard
                    </div>
                  </div>

                  <div className="p-2.5 sm:p-3 rounded-xl bg-orange-50/80 border border-orange-100 col-span-2 sm:col-span-2 flex items-center justify-between">
                    <div>
                      <div className="text-[11px] font-semibold text-orange-800">Revision Streak</div>
                      <div className="text-lg sm:text-xl font-extrabold font-mono text-orange-900 tabular-nums mt-0.5">
                        {analytics.streakDays} {analytics.streakDays === 1 ? 'Day' : 'Days'}
                      </div>
                      <div className="text-[10px] text-slate-600 tabular-nums">
                        {analytics.todayRevisedCount} revised today
                      </div>
                    </div>
                    <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 text-white flex items-center justify-center shadow-xs">
                      <Flame className="w-5 h-5" />
                    </div>
                  </div>
                </div>

                {/* 7-Day Real Daily Activity Chart */}
                <div className="lg:col-span-5 p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col justify-between">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-bold text-slate-800">7-Day Revision Activity</span>
                    <span className="text-[11px] font-mono text-slate-500 tabular-nums">
                      {analytics.dailyBars.reduce((acc, d) => acc + d.count, 0)} actions
                    </span>
                  </div>
                  <div className="grid grid-cols-7 gap-2 items-end h-28 pt-2">
                    {analytics.dailyBars.map((day) => {
                      const heightPct = day.count > 0 ? Math.max(14, Math.round((day.count / maxDailyBar) * 100)) : 6;
                      return (
                        <div key={day.date} className="flex flex-col items-center gap-1.5 h-full justify-end">
                          <span className="text-[10px] font-mono font-bold text-slate-600 tabular-nums">
                            {day.count > 0 ? day.count : ''}
                          </span>
                          <div className="w-full flex-1 flex items-end justify-center">
                            <div
                              className={`w-full max-w-[28px] rounded-t-lg transition-all ${
                                day.count > 0
                                  ? 'bg-gradient-to-t from-indigo-600 to-violet-500'
                                  : 'bg-slate-200'
                              }`}
                              style={{ height: `${heightPct}%` }}
                              title={`${day.date}: ${day.count} revisions`}
                            />
                          </div>
                          <span className="text-[10px] font-semibold text-slate-500">
                            {day.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {/* 4. Compact Custom Bookmark Collections Bar */}
      <section className="bg-[#EEF3FF]/95 border border-indigo-200/80 rounded-xl sm:rounded-2xl p-2 sm:p-3.5 shadow-sm space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <FolderHeart className="w-3.5 h-3.5 text-indigo-600" />
            <h2 className="text-xs sm:text-sm font-extrabold text-slate-900">Collections</h2>
            <span className="text-[10px] sm:text-[11px] text-slate-500 tabular-nums">({collections.length})</span>
          </div>
          <button
            type="button"
            onClick={openCreateCollectionModal}
            className="px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-lg bg-indigo-100/80 hover:bg-indigo-200/80 text-indigo-800 border border-indigo-200 text-[10px] sm:text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
          >
            <FolderPlus className="w-3 h-3" />
            <span>New</span>
          </button>
        </div>

        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-0.5">
          <button
            type="button"
            onClick={() => setSelectedCollectionId('')}
            className={`px-2 py-1 rounded-lg text-[10px] sm:text-xs font-bold border transition-all cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1 ${
              selectedCollectionId === ''
                ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                : 'bg-[#E3ECFF] hover:bg-indigo-100/80 text-slate-700 border-indigo-200'
            }`}
          >
            <span>All</span>
            <span className="font-mono opacity-80 tabular-nums">({stats.total})</span>
          </button>

          {collections.map((col) => {
            const count = stats.byCollection[col.id] || 0;
            const isSelected = selectedCollectionId === col.id;
            const style = getCollectionStyle(col.color);
            return (
              <div key={col.id} className="inline-flex items-center shrink-0">
                <button
                  type="button"
                  onClick={() => setSelectedCollectionId(isSelected ? '' : col.id)}
                  className={`px-2 py-1 rounded-lg text-[10px] sm:text-xs font-bold border transition-all cursor-pointer whitespace-nowrap flex items-center gap-1 ${
                    isSelected
                      ? style.activeBg
                      : `${style.bg} ${style.border} ${style.text} hover:brightness-95`
                  }`}
                >
                  <span>{col.name}</span>
                  <span className="font-mono opacity-80 tabular-nums">({count})</span>
                </button>
              </div>
            );
          })}
        </div>

        {/* Active Collection Quick Bar */}
        {activeCollection && (
          <div className="pt-1.5 border-t border-indigo-200/60 flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[11px] sm:text-xs font-bold text-slate-900">
                {activeCollection.name}
              </div>
              {activeCollection.description && (
                <p className="text-[10px] sm:text-[11px] text-slate-500 truncate">{activeCollection.description}</p>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-1">
              <button
                type="button"
                onClick={() =>
                  openFlashcardsFor(
                    filteredList,
                    `Flashcards · ${activeCollection.name}`
                  )
                }
                disabled={filteredMcqCount === 0}
                className="px-2 py-1 rounded-lg bg-indigo-100 hover:bg-indigo-200 disabled:opacity-40 text-indigo-800 border border-indigo-200 text-[10px] sm:text-[11px] font-bold flex items-center gap-1 cursor-pointer"
              >
                <Sparkles className="w-3 h-3" />
                <span>Flashcards</span>
              </button>
              <button
                type="button"
                onClick={() => openQuizSetupFor('collection', activeCollection.id)}
                disabled={filteredMcqCount === 0}
                className="px-2 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 disabled:opacity-40 text-amber-900 border border-amber-200 text-[10px] sm:text-[11px] font-bold flex items-center gap-1 cursor-pointer"
              >
                <Play className="w-3 h-3" />
                <span>Quiz</span>
              </button>
              <button
                type="button"
                onClick={() => openEditCollectionModal(activeCollection)}
                className="p-1 rounded-lg bg-indigo-100/70 hover:bg-indigo-200 text-slate-700 cursor-pointer"
                title="Rename collection"
              >
                <Pencil className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => handleDeleteCollection(activeCollection.id)}
                className="p-1 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-700 cursor-pointer"
                title="Delete collection"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          </div>
        )}
      </section>

      {/* 5. Compact Smart Filters, Search & Sorting Workspace */}
      <section className="bg-[#F2EFFF]/95 border border-violet-200/80 rounded-xl sm:rounded-2xl p-2 sm:p-3.5 shadow-sm space-y-2">
        {/* Row 1: Smart Status Filter Chips + Content Type Switch */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-1.5 pb-2 border-b border-violet-200/60">
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-0.5">
            {smartFilterChips.map((chip) => {
              const active = smartFilter === chip.id;
              return (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => setSmartFilter(chip.id)}
                  className={`px-2 py-1 rounded-lg text-[10px] sm:text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1 border ${
                    active
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                      : 'bg-[#E9E6FF] hover:bg-indigo-100 text-slate-700 border-violet-200'
                  }`}
                >
                  <span>{chip.label}</span>
                  <span className={`font-mono text-[10px] tabular-nums ${active ? 'text-indigo-100' : 'text-slate-500'}`}>
                    {chip.count}
                  </span>
                </button>
              );
            })}
          </div>

          {stats.caCount > 0 && (
            <div className="inline-flex items-center p-0.5 rounded-lg bg-violet-100/80 border border-violet-200 shrink-0 self-start md:self-auto">
              {(['all', 'mcq', 'current_affairs'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setItemTypeTab(t)}
                  className={`px-2 py-0.5 rounded-md text-[10px] sm:text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    itemTypeTab === t
                      ? 'bg-[#F6F4FF] text-slate-900 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t === 'all' ? 'All' : t === 'mcq' ? 'MCQs' : 'CA'}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Row 2: Search Input + Sort + Advanced Filters Toggle */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-1.5 sm:gap-2">
          <div className="md:col-span-6 relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Search questions, topics, or notes..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-[#FAF7FF] border border-violet-200/90 rounded-lg sm:rounded-xl pl-8 pr-12 py-1.5 text-xs text-slate-900 placeholder-slate-400 outline-none focus:ring-2 focus:ring-indigo-500 transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>

          <div className="md:col-span-6 flex items-center gap-1.5">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as BookmarkSortOption)}
              className="flex-1 bg-[#FAF7FF] border border-violet-200/90 rounded-lg sm:rounded-xl px-2 py-1.5 text-[11px] sm:text-xs font-semibold text-slate-800 outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
              aria-label="Sort bookmarks"
            >
              <option value="newest">Newest</option>
              <option value="oldest">Oldest</option>
              <option value="alphabetical">A–Z</option>
              <option value="incorrect_first">Incorrect First</option>
              <option value="unattempted_first">Unattempted First</option>
              <option value="difficult_first">Difficult First</option>
              <option value="subject">By Subject</option>
            </select>

            <button
              type="button"
              onClick={() => setShowAdvancedFilters((v) => !v)}
              className={`py-1.5 px-2.5 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-bold border flex items-center justify-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                showAdvancedFilters || selectedSubject || selectedUnit || selectedTopic || selectedDifficulty || selectedDateRange !== 'all' || selectedExam
                  ? 'bg-indigo-100 border-indigo-300 text-indigo-800'
                  : 'bg-[#FAF7FF] hover:bg-indigo-50 border-violet-200/90 text-slate-700'
              }`}
            >
              <SlidersHorizontal className="w-3 h-3" />
              <span>Filters</span>
              {showAdvancedFilters ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            </button>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetAllFilters}
                className="px-2 py-1.5 rounded-lg sm:rounded-xl bg-rose-100/80 hover:bg-rose-200/80 text-rose-700 border border-rose-200 text-[11px] font-bold cursor-pointer whitespace-nowrap shrink-0"
                title="Reset all filters"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Row 3: Collapsible Granular Dropdown Filters (Exam, Subject, Unit, Topic, Difficulty, Date) */}
        <AnimatePresence>
          {showAdvancedFilters && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 pt-2 border-t border-slate-100">
                {availableExams.length > 0 && (
                  <select
                    value={selectedExam}
                    onChange={(e) => setSelectedExam(e.target.value)}
                    className="bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
                  >
                    <option value="">All Exams</option>
                    {availableExams.map((ex) => (
                      <option key={ex} value={ex}>
                        {ex} ({stats.byExam[ex]})
                      </option>
                    ))}
                  </select>
                )}

                {itemTypeTab !== 'current_affairs' && (
                  <select
                    value={selectedSubject}
                    onChange={(e) => {
                      setSelectedSubject(e.target.value);
                      setSelectedUnit('');
                      setSelectedTopic('');
                    }}
                    className="bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
                  >
                    <option value="">All Subjects</option>
                    {availableSubjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.count})
                      </option>
                    ))}
                  </select>
                )}

                {itemTypeTab !== 'current_affairs' && availableUnits.length > 0 && (
                  <select
                    value={selectedUnit}
                    onChange={(e) => {
                      setSelectedUnit(e.target.value);
                      setSelectedTopic('');
                    }}
                    className="bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
                  >
                    <option value="">All Units</option>
                    {availableUnits.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name} ({u.count})
                      </option>
                    ))}
                  </select>
                )}

                {itemTypeTab !== 'current_affairs' && availableTopics.length > 0 && (
                  <select
                    value={selectedTopic}
                    onChange={(e) => setSelectedTopic(e.target.value)}
                    className="bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
                  >
                    <option value="">All Topics</option>
                    {availableTopics.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({t.count})
                      </option>
                    ))}
                  </select>
                )}

                <select
                  value={selectedDifficulty}
                  onChange={(e) => setSelectedDifficulty(e.target.value)}
                  className="bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
                >
                  <option value="">All Difficulties</option>
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard / Difficult</option>
                </select>

                <select
                  value={selectedDateRange}
                  onChange={(e) => setSelectedDateRange(e.target.value as 'all' | '7d' | '30d' | '90d')}
                  className="bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
                >
                  <option value="all">Any Bookmark Date</option>
                  <option value="7d">Last 7 Days</option>
                  <option value="30d">Last 30 Days</option>
                  <option value="90d">Last 90 Days</option>
                </select>

                {itemTypeTab !== 'mcq' && availableMonths.length > 0 && (
                  <select
                    value={selectedMonth}
                    onChange={(e) => setSelectedMonth(e.target.value)}
                    className="bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
                  >
                    <option value="">All Months (CA)</option>
                    {availableMonths.map((m) => (
                      <option key={m} value={m}>
                        {m} ({stats.byMonth[m]})
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      {/* 6. Contextual Bulk Management Bar (Visible ONLY when items are selected) */}
      <AnimatePresence>
        {selectedIds.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="sticky top-2 z-30 bg-gradient-to-r from-indigo-600 via-blue-600 to-violet-600 text-white rounded-2xl px-4 py-3 shadow-xl border border-indigo-400/60 flex flex-wrap items-center justify-between gap-3"
          >
            <div className="flex items-center gap-3">
              <span className="text-xs sm:text-sm font-extrabold tabular-nums">
                {selectedIds.length} Selected
              </span>
              <button
                type="button"
                onClick={handleToggleSelectAllFiltered}
                className="text-xs font-semibold text-amber-200 hover:text-white underline cursor-pointer"
              >
                {allFilteredSelected ? 'Deselect All' : `Select All Filtered (${filteredList.length})`}
              </button>
              <button
                type="button"
                onClick={() => setSelectedIds([])}
                className="text-xs text-indigo-100 hover:text-white cursor-pointer"
              >
                Clear
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowBulkCollectionModal(true)}
                className="px-3 py-1.5 rounded-xl bg-white/20 hover:bg-white/30 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <FolderPlus className="w-3.5 h-3.5 text-amber-400" />
                <span>Add to Collection</span>
              </button>
              <button
                type="button"
                onClick={() => handleBulkMarkStatus('mastered')}
                className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Award className="w-3.5 h-3.5" />
                <span>Mark Mastered</span>
              </button>
              <button
                type="button"
                onClick={() => handleBulkMarkStatus('needs_revision')}
                className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Needs Revision</span>
              </button>
              <button
                type="button"
                onClick={() => openQuizSetupFor('selected')}
                disabled={selectedBookmarksList.filter((b) => b.itemType === 'mcq').length === 0}
                className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Play className="w-3.5 h-3.5 fill-white" />
                <span>Quiz Selected</span>
              </button>
              <button
                type="button"
                onClick={() => setShowConfirmDeleteModal(true)}
                className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Remove</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 7. Bookmarks Content Area OR Distinct Empty States */}
      {bookmarks.length === 0 ? (
        /* Empty State A: Zero Bookmarks Overall */
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white border border-slate-200 rounded-3xl p-8 sm:p-12 text-center shadow-sm max-w-3xl mx-auto space-y-6"
        >
          <div className="max-w-sm mx-auto rounded-2xl overflow-hidden border border-amber-100 bg-gradient-to-br from-amber-50/70 to-indigo-50/70 shadow-2xs">
            {!emptyImgFailed ? (
              <img
                src={EMPTY_ILLUSTRATION_SRC}
                alt="Study desk with notebook, golden bookmark ribbon, and flashcards"
                referrerPolicy="no-referrer"
                onError={() => setEmptyImgFailed(true)}
                className="w-full h-52 object-cover"
              />
            ) : (
              <div className="h-52 flex flex-col items-center justify-center gap-3 p-6">
                <div className="w-16 h-16 rounded-2xl bg-indigo-100 text-indigo-600 flex items-center justify-center">
                  <Bookmark className="w-8 h-8" />
                </div>
                <span className="text-xs font-bold text-slate-600">Personal Revision Library</span>
              </div>
            )}
          </div>

          <div className="space-y-2 max-w-lg mx-auto">
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
              Your Revision Library Is Ready
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Save tricky MCQs and important Current Affairs while practicing. Build custom collections, attach private notes, revise with flashcards, and drill your weak areas in focused bookmark quizzes.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            {onNavigateToPractice && (
              <button
                type="button"
                onClick={onNavigateToPractice}
                className="px-6 py-3 rounded-2xl bg-gradient-to-r from-indigo-600 via-violet-600 to-indigo-600 hover:brightness-105 text-white font-bold text-sm shadow-md flex items-center gap-2 cursor-pointer transition-all"
              >
                <span>Go to Practice & Bookmark Questions</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </motion.div>
      ) : filteredList.length === 0 ? (
        /* Empty State B: Active Filters Returned Zero Results */
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-white border border-slate-200 rounded-3xl p-10 sm:p-14 text-center space-y-4 shadow-sm"
        >
          <div className="w-16 h-16 rounded-2xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center mx-auto">
            <Search className="w-8 h-8" />
          </div>
          <div className="space-y-1.5">
            <h3 className="text-lg sm:text-xl font-extrabold text-slate-900">
              No Bookmarks Match Your Current Filters
            </h3>
            <p className="text-sm text-slate-600 max-w-md mx-auto">
              You have {bookmarks.length} saved bookmark{bookmarks.length === 1 ? '' : 's'}, but none match the active filter combination or search term.
            </p>
          </div>
          <button
            type="button"
            onClick={handleResetAllFilters}
            className="px-5 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold inline-flex items-center gap-2 transition-colors cursor-pointer shadow-sm"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Clear All Filters</span>
          </button>
        </motion.div>
      ) : (
        /* Bookmarks List with Selection Row & Pagination */
        <div className="space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-slate-600">
            <button
              type="button"
              onClick={handleToggleSelectAllFiltered}
              className="inline-flex items-center gap-2 font-bold text-slate-700 hover:text-indigo-700 cursor-pointer select-none"
            >
              {allFilteredSelected ? (
                <CheckSquare className="w-4 h-4 text-indigo-600" />
              ) : (
                <Square className="w-4 h-4 text-slate-400" />
              )}
              <span>Select All Filtered ({filteredList.length})</span>
            </button>

            <div className="font-mono text-slate-500 tabular-nums">
              Showing {(safePage - 1) * ITEMS_PER_PAGE + 1}–
              {Math.min(safePage * ITEMS_PER_PAGE, filteredList.length)} of {filteredList.length}
            </div>
          </div>

          {/* Question Cards */}
          <div className={cardDensity === 'compact' ? 'grid grid-cols-1 xl:grid-cols-2 gap-2 items-start' : 'grid grid-cols-1 xl:grid-cols-2 gap-2.5 sm:gap-3 items-start'}>
            {paginatedList.map((item, idx) => {
              const globalNum = (safePage - 1) * ITEMS_PER_PAGE + idx + 1;
              const isSelected = selectedIds.includes(item.id);
              const isExplExpanded = !!expandedExplanations[item.id];
              const isNoteOpen = openNotesCardId === item.id;
              const currentNoteVal =
                noteDrafts[item.id] !== undefined ? noteDrafts[item.id] : item.notes || '';
              const hasNote = Boolean((item.notes || '').trim() || currentNoteVal.trim());
              const isColMenuOpen = openColMenuCardId === item.id;

              const attempt = item.attemptStatus || 'unattempted';
              const rev = item.revisionStatus || 'none';
              const itemCols = (item.collections || [])
                .map((cId) => collections.find((c) => c.id === cId))
                .filter(Boolean) as BookmarkCollection[];

              return (
                <article
                  key={item.id}
                  className={`rounded-xl sm:rounded-2xl border shadow-xs transition-[transform,box-shadow,border-color] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform lg:hover:scale-[1.005] lg:hover:-translate-y-0.5 lg:hover:shadow-md motion-reduce:transition-none motion-reduce:hover:transform-none ${
                    cardDensity === 'compact' ? 'p-2 sm:p-2.5' : 'p-2.5 sm:p-3.5'
                  } ${
                    isSelected
                      ? 'border-indigo-500 ring-2 ring-indigo-500/20 bg-[#E4ECFF]'
                      : 'bg-[#EFF4FF]/95 border-indigo-200/85 hover:border-indigo-300'
                  }`}
                >
                  <div className="flex items-start gap-1.5 sm:gap-2.5">
                    {/* Selection Checkbox */}
                    <button
                      type="button"
                      onClick={() => handleToggleSelectOne(item.id)}
                      className="mt-0.5 text-slate-400 hover:text-indigo-600 cursor-pointer shrink-0"
                      aria-label={`Select question ${globalNum}`}
                    >
                      {isSelected ? (
                        <CheckSquare className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-indigo-600" />
                      ) : (
                        <Square className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                      )}
                    </button>

                    <div className="flex-1 min-w-0 space-y-1.5">
                      {/* Compact Single-Line Metadata Row */}
                      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[10px] sm:text-[11px]">
                        <div className="flex flex-wrap items-center gap-x-1 gap-y-0.5 text-slate-500 min-w-0">
                          <span className="font-mono font-extrabold text-indigo-700 tabular-nums">
                            #{globalNum}
                          </span>
                          {item.subjectName && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-semibold text-slate-700 truncate max-w-[120px] sm:max-w-none">{item.subjectName}</span>
                            </>
                          )}
                          {item.topicName && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="truncate max-w-[110px] sm:max-w-none">{item.topicName}</span>
                            </>
                          )}
                          <span aria-hidden="true" className="hidden sm:inline">·</span>
                          <span className="font-mono text-[10px] tabular-nums hidden sm:inline">
                            {new Date(item.createdAt).toLocaleDateString()}
                          </span>
                        </div>

                        {/* Status Indicators */}
                        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 shrink-0 text-[10px] font-bold">
                          {item.difficulty && (
                            <span
                              className={`capitalize ${
                                item.difficulty === 'hard'
                                  ? 'text-rose-700'
                                  : item.difficulty === 'medium'
                                  ? 'text-amber-700'
                                  : 'text-sky-700'
                              }`}
                            >
                              {item.difficulty}
                            </span>
                          )}

                          {item.itemType === 'mcq' && (
                            <span
                              className={`inline-flex items-center gap-0.5 ${
                                attempt === 'correct'
                                  ? 'text-emerald-700'
                                  : attempt === 'incorrect'
                                  ? 'text-rose-700'
                                  : 'text-slate-500'
                              }`}
                            >
                              {attempt === 'correct' ? (
                                <CheckCircle2 className="w-3 h-3" />
                              ) : attempt === 'incorrect' ? (
                                <XCircle className="w-3 h-3" />
                              ) : (
                                <Clock className="w-3 h-3" />
                              )}
                              <span>
                                {attempt === 'correct'
                                  ? 'Correct'
                                  : attempt === 'incorrect'
                                  ? 'Wrong'
                                  : 'New'}
                              </span>
                            </span>
                          )}

                          {rev === 'mastered' && (
                            <span className="inline-flex items-center gap-0.5 text-violet-700">
                              <Award className="w-3 h-3" />
                              <span>Mastered</span>
                            </span>
                          )}

                          {(rev === 'needs_revision' || rev === 'difficult') && (
                            <span className="inline-flex items-center gap-0.5 text-amber-700">
                              <AlertCircle className="w-3 h-3" />
                              <span>{rev === 'difficult' ? 'Hard' : 'Revise'}</span>
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Question Content */}
                      {item.itemType === 'mcq' && item.question && (
                        <div className="space-y-1.5">
                          <h3 className="text-xs sm:text-sm font-bold text-slate-900 leading-snug">
                            <MathText text={item.question.questionText} />
                          </h3>

                          {/* Ultra-Compact Answer Options */}
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-[11px] sm:text-xs">
                            {(['A', 'B', 'C', 'D'] as const).map((key) => {
                              const optText = item.question?.options?.[key];
                              if (!optText || !optText.trim()) return null;
                              const isCorrect =
                                String(item.question?.correctOption || '').toUpperCase().trim() === key;
                              const isPrevWrong =
                                item.lastUserAnswer === key && !isCorrect;
                              const isPrevCorrect =
                                item.lastUserAnswer === key && isCorrect;

                              return (
                                <div
                                  key={key}
                                  className={`rounded-lg border flex items-start gap-1.5 px-2 py-1 ${
                                    isCorrect
                                      ? 'bg-[#DCFCE7]/90 border-emerald-300 text-emerald-950 font-semibold'
                                      : isPrevWrong
                                      ? 'bg-[#FFE4E6]/90 border-rose-300 text-rose-950'
                                      : 'bg-[#E4ECFF]/75 border-indigo-200/80 text-slate-700'
                                  }`}
                                >
                                  <span
                                    className={`w-4 h-4 rounded flex items-center justify-center font-bold text-[9px] shrink-0 mt-0.5 ${
                                      isCorrect
                                        ? 'bg-emerald-600 text-white'
                                        : isPrevWrong
                                        ? 'bg-rose-600 text-white'
                                        : 'bg-indigo-200/80 text-indigo-950'
                                    }`}
                                  >
                                    {key}
                                  </span>
                                  <div className="flex-1 min-w-0 leading-snug">
                                    <MathText text={optText} />
                                    {isPrevWrong && (
                                      <span className="block text-[9px] font-bold text-rose-700">
                                        Your answer
                                      </span>
                                    )}
                                    {isPrevCorrect && (
                                      <span className="block text-[9px] font-bold text-emerald-700">
                                        Correct · Your answer
                                      </span>
                                    )}
                                  </div>
                                  {isCorrect && (
                                    <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0 mt-0.5" />
                                  )}
                                  {isPrevWrong && (
                                    <XCircle className="w-3 h-3 text-rose-600 shrink-0 mt-0.5" />
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {item.itemType === 'current_affairs' && item.currentAffairs && (
                        <div className="space-y-1">
                          <h3 className="text-[13px] sm:text-sm font-bold text-slate-900 leading-snug">
                            {item.currentAffairs.title}
                          </h3>
                          <p className="text-[11px] sm:text-xs text-slate-600 line-clamp-2 leading-relaxed">
                            {item.currentAffairs.summary || item.currentAffairs.content}
                          </p>
                        </div>
                      )}

                      {/* Assigned Collections Inline Text */}
                      {itemCols.length > 0 && (
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-slate-600">
                          <span className="font-semibold text-slate-400">Collections:</span>
                          {itemCols.map((col, cIdx) => {
                            const st = getCollectionStyle(col.color);
                            return (
                              <span key={col.id} className="inline-flex items-center gap-1 font-semibold">
                                <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} />
                                <span className={st.text}>{col.name}</span>
                                {cIdx < itemCols.length - 1 && (
                                  <span className="text-slate-300 ml-1" aria-hidden="true">
                                    /
                                  </span>
                                )}
                              </span>
                            );
                          })}
                        </div>
                      )}

                      {/* Expandable Explanation Panel */}
                      {item.itemType === 'mcq' && item.question?.explanation && (
                        <div className="rounded-2xl border border-amber-200/80 bg-amber-50/40 overflow-hidden">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedExplanations((prev) => ({
                                ...prev,
                                [item.id]: !prev[item.id],
                              }))
                            }
                            className="w-full px-3.5 py-2 flex items-center justify-between text-xs font-bold text-amber-900 hover:bg-amber-50/90 transition-colors cursor-pointer"
                          >
                            <span className="inline-flex items-center gap-1.5">
                              <Lightbulb className="w-3.5 h-3.5 text-amber-600" />
                              <span>Explanation</span>
                            </span>
                            {isExplExpanded ? (
                              <ChevronUp className="w-4 h-4 text-amber-700" />
                            ) : (
                              <ChevronDown className="w-4 h-4 text-amber-700" />
                            )}
                          </button>
                          {isExplExpanded && (
                            <div className="px-3.5 pb-3 pt-1 text-xs sm:text-sm text-slate-800 leading-relaxed border-t border-amber-200/60">
                              <MathText text={item.question.explanation} />
                            </div>
                          )}
                        </div>
                      )}

                      {/* Saved Note Preview (when editor is collapsed) */}
                      {!isNoteOpen && hasNote && (
                        <div
                          onClick={() => setOpenNotesCardId(item.id)}
                          className="px-3.5 py-2 rounded-2xl bg-indigo-50/50 border border-indigo-100 text-xs text-slate-700 flex items-start gap-2 cursor-pointer hover:bg-indigo-50 transition-colors"
                        >
                          <StickyNote className="w-3.5 h-3.5 text-indigo-600 shrink-0 mt-0.5" />
                          <p className="line-clamp-2 flex-1">{currentNoteVal}</p>
                        </div>
                      )}

                      {/* Autosaving Private Personal Note Editor */}
                      {isNoteOpen && (
                        <div className="p-3.5 rounded-2xl bg-indigo-50/40 border border-indigo-200 space-y-2">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-bold text-indigo-900 flex items-center gap-1.5">
                              <StickyNote className="w-3.5 h-3.5 text-indigo-600" />
                              Private Note
                            </span>
                            <div className="flex items-center gap-2">
                              <span className="text-[11px] text-slate-500">
                                {noteSaveStatus[item.id] === 'saving'
                                  ? 'Saving...'
                                  : noteSaveStatus[item.id] === 'saved'
                                  ? 'Saved'
                                  : 'Autosaves privately'}
                              </span>
                              <button
                                type="button"
                                onClick={() => setOpenNotesCardId(null)}
                                className="text-slate-400 hover:text-slate-700 cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                          <textarea
                            value={currentNoteVal}
                            onChange={(e) => handleNoteInputChange(item.id, e.target.value)}
                            rows={3}
                            maxLength={2000}
                            placeholder="Add key facts, mnemonics, or mistakes to avoid..."
                            className="w-full rounded-xl border border-indigo-200 bg-white px-3 py-2 text-xs sm:text-sm text-slate-900 placeholder-slate-400 outline-none focus:ring-2 focus:ring-indigo-400"
                          />
                        </div>
                      )}

                      {/* Compact Action Footer Row */}
                      <div className="pt-1.5 border-t border-indigo-200/60 flex flex-wrap items-center justify-between gap-1">
                        <div className="flex flex-wrap items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleSetRevisionStatus(item.id, 'mastered')}
                            className={`px-1.5 py-0.5 sm:px-2 sm:py-1 rounded-md text-[10px] sm:text-[11px] font-bold border transition-colors flex items-center gap-0.5 cursor-pointer ${
                              rev === 'mastered'
                                ? 'bg-emerald-600 text-white border-emerald-600'
                                : 'bg-[#E5ECFF] hover:bg-emerald-100 text-slate-700 hover:text-emerald-800 border-indigo-200/80'
                            }`}
                          >
                            <Award className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                            <span>Mastered</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleSetRevisionStatus(item.id, 'needs_revision')}
                            className={`px-1.5 py-0.5 sm:px-2 sm:py-1 rounded-md text-[10px] sm:text-[11px] font-bold border transition-colors flex items-center gap-0.5 cursor-pointer ${
                              rev === 'needs_revision'
                                ? 'bg-amber-500 text-slate-950 border-amber-500'
                                : 'bg-[#E5ECFF] hover:bg-amber-100 text-slate-700 hover:text-amber-900 border-indigo-200/80'
                            }`}
                          >
                            <RefreshCw className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                            <span>Revise</span>
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setOpenNotesCardId(isNoteOpen ? null : item.id)
                            }
                            className={`px-1.5 py-0.5 sm:px-2 sm:py-1 rounded-md text-[10px] sm:text-[11px] font-bold border transition-colors flex items-center gap-0.5 cursor-pointer ${
                              isNoteOpen || hasNote
                                ? 'bg-indigo-100 text-indigo-800 border-indigo-300'
                                : 'bg-[#E5ECFF] hover:bg-indigo-100 text-slate-700 border-indigo-200/80'
                            }`}
                          >
                            <StickyNote className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                            <span>{hasNote ? 'Edit' : 'Note'}</span>
                          </button>

                          {/* Collections Popover Trigger */}
                          <div className="relative">
                            <button
                              type="button"
                              onClick={() =>
                                setOpenColMenuCardId(isColMenuOpen ? null : item.id)
                              }
                              className={`px-1.5 py-0.5 sm:px-2 sm:py-1 rounded-md text-[10px] sm:text-[11px] font-bold border transition-colors flex items-center gap-0.5 cursor-pointer ${
                                isColMenuOpen
                                  ? 'bg-indigo-600 text-white border-indigo-600'
                                  : 'bg-[#E5ECFF] hover:bg-indigo-100 text-slate-700 border-indigo-200/80'
                              }`}
                            >
                              <Layers className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                              <span>Lists</span>
                            </button>

                            {isColMenuOpen && (
                              <div className="absolute left-0 bottom-full mb-2 w-48 bg-[#F4F7FF] border border-indigo-200 rounded-xl shadow-xl p-2 z-30 space-y-1">
                                <div className="px-2 py-0.5 text-[10px] font-bold text-slate-500 flex items-center justify-between">
                                  <span>Assign Collections</span>
                                  <button
                                    type="button"
                                    onClick={() => setOpenColMenuCardId(null)}
                                    className="text-slate-400 hover:text-slate-700 cursor-pointer"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                                {collections.map((col) => {
                                  const checked = (item.collections || []).includes(col.id);
                                  const st = getCollectionStyle(col.color);
                                  return (
                                    <button
                                      key={col.id}
                                      type="button"
                                      onClick={() => handleToggleCollectionOnCard(item.id, col.id)}
                                      className={`w-full px-2 py-1 rounded-lg text-[11px] font-semibold flex items-center justify-between transition-colors cursor-pointer ${
                                        checked
                                          ? 'bg-indigo-100 text-indigo-900'
                                          : 'hover:bg-indigo-50 text-slate-700'
                                      }`}
                                    >
                                      <span className="flex items-center gap-1.5 truncate">
                                        <span className={`w-2 h-2 rounded-full shrink-0 ${st.dot}`} />
                                        <span className="truncate">{col.name}</span>
                                      </span>
                                      {checked && <Check className="w-3 h-3 text-indigo-600 shrink-0" />}
                                    </button>
                                  );
                                })}
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenColMenuCardId(null);
                                    openCreateCollectionModal();
                                  }}
                                  className="w-full px-2 py-1 rounded-lg text-[11px] font-bold text-indigo-700 hover:bg-indigo-50 flex items-center gap-1 border-t border-indigo-100 mt-1 pt-1 cursor-pointer"
                                >
                                  <Plus className="w-3 h-3" />
                                  <span>New Collection</span>
                                </button>
                              </div>
                            )}
                          </div>

                          {/* Difficulty Quick Selector */}
                          {item.itemType === 'mcq' && (
                            <select
                              value={item.difficulty || ''}
                              onChange={(e) => {
                                const val = e.target.value as BookmarkDifficulty;
                                if (val) handleSetDifficulty(item.id, val);
                              }}
                              className="px-1 py-0.5 sm:px-1.5 sm:py-1 rounded-md text-[10px] sm:text-[11px] font-semibold bg-[#E5ECFF] border border-indigo-200/80 text-slate-700 outline-none cursor-pointer"
                              aria-label="Set difficulty"
                            >
                              <option value="">Level</option>
                              <option value="easy">Easy</option>
                              <option value="medium">Medium</option>
                              <option value="hard">Hard</option>
                            </select>
                          )}
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setPreviewBookmark(item)}
                            className="px-1.5 py-0.5 sm:px-2 sm:py-1 rounded-md bg-[#E5ECFF] hover:bg-indigo-100 text-slate-800 border border-indigo-200/80 text-[10px] sm:text-[11px] font-bold flex items-center gap-0.5 transition-colors cursor-pointer"
                          >
                            <BookOpen className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-indigo-600" />
                            <span>View</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleSingleDelete(item.id)}
                            className="px-1.5 py-0.5 sm:px-2 sm:py-1 rounded-md bg-rose-100/80 hover:bg-rose-200/80 text-rose-700 border border-rose-200 text-[10px] sm:text-[11px] font-bold flex items-center gap-0.5 transition-colors cursor-pointer"
                            title="Remove Bookmark"
                          >
                            <Trash2 className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                            <span className="hidden sm:inline">Remove</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Pagination Controls for Fast Large Libraries */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-3 px-1">
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={safePage === 1}
                className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 disabled:opacity-40 border border-slate-300 text-xs font-bold text-slate-800 flex items-center gap-1.5 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Previous</span>
              </button>

              <span className="text-xs font-mono font-bold text-slate-600 tabular-nums">
                Page {safePage} of {totalPages}
              </span>

              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={safePage === totalPages}
                className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 disabled:opacity-40 border border-slate-300 text-xs font-bold text-slate-800 flex items-center gap-1.5 cursor-pointer"
              >
                <span>Next</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* Create / Edit Collection Modal */}
      <AnimatePresence>
        {collectionModalMode && (
          <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
            <motion.form
              onSubmit={handleSaveCollectionModal}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white border border-slate-200 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-extrabold text-slate-900">
                  {collectionModalMode === 'create' ? 'Create Bookmark Collection' : 'Edit Collection'}
                </h3>
                <button
                  type="button"
                  onClick={() => setCollectionModalMode(null)}
                  className="p-1.5 rounded-xl bg-slate-100 text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">Collection Name</label>
                <input
                  type="text"
                  required
                  maxLength={48}
                  value={collectionNameInput}
                  onChange={(e) => setCollectionNameInput(e.target.value)}
                  placeholder="e.g., Polity Articles, Economy Formulas"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              {collectionModalMode === 'create' && (
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">Short Description (Optional)</label>
                  <input
                    type="text"
                    maxLength={120}
                    value={collectionDescInput}
                    onChange={(e) => setCollectionDescInput(e.target.value)}
                    placeholder="What will you revise in this list?"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              )}

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700">Color Theme</label>
                <div className="flex flex-wrap gap-2">
                  {COLLECTION_COLOR_OPTIONS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setCollectionColorInput(c.id)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold border flex items-center gap-1.5 cursor-pointer ${
                        collectionColorInput === c.id
                          ? 'border-slate-900 ring-2 ring-indigo-500/30 bg-slate-50'
                          : 'border-slate-200 bg-white'
                      }`}
                    >
                      <span className={`w-2.5 h-2.5 rounded-full ${c.dot}`} />
                      <span>{c.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCollectionModalMode(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer"
                >
                  {collectionModalMode === 'create' ? 'Create Collection' : 'Save Changes'}
                </button>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>

      {/* Bulk Move to Collection Modal */}
      <AnimatePresence>
        {showBulkCollectionModal && (
          <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white border border-slate-200 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-extrabold text-slate-900">
                  Add {selectedIds.length} Bookmarks to Collection
                </h3>
                <button
                  type="button"
                  onClick={() => setShowBulkCollectionModal(false)}
                  className="p-1.5 rounded-xl bg-slate-100 text-slate-600 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {collections.map((col) => {
                  const st = getCollectionStyle(col.color);
                  return (
                    <button
                      key={col.id}
                      type="button"
                      onClick={() => handleBulkAddToCollection(col.id)}
                      className="w-full p-3 rounded-2xl border border-slate-200 hover:border-indigo-400 hover:bg-indigo-50/40 flex items-center justify-between text-left transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className={`w-3 h-3 rounded-full ${st.dot}`} />
                        <div>
                          <div className="text-sm font-bold text-slate-900">{col.name}</div>
                          {col.description && (
                            <div className="text-[11px] text-slate-500">{col.description}</div>
                          )}
                        </div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-slate-400" />
                    </button>
                  );
                })}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Full Detail Preview Modal */}
      <AnimatePresence>
        {previewBookmark && (
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-md z-50 flex items-center justify-center p-4 overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 16 }}
              className="bg-white border border-slate-200 rounded-3xl max-w-2xl w-full p-6 sm:p-8 space-y-5 shadow-2xl relative max-h-[90vh] overflow-y-auto"
            >
              <button
                type="button"
                onClick={() => setPreviewBookmark(null)}
                className="absolute top-5 right-5 p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              {previewBookmark.itemType === 'mcq' && previewBookmark.question && (
                <div className="space-y-4">
                  <div className="text-xs text-slate-500 flex flex-wrap items-center gap-1.5 pr-8">
                    <span className="font-bold text-indigo-700">Bookmarked MCQ</span>
                    {previewBookmark.subjectName && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{previewBookmark.subjectName}</span>
                      </>
                    )}
                    {previewBookmark.topicName && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{previewBookmark.topicName}</span>
                      </>
                    )}
                  </div>
                  <h3 className="text-base sm:text-lg font-extrabold text-slate-900 leading-relaxed">
                    <MathText text={previewBookmark.question.questionText} />
                  </h3>

                  <div className="space-y-2.5">
                    {(['A', 'B', 'C', 'D'] as const).map((key) => {
                      const text = previewBookmark.question?.options[key];
                      if (!text) return null;
                      const isCorrect = previewBookmark.question?.correctOption === key;
                      const isPrevWrong = previewBookmark.lastUserAnswer === key && !isCorrect;

                      return (
                        <div
                          key={key}
                          className={`p-3.5 rounded-2xl border flex items-start gap-3 ${
                            isCorrect
                              ? 'bg-emerald-50 border-emerald-300 text-emerald-950 font-semibold'
                              : isPrevWrong
                              ? 'bg-rose-50 border-rose-300 text-rose-950'
                              : 'bg-slate-50 border-slate-200 text-slate-800'
                          }`}
                        >
                          <span
                            className={`w-6 h-6 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 ${
                              isCorrect
                                ? 'bg-emerald-600 text-white'
                                : isPrevWrong
                                ? 'bg-rose-600 text-white'
                                : 'bg-slate-200 text-slate-700'
                            }`}
                          >
                            {key}
                          </span>
                          <div className="text-sm flex-1">
                            <MathText text={text} />
                          </div>
                          {isCorrect && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />}
                          {isPrevWrong && <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />}
                        </div>
                      );
                    })}
                  </div>

                  {previewBookmark.question.explanation && (
                    <div className="p-4 bg-amber-50/70 border border-amber-200 rounded-2xl space-y-1.5">
                      <span className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
                        <Lightbulb className="w-4 h-4 text-amber-600" /> Detailed Explanation
                      </span>
                      <div className="text-sm text-slate-800 leading-relaxed">
                        <MathText text={previewBookmark.question.explanation} />
                      </div>
                    </div>
                  )}

                  {previewBookmark.notes && (
                    <div className="p-4 bg-indigo-50/60 border border-indigo-200 rounded-2xl space-y-1">
                      <span className="text-xs font-bold text-indigo-900 flex items-center gap-1.5">
                        <StickyNote className="w-3.5 h-3.5 text-indigo-600" /> Personal Note
                      </span>
                      <p className="text-sm text-slate-800 whitespace-pre-wrap">{previewBookmark.notes}</p>
                    </div>
                  )}
                </div>
              )}

              {previewBookmark.itemType === 'current_affairs' && previewBookmark.currentAffairs && (
                <div className="space-y-4">
                  <div className="text-xs font-bold text-cyan-800">
                    Saved Current Affairs {previewBookmark.month ? `· ${previewBookmark.month}` : ''}
                  </div>
                  <h3 className="text-xl font-extrabold text-slate-900">
                    {previewBookmark.currentAffairs.title}
                  </h3>
                  <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
                    {previewBookmark.currentAffairs.content || previewBookmark.currentAffairs.summary}
                  </p>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Bulk Delete Confirmation Modal */}
      <AnimatePresence>
        {showConfirmDeleteModal && (
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white border border-rose-200 rounded-3xl max-w-md w-full p-6 text-center space-y-4 shadow-2xl"
            >
              <div className="w-14 h-14 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto">
                <AlertTriangle className="w-7 h-7" />
              </div>
              <h3 className="text-lg font-extrabold text-slate-900">Remove Selected Bookmarks?</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                This will permanently remove <strong className="text-slate-900">{selectedIds.length}</strong> bookmark{selectedIds.length === 1 ? '' : 's'} and their notes from your revision library.
              </p>
              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowConfirmDeleteModal(false)}
                  className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs sm:text-sm font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleBulkDelete}
                  className="px-5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs sm:text-sm font-bold cursor-pointer shadow-sm"
                >
                  Remove ({selectedIds.length})
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Bookmark Flashcard Revision Mode */}
      <BookmarkFlashcardMode
        isOpen={isFlashcardOpen}
        onClose={() => setIsFlashcardOpen(false)}
        bookmarks={flashcardSourceBookmarks || filteredList}
        title={flashcardTitle}
        filterKey={`${selectedCollectionId || 'all'}_${smartFilter}_${selectedSubject || 'all'}`}
        userId={userId}
        onRateBookmark={handleSetRevisionStatus}
        onSaveNote={handleSaveNoteImmediate}
      />

      {/* Bookmark Quiz Setup & Practice Engine Launcher */}
      <BookmarkPracticeModal
        isOpen={isQuizModalOpen}
        onClose={() => setIsQuizModalOpen(false)}
        bookmarks={filteredList}
        allBookmarks={bookmarks}
        selectedBookmarks={selectedBookmarksList}
        collections={collections}
        initialScope={quizModalScope}
        initialCollectionId={quizModalCollectionId}
        title="Bookmark Practice Quiz Studio"
        onLaunchQuiz={onLaunchBookmarkQuiz}
      />
    </div>
  );
};
