/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  BookmarkItem,
  BookmarkCollection,
  BookmarkRevisionActivity,
  BookmarkFlashcardSession,
  BookmarkRevisionStatus,
  BookmarkDifficulty,
  Question,
  CurrentAffairsItem,
  AppConfig,
} from '../types';
import { auth } from '../lib/firebase';
import {
  fetchBookmarksFromFirestore,
  saveBookmarkToFirestore,
  deleteBookmarkFromFirestore,
} from './firestoreService';

const LOCAL_STORAGE_KEY = 'app_user_bookmarks_v1';
const COLLECTIONS_KEY_PREFIX = 'aspirant_bookmark_collections_v1_';
const ACTIVITY_KEY_PREFIX = 'aspirant_bookmark_activity_v1_';
const FLASHCARD_SESSION_PREFIX = 'aspirant_bookmark_flashcard_session_v1_';

export const BOOKMARKS_CHANGED_EVENT = 'aspirant_bookmarks_changed';

export const DEFAULT_BOOKMARK_COLLECTIONS: BookmarkCollection[] = [
  {
    id: 'col_important',
    name: 'Important',
    color: 'amber',
    description: 'High-yield exam questions to prioritize',
    isDefault: true,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'col_difficult',
    name: 'Difficult Questions',
    color: 'rose',
    description: 'Tricky concepts that require deeper practice',
    isDefault: true,
    createdAt: '2026-01-01T00:00:01.000Z',
  },
  {
    id: 'col_last_minute',
    name: 'Last Minute Revision',
    color: 'indigo',
    description: 'Quick-scan points before exam day',
    isDefault: true,
    createdAt: '2026-01-01T00:00:02.000Z',
  },
  {
    id: 'col_needs_revisit',
    name: 'Needs Revisit',
    color: 'cyan',
    description: 'Questions to come back to after studying theory',
    isDefault: true,
    createdAt: '2026-01-01T00:00:03.000Z',
  },
];

function getEffectiveUid(fallbackUserId?: string): string {
  const storedUid =
    typeof window !== 'undefined'
      ? localStorage.getItem('aspirant_user_uid') || localStorage.getItem('aspirant_user_email') || ''
      : '';
  return auth.currentUser?.uid || fallbackUserId || storedUid || 'guest';
}

function getLocalDateString(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function emitBookmarksChanged(updated: BookmarkItem[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.dispatchEvent(new CustomEvent(BOOKMARKS_CHANGED_EVENT, { detail: updated }));
  } catch {
    // ignore event errors
  }
}

export function getLocalBookmarks(): BookmarkItem[] {
  try {
    const data = localStorage.getItem(LOCAL_STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  } catch (err) {
    console.error('Error reading local bookmarks:', err);
    return [];
  }
}

export function saveLocalBookmarks(bookmarks: BookmarkItem[]): void {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(bookmarks));
  } catch (err) {
    console.error('Error saving local bookmarks:', err);
  }
}

/**
 * Hydrate attempt info from saved local practice history if a bookmark does not yet have explicit attempt status.
 * Never fabricates data — only reads real user practice records stored in localStorage.
 */
function hydrateBookmarksFromPracticeHistory(bookmarks: BookmarkItem[]): BookmarkItem[] {
  if (typeof window === 'undefined' || bookmarks.length === 0) return bookmarks;
  try {
    const rawHistory = localStorage.getItem('aspirant_practice_history');
    if (!rawHistory) return bookmarks;
    const history = JSON.parse(rawHistory);
    if (!Array.isArray(history) || history.length === 0) return bookmarks;

    const answerHistoryMap = new Map<
      string,
      { lastAns: 'A' | 'B' | 'C' | 'D'; attempts: number; correct: number; wrong: number }
    >();

    // Build real answer counts for each bookmarked question ID
    const qLookup = new Map<string, string>();
    bookmarks.forEach((b) => {
      if (b.itemType === 'mcq' && b.question?.id && b.question?.correctOption) {
        qLookup.set(b.question.id, String(b.question.correctOption).toUpperCase().trim());
      }
    });

    history.forEach((entry: any) => {
      if (!entry?.answers || typeof entry.answers !== 'object') return;
      Object.entries(entry.answers).forEach(([qId, ans]) => {
        const correctOpt = qLookup.get(qId);
        if (!correctOpt) return;
        const cleanAns = String(ans || '').toUpperCase().trim() as 'A' | 'B' | 'C' | 'D';
        if (!['A', 'B', 'C', 'D'].includes(cleanAns)) return;
        const curr = answerHistoryMap.get(qId) || { lastAns: cleanAns, attempts: 0, correct: 0, wrong: 0 };
        curr.lastAns = cleanAns;
        curr.attempts += 1;
        if (cleanAns === correctOpt) curr.correct += 1;
        else curr.wrong += 1;
        answerHistoryMap.set(qId, curr);
      });
    });

    return bookmarks.map((b) => {
      if (b.itemType !== 'mcq' || !b.question?.id) return b;
      // Only fill when bookmark itself has no explicit attempt record yet
      if (b.attemptCount && b.attemptCount > 0) return b;
      const hist = answerHistoryMap.get(b.question.id);
      if (!hist) return b;
      const correctOpt = String(b.question.correctOption || '').toUpperCase().trim();
      return {
        ...b,
        attemptStatus: hist.lastAns === correctOpt ? 'correct' : 'incorrect',
        lastUserAnswer: hist.lastAns,
        attemptCount: hist.attempts,
        correctCount: hist.correct,
        wrongCount: hist.wrong,
      };
    });
  } catch {
    return bookmarks;
  }
}

