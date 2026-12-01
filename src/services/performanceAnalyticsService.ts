/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { AppConfig, BookmarkItem, MockTest, MockTestAttempt, Question } from '../types';
import { getRevisionActivityLog } from './bookmarkService';

export const PRACTICE_HISTORY_KEY = 'aspirant_practice_history';
export const PRACTICE_HISTORY_UPDATED_EVENT = 'aspirant_practice_history_updated';
const RECORDS_STORAGE_PREFIX = 'aspirant_personal_records_v1_';

export interface PracticeHistoryEntry {
  id?: string;
  userId?: string;
  appId?: string;
  subjectId?: string;
  unitId?: string;
  topicId?: string;
  subtopic?: string;
  score?: number;
  total?: number;
  attemptedCount?: number;
  correctCount?: number;
  incorrectCount?: number;
  accuracy?: number;
  timeSpentSeconds?: number;
  answers?: Record<string, 'A' | 'B' | 'C' | 'D'>;
  questionTimings?: Record<string, number>;
  questionResults?: Record<
    string,
    {
      selected: 'A' | 'B' | 'C' | 'D';
      correct: 'A' | 'B' | 'C' | 'D';
      isCorrect: boolean;
      subjectId?: string;
      unitId?: string;
      topicId?: string;
      subtopic?: string;
      seconds?: number;
    }
  >;
  createdAt: string;
}

export interface PerformanceFilterState {
  examId: string; // 'all' or appId
  subjectId: string; // '' or subjectId
  unitId: string; // '' or unitId
  topicId: string; // '' or topicId
  dateRange: 'all' | '7d' | '30d' | '90d';
  sourceType: 'all' | 'practice' | 'mock';
}

export interface NormalizedQuestionAttempt {
  questionId: string;
  appId: string;
  subjectId: string;
  unitId: string;
  topicId: string;
  subtopic: string;
  selectedOption: 'A' | 'B' | 'C' | 'D';
  correctOption?: 'A' | 'B' | 'C' | 'D';
  isCorrect: boolean;
  seconds: number;
  source: 'practice' | 'mock';
  timestamp: string;
}

export interface NormalizedSession {
  id: string;
  source: 'practice' | 'mock';
  title: string;
  appId: string;
  subjectId: string;
  unitId: string;
  topicId: string;
  subtopic: string;
  attempted: number;
  correct: number;
  incorrect: number;
  total: number;
  accuracy: number; // 0..100
  scorePct: number; // 0..100 normalized performance score
  timeSpentSeconds: number;
  timestamp: string;
  attempts: NormalizedQuestionAttempt[];
}

export interface PerformanceOverviewMetrics {
  totalAttempted: number;
  correctAnswers: number;
  incorrectAnswers: number;
  overallAccuracy: number;
  totalStudySeconds: number;
  avgTimePerQuestion: number;
  currentStreak: number;
  longestStreak: number;
  totalPracticeSessions: number;
  totalCompletedMocks: number;
  totalSessions: number;
}

export interface TrendBucketPoint {
  key: string;
  label: string;
  accuracy: number;
  questionsSolved: number;
  correct: number;
  incorrect: number;
  studyMinutes: number;
  scoreTrend: number;
  sessions: number;
}

export interface SubtopicMasteryNode {
  name: string;
  attempted: number;
  correct: number;
  incorrect: number;
  accuracy: number;
  avgSeconds: number;
  lastPracticedAt?: string;
}

export interface TopicMasteryNode {
  topicId: string;
  topicName: string;
  unitId: string;
  unitName: string;
  subjectId: string;
  subjectName: string;
  attempted: number;
  correct: number;
  incorrect: number;
  accuracy: number;
  avgSeconds: number;
  masteryScore: number;
  trend: 'improving' | 'declining' | 'stable' | 'new';
  trendDelta: number;
  lastPracticedAt?: string;
  catalogCount: number;
  coveragePct: number;
  subtopics: SubtopicMasteryNode[];
  wrongQuestionIds: string[];
  bookmarkedCount: number;
}

export interface UnitMasteryNode {
  unitId: string;
  unitName: string;
  subjectId: string;
  attempted: number;
  correct: number;
  incorrect: number;
  accuracy: number;
  avgSeconds: number;
  masteryScore: number;
  topics: TopicMasteryNode[];
}

export interface SubjectMasteryNode {
  subjectId: string;
  subjectName: string;
  attempted: number;
  correct: number;
  incorrect: number;
  accuracy: number;
  avgSeconds: number;
  masteryScore: number;
  trend: 'improving' | 'declining' | 'stable' | 'new';
  trendDelta: number;
  lastPracticedAt?: string;
  catalogCount: number;
  coveragePct: number;
  units: UnitMasteryNode[];
}

export type WeakAreaReason =
  | 'low_accuracy'
  | 'repeated_mistakes'
  | 'slow_response'
  | 'declining_accuracy'
  | 'stale_practice'
  | 'low_practice_volume';

export interface WeakAreaItem {
  id: string;
  subjectId: string;
  subjectName: string;
  unitId: string;
  unitName: string;
  topicId: string;
  topicName: string;
  subtopic?: string;
  accuracy: number;
  attempted: number;
  avgSeconds: number;
  repeatedMistakeCount: number;
  daysSinceLastPracticed?: number;
  priorityScore: number; // higher = more urgent
  priorityLevel: 'critical' | 'high' | 'moderate';
  reasons: WeakAreaReason[];
  reasonLabels: string[];
  wrongQuestionIds: string[];
  bookmarkedCount: number;
}

export interface ExamReadinessBreakdown {
  isEligible: boolean;
  requiredAttempts: number;
  currentAttempts: number;
  score: number; // 0..100
  deltaFromPrevious: number | null;
  components: Array<{
    id: string;
    label: string;
    score: number;
    weightPct: number;
    detail: string;
  }>;
  strongestAreas: string[];
  improvementAreas: string[];
}

export interface PersonalRecordItem {
  id: string;
  label: string;
  value: string;
  numericValue: number;
  subtext: string;
  isNewRecord: boolean;
  achieved: boolean;
}

export interface HeatmapDayCell {
  date: string; // YYYY-MM-DD
  questions: number;
  studySeconds: number;
  sessions: number;
  revisions: number;
  intensity: 0 | 1 | 2 | 3 | 4;
}

export interface SpeedAccuracyPoint {
  id: string;
  name: string;
  subjectName: string;
  accuracy: number;
  avgSeconds: number;
  attempted: number;
  quadrant: 'fast_accurate' | 'slow_accurate' | 'fast_inaccurate' | 'slow_inaccurate';
}

export interface RevisionRetentionMetrics {
  previouslyIncorrectCount: number;
  repeatedMistakesCount: number;
  revisedBookmarksCount: number;
  masteredBookmarksCount: number;
  dueForRevisionCount: number;
  improvementAfterRevisionPct: number | null;
  recoveredQuestionsCount: number;
  trackedWrongIds: string[];
}

export interface StudyRecommendation {
  id: string;
  title: string;
  description: string;
  category: 'weak_topic' | 'mistakes' | 'coverage' | 'revision' | 'declining' | 'mock';
  priority: 'high' | 'medium' | 'normal';
  actionLabel: string;
  actionType: 'practice_topic' | 'focused_quiz' | 'open_bookmarks' | 'open_mocks' | 'open_syllabus';
  payload?: {
    subjectId?: string;
    unitId?: string;
    topicId?: string;
    subtopic?: string;
    questionIds?: string[];
    title?: string;
  };
}

export interface PeriodComparisonMetrics {
  periodLabel: string;
  previousLabel: string;
  current: {
    accuracy: number;
    questions: number;
    studySeconds: number;
    masteryAvg: number;
    mockAvgPct: number | null;
    sessions: number;
  };
  previous: {
    accuracy: number;
    questions: number;
    studySeconds: number;
    masteryAvg: number;
    mockAvgPct: number | null;
    sessions: number;
  };
  deltas: {
    accuracy: number;
    questions: number;
    studySeconds: number;
    masteryAvg: number;
    mockAvgPct: number | null;
  };
}