export function normalizeBookmarkItem(item: BookmarkItem): BookmarkItem {
  return {
    ...item,
    collections: Array.isArray(item.collections) ? item.collections : [],
    revisionStatus: item.revisionStatus || 'none',
    attemptStatus: item.attemptStatus || 'unattempted',
    attemptCount: Number(item.attemptCount || 0),
    correctCount: Number(item.correctCount || 0),
    wrongCount: Number(item.wrongCount || 0),
    revisionCount: Number(item.revisionCount || 0),
    notes: typeof item.notes === 'string' ? item.notes : '',
  };
}

export async function fetchBookmarks(userId: string, appId?: string): Promise<BookmarkItem[]> {
  const effectiveUserId = auth.currentUser?.uid || userId;
  const remote = await fetchBookmarksFromFirestore(effectiveUserId, appId);
  const local = getLocalBookmarks().filter(
    (b) => (!effectiveUserId || b.userId === effectiveUserId) && (!appId || b.appId === appId || b.appId === 'all')
  );

  // Merge remote and local without duplicates (prefer newer updatedAt or richer local revision state)
  const map = new Map<string, BookmarkItem>();
  [...local, ...remote].forEach((raw) => {
    const item = normalizeBookmarkItem(raw);
    const existing = map.get(item.id);
    if (!existing) {
      map.set(item.id, item);
      return;
    }
    const existingTime = new Date(existing.updatedAt || existing.createdAt).getTime();
    const incomingTime = new Date(item.updatedAt || item.createdAt).getTime();
    const merged: BookmarkItem =
      incomingTime >= existingTime
        ? {
            ...existing,
            ...item,
            notes: item.notes || existing.notes || '',
            collections: item.collections && item.collections.length > 0 ? item.collections : existing.collections || [],
          }
        : {
            ...item,
            ...existing,
            notes: existing.notes || item.notes || '',
            collections: existing.collections && existing.collections.length > 0 ? existing.collections : item.collections || [],
          };
    map.set(item.id, merged);
  });

  const merged = hydrateBookmarksFromPracticeHistory(
    Array.from(map.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    )
  );

  saveLocalBookmarks(merged);
  return merged;
}

export function isBookmarked(bookmarks: BookmarkItem[], itemType: 'mcq' | 'current_affairs', itemId: string): boolean {
  if (!bookmarks || !Array.isArray(bookmarks)) return false;
  return bookmarks.some((b) => b.itemType === itemType && b.itemId === itemId);
}

export async function toggleBookmarkMCQ(params: {
  userId: string;
  appId: string;
  question: Question;
  currentBookmarks: BookmarkItem[];
  appConfig?: AppConfig;
  selectedAnswer?: 'A' | 'B' | 'C' | 'D';
  difficulty?: BookmarkDifficulty;
}): Promise<{ updatedBookmarks: BookmarkItem[]; isBookmarkedNow: boolean }> {
  const { userId, appId, question, currentBookmarks, appConfig, selectedAnswer, difficulty } = params;
  const effectiveUserId = auth.currentUser?.uid || userId;
  const bookmarkId = `${effectiveUserId}_mcq_${question.id}`;
  const existing = currentBookmarks.find(
    (b) => b.id === bookmarkId || (b.itemType === 'mcq' && b.itemId === question.id)
  );

  if (existing) {
    const updated = currentBookmarks.filter((b) => b.id !== existing.id);
    saveLocalBookmarks(updated);
    emitBookmarksChanged(updated);
    await deleteBookmarkFromFirestore(existing.id);
    return { updatedBookmarks: updated, isBookmarkedNow: false };
  } else {
    let subjectName = '';
    let unitName = '';
    let topicName = '';

    if (appConfig?.syllabus) {
      const subj = appConfig.syllabus.find((s) => s.id === question.subjectId);
      if (subj) {
        subjectName = subj.name;
        const unit = subj.units?.find((u) => u.id === question.unitId);
        if (unit) {
          unitName = unit.name;
          const topic = unit.topics?.find((t) => t.id === question.topicId);
          if (topic) topicName = topic.name;
        }
      }
    }

    const correctOpt = String(question.correctOption || '').toUpperCase().trim();
    const hasAnswer = selectedAnswer && ['A', 'B', 'C', 'D'].includes(selectedAnswer);
    const isCorrect = hasAnswer ? selectedAnswer === correctOpt : false;

    const newBookmark: BookmarkItem = {
      id: bookmarkId,
      userId: effectiveUserId,
      appId,
      itemType: 'mcq',
      itemId: question.id,
      question,
      examName: appConfig?.name || '',
      subjectId: question.subjectId,
      subjectName,
      unitId: question.unitId,
      unitName,
      topicId: question.topicId,
      topicName,
      category: question.category,
      difficulty,
      collections: [],
      revisionStatus: hasAnswer && !isCorrect ? 'needs_revision' : 'none',
      attemptStatus: hasAnswer ? (isCorrect ? 'correct' : 'incorrect') : 'unattempted',
      lastUserAnswer: hasAnswer ? selectedAnswer : undefined,
      attemptCount: hasAnswer ? 1 : 0,
      correctCount: hasAnswer && isCorrect ? 1 : 0,
      wrongCount: hasAnswer && !isCorrect ? 1 : 0,
      revisionCount: 0,
      notes: '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    // Prevent duplicates strictly by itemType + itemId
    const deduped = currentBookmarks.filter(
      (b) => !(b.itemType === 'mcq' && b.itemId === question.id)
    );
    const updated = [newBookmark, ...deduped];
    saveLocalBookmarks(updated);
    emitBookmarksChanged(updated);
    await saveBookmarkToFirestore(newBookmark);
    return { updatedBookmarks: updated, isBookmarkedNow: true };
  }
}

export async function toggleBookmarkCA(params: {
  userId: string;
  appId: string;
  caItem: CurrentAffairsItem;
  currentBookmarks: BookmarkItem[];
}): Promise<{ updatedBookmarks: BookmarkItem[]; isBookmarkedNow: boolean }> {
  const { userId, appId, caItem, currentBookmarks } = params;
  const effectiveUserId = auth.currentUser?.uid || userId;
  const bookmarkId = `${effectiveUserId}_ca_${caItem.id}`;
  const existing = currentBookmarks.find(
    (b) => b.id === bookmarkId || (b.itemType === 'current_affairs' && b.itemId === caItem.id)
  );

  if (existing) {
    const updated = currentBookmarks.filter((b) => b.id !== existing.id);
    saveLocalBookmarks(updated);
    emitBookmarksChanged(updated);
    await deleteBookmarkFromFirestore(existing.id);
    return { updatedBookmarks: updated, isBookmarkedNow: false };
  } else {
    const newBookmark: BookmarkItem = {
      id: bookmarkId,
      userId: effectiveUserId,
      appId,
      itemType: 'current_affairs',
      itemId: caItem.id,
      currentAffairs: caItem,
      month: caItem.month,
      category: caItem.category,
      collections: [],
      revisionStatus: 'none',
      attemptStatus: 'unattempted',
      notes: '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const deduped = currentBookmarks.filter(
      (b) => !(b.itemType === 'current_affairs' && b.itemId === caItem.id)
    );
    const updated = [newBookmark, ...deduped];
    saveLocalBookmarks(updated);
    emitBookmarksChanged(updated);
    await saveBookmarkToFirestore(newBookmark);
    return { updatedBookmarks: updated, isBookmarkedNow: true };
  }
}

export async function removeBookmarks(ids: string[], currentBookmarks: BookmarkItem[]): Promise<BookmarkItem[]> {
  const idSet = new Set(ids);
  const updated = currentBookmarks.filter((b) => !idSet.has(b.id));
  saveLocalBookmarks(updated);
  emitBookmarksChanged(updated);
  for (const id of ids) {
    await deleteBookmarkFromFirestore(id);
  }
  return updated;
}

export async function updateBookmarkMeta(
  bookmarkId: string,
  patch: Partial<BookmarkItem>,
  currentBookmarks: BookmarkItem[]
): Promise<BookmarkItem[]> {
  const nowIso = new Date().toISOString();
  let targetUpdated: BookmarkItem | null = null;
  const updated = currentBookmarks.map((b) => {
    if (b.id !== bookmarkId) return b;
    targetUpdated = normalizeBookmarkItem({
      ...b,
      ...patch,
      updatedAt: nowIso,
    });
    return targetUpdated;
  });

  saveLocalBookmarks(updated);
  emitBookmarksChanged(updated);

  if (targetUpdated) {
    await saveBookmarkToFirestore(targetUpdated);
  }
  return updated;
}

export async function bulkUpdateBookmarks(
  ids: string[],
  updater: (item: BookmarkItem) => Partial<BookmarkItem>,
  currentBookmarks: BookmarkItem[]
): Promise<BookmarkItem[]> {
  const idSet = new Set(ids);
  const nowIso = new Date().toISOString();
  const changedItems: BookmarkItem[] = [];

  const updated = currentBookmarks.map((b) => {
    if (!idSet.has(b.id)) return b;
    const next = normalizeBookmarkItem({
      ...b,
      ...updater(b),
      updatedAt: nowIso,
    });
    changedItems.push(next);
    return next;
  });

  saveLocalBookmarks(updated);
  emitBookmarksChanged(updated);

  for (const item of changedItems) {
    await saveBookmarkToFirestore(item);
  }
  return updated;
}

export async function recordBookmarkAttempt(
  questionId: string,
  selectedOption: 'A' | 'B' | 'C' | 'D',
  isCorrect: boolean,
  currentBookmarks: BookmarkItem[],
  userId?: string
): Promise<BookmarkItem[]> {
  const target = currentBookmarks.find(
    (b) => b.itemType === 'mcq' && (b.itemId === questionId || b.question?.id === questionId)
  );
  if (!target) return currentBookmarks;

  const nowIso = new Date().toISOString();
  const nextCorrectCount = Number(target.correctCount || 0) + (isCorrect ? 1 : 0);
  const nextWrongCount = Number(target.wrongCount || 0) + (isCorrect ? 0 : 1);
  const nextRevisionStatus: BookmarkRevisionStatus = isCorrect
    ? target.revisionStatus === 'needs_revision' && nextCorrectCount >= 2
      ? 'mastered'
      : target.revisionStatus || 'none'
    : 'needs_revision';

  logRevisionActivity({ revisedDelta: 1, quizDelta: 1, masteredDelta: nextRevisionStatus === 'mastered' && target.revisionStatus !== 'mastered' ? 1 : 0 }, userId);

  return updateBookmarkMeta(
    target.id,
    {
      attemptStatus: isCorrect ? 'correct' : 'incorrect',
      lastUserAnswer: selectedOption,
      attemptCount: Number(target.attemptCount || 0) + 1,
      correctCount: nextCorrectCount,
      wrongCount: nextWrongCount,
      revisionCount: Number(target.revisionCount || 0) + 1,
      revisionStatus: nextRevisionStatus,
      lastRevisedAt: nowIso,
    },
    currentBookmarks
  );
}

// ---------------------------------------------------------------------------
// Custom Bookmark Collections (User-Scoped Persistence)
// ---------------------------------------------------------------------------
export function getBookmarkCollections(userId?: string): BookmarkCollection[] {
  const uid = getEffectiveUid(userId);
  const key = `${COLLECTIONS_KEY_PREFIX}${uid}`;
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
    // Seed suggested default collections on first visit only
    localStorage.setItem(key, JSON.stringify(DEFAULT_BOOKMARK_COLLECTIONS));
    return DEFAULT_BOOKMARK_COLLECTIONS;
  } catch {
    return DEFAULT_BOOKMARK_COLLECTIONS;
  }
}