export interface CompletePerformanceReport {
  hasAnyRawActivity: boolean;
  filteredSessionCount: number;
  overview: PerformanceOverviewMetrics;
  trends: {
    daily: TrendBucketPoint[];
    weekly: TrendBucketPoint[];
    monthly: TrendBucketPoint[];
  };
  subjectMastery: SubjectMasteryNode[];
  weakAreas: WeakAreaItem[];
  readiness: ExamReadinessBreakdown;
  records: PersonalRecordItem[];
  heatmapByDate: Record<string, HeatmapDayCell>;
  activePracticeDaysCount: number;
  speedAccuracy: {
    isEligible: boolean;
    points: SpeedAccuracyPoint[];
    quadrantCounts: Record<'fast_accurate' | 'slow_accurate' | 'fast_inaccurate' | 'slow_inaccurate', number>;
    guidance: string;
  };
  revision: RevisionRetentionMetrics;
  recommendations: StudyRecommendation[];
  comparisons: {
    week: PeriodComparisonMetrics;
    month: PeriodComparisonMetrics;
    rolling30: PeriodComparisonMetrics;
  };
  sessions: NormalizedSession[];
}

function getLocalDateKey(dateInput: Date | string): string {
  const d = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  if (Number.isNaN(d.getTime())) return getLocalDateKey(new Date());
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function formatStudyDuration(totalSeconds: number): string {
  const sec = Math.max(0, Math.round(totalSeconds));
  if (sec < 60) return `${sec}s`;
  const mins = Math.floor(sec / 60);
  if (mins < 60) {
    const rem = sec % 60;
    return rem > 0 && mins < 10 ? `${mins}m ${rem}s` : `${mins}m`;
  }
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  return remMins > 0 ? `${hrs}h ${remMins}m` : `${hrs}h`;
}

export function loadLocalPracticeHistory(userId?: string): PracticeHistoryEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(PRACTICE_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    const storedEmail = localStorage.getItem('aspirant_user_email') || '';
    const storedUid = localStorage.getItem('aspirant_user_uid') || '';
    const allowedOwners = new Set(
      [userId, storedUid, storedEmail, 'student_guest', 'user-guest', 'default_user_1', '']
        .filter((v): v is string => typeof v === 'string')
        .map((v) => v.trim().toLowerCase())
    );

    return parsed.filter((entry: any) => {
      if (!entry || typeof entry !== 'object') return false;
      const entryOwner = String(entry.userId || '').trim().toLowerCase();
      if (userId && entryOwner && !allowedOwners.has(entryOwner)) {
        return false;
      }
      const total = Number(entry.total || 0);
      const answeredCount = entry.answers && typeof entry.answers === 'object' ? Object.keys(entry.answers).length : 0;
      return total > 0 || answeredCount > 0;
    });
  } catch {
    return [];
  }
}

function buildQuestionLookup(questions: Question[], mockTests: MockTest[]): Map<string, Question> {
  const map = new Map<string, Question>();
  (questions || []).forEach((q) => {
    if (q?.id) map.set(q.id, q);
  });
  (mockTests || []).forEach((mt) => {
    (mt.questions || []).forEach((q) => {
      if (q?.id && !map.has(q.id)) map.set(q.id, q);
    });
  });
  return map;
}

function computeStreaksFromDateKeys(dateKeys: Set<string>): { current: number; longest: number } {
  if (dateKeys.size === 0) return { current: 0, longest: 0 };

  const now = new Date();
  const todayKey = getLocalDateKey(now);
  const startOffset = dateKeys.has(todayKey) ? 0 : 1;
  let current = 0;
  for (let i = startOffset; i < 365; i++) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    if (dateKeys.has(getLocalDateKey(d))) current += 1;
    else break;
  }

  const sorted = Array.from(dateKeys).sort();
  let longest = 0;
  let run = 0;
  let prevMs: number | null = null;
  sorted.forEach((key) => {
    const ms = new Date(`${key}T00:00:00`).getTime();
    if (prevMs !== null && Math.round((ms - prevMs) / 86400000) === 1) {
      run += 1;
    } else {
      run = 1;
    }
    if (run > longest) longest = run;
    prevMs = ms;
  });

  return { current, longest };
}

function normalizePracticeEntries(
  entries: PracticeHistoryEntry[],
  qLookup: Map<string, Question>
): NormalizedSession[] {
  const sessions: NormalizedSession[] = [];

  entries.forEach((entry, index) => {
    const timestamp = entry.createdAt || new Date().toISOString();
    const answers = entry.answers && typeof entry.answers === 'object' ? entry.answers : {};
    const answerEntries = Object.entries(answers);
    const total = Math.max(Number(entry.total || 0), answerEntries.length);
    const timeSpentSeconds = Math.max(0, Number(entry.timeSpentSeconds || 0));

    const attempts: NormalizedQuestionAttempt[] = [];
    let derivedCorrect = 0;
    let derivedIncorrect = 0;

    if (entry.questionResults && typeof entry.questionResults === 'object' && Object.keys(entry.questionResults).length > 0) {
      Object.entries(entry.questionResults).forEach(([qId, res]) => {
        if (!res) return;
        const qObj = qLookup.get(qId);
        const isCorrect = Boolean(res.isCorrect);
        if (isCorrect) derivedCorrect++;
        else derivedIncorrect++;
        attempts.push({
          questionId: qId,
          appId: entry.appId || qObj?.appId || '',
          subjectId: res.subjectId || qObj?.subjectId || entry.subjectId || '',
          unitId: res.unitId || qObj?.unitId || entry.unitId || '',
          topicId: res.topicId || qObj?.topicId || entry.topicId || '',
          subtopic: res.subtopic || qObj?.subtopic || entry.subtopic || '',
          selectedOption: res.selected,
          correctOption: res.correct,
          isCorrect,
          seconds: Math.max(0, Number(res.seconds || 0)),
          source: 'practice',
          timestamp,
        });
      });
    } else if (answerEntries.length > 0) {
      const avgSec = timeSpentSeconds > 0 ? Math.round(timeSpentSeconds / answerEntries.length) : 0;
      answerEntries.forEach(([qId, rawSel]) => {
        const sel = String(rawSel || '').toUpperCase().trim() as 'A' | 'B' | 'C' | 'D';
        if (!['A', 'B', 'C', 'D'].includes(sel)) return;
        const qObj = qLookup.get(qId);
        const correctOpt = qObj?.correctOption
          ? (String(qObj.correctOption).toUpperCase().trim() as 'A' | 'B' | 'C' | 'D')
          : undefined;
        const isCorrect = correctOpt ? sel === correctOpt : false;
        if (correctOpt) {
          if (isCorrect) derivedCorrect++;
          else derivedIncorrect++;
        }
        const qTiming = entry.questionTimings?.[qId];
        attempts.push({
          questionId: qId,
          appId: entry.appId || qObj?.appId || '',
          subjectId: qObj?.subjectId || entry.subjectId || '',
          unitId: qObj?.unitId || entry.unitId || '',
          topicId: qObj?.topicId || entry.topicId || '',
          subtopic: qObj?.subtopic || entry.subtopic || '',
          selectedOption: sel,
          correctOption: correctOpt,
          isCorrect,
          seconds: typeof qTiming === 'number' && qTiming >= 0 ? qTiming : avgSec,
          source: 'practice',
          timestamp,
        });
      });
    }

    const attempted =
      typeof entry.attemptedCount === 'number' && entry.attemptedCount > 0
        ? entry.attemptedCount
        : answerEntries.length > 0
        ? answerEntries.length
        : total;

    let correct =
      typeof entry.correctCount === 'number'
        ? entry.correctCount
        : derivedCorrect + derivedIncorrect > 0
        ? derivedCorrect
        : Math.max(0, Math.min(attempted, Math.round((Math.max(0, Number(entry.accuracy || 0)) / 100) * attempted)));

    let incorrect =
      typeof entry.incorrectCount === 'number'
        ? entry.incorrectCount
        : Math.max(0, attempted - correct);

    if (attempted <= 0) return;

    const accuracy = attempted > 0 ? Math.round((correct / attempted) * 100) : 0;
    const scorePct = total > 0 ? Math.max(0, Math.min(100, Math.round((correct / total) * 100))) : accuracy;

    sessions.push({
      id: entry.id || `prac_${index}_${timestamp}`,
      source: 'practice',
      title: entry.subtopic || 'Practice Session',
      appId: entry.appId || '',
      subjectId: entry.subjectId || attempts[0]?.subjectId || '',
      unitId: entry.unitId || attempts[0]?.unitId || '',
      topicId: entry.topicId || attempts[0]?.topicId || '',
      subtopic: entry.subtopic || '',
      attempted,
      correct,
      incorrect,
      total,
      accuracy,
      scorePct,
      timeSpentSeconds,
      timestamp,
      attempts,
    });
  });

  return sessions;
}