export function saveBookmarkCollections(collections: BookmarkCollection[], userId?: string): void {
  const uid = getEffectiveUid(userId);
  try {
    localStorage.setItem(`${COLLECTIONS_KEY_PREFIX}${uid}`, JSON.stringify(collections));
  } catch (err) {
    console.error('Error saving bookmark collections:', err);
  }
}

export function createBookmarkCollection(
  name: string,
  color: string,
  description: string,
  existing: BookmarkCollection[],
  userId?: string
): BookmarkCollection[] {
  const trimmed = name.trim();
  if (!trimmed) return existing;
  const newCol: BookmarkCollection = {
    id: `col_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    name: trimmed.slice(0, 48),
    color: color || 'indigo',
    description: description.trim().slice(0, 140),
    isDefault: false,
    createdAt: new Date().toISOString(),
  };
  const next = [...existing, newCol];
  saveBookmarkCollections(next, userId);
  return next;
}

export function renameBookmarkCollection(
  collectionId: string,
  newName: string,
  newColor: string | undefined,
  existing: BookmarkCollection[],
  userId?: string
): BookmarkCollection[] {
  const trimmed = newName.trim();
  if (!trimmed) return existing;
  const next = existing.map((c) =>
    c.id === collectionId
      ? { ...c, name: trimmed.slice(0, 48), color: newColor || c.color }
      : c
  );
  saveBookmarkCollections(next, userId);
  return next;
}

export async function deleteBookmarkCollection(
  collectionId: string,
  existingCollections: BookmarkCollection[],
  currentBookmarks: BookmarkItem[],
  userId?: string
): Promise<{ collections: BookmarkCollection[]; bookmarks: BookmarkItem[] }> {
  const nextCollections = existingCollections.filter((c) => c.id !== collectionId);
  saveBookmarkCollections(nextCollections, userId);

  const affectedIds = currentBookmarks
    .filter((b) => Array.isArray(b.collections) && b.collections.includes(collectionId))
    .map((b) => b.id);

  const nextBookmarks =
    affectedIds.length > 0
      ? await bulkUpdateBookmarks(
          affectedIds,
          (item) => ({
            collections: (item.collections || []).filter((id) => id !== collectionId),
          }),
          currentBookmarks
        )
      : currentBookmarks;

  return { collections: nextCollections, bookmarks: nextBookmarks };
}

// ---------------------------------------------------------------------------
// Revision Activity Log & Smart Analytics (100% Real Activity Data)
// ---------------------------------------------------------------------------
export function getRevisionActivityLog(userId?: string): BookmarkRevisionActivity[] {
  const uid = getEffectiveUid(userId);
  try {
    const raw = localStorage.getItem(`${ACTIVITY_KEY_PREFIX}${uid}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function logRevisionActivity(
  deltas: { revisedDelta?: number; quizDelta?: number; masteredDelta?: number },
  userId?: string
): BookmarkRevisionActivity[] {
  const uid = getEffectiveUid(userId);
  const today = getLocalDateString();
  const list = getRevisionActivityLog(uid);
  const idx = list.findIndex((item) => item.date === today);

  if (idx >= 0) {
    list[idx] = {
      ...list[idx],
      revisedCount: list[idx].revisedCount + (deltas.revisedDelta || 0),
      quizCount: list[idx].quizCount + (deltas.quizDelta || 0),
      masteredCount: list[idx].masteredCount + (deltas.masteredDelta || 0),
    };
  } else {
    list.push({
      date: today,
      revisedCount: deltas.revisedDelta || 0,
      quizCount: deltas.quizDelta || 0,
      masteredCount: deltas.masteredDelta || 0,
    });
  }

  // Keep last 90 days cleanly
  const trimmed = list.slice(-90);
  try {
    localStorage.setItem(`${ACTIVITY_KEY_PREFIX}${uid}`, JSON.stringify(trimmed));
  } catch {
    // ignore
  }
  return trimmed;
}

export interface RevisionAnalyticsSummary {
  totalBookmarks: number;
  totalRevised: number;
  completionPct: number;
  repeatedlyWrongCount: number;
  repeatedlyWrongItems: BookmarkItem[];
  masteredCount: number;
  awaitingRevisionCount: number;
  streakDays: number;
  todayRevisedCount: number;
  dailyBars: Array<{ date: string; label: string; count: number; quizCount: number }>;
}

export function calculateRevisionAnalytics(
  bookmarks: BookmarkItem[],
  userId?: string
): RevisionAnalyticsSummary {
  const totalBookmarks = bookmarks.length;
  const totalRevised = bookmarks.filter(
    (b) => (b.revisionCount || 0) > 0 || !!b.lastRevisedAt || b.revisionStatus === 'mastered'
  ).length;

  const masteredCount = bookmarks.filter((b) => b.revisionStatus === 'mastered').length;
  const repeatedlyWrongItems = bookmarks.filter(
    (b) => (b.wrongCount || 0) >= 2 || (b.attemptStatus === 'incorrect' && (b.wrongCount || 0) >= 1 && b.revisionStatus === 'difficult')
  );
  const awaitingRevisionCount = bookmarks.filter(
    (b) =>
      b.revisionStatus === 'needs_revision' ||
      b.revisionStatus === 'difficult' ||
      b.attemptStatus === 'incorrect' ||
      (b.revisionStatus !== 'mastered' && (b.revisionCount || 0) === 0)
  ).length;

  const completionPct =
    totalBookmarks > 0 ? Math.round((totalRevised / totalBookmarks) * 100) : 0;

  // Build real 7-day daily bars & streak from activity log
  const activityLog = getRevisionActivityLog(userId);
  const byDate = new Map<string, BookmarkRevisionActivity>();
  activityLog.forEach((a) => byDate.set(a.date, a));

  const dailyBars: Array<{ date: string; label: string; count: number; quizCount: number }> = [];
  const dayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const now = new Date();

  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date(now);
    d.setDate(now.getDate() - offset);
    const key = getLocalDateString(d);
    const rec = byDate.get(key);
    dailyBars.push({
      date: key,
      label: offset === 0 ? 'Today' : dayLabels[d.getDay()],
      count: rec ? rec.revisedCount : 0,
      quizCount: rec ? rec.quizCount : 0,
    });
  }

  // Calculate real consecutive revision streak ending today (or yesterday if not revised today yet)
  let streakDays = 0;
  const todayKey = getLocalDateString(now);
  const todayRec = byDate.get(todayKey);
  const startOffset = todayRec && todayRec.revisedCount > 0 ? 0 : 1;

  for (let offset = startOffset; offset < 90; offset++) {
    const d = new Date(now);
    d.setDate(now.getDate() - offset);
    const rec = byDate.get(getLocalDateString(d));
    if (rec && rec.revisedCount > 0) {
      streakDays += 1;
    } else {
      break;
    }
  }

  return {
    totalBookmarks,
    totalRevised,
    completionPct,
    repeatedlyWrongCount: repeatedlyWrongItems.length,
    repeatedlyWrongItems,
    masteredCount,
    awaitingRevisionCount,
    streakDays,
    todayRevisedCount: todayRec?.revisedCount || 0,
    dailyBars,
  };
}

// ---------------------------------------------------------------------------
// Flashcard Session Progress Persistence
// ---------------------------------------------------------------------------
export function getFlashcardSession(filterKey: string, userId?: string): BookmarkFlashcardSession | null {
  const uid = getEffectiveUid(userId);
  try {
    const raw = localStorage.getItem(`${FLASHCARD_SESSION_PREFIX}${uid}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as BookmarkFlashcardSession;
    if (parsed && parsed.filterKey === filterKey) return parsed;
    return null;
  } catch {
    return null;
  }
}

export function saveFlashcardSession(session: BookmarkFlashcardSession, userId?: string): void {
  const uid = getEffectiveUid(userId);
  try {
    localStorage.setItem(`${FLASHCARD_SESSION_PREFIX}${uid}`, JSON.stringify(session));
  } catch {
    // ignore
  }
}

export function clearFlashcardSession(userId?: string): void {
  const uid = getEffectiveUid(userId);
  try {
    localStorage.removeItem(`${FLASHCARD_SESSION_PREFIX}${uid}`);
  } catch {
    // ignore
  }
}

// ---------------------------------------------------------------------------
// Statistics, Filtering & Sorting
// ---------------------------------------------------------------------------
export interface BookmarkStats {
  total: number;
  mcqCount: number;
  caCount: number;
  unattemptedCount: number;
  correctCount: number;
  incorrectCount: number;
  needsRevisionCount: number;
  masteredCount: number;
  recentCount: number;
  withNotesCount: number;
  bySubject: Record<string, { id: string; name: string; count: number }>;
  byUnit: Record<string, { id: string; name: string; count: number; subjectId?: string }>;
  byTopic: Record<string, { id: string; name: string; count: number; unitId?: string; subjectId?: string }>;
  byExam: Record<string, number>;
  byDifficulty: Record<string, number>;
  byCollection: Record<string, number>;
  byMonth: Record<string, number>;
  byCategory: Record<string, number>;
}

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export function calculateBookmarkStats(bookmarks: BookmarkItem[]): BookmarkStats {
  const nowMs = Date.now();
  const stats: BookmarkStats = {
    total: bookmarks.length,
    mcqCount: 0,
    caCount: 0,
    unattemptedCount: 0,
    correctCount: 0,
    incorrectCount: 0,
    needsRevisionCount: 0,
    masteredCount: 0,
    recentCount: 0,
    withNotesCount: 0,
    bySubject: {},
    byUnit: {},
    byTopic: {},
    byExam: {},
    byDifficulty: {},
    byCollection: {},
    byMonth: {},
    byCategory: {},
  };

  bookmarks.forEach((b) => {
    const attempt = b.attemptStatus || 'unattempted';
    const rev = b.revisionStatus || 'none';

    if (attempt === 'correct') stats.correctCount++;
    else if (attempt === 'incorrect') stats.incorrectCount++;
    else stats.unattemptedCount++;

    if (rev === 'mastered') stats.masteredCount++;
    if (rev === 'needs_revision' || rev === 'difficult' || attempt === 'incorrect') {
      if (rev !== 'mastered') stats.needsRevisionCount++;
    }

    const createdMs = new Date(b.createdAt).getTime();
    if (!Number.isNaN(createdMs) && nowMs - createdMs <= SEVEN_DAYS_MS) {
      stats.recentCount++;
    }

    if (b.notes && b.notes.trim().length > 0) {
      stats.withNotesCount++;
    }

    if (b.examName) {
      stats.byExam[b.examName] = (stats.byExam[b.examName] || 0) + 1;
    }

    if (b.difficulty) {
      stats.byDifficulty[b.difficulty] = (stats.byDifficulty[b.difficulty] || 0) + 1;
    }

    if (Array.isArray(b.collections)) {
      b.collections.forEach((cId) => {
        stats.byCollection[cId] = (stats.byCollection[cId] || 0) + 1;
      });
    }

    if (b.itemType === 'mcq') {
      stats.mcqCount++;
      if (b.subjectId) {
        const sName = b.subjectName || b.subjectId;
        stats.bySubject[b.subjectId] = {
          id: b.subjectId,
          name: sName,
          count: (stats.bySubject[b.subjectId]?.count || 0) + 1,
        };
      }
      if (b.unitId) {
        const uName = b.unitName || b.unitId;
        stats.byUnit[b.unitId] = {
          id: b.unitId,
          name: uName,
          subjectId: b.subjectId,
          count: (stats.byUnit[b.unitId]?.count || 0) + 1,
        };
      }
      if (b.topicId) {
        const tName = b.topicName || b.topicId;
        stats.byTopic[b.topicId] = {
          id: b.topicId,
          name: tName,
          unitId: b.unitId,
          subjectId: b.subjectId,
          count: (stats.byTopic[b.topicId]?.count || 0) + 1,
        };
      }
    } else if (b.itemType === 'current_affairs') {
      stats.caCount++;
      if (b.month) {
        stats.byMonth[b.month] = (stats.byMonth[b.month] || 0) + 1;
      }
      if (b.category) {
        stats.byCategory[b.category] = (stats.byCategory[b.category] || 0) + 1;
      }
    }
  });

  return stats;
}

export type BookmarkSmartFilter =
  | 'all'
  | 'unattempted'
  | 'correct'
  | 'incorrect'
  | 'needs_revision'
  | 'recent'
  | 'mastered';

export type BookmarkSortOption =
  | 'newest'
  | 'oldest'
  | 'alphabetical'
  | 'incorrect_first'
  | 'unattempted_first'
  | 'difficult_first'
  | 'subject';

export function filterBookmarks(
  bookmarks: BookmarkItem[],
  filter: {
    itemType?: 'all' | 'mcq' | 'current_affairs';
    smartFilter?: BookmarkSmartFilter;
    examName?: string;
    subjectId?: string;
    unitId?: string;
    topicId?: string;
    difficulty?: string;
    dateRange?: 'all' | '7d' | '30d' | '90d';
    collectionId?: string;
    month?: string;
    searchQuery?: string;
    sortBy?: BookmarkSortOption;
  }
): BookmarkItem[] {
  let result = [...bookmarks];
  const nowMs = Date.now();

  if (filter.itemType && filter.itemType !== 'all') {
    result = result.filter((b) => b.itemType === filter.itemType);
  }

  if (filter.smartFilter && filter.smartFilter !== 'all') {
    result = result.filter((b) => {
      const attempt = b.attemptStatus || 'unattempted';
      const rev = b.revisionStatus || 'none';
      switch (filter.smartFilter) {
        case 'unattempted':
          return attempt === 'unattempted';
        case 'correct':
          return attempt === 'correct';
        case 'incorrect':
          return attempt === 'incorrect';
        case 'needs_revision':
          return rev !== 'mastered' && (rev === 'needs_revision' || rev === 'difficult' || attempt === 'incorrect');
        case 'recent': {
          const created = new Date(b.createdAt).getTime();
          return !Number.isNaN(created) && nowMs - created <= SEVEN_DAYS_MS;
        }
        case 'mastered':
          return rev === 'mastered';
        default:
          return true;
      }
    });
  }

  if (filter.collectionId) {
    result = result.filter(
      (b) => Array.isArray(b.collections) && b.collections.includes(filter.collectionId!)
    );
  }

  if (filter.examName) {
    result = result.filter((b) => b.examName === filter.examName);
  }

  if (filter.subjectId) {
    result = result.filter((b) => b.subjectId === filter.subjectId);
  }

  if (filter.unitId) {
    result = result.filter((b) => b.unitId === filter.unitId);
  }

  if (filter.topicId) {
    result = result.filter((b) => b.topicId === filter.topicId);
  }

  if (filter.difficulty) {
    result = result.filter(
      (b) =>
        b.difficulty === filter.difficulty ||
        (filter.difficulty === 'hard' && b.revisionStatus === 'difficult') ||
        (filter.difficulty === 'easy' && b.revisionStatus === 'easy')
    );
  }

  if (filter.dateRange && filter.dateRange !== 'all') {
    const days = filter.dateRange === '7d' ? 7 : filter.dateRange === '30d' ? 30 : 90;
    const cutoff = nowMs - days * 24 * 60 * 60 * 1000;
    result = result.filter((b) => {
      const created = new Date(b.createdAt).getTime();
      return !Number.isNaN(created) && created >= cutoff;
    });
  }

  if (filter.month) {
    result = result.filter((b) => b.month === filter.month);
  }

  if (filter.searchQuery && filter.searchQuery.trim()) {
    const q = filter.searchQuery.toLowerCase().trim();
    result = result.filter((b) => {
      const noteMatch = b.notes?.toLowerCase().includes(q);
      const metaMatch =
        b.subjectName?.toLowerCase().includes(q) ||
        b.unitName?.toLowerCase().includes(q) ||
        b.topicName?.toLowerCase().includes(q) ||
        b.examName?.toLowerCase().includes(q);

      if (noteMatch || metaMatch) return true;

      if (b.itemType === 'mcq' && b.question) {
        return (
          b.question.questionText?.toLowerCase().includes(q) ||
          b.question.explanation?.toLowerCase().includes(q) ||
          b.question.subtopic?.toLowerCase().includes(q) ||
          Object.values(b.question.options || {}).some((opt) =>
            String(opt || '').toLowerCase().includes(q)
          )
        );
      }
      if (b.itemType === 'current_affairs' && b.currentAffairs) {
        return (
          b.currentAffairs.title?.toLowerCase().includes(q) ||
          b.currentAffairs.summary?.toLowerCase().includes(q) ||
          b.currentAffairs.content?.toLowerCase().includes(q) ||
          b.month?.toLowerCase().includes(q)
        );
      }
      return false;
    });
  }

  const getTitle = (b: BookmarkItem) =>
    (b.question?.questionText || b.currentAffairs?.title || '').trim().toLowerCase();

  const difficultyRank = (b: BookmarkItem): number => {
    if (b.revisionStatus === 'difficult' || b.difficulty === 'hard') return 3;
    if (b.difficulty === 'medium' || b.revisionStatus === 'needs_revision') return 2;
    if (b.difficulty === 'easy' || b.revisionStatus === 'easy') return 1;
    return 0;
  };

  switch (filter.sortBy) {
    case 'oldest':
      result.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
      break;
    case 'alphabetical':
      result.sort((a, b) => getTitle(a).localeCompare(getTitle(b)));
      break;
    case 'incorrect_first':
      result.sort((a, b) => {
        const aScore = (a.attemptStatus === 'incorrect' ? 100 : 0) + (a.wrongCount || 0) * 10;
        const bScore = (b.attemptStatus === 'incorrect' ? 100 : 0) + (b.wrongCount || 0) * 10;
        if (bScore !== aScore) return bScore - aScore;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
      break;
    case 'unattempted_first':
      result.sort((a, b) => {
        const aUn = (a.attemptStatus || 'unattempted') === 'unattempted' ? 1 : 0;
        const bUn = (b.attemptStatus || 'unattempted') === 'unattempted' ? 1 : 0;
        if (bUn !== aUn) return bUn - aUn;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
      break;
    case 'difficult_first':
      result.sort((a, b) => {
        const diff = difficultyRank(b) - difficultyRank(a);
        if (diff !== 0) return diff;
        return (b.wrongCount || 0) - (a.wrongCount || 0);
      });
      break;
    case 'subject':
      result.sort((a, b) => (a.subjectName || '').localeCompare(b.subjectName || ''));
      break;
    case 'newest':
    default:
      result.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      break;
  }

  return result;
}