function normalizeMockAttempts(
  mockAttempts: MockTestAttempt[],
  qLookup: Map<string, Question>,
  userId?: string
): NormalizedSession[] {
  const sessions: NormalizedSession[] = [];
  const uidLower = (userId || '').trim().toLowerCase();

  (mockAttempts || []).forEach((attempt) => {
    if (!attempt) return;
    // Exclude invalid, abandoned, or incomplete attempts
    if (attempt.status !== 'completed' && attempt.status !== 'submitted') return;
    if (uidLower && attempt.userId && attempt.userId.trim().toLowerCase() !== uidLower) {
      // Allow guest/local user match only if userId wasn't explicitly a different account
      if (attempt.userId !== 'user-guest' && attempt.userId !== 'default_user_1') return;
    }

    const attempted = Math.max(
      Number(attempt.attemptedCount || 0),
      Number(attempt.correctCount || 0) + Number(attempt.incorrectCount || 0),
      attempt.answers ? Object.keys(attempt.answers).length : 0
    );
    if (attempted <= 0) return;

    const timestamp = attempt.completedAt || attempt.startedAt || new Date().toISOString();
    const timeSpentSeconds = Math.max(0, Number(attempt.timeSpentSeconds || 0));
    const answerEntries = attempt.answers && typeof attempt.answers === 'object' ? Object.entries(attempt.answers) : [];
    const fallbackAvg = answerEntries.length > 0 && timeSpentSeconds > 0 ? Math.round(timeSpentSeconds / answerEntries.length) : 0;

    const attempts: NormalizedQuestionAttempt[] = [];
    answerEntries.forEach(([qId, rawSel]) => {
      const sel = String(rawSel || '').toUpperCase().trim() as 'A' | 'B' | 'C' | 'D';
      if (!['A', 'B', 'C', 'D'].includes(sel)) return;
      const qObj = qLookup.get(qId);
      const correctOpt = qObj?.correctOption
        ? (String(qObj.correctOption).toUpperCase().trim() as 'A' | 'B' | 'C' | 'D')
        : undefined;
      const isCorrect = correctOpt ? sel === correctOpt : false;
      const qTime = attempt.questionTimings?.[qId];
      attempts.push({
        questionId: qId,
        appId: attempt.appId || qObj?.appId || '',
        subjectId: qObj?.subjectId || '',
        unitId: qObj?.unitId || '',
        topicId: qObj?.topicId || '',
        subtopic: qObj?.subtopic || '',
        selectedOption: sel,
        correctOption: correctOpt,
        isCorrect,
        seconds: typeof qTime === 'number' && qTime >= 0 ? qTime : fallbackAvg,
        source: 'mock',
        timestamp,
      });
    });

    const correct = Math.max(0, Number(attempt.correctCount || 0));
    const incorrect = Math.max(0, Number(attempt.incorrectCount || Math.max(0, attempted - correct)));
    const total = Math.max(Number(attempt.totalQuestions || 0), attempted);
    const accuracy =
      typeof attempt.accuracyPercentage === 'number' && attempt.accuracyPercentage > 0
        ? Math.round(attempt.accuracyPercentage)
        : attempted > 0
        ? Math.round((correct / attempted) * 100)
        : 0;
    const scorePct =
      typeof attempt.percentage === 'number'
        ? Math.max(0, Math.min(100, Math.round(attempt.percentage)))
        : accuracy;

    sessions.push({
      id: attempt.id || `mock_${attempt.mockTestId}_${timestamp}`,
      source: 'mock',
      title: attempt.mockTestTitle || 'Mock Test',
      appId: attempt.appId || '',
      subjectId: attempts[0]?.subjectId || '',
      unitId: attempts[0]?.unitId || '',
      topicId: attempts[0]?.topicId || '',
      subtopic: '',
      attempted,
      correct,
      incorrect,
      total,
      accuracy,
      scorePct,
      timeSpentSeconds,
      timestamp,
      attempts,
    });
  });

  return sessions;
}

function filterSessions(
  allSessions: NormalizedSession[],
  filters: PerformanceFilterState
): NormalizedSession[] {
  const nowMs = Date.now();
  const dateCutoffMs =
    filters.dateRange === '7d'
      ? nowMs - 7 * 86400000
      : filters.dateRange === '30d'
      ? nowMs - 30 * 86400000
      : filters.dateRange === '90d'
      ? nowMs - 90 * 86400000
      : 0;

  return allSessions
    .filter((s) => {
      if (filters.sourceType !== 'all' && s.source !== filters.sourceType) return false;
      if (filters.examId && filters.examId !== 'all' && s.appId && s.appId !== filters.examId) return false;
      if (dateCutoffMs > 0) {
        const ms = new Date(s.timestamp).getTime();
        if (Number.isNaN(ms) || ms < dateCutoffMs) return false;
      }

      if (filters.subjectId || filters.unitId || filters.topicId) {
        const matchesMeta =
          (!filters.subjectId || s.subjectId === filters.subjectId) &&
          (!filters.unitId || s.unitId === filters.unitId) &&
          (!filters.topicId || s.topicId === filters.topicId);
        const matchesAttempts = s.attempts.some(
          (a) =>
            (!filters.subjectId || a.subjectId === filters.subjectId) &&
            (!filters.unitId || a.unitId === filters.unitId) &&
            (!filters.topicId || a.topicId === filters.topicId)
        );
        return matchesMeta || matchesAttempts;
      }
      return true;
    })
    .map((s) => {
      // Narrow attempt list inside multi-subject mock tests when subject/unit/topic filters are active
      if ((filters.subjectId || filters.unitId || filters.topicId) && s.attempts.length > 0) {
        const narrowed = s.attempts.filter(
          (a) =>
            (!filters.subjectId || a.subjectId === filters.subjectId) &&
            (!filters.unitId || a.unitId === filters.unitId) &&
            (!filters.topicId || a.topicId === filters.topicId)
        );
        if (narrowed.length > 0 && narrowed.length < s.attempts.length) {
          const correct = narrowed.filter((a) => a.isCorrect).length;
          const attempted = narrowed.length;
          const timeSpent = narrowed.reduce((sum, a) => sum + a.seconds, 0);
          return {
            ...s,
            attempted,
            correct,
            incorrect: attempted - correct,
            total: attempted,
            accuracy: Math.round((correct / attempted) * 100),
            scorePct: Math.round((correct / attempted) * 100),
            timeSpentSeconds: timeSpent,
            attempts: narrowed,
          };
        }
      }
      return s;
    })
    .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
}

function buildTrendBuckets(
  sessions: NormalizedSession[],
  granularity: 'daily' | 'weekly' | 'monthly'
): TrendBucketPoint[] {
  const map = new Map<
    string,
    { label: string; attempted: number; correct: number; incorrect: number; studySec: number; scoreSum: number; sessions: number }
  >();

  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  sessions.forEach((s) => {
    const d = new Date(s.timestamp);
    if (Number.isNaN(d.getTime())) return;
    let key = '';
    let label = '';

    if (granularity === 'daily') {
      key = getLocalDateKey(d);
      label = `${monthNames[d.getMonth()]} ${d.getDate()}`;
    } else if (granularity === 'weekly') {
      const startOfWeek = new Date(d);
      const day = startOfWeek.getDay();
      startOfWeek.setDate(d.getDate() - day);
      key = getLocalDateKey(startOfWeek);
      label = `Wk ${monthNames[startOfWeek.getMonth()]} ${startOfWeek.getDate()}`;
    } else {
      key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      label = `${monthNames[d.getMonth()]} ${String(d.getFullYear()).slice(2)}`;
    }

    const curr = map.get(key) || {
      label,
      attempted: 0,
      correct: 0,
      incorrect: 0,
      studySec: 0,
      scoreSum: 0,
      sessions: 0,
    };
    curr.attempted += s.attempted;
    curr.correct += s.correct;
    curr.incorrect += s.incorrect;
    curr.studySec += s.timeSpentSeconds;
    curr.scoreSum += s.scorePct;
    curr.sessions += 1;
    map.set(key, curr);
  });

  const sortedKeys = Array.from(map.keys()).sort();
  const limit = granularity === 'daily' ? 21 : granularity === 'weekly' ? 12 : 12;
  return sortedKeys.slice(-limit).map((key) => {
    const v = map.get(key)!;
    return {
      key,
      label: v.label,
      accuracy: v.attempted > 0 ? Math.round((v.correct / v.attempted) * 100) : 0,
      questionsSolved: v.attempted,
      correct: v.correct,
      incorrect: v.incorrect,
      studyMinutes: Math.round((v.studySec / 60) * 10) / 10,
      scoreTrend: v.sessions > 0 ? Math.round(v.scoreSum / v.sessions) : 0,
      sessions: v.sessions,
    };
  });
}

function calculateMasteryScore(accuracy: number, attempted: number, daysSinceLast: number | undefined): number {
  if (attempted === 0) return 0;
  // Confidence scales up to 1.0 as attempts reach 15+
  const volumeConfidence = Math.min(1, attempted / 15);
  const recencyFactor =
    daysSinceLast === undefined
      ? 0.85
      : daysSinceLast <= 7
      ? 1
      : daysSinceLast <= 21
      ? 0.92
      : 0.8;
  return Math.round(accuracy * (0.55 + 0.45 * volumeConfidence) * recencyFactor);
}

function computeSplitTrend(
  orderedRecords: Array<{ isCorrect: boolean }>
): { trend: 'improving' | 'declining' | 'stable' | 'new'; delta: number } {
  if (orderedRecords.length < 4) return { trend: 'new', delta: 0 };
  const mid = Math.floor(orderedRecords.length / 2);
  const firstHalf = orderedRecords.slice(0, mid);
  const secondHalf = orderedRecords.slice(mid);
  const acc1 = (firstHalf.filter((r) => r.isCorrect).length / firstHalf.length) * 100;
  const acc2 = (secondHalf.filter((r) => r.isCorrect).length / secondHalf.length) * 100;
  const delta = Math.round(acc2 - acc1);
  if (delta >= 6) return { trend: 'improving', delta };
  if (delta <= -6) return { trend: 'declining', delta };
  return { trend: 'stable', delta };
}

function buildPeriodComparison(
  sessions: NormalizedSession[],
  currentStartMs: number,
  currentEndMs: number,
  prevStartMs: number,
  prevEndMs: number,
  periodLabel: string,
  previousLabel: string
): PeriodComparisonMetrics {
  const summarize = (list: NormalizedSession[]) => {
    const questions = list.reduce((acc, s) => acc + s.attempted, 0);
    const correct = list.reduce((acc, s) => acc + s.correct, 0);
    const studySeconds = list.reduce((acc, s) => acc + s.timeSpentSeconds, 0);
    const accuracy = questions > 0 ? Math.round((correct / questions) * 100) : 0;
    const masteryAvg = questions > 0 ? calculateMasteryScore(accuracy, questions, 1) : 0;
    const mocks = list.filter((s) => s.source === 'mock');
    const mockAvgPct =
      mocks.length > 0
        ? Math.round(mocks.reduce((acc, m) => acc + m.scorePct, 0) / mocks.length)
        : null;
    return {
      accuracy,
      questions,
      studySeconds,
      masteryAvg,
      mockAvgPct,
      sessions: list.length,
    };
  };

  const currList = sessions.filter((s) => {
    const ms = new Date(s.timestamp).getTime();
    return ms >= currentStartMs && ms <= currentEndMs;
  });
  const prevList = sessions.filter((s) => {
    const ms = new Date(s.timestamp).getTime();
    return ms >= prevStartMs && ms < prevEndMs;
  });

  const current = summarize(currList);
  const previous = summarize(prevList);

  return {
    periodLabel,
    previousLabel,
    current,
    previous,
    deltas: {
      accuracy: current.accuracy - previous.accuracy,
      questions: current.questions - previous.questions,
      studySeconds: current.studySeconds - previous.studySeconds,
      masteryAvg: current.masteryAvg - previous.masteryAvg,
      mockAvgPct:
        current.mockAvgPct !== null && previous.mockAvgPct !== null
          ? current.mockAvgPct - previous.mockAvgPct
          : null,
    },
  };
}

export function computePerformanceReport(params: {
  activeApp: AppConfig;
  apps: AppConfig[];
  questions: Question[];
  mockTests: MockTest[];
  mockTestAttempts: MockTestAttempt[];
  bookmarks: BookmarkItem[];
  userId?: string;
  filters: PerformanceFilterState;
}): CompletePerformanceReport {
  const { activeApp, questions, mockTests, mockTestAttempts, bookmarks, userId, filters } = params;

  const qLookup = buildQuestionLookup(questions, mockTests);
  const practiceEntries = loadLocalPracticeHistory(userId);
  const revisionLog = getRevisionActivityLog(userId);

  const rawPracticeSessions = normalizePracticeEntries(practiceEntries, qLookup);
  const rawMockSessions = normalizeMockAttempts(mockTestAttempts, qLookup, userId);
  const allRawSessions = [...rawPracticeSessions, ...rawMockSessions].sort(
    (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
  );

  const hasAnyRawActivity = allRawSessions.length > 0;
  const sessions = filterSessions(allRawSessions, filters);

  // Build heatmap & streaks across ALL filtered sessions + revision logs
  const heatmapByDate: Record<string, HeatmapDayCell> = {};
  const activeDateKeys = new Set<string>();

  sessions.forEach((s) => {
    const key = getLocalDateKey(s.timestamp);
    activeDateKeys.add(key);
    const curr = heatmapByDate[key] || {
      date: key,
      questions: 0,
      studySeconds: 0,
      sessions: 0,
      revisions: 0,
      intensity: 0 as const,
    };
    curr.questions += s.attempted;
    curr.studySeconds += s.timeSpentSeconds;
    curr.sessions += 1;
    heatmapByDate[key] = curr;
  });

  revisionLog.forEach((rev) => {
    if (!rev?.date || rev.revisedCount <= 0) return;
    activeDateKeys.add(rev.date);
    const curr = heatmapByDate[rev.date] || {
      date: rev.date,
      questions: 0,
      studySeconds: 0,
      sessions: 0,
      revisions: 0,
      intensity: 0 as const,
    };
    curr.revisions += rev.revisedCount;
    heatmapByDate[rev.date] = curr;
  });

  Object.values(heatmapByDate).forEach((cell) => {
    const totalActivity = cell.questions + cell.revisions;
    cell.intensity =
      totalActivity === 0
        ? 0
        : totalActivity <= 5
        ? 1
        : totalActivity <= 15
        ? 2
        : totalActivity <= 30
        ? 3
        : 4;
  });

  const streaks = computeStreaksFromDateKeys(activeDateKeys);

  // Overview metrics
  const totalAttempted = sessions.reduce((acc, s) => acc + s.attempted, 0);
  const correctAnswers = sessions.reduce((acc, s) => acc + s.correct, 0);
  const incorrectAnswers = sessions.reduce((acc, s) => acc + s.incorrect, 0);
  const totalStudySeconds = sessions.reduce((acc, s) => acc + s.timeSpentSeconds, 0);
  const overallAccuracy = totalAttempted > 0 ? Math.round((correctAnswers / totalAttempted) * 100) : 0;
  const avgTimePerQuestion = totalAttempted > 0 && totalStudySeconds > 0 ? Math.round(totalStudySeconds / totalAttempted) : 0;
  const totalPracticeSessions = sessions.filter((s) => s.source === 'practice').length;
  const totalCompletedMocks = sessions.filter((s) => s.source === 'mock').length;

  const overview: PerformanceOverviewMetrics = {
    totalAttempted,
    correctAnswers,
    incorrectAnswers,
    overallAccuracy,
    totalStudySeconds,
    avgTimePerQuestion,
    currentStreak: streaks.current,
    longestStreak: streaks.longest,
    totalPracticeSessions,
    totalCompletedMocks,
    totalSessions: sessions.length,
  };

  // Trends
  const trends = {
    daily: buildTrendBuckets(sessions, 'daily'),
    weekly: buildTrendBuckets(sessions, 'weekly'),
    monthly: buildTrendBuckets(sessions, 'monthly'),
  };

  // Collect per-question attempt timeline for mastery, weak areas, and retention
  const allAttempts: NormalizedQuestionAttempt[] = [];
  sessions.forEach((s) => {
    if (s.attempts.length > 0) {
      allAttempts.push(...s.attempts);
    } else if (s.subjectId) {
      // Fallback synthetic attempt aggregates when legacy session had no per-question map
      const avgSec = s.attempted > 0 ? Math.round(s.timeSpentSeconds / s.attempted) : 0;
      for (let i = 0; i < s.correct; i++) {
        allAttempts.push({
          questionId: `${s.id}_c_${i}`,
          appId: s.appId,
          subjectId: s.subjectId,
          unitId: s.unitId,
          topicId: s.topicId,
          subtopic: s.subtopic,
          selectedOption: 'A',
          correctOption: 'A',
          isCorrect: true,
          seconds: avgSec,
          source: s.source,
          timestamp: s.timestamp,
        });
      }
      for (let i = 0; i < s.incorrect; i++) {
        allAttempts.push({
          questionId: `${s.id}_w_${i}`,
          appId: s.appId,
          subjectId: s.subjectId,
          unitId: s.unitId,
          topicId: s.topicId,
          subtopic: s.subtopic,
          selectedOption: 'B',
          correctOption: 'A',
          isCorrect: false,
          seconds: avgSec,
          source: s.source,
          timestamp: s.timestamp,
        });
      }
    }
  });

  // Catalog question counts per subject & topic for coverage
  const appQuestions = (questions || []).filter((q) => !filters.examId || filters.examId === 'all' ? q.appId === activeApp?.id : q.appId === filters.examId);
  const catalogBySubject = new Map<string, number>();
  const catalogByTopic = new Map<string, number>();
  appQuestions.forEach((q) => {
    if (q.subjectId) catalogBySubject.set(q.subjectId, (catalogBySubject.get(q.subjectId) || 0) + 1);
    if (q.topicId) catalogByTopic.set(q.topicId, (catalogByTopic.get(q.topicId) || 0) + 1);
  });

  // Bookmark counts per topic
  const bookmarksByTopic = new Map<string, number>();
  (bookmarks || []).forEach((b) => {
    if (b.itemType === 'mcq' && b.topicId) {
      bookmarksByTopic.set(b.topicId, (bookmarksByTopic.get(b.topicId) || 0) + 1);
    }
  });

  // Per-question mistake & recovery history
  const questionTimeline = new Map<string, NormalizedQuestionAttempt[]>();
  allAttempts.forEach((a) => {
    if (a.questionId.includes('_c_') || a.questionId.includes('_w_')) return;
    const list = questionTimeline.get(a.questionId) || [];
    list.push(a);
    questionTimeline.set(a.questionId, list);
  });

  const nowMs = Date.now();

  // Build Subject -> Unit -> Topic -> Subtopic Mastery Hierarchy using existing syllabus
  const subjectMastery: SubjectMasteryNode[] = (activeApp?.syllabus || []).map((subj) => {
    const subjAttempts = allAttempts.filter((a) => a.subjectId === subj.id);
    const subjUniqueQ = new Set(subjAttempts.map((a) => a.questionId)).size;
    const subjCatalog = Math.max(catalogBySubject.get(subj.id) || 0, subjUniqueQ);

    const units: UnitMasteryNode[] = (subj.units || []).map((unit) => {
      const unitAttempts = subjAttempts.filter((a) => a.unitId === unit.id);

      const topics: TopicMasteryNode[] = (unit.topics || []).map((topic) => {
        const topicAttempts = subjAttempts.filter((a) => a.topicId === topic.id);
        const attempted = topicAttempts.length;
        const correct = topicAttempts.filter((a) => a.isCorrect).length;
        const incorrect = attempted - correct;
        const accuracy = attempted > 0 ? Math.round((correct / attempted) * 100) : 0;
        const timed = topicAttempts.filter((a) => a.seconds > 0);
        const avgSeconds = timed.length > 0 ? Math.round(timed.reduce((s, a) => s + a.seconds, 0) / timed.length) : 0;
        const lastPracticedAt = topicAttempts.length > 0 ? topicAttempts[topicAttempts.length - 1].timestamp : undefined;
        const daysSince = lastPracticedAt ? Math.floor((nowMs - new Date(lastPracticedAt).getTime()) / 86400000) : undefined;
        const splitTrend = computeSplitTrend(topicAttempts);

        const uniqueQ = new Set(topicAttempts.map((a) => a.questionId)).size;
        const catalogCount = Math.max(catalogByTopic.get(topic.id) || 0, uniqueQ);
        const coveragePct = catalogCount > 0 ? Math.min(100, Math.round((uniqueQ / catalogCount) * 100)) : 0;

        // Wrong question IDs in this topic
        const wrongSet = new Set<string>();
        topicAttempts.forEach((a) => {
          if (!a.isCorrect && !a.questionId.includes('_w_')) wrongSet.add(a.questionId);
        });

        // Subtopics breakdown
        const subNames = Array.from(
          new Set([
            ...(topic.subtopics || []),
            ...topicAttempts.map((a) => a.subtopic).filter(Boolean),
          ])
        );
        const subtopics: SubtopicMasteryNode[] = subNames.map((subName) => {
          const subAtt = topicAttempts.filter(
            (a) => (a.subtopic || '').trim().toLowerCase() === subName.trim().toLowerCase()
          );
          const sAttempted = subAtt.length;
          const sCorrect = subAtt.filter((a) => a.isCorrect).length;
          const sTimed = subAtt.filter((a) => a.seconds > 0);
          return {
            name: subName,
            attempted: sAttempted,
            correct: sCorrect,
            incorrect: sAttempted - sCorrect,
            accuracy: sAttempted > 0 ? Math.round((sCorrect / sAttempted) * 100) : 0,
            avgSeconds: sTimed.length > 0 ? Math.round(sTimed.reduce((sum, a) => sum + a.seconds, 0) / sTimed.length) : 0,
            lastPracticedAt: subAtt.length > 0 ? subAtt[subAtt.length - 1].timestamp : undefined,
          };
        });

        return {
          topicId: topic.id,
          topicName: topic.name,
          unitId: unit.id,
          unitName: unit.name,
          subjectId: subj.id,
          subjectName: subj.name,
          attempted,
          correct,
          incorrect,
          accuracy,
          avgSeconds,
          masteryScore: calculateMasteryScore(accuracy, attempted, daysSince),
          trend: splitTrend.trend,
          trendDelta: splitTrend.delta,
          lastPracticedAt,
          catalogCount,
          coveragePct,
          subtopics,
          wrongQuestionIds: Array.from(wrongSet),
          bookmarkedCount: bookmarksByTopic.get(topic.id) || 0,
        };
      });

      const uAttempted = unitAttempts.length;
      const uCorrect = unitAttempts.filter((a) => a.isCorrect).length;
      const uAcc = uAttempted > 0 ? Math.round((uCorrect / uAttempted) * 100) : 0;
      const uTimed = unitAttempts.filter((a) => a.seconds > 0);
      const uLast = unitAttempts.length > 0 ? unitAttempts[unitAttempts.length - 1].timestamp : undefined;
      const uDays = uLast ? Math.floor((nowMs - new Date(uLast).getTime()) / 86400000) : undefined;

      return {
        unitId: unit.id,
        unitName: unit.name,
        subjectId: subj.id,
        attempted: uAttempted,
        correct: uCorrect,
        incorrect: uAttempted - uCorrect,
        accuracy: uAcc,
        avgSeconds: uTimed.length > 0 ? Math.round(uTimed.reduce((s, a) => s + a.seconds, 0) / uTimed.length) : 0,
        masteryScore: calculateMasteryScore(uAcc, uAttempted, uDays),
        topics,
      };
    });

    const sAttempted = subjAttempts.length;
    const sCorrect = subjAttempts.filter((a) => a.isCorrect).length;
    const sAcc = sAttempted > 0 ? Math.round((sCorrect / sAttempted) * 100) : 0;
    const sTimed = subjAttempts.filter((a) => a.seconds > 0);
    const sLast = subjAttempts.length > 0 ? subjAttempts[subjAttempts.length - 1].timestamp : undefined;
    const sDays = sLast ? Math.floor((nowMs - new Date(sLast).getTime()) / 86400000) : undefined;
    const sTrend = computeSplitTrend(subjAttempts);

    return {
      subjectId: subj.id,
      subjectName: subj.name,
      attempted: sAttempted,
      correct: sCorrect,
      incorrect: sAttempted - sCorrect,
      accuracy: sAcc,
      avgSeconds: sTimed.length > 0 ? Math.round(sTimed.reduce((sum, a) => sum + a.seconds, 0) / sTimed.length) : 0,
      masteryScore: calculateMasteryScore(sAcc, sAttempted, sDays),
      trend: sTrend.trend,
      trendDelta: sTrend.delta,
      lastPracticedAt: sLast,
      catalogCount: subjCatalog,
      coveragePct: subjCatalog > 0 ? Math.min(100, Math.round((subjUniqueQ / subjCatalog) * 100)) : 0,
      units,
    };
  });

  // Weak Areas Intelligence with transparent eligibility thresholds
  const weakAreas: WeakAreaItem[] = [];
  subjectMastery.forEach((subj) => {
    subj.units.forEach((unit) => {
      unit.topics.forEach((topic) => {
        // Strict eligibility: never label unstarted topics (< 3 attempts) as weak!
        if (topic.attempted < 3) return;

        const reasons: WeakAreaReason[] = [];
        const reasonLabels: string[] = [];
        let priority = 0;

        if (topic.accuracy < 60) {
          reasons.push('low_accuracy');
          reasonLabels.push(`Low accuracy (${topic.accuracy}%)`);
          priority += (65 - topic.accuracy) * 1.4;
        }

        // Count repeatedly wrong questions in this topic
        let repeatedMistakes = 0;
        topic.wrongQuestionIds.forEach((qId) => {
          const hist = questionTimeline.get(qId) || [];
          const wrongs = hist.filter((h) => !h.isCorrect).length;
          if (wrongs >= 2) repeatedMistakes++;
        });
        if (repeatedMistakes > 0) {
          reasons.push('repeated_mistakes');
          reasonLabels.push(`${repeatedMistakes} repeated mistake${repeatedMistakes > 1 ? 's' : ''}`);
          priority += repeatedMistakes * 18;
        }

        if (topic.avgSeconds > 55) {
          reasons.push('slow_response');
          reasonLabels.push(`Slow pace (${topic.avgSeconds}s/Q)`);
          priority += 16;
        }

        if (topic.trend === 'declining' && topic.trendDelta <= -10) {
          reasons.push('declining_accuracy');
          reasonLabels.push(`Declining (${topic.trendDelta}%)`);
          priority += Math.abs(topic.trendDelta);
        }

        const daysSince = topic.lastPracticedAt
          ? Math.floor((nowMs - new Date(topic.lastPracticedAt).getTime()) / 86400000)
          : undefined;
        if (daysSince !== undefined && daysSince >= 14 && topic.accuracy < 80) {
          reasons.push('stale_practice');
          reasonLabels.push(`Not practiced for ${daysSince}d`);
          priority += Math.min(25, daysSince);
        }

        if (topic.attempted >= 3 && topic.attempted < 6 && topic.accuracy < 75) {
          reasons.push('low_practice_volume');
          reasonLabels.push(`Low practice volume (${topic.attempted} Qs)`);
          priority += 10;
        }

        if (reasons.length === 0) return;

        weakAreas.push({
          id: `${subj.subjectId}_${unit.unitId}_${topic.topicId}`,
          subjectId: subj.subjectId,
          subjectName: subj.subjectName,
          unitId: unit.unitId,
          unitName: unit.unitName,
          topicId: topic.topicId,
          topicName: topic.topicName,
          subtopic: topic.subtopics[0]?.name,
          accuracy: topic.accuracy,
          attempted: topic.attempted,
          avgSeconds: topic.avgSeconds,
          repeatedMistakeCount: repeatedMistakes,
          daysSinceLastPracticed: daysSince,
          priorityScore: Math.round(priority),
          priorityLevel: priority >= 55 ? 'critical' : priority >= 30 ? 'high' : 'moderate',
          reasons,
          reasonLabels,
          wrongQuestionIds: topic.wrongQuestionIds,
          bookmarkedCount: topic.bookmarkedCount,
        });
      });
    });
  });
  weakAreas.sort((a, b) => b.priorityScore - a.priorityScore);

  // Revision & Retention Insights (connected directly to existing Bookmarks & attempt history)
  let previouslyIncorrectCount = 0;
  let repeatedMistakesCount = 0;
  let recoveredQuestionsCount = 0;
  const trackedWrongIds: string[] = [];

  questionTimeline.forEach((timeline, qId) => {
    const firstWrongIdx = timeline.findIndex((a) => !a.isCorrect);
    if (firstWrongIdx >= 0) {
      previouslyIncorrectCount++;
      const totalWrongs = timeline.filter((a) => !a.isCorrect).length;
      if (totalWrongs >= 2) repeatedMistakesCount++;
      const laterCorrect = timeline.slice(firstWrongIdx + 1).some((a) => a.isCorrect);
      if (laterCorrect) {
        recoveredQuestionsCount++;
      } else {
        trackedWrongIds.push(qId);
      }
    }
  });

  const mcqBookmarks = (bookmarks || []).filter((b) => b.itemType === 'mcq');
  const revisedBookmarksCount = mcqBookmarks.filter(
    (b) => (b.revisionCount || 0) > 0 || !!b.lastRevisedAt || b.revisionStatus === 'mastered'
  ).length;
  const masteredBookmarksCount = mcqBookmarks.filter((b) => b.revisionStatus === 'mastered').length;
  const dueForRevisionCount = mcqBookmarks.filter(
    (b) =>
      b.revisionStatus !== 'mastered' &&
      (b.revisionStatus === 'needs_revision' ||
        b.revisionStatus === 'difficult' ||
        b.attemptStatus === 'incorrect' ||
        (b.revisionCount || 0) === 0)
  ).length;

  const improvementAfterRevisionPct =
    previouslyIncorrectCount > 0
      ? Math.round((recoveredQuestionsCount / previouslyIncorrectCount) * 100)
      : null;

  const revision: RevisionRetentionMetrics = {
    previouslyIncorrectCount,
    repeatedMistakesCount,
    revisedBookmarksCount,
    masteredBookmarksCount,
    dueForRevisionCount,
    improvementAfterRevisionPct,
    recoveredQuestionsCount,
    trackedWrongIds,
  };

  // Exam Readiness Score (0-100, transparent threshold >= 10 attempts)
  const READINESS_MIN_ATTEMPTS = 10;
  const practicedSubjects = subjectMastery.filter((s) => s.attempted > 0);
  const allTopics = subjectMastery.flatMap((s) => s.units.flatMap((u) => u.topics));
  const practicedTopics = allTopics.filter((t) => t.attempted > 0);
  const syllabusCoveragePct =
    allTopics.length > 0 ? Math.round((practicedTopics.length / allTopics.length) * 100) : 0;

  const topicMasteryAvg =
    practicedTopics.length > 0
      ? Math.round(practicedTopics.reduce((sum, t) => sum + t.masteryScore, 0) / practicedTopics.length)
      : 0;

  const recent14d = sessions.filter((s) => nowMs - new Date(s.timestamp).getTime() <= 14 * 86400000);
  const recentAttempts = recent14d.reduce((sum, s) => sum + s.attempted, 0);
  const recentCorrect = recent14d.reduce((sum, s) => sum + s.correct, 0);
  const recentAccuracyPct =
    recentAttempts > 0 ? Math.round((recentCorrect / recentAttempts) * 100) : overallAccuracy;

  const mockSessions = sessions.filter((s) => s.source === 'mock');
  const hasMockData = mockSessions.length > 0;
  const mockPerfPct = hasMockData
    ? Math.round(mockSessions.reduce((sum, m) => sum + m.scorePct, 0) / mockSessions.length)
    : 0;

  const revisionConsistencyPct = Math.min(
    100,
    Math.round(
      Math.min(1, streaks.current / 7) * 60 +
        (mcqBookmarks.length > 0 ? (revisedBookmarksCount / mcqBookmarks.length) * 40 : Math.min(40, sessions.length * 8))
    )
  );

  const practiceVolumePct = Math.min(100, Math.round((totalAttempted / 150) * 100));

  const readinessComponents = [
    {
      id: 'syllabus',
      label: 'Syllabus Coverage',
      score: syllabusCoveragePct,
      weightPct: hasMockData ? 20 : 24,
      detail: `${practicedTopics.length} of ${allTopics.length} topics practiced`,
    },
    {
      id: 'mastery',
      label: 'Topic Mastery',
      score: topicMasteryAvg,
      weightPct: hasMockData ? 25 : 28,
      detail: `${practicedTopics.length} active topic scores averaged`,
    },
    {
      id: 'recent_accuracy',
      label: 'Recent Accuracy',
      score: recentAccuracyPct,
      weightPct: hasMockData ? 20 : 24,
      detail: recentAttempts > 0 ? `Last 14 days (${recentAttempts} Qs)` : `Overall (${totalAttempted} Qs)`,
    },
    ...(hasMockData
      ? [
          {
            id: 'mocks',
            label: 'Mock Test Performance',
            score: mockPerfPct,
            weightPct: 15,
            detail: `${mockSessions.length} completed mock${mockSessions.length > 1 ? 's' : ''}`,
          },
        ]
      : []),
    {
      id: 'revision',
      label: 'Revision Consistency',
      score: revisionConsistencyPct,
      weightPct: hasMockData ? 10 : 12,
      detail: `${streaks.current}d streak · ${revisedBookmarksCount} revised`,
    },
    {
      id: 'volume',
      label: 'Practice Depth',
      score: practiceVolumePct,
      weightPct: hasMockData ? 10 : 12,
      detail: `${totalAttempted} validated questions solved`,
    },
  ];

  const isReadinessEligible = totalAttempted >= READINESS_MIN_ATTEMPTS;
  const readinessScore = isReadinessEligible
    ? Math.round(
        readinessComponents.reduce((sum, c) => sum + (c.score * c.weightPct) / 100, 0)
      )
    : 0;

  // Period comparisons (Week vs Prev Week, Month vs Prev Month, Current 30d vs Prev 30d)
  const dayMs = 86400000;
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const startOfWeek = new Date(startOfToday);
  startOfWeek.setDate(startOfToday.getDate() - startOfToday.getDay());
  const startOfPrevWeek = new Date(startOfWeek.getTime() - 7 * dayMs);

  const startOfMonth = new Date(startOfToday.getFullYear(), startOfToday.getMonth(), 1);
  const startOfPrevMonth = new Date(startOfToday.getFullYear(), startOfToday.getMonth() - 1, 1);

  const comparisons = {
    week: buildPeriodComparison(
      sessions,
      startOfWeek.getTime(),
      nowMs,
      startOfPrevWeek.getTime(),
      startOfWeek.getTime(),
      'This Week',
      'Last Week'
    ),
    month: buildPeriodComparison(
      sessions,
      startOfMonth.getTime(),
      nowMs,
      startOfPrevMonth.getTime(),
      startOfMonth.getTime(),
      'This Month',
      'Last Month'
    ),
    rolling30: buildPeriodComparison(
      sessions,
      nowMs - 30 * dayMs,
      nowMs,
      nowMs - 60 * dayMs,
      nowMs - 30 * dayMs,
      'Last 30 Days',
      'Previous 30 Days'
    ),
  };

  const readinessDelta =
    isReadinessEligible && comparisons.rolling30.previous.sessions > 0
      ? comparisons.rolling30.deltas.masteryAvg
      : null;

  const strongestAreas = [...practicedSubjects]
    .sort((a, b) => b.masteryScore - a.masteryScore)
    .slice(0, 3)
    .map((s) => `${s.subjectName} (${s.accuracy}%)`);

  const improvementAreas =
    weakAreas.length > 0
      ? weakAreas.slice(0, 3).map((w) => `${w.topicName} (${w.accuracy}%)`)
      : [...practicedSubjects]
          .sort((a, b) => a.masteryScore - b.masteryScore)
          .slice(0, 2)
          .map((s) => `${s.subjectName} (${s.accuracy}%)`);

  const readiness: ExamReadinessBreakdown = {
    isEligible: isReadinessEligible,
    requiredAttempts: READINESS_MIN_ATTEMPTS,
    currentAttempts: totalAttempted,
    score: readinessScore,
    deltaFromPrevious: readinessDelta,
    components: readinessComponents,
    strongestAreas,
    improvementAreas,
  };

  // Speed & Accuracy Quadrant Analysis (only topics with >= 3 attempts & valid timing)
  const speedPoints: SpeedAccuracyPoint[] = [];
  const quadrantCounts: Record<
    'fast_accurate' | 'slow_accurate' | 'fast_inaccurate' | 'slow_inaccurate',
    number
  > = {
    fast_accurate: 0,
    slow_accurate: 0,
    fast_inaccurate: 0,
    slow_inaccurate: 0,
  };

  practicedTopics.forEach((t) => {
    if (t.attempted < 3 || t.avgSeconds <= 0) return;
    const isAccurate = t.accuracy >= 70;
    const isFast = t.avgSeconds <= 40;
    const quadrant: SpeedAccuracyPoint['quadrant'] =
      isAccurate && isFast
        ? 'fast_accurate'
        : isAccurate && !isFast
        ? 'slow_accurate'
        : !isAccurate && isFast
        ? 'fast_inaccurate'
        : 'slow_inaccurate';
    quadrantCounts[quadrant]++;
    speedPoints.push({
      id: t.topicId,
      name: t.topicName,
      subjectName: t.subjectName,
      accuracy: t.accuracy,
      avgSeconds: t.avgSeconds,
      attempted: t.attempted,
      quadrant,
    });
  });

  // Fallback to subjects if no individual topic has >= 3 timed attempts yet
  if (speedPoints.length === 0) {
    practicedSubjects.forEach((s) => {
      if (s.attempted < 3 || s.avgSeconds <= 0) return;
      const isAccurate = s.accuracy >= 70;
      const isFast = s.avgSeconds <= 40;
      const quadrant: SpeedAccuracyPoint['quadrant'] =
        isAccurate && isFast
          ? 'fast_accurate'
          : isAccurate && !isFast
          ? 'slow_accurate'
          : !isAccurate && isFast
          ? 'fast_inaccurate'
          : 'slow_inaccurate';
      quadrantCounts[quadrant]++;
      speedPoints.push({
        id: s.subjectId,
        name: s.subjectName,
        subjectName: s.subjectName,
        accuracy: s.accuracy,
        avgSeconds: s.avgSeconds,
        attempted: s.attempted,
        quadrant,
      });
    });
  }

  let speedGuidance =
    'Complete at least 3 timed questions in a topic to unlock accuracy-versus-pace coaching.';
  if (speedPoints.length > 0) {
    if (quadrantCounts.fast_inaccurate > 0) {
      speedGuidance =
        'Some areas show quick answers with lower accuracy. Taking an extra 10–15 seconds to verify options and eliminate traps can lift accuracy meaningfully—prioritize accuracy over speed.';
    } else if (quadrantCounts.slow_inaccurate > 0) {
      speedGuidance =
        'A few topics take longer and still miss marks. Revisit core theory notes and solved explanations first so conceptual clarity reduces both hesitation and errors.';
    } else if (quadrantCounts.slow_accurate > 0 && quadrantCounts.fast_accurate === 0) {
      speedGuidance =
        'Your accuracy is strong while taking careful time. Keep your accuracy-first discipline; speed will naturally tighten as you see familiar patterns through steady revision.';
    } else {
      speedGuidance =
        'Great balance between accuracy and steady pacing. Maintain careful reading habits as you expand into untouched syllabus topics.';
    }
  }

  // Personal Best & Milestones (compare against stored prior records for real "New Record" celebration)
  const eligibleAccSessions = sessions.filter((s) => s.attempted >= 3);
  const bestAccSession =
    eligibleAccSessions.length > 0
      ? eligibleAccSessions.reduce((best, s) => (s.accuracy > best.accuracy ? s : best), eligibleAccSessions[0])
      : null;

  const bestMock =
    mockSessions.length > 0
      ? mockSessions.reduce((best, m) => (m.scorePct > best.scorePct ? m : best), mockSessions[0])
      : null;

  const mostQInDayCell = Object.values(heatmapByDate).reduce<HeatmapDayCell | null>(
    (best, cell) => (!best || cell.questions > best.questions ? cell : best),
    null
  );

  const mostImprovedSubj = practicedSubjects
    .filter((s) => s.trend === 'improving' && s.trendDelta > 0)
    .sort((a, b) => b.trendDelta - a.trendDelta)[0] || null;

  const validFastCorrect = allAttempts.filter(
    (a) => a.isCorrect && a.seconds >= 2 && a.seconds <= 300
  );
  const fastestCorrectSec =
    validFastCorrect.length > 0
      ? Math.min(...validFastCorrect.map((a) => a.seconds))
      : 0;

  const highestWeeklyQ =
    trends.weekly.length > 0
      ? Math.max(...trends.weekly.map((w) => w.questionsSolved))
      : 0;

  const totalRevisionActions = revisionLog.reduce((sum, r) => sum + r.revisedCount, 0) + revisedBookmarksCount;

  const uidKey = `${RECORDS_STORAGE_PREFIX}${userId || 'guest'}`;
  let storedPrior: Record<string, number> = {};
  try {
    const raw = typeof window !== 'undefined' ? localStorage.getItem(uidKey) : null;
    if (raw) storedPrior = JSON.parse(raw);
  } catch {
    storedPrior = {};
  }

  const rawRecords: Array<Omit<PersonalRecordItem, 'isNewRecord'>> = [
    {
      id: 'best_accuracy',
      label: 'Highest Accuracy Session',
      value: bestAccSession ? `${bestAccSession.accuracy}%` : '—',
      numericValue: bestAccSession?.accuracy || 0,
      subtext: bestAccSession ? `${bestAccSession.correct}/${bestAccSession.attempted} · ${bestAccSession.title}` : 'Min. 3 questions in a session',
      achieved: !!bestAccSession,
    },
    {
      id: 'best_mock',
      label: 'Best Mock Test Score',
      value: bestMock ? `${bestMock.scorePct}%` : '—',
      numericValue: bestMock?.scorePct || 0,
      subtext: bestMock ? bestMock.title : 'Complete a mock test to set record',
      achieved: !!bestMock,
    },
    {
      id: 'longest_streak',
      label: 'Longest Study Streak',
      value: streaks.longest > 0 ? `${streaks.longest}d` : '—',
      numericValue: streaks.longest,
      subtext: streaks.current > 0 ? `Active streak: ${streaks.current} day${streaks.current > 1 ? 's' : ''}` : 'Practice daily to build a streak',
      achieved: streaks.longest > 0,
    },
    {
      id: 'most_day',
      label: 'Most Questions in One Day',
      value: mostQInDayCell && mostQInDayCell.questions > 0 ? `${mostQInDayCell.questions} Qs` : '—',
      numericValue: mostQInDayCell?.questions || 0,
      subtext: mostQInDayCell && mostQInDayCell.questions > 0 ? `Achieved on ${mostQInDayCell.date}` : 'No daily record yet',
      achieved: !!(mostQInDayCell && mostQInDayCell.questions > 0),
    },
    {
      id: 'most_improved',
      label: 'Most Improved Subject',
      value: mostImprovedSubj ? `+${mostImprovedSubj.trendDelta}%` : '—',
      numericValue: mostImprovedSubj?.trendDelta || 0,
      subtext: mostImprovedSubj ? mostImprovedSubj.subjectName : 'Practice across sessions to track gains',
      achieved: !!mostImprovedSubj,
    },
    {
      id: 'fastest_correct',
      label: 'Fastest Valid Correct',
      value: fastestCorrectSec > 0 ? `${fastestCorrectSec}s` : '—',
      numericValue: fastestCorrectSec > 0 ? Math.max(1, 300 - fastestCorrectSec) : 0,
      subtext: fastestCorrectSec > 0 ? 'Validated response >= 2s' : 'Timed question responses appear here',
      achieved: fastestCorrectSec > 0,
    },
    {
      id: 'highest_week',
      label: 'Highest Weekly Volume',
      value: highestWeeklyQ > 0 ? `${highestWeeklyQ} Qs` : '—',
      numericValue: highestWeeklyQ,
      subtext: highestWeeklyQ > 0 ? 'Peak 7-day solved count' : 'Keep solving weekly',
      achieved: highestWeeklyQ > 0,
    },
    {
      id: 'revision_milestone',
      label: 'Revision Milestones',
      value: masteredBookmarksCount > 0 ? `${masteredBookmarksCount} Mastered` : totalRevisionActions > 0 ? `${totalRevisionActions} Revised` : '—',
      numericValue: masteredBookmarksCount * 10 + totalRevisionActions,
      subtext: `${revisedBookmarksCount} bookmarks revised · ${masteredBookmarksCount} mastered`,
      achieved: masteredBookmarksCount > 0 || totalRevisionActions > 0,
    },
  ];

  const nextStored: Record<string, number> = { ...storedPrior };
  const records: PersonalRecordItem[] = rawRecords.map((rec) => {
    const prevVal = storedPrior[rec.id] || 0;
    const isNewRecord = rec.achieved && prevVal > 0 && rec.numericValue > prevVal;
    if (rec.achieved && rec.numericValue > prevVal) {
      nextStored[rec.id] = rec.numericValue;
    }
    return { ...rec, isNewRecord };
  });

  try {
    if (typeof window !== 'undefined' && Object.keys(nextStored).length > 0) {
      localStorage.setItem(uidKey, JSON.stringify(nextStored));
    }
  } catch {
    // ignore storage errors
  }

  // Smart Study Recommendations (deduplicated, data-driven, actionable)
  const recommendations: StudyRecommendation[] = [];
  const usedTargets = new Set<string>();

  if (weakAreas.length > 0) {
    const topWeak = weakAreas[0];
    usedTargets.add(topWeak.topicId);
    recommendations.push({
      id: `rec_weak_${topWeak.topicId}`,
      title: `Strengthen ${topWeak.topicName}`,
      description: `${topWeak.accuracy}% accuracy across ${topWeak.attempted} attempts (${topWeak.reasonLabels[0]}). A focused drill here gives the fastest score lift.`,
      category: 'weak_topic',
      priority: 'high',
      actionLabel: 'Practice Topic',
      actionType: 'practice_topic',
      payload: {
        subjectId: topWeak.subjectId,
        unitId: topWeak.unitId,
        topicId: topWeak.topicId,
        subtopic: topWeak.subtopic,
      },
    });
  }

  if (trackedWrongIds.length >= 2) {
    recommendations.push({
      id: 'rec_mistakes_drill',
      title: `Revise ${trackedWrongIds.length} Unresolved Mistakes`,
      description: 'Re-attempting questions you missed earlier locks in error patterns and raises retention.',
      category: 'mistakes',
      priority: 'high',
      actionLabel: 'Start Mistake Quiz',
      actionType: 'focused_quiz',
      payload: {
        questionIds: trackedWrongIds.slice(0, 20),
        title: 'Mistake Recovery Quiz',
      },
    });
  }

  if (dueForRevisionCount > 0) {
    recommendations.push({
      id: 'rec_bookmarks_due',
      title: `Review ${dueForRevisionCount} Bookmarks Due for Revision`,
      description: 'Use Flashcard Mode or a timed Bookmark Quiz to convert saved questions into mastered concepts.',
      category: 'revision',
      priority: 'medium',
      actionLabel: 'Open Revision Library',
      actionType: 'open_bookmarks',
    });
  }

  const decliningTopic = allTopics.find(
    (t) => t.attempted >= 4 && t.trend === 'declining' && !usedTargets.has(t.topicId)
  );
  if (decliningTopic) {
    usedTargets.add(decliningTopic.topicId);
    recommendations.push({
      id: `rec_declining_${decliningTopic.topicId}`,
      title: `Stop Dip in ${decliningTopic.topicName}`,
      description: `Recent accuracy dipped by ${Math.abs(decliningTopic.trendDelta)}% compared to earlier sessions. A quick refresher will stabilize recall.`,
      category: 'declining',
      priority: 'medium',
      actionLabel: 'Refresh Topic',
      actionType: 'practice_topic',
      payload: {
        subjectId: decliningTopic.subjectId,
        unitId: decliningTopic.unitId,
        topicId: decliningTopic.topicId,
        subtopic: decliningTopic.subtopics[0]?.name,
      },
    });
  }

  const unstartedSubject = subjectMastery.find((s) => s.attempted === 0 && s.units.length > 0);
  if (unstartedSubject) {
    const firstUnit = unstartedSubject.units[0];
    const firstTopic = firstUnit?.topics?.[0];
    recommendations.push({
      id: `rec_coverage_${unstartedSubject.subjectId}`,
      title: `Expand Coverage into ${unstartedSubject.subjectName}`,
      description: `You haven't practiced ${unstartedSubject.subjectName} yet. Even a 10-question diagnostic lifts syllabus coverage and readiness.`,
      category: 'coverage',
      priority: 'normal',
      actionLabel: 'Explore Subject',
      actionType: firstTopic ? 'practice_topic' : 'open_syllabus',
      payload: firstTopic
        ? {
            subjectId: unstartedSubject.subjectId,
            unitId: firstUnit.unitId,
            topicId: firstTopic.topicId,
            subtopic: firstTopic.subtopics[0]?.name,
          }
        : { subjectId: unstartedSubject.subjectId },
    });
  }

  if (mockSessions.length === 0 && totalAttempted >= 10) {
    recommendations.push({
      id: 'rec_first_mock',
      title: 'Take a Full Timed Mock Test',
      description: 'You have strong practice momentum. Completing a mock test unlocks timed exam-readiness calibration.',
      category: 'mock',
      priority: 'normal',
      actionLabel: 'Open Mock Tests',
      actionType: 'open_mocks',
    });
  } else if (mockSessions.length > 0 && mockPerfPct < 65) {
    recommendations.push({
      id: 'rec_mock_improve',
      title: 'Strengthen Timed Mock Execution',
      description: `Your mock test average is ${mockPerfPct}%. Re-taking a targeted mock test after weak-area revision helps bridge exam pressure.`,
      category: 'mock',
      priority: 'medium',
      actionLabel: 'Go to Mock Tests',
      actionType: 'open_mocks',
    });
  }

  return {
    hasAnyRawActivity,
    filteredSessionCount: sessions.length,
    overview,
    trends,
    subjectMastery,
    weakAreas,
    readiness,
    records,
    heatmapByDate,
    activePracticeDaysCount: activeDateKeys.size,
    speedAccuracy: {
      isEligible: speedPoints.length > 0,
      points: speedPoints,
      quadrantCounts,
      guidance: speedGuidance,
    },
    revision,
    recommendations: recommendations.slice(0, 6),
    comparisons,
    sessions,
  };
}
