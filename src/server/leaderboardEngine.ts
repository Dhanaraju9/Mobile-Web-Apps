/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import crypto from "crypto";

// ---------------------------------------------------------------------------
// Configurable Progression, League & Anti-Cheat Thresholds
// ---------------------------------------------------------------------------
export type LeaderboardPeriod = "weekly" | "monthly" | "all_time";

export type LeaderboardCategory =
  | "weekly_champions"
  | "monthly_legends"
  | "all_time_leaders"
  | "accuracy_masters"
  | "consistency_champions"
  | "xp_earners"
  | "mock_test_champions";

export type LeaderboardScope = "global" | "friends" | "group";

export interface LeagueTierConfig {
  id: string;
  name: string;
  minXp: number;
  maxXp: number | null;
  order: number;
}

export const LEAGUE_TIERS: LeagueTierConfig[] = [
  { id: "novice", name: "Novice", minXp: 0, maxXp: 299, order: 1 },
  { id: "bronze", name: "Bronze", minXp: 300, maxXp: 799, order: 2 },
  { id: "silver", name: "Silver", minXp: 800, maxXp: 1799, order: 3 },
  { id: "gold", name: "Gold", minXp: 1800, maxXp: 3499, order: 4 },
  { id: "platinum", name: "Platinum", minXp: 3500, maxXp: 5999, order: 5 },
  { id: "diamond", name: "Diamond", minXp: 6000, maxXp: 9999, order: 6 },
  { id: "elite", name: "Elite", minXp: 10000, maxXp: 15999, order: 7 },
  { id: "legend", name: "Legend", minXp: 16000, maxXp: null, order: 8 },
];

export const ANTI_CHEAT_CONFIG = {
  maxDailyXp: 2500,
  maxSubmissionsPer10Min: 25,
  minSecondsPerQuestion: 1.5,
  maxQuestionsPerSubmission: 200,
  accuracyMastersMinQuestions: 10,
  mockChampionsMinTests: 1,
  practiceCorrectXp: 10,
  mockCorrectXp: 15,
  validAttemptEffortXp: 2,
  highAccuracyBonusXp: 25, // >= 90% on >= 5 questions
  goodAccuracyBonusXp: 15, // >= 75% on >= 5 questions
  dailyFirstSessionBonusXp: 20,
};

export interface PeriodStatsBucket {
  periodKey: string;
  xp: number;
  questionsAttempted: number;
  correctAnswers: number;
  incorrectAnswers: number;
  validTimedQuestions: number;
  totalStudySeconds: number;
  practiceSessions: number;
  mockTestsCompleted: number;
  mockScoreSumPct: number;
  activeDays: string[]; // YYYY-MM-DD
  firstActivityAt: string;
  lastActivityAt: string;
  examXp: Record<string, number>;
  examCorrect: Record<string, number>;
  examAttempted: Record<string, number>;
  examMocks: Record<string, number>;
  examMockScoreSum: Record<string, number>;
  examActiveDays?: Record<string, string[]>;
}

export interface AchievementStatus {
  id: string;
  title: string;
  description: string;
  unlocked: boolean;
  unlockedAt?: string;
  progressCurrent: number;
  progressTarget: number;
  category: "milestone" | "accuracy" | "consistency" | "mastery" | "mock";
}

export interface LeaderboardUserRecord {
  uid: string;
  displayName: string;
  avatarUrl?: string;
  friendCode: string;
  participateInLeaderboard: boolean;
  showPublicProfile: boolean;
  voluntaryState: string; // '' if private/unset
  medium: string; // e.g., 'EM', 'TM', 'HM', 'UM', or ''
  primaryExamId: string;
  totalXp: number;
  currentStreak: number;
  longestStreak: number;
  activeDaysAllTime: string[];
  dailyXpLedger: Record<string, number>; // YYYY-MM-DD -> XP earned that day
  dailyQuestionLedger: Record<string, string[]>; // YYYY-MM-DD -> questionIds rewarded (replay guard)
  subjectStats: Record<
    string,
    {
      attempted: number;
      correct: number;
      lowSessionSeen?: boolean;
      comebackAchieved?: boolean;
    }
  >;
  periods: Record<string, PeriodStatsBucket>; // keys: 'all_time', 'W:YYYY-Www', 'M:YYYY-MM'
  achievements: Record<string, { unlockedAt: string }>;
  friends: string[]; // array of friend UIDs
  createdAt: string;
  updatedAt: string;
}

export interface StudyGroupRecord {
  id: string;
  name: string;
  description: string;
  examId: string; // 'all' or specific appId
  period: "weekly" | "monthly";
  inviteCode: string;
  ownerUid: string;
  memberUids: string[];
  createdAt: string;
  updatedAt: string;
}

export interface LeaderboardSubmissionAudit {
  id: string;
  uid: string;
  sessionId: string;
  status: "accepted" | "duplicate" | "rate_limited" | "flagged_speed" | "rejected_invalid";
  xpAwarded: number;
  reason?: string;
  createdAt: string;
}

export interface LeaderboardStore {
  users: Record<string, LeaderboardUserRecord>;
  processedSessions: Record<string, { uid: string; xpAwarded: number; createdAt: string }>;
  groups: Record<string, StudyGroupRecord>;
  auditLogs: LeaderboardSubmissionAudit[];
  lastUpdatedAt: string;
}

export interface ActivitySubmissionInput {
  sessionId: string;
  source: "practice" | "mock";
  appId: string;
  subjectId?: string;
  topicId?: string;
  medium?: string;
  attemptedCount: number;
  correctCount: number;
  incorrectCount?: number;
  totalQuestions?: number;
  timeSpentSeconds: number;
  scorePct?: number;
  questionIds?: string[];
  answers?: Record<string, string>;
  completedAt?: string;
}

// Per-user in-memory sliding window rate limiter
const userSubmissionRateMap = new Map<string, number[]>();

// ---------------------------------------------------------------------------
// Period Key & Window Utilities (UTC Deterministic Resets)
// ---------------------------------------------------------------------------
export function getUtcDateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function getIsoWeekInfo(date: Date): { key: string; prevKey: string; label: string; resetAtIso: string } {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const dayNum = d.getUTCDay() || 7; // Mon=1 .. Sun=7
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  const key = `W:${d.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`;

  // Monday of current week
  const monday = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const curDay = monday.getUTCDay() || 7;
  monday.setUTCDate(monday.getUTCDate() - (curDay - 1));
  const nextMonday = new Date(monday.getTime() + 7 * 86400000);
  const sunday = new Date(nextMonday.getTime() - 86400000);

  // Previous week key
  const prevDate = new Date(monday.getTime() - 3 * 86400000);
  const prevD = new Date(Date.UTC(prevDate.getUTCFullYear(), prevDate.getUTCMonth(), prevDate.getUTCDate()));
  const prevDayNum = prevD.getUTCDay() || 7;
  prevD.setUTCDate(prevD.getUTCDate() + 4 - prevDayNum);
  const prevYearStart = new Date(Date.UTC(prevD.getUTCFullYear(), 0, 1));
  const prevWeekNo = Math.ceil(((prevD.getTime() - prevYearStart.getTime()) / 86400000 + 1) / 7);
  const prevKey = `W:${prevD.getUTCFullYear()}-W${String(prevWeekNo).padStart(2, "0")}`;

  const fmt = (dt: Date) =>
    dt.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

  return {
    key,
    prevKey,
    label: `${fmt(monday)} – ${fmt(sunday)}`,
    resetAtIso: nextMonday.toISOString(),
  };
}

export function getMonthInfo(date: Date): { key: string; prevKey: string; label: string; resetAtIso: string } {
  const y = date.getUTCFullYear();
  const m = date.getUTCMonth(); // 0..11
  const key = `M:${y}-${String(m + 1).padStart(2, "0")}`;

  const prevMonthDate = new Date(Date.UTC(y, m - 1, 1));
  const prevKey = `M:${prevMonthDate.getUTCFullYear()}-${String(prevMonthDate.getUTCMonth() + 1).padStart(2, "0")}`;
  const nextMonthStart = new Date(Date.UTC(y, m + 1, 1));

  const label = date.toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
  return {
    key,
    prevKey,
    label,
    resetAtIso: nextMonthStart.toISOString(),
  };
}

// ---------------------------------------------------------------------------
// Progression Math (XP -> Level -> League)
// ---------------------------------------------------------------------------
export function computeLevelFromXp(totalXp: number): {
  level: number;
  currentLevelFloorXp: number;
  nextLevelXp: number;
  xpIntoLevel: number;
  xpNeededForNext: number;
  progressPct: number;
} {
  const xp = Math.max(0, Math.floor(totalXp));
  // Smooth progressive curve: L1: 0, L2: 120, L3: 300, L4: 540, L5: 840...
  // delta(L) = 120 + (L - 1) * 60
  let level = 1;
  let floor = 0;
  let step = 120;
  while (xp >= floor + step && level < 100) {
    floor += step;
    level += 1;
    step = 120 + (level - 1) * 60;
  }
  const nextLevelXp = floor + step;
  const xpIntoLevel = xp - floor;
  const progressPct = Math.min(100, Math.round((xpIntoLevel / Math.max(1, step)) * 100));
  return {
    level,
    currentLevelFloorXp: floor,
    nextLevelXp,
    xpIntoLevel,
    xpNeededForNext: Math.max(0, nextLevelXp - xp),
    progressPct,
  };
}

export function computeLeagueFromXp(totalXp: number): {
  current: LeagueTierConfig;
  next: LeagueTierConfig | null;
  xpToNextLeague: number;
  leagueProgressPct: number;
} {
  const xp = Math.max(0, Math.floor(totalXp));
  let current = LEAGUE_TIERS[0];
  for (const tier of LEAGUE_TIERS) {
    if (xp >= tier.minXp) {
      current = tier;
    }
  }
  const idx = LEAGUE_TIERS.findIndex((t) => t.id === current.id);
  const next = idx >= 0 && idx < LEAGUE_TIERS.length - 1 ? LEAGUE_TIERS[idx + 1] : null;
  if (!next) {
    return { current, next: null, xpToNextLeague: 0, leagueProgressPct: 100 };
  }
  const span = Math.max(1, next.minXp - current.minXp);
  const pct = Math.min(100, Math.max(0, Math.round(((xp - current.minXp) / span) * 100)));
  return {
    current,
    next,
    xpToNextLeague: Math.max(0, next.minXp - xp),
    leagueProgressPct: pct,
  };
}

// ---------------------------------------------------------------------------
// Store Bootstrap & Helpers
// ---------------------------------------------------------------------------
export function ensureLeaderboardStore(db: any): LeaderboardStore {
  if (!db.leaderboard || typeof db.leaderboard !== "object") {
    db.leaderboard = {
      users: {},
      processedSessions: {},
      groups: {},
      auditLogs: [],
      lastUpdatedAt: new Date().toISOString(),
    };
  }
  const store = db.leaderboard as LeaderboardStore;
  if (!store.users) store.users = {};
  if (!store.processedSessions) store.processedSessions = {};
  if (!store.groups) store.groups = {};
  if (!Array.isArray(store.auditLogs)) store.auditLogs = [];
  if (!store.lastUpdatedAt) store.lastUpdatedAt = new Date().toISOString();
  return store;
}

function createEmptyBucket(periodKey: string, nowIso: string): PeriodStatsBucket {
  return {
    periodKey,
    xp: 0,
    questionsAttempted: 0,
    correctAnswers: 0,
    incorrectAnswers: 0,
    validTimedQuestions: 0,
    totalStudySeconds: 0,
    practiceSessions: 0,
    mockTestsCompleted: 0,
    mockScoreSumPct: 0,
    activeDays: [],
    firstActivityAt: nowIso,
    lastActivityAt: nowIso,
    examXp: {},
    examCorrect: {},
    examAttempted: {},
    examMocks: {},
    examMockScoreSum: {},
    examActiveDays: {},
  };
}

function generateFriendCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.randomBytes(6);
  let code = "ASP-";
  for (let i = 0; i < 6; i++) {
    code += chars[bytes[i] % chars.length];
  }
  return code;
}

function generateGroupInviteCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.randomBytes(6);
  let code = "GRP-";
  for (let i = 0; i < 6; i++) {
    code += chars[bytes[i] % chars.length];
  }
  return code;
}

export function sanitizeDisplayName(raw?: string): string {
  const cleaned = String(raw || "Aspirant")
    .replace(/[<>]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 48);
  return cleaned || "Aspirant";
}

export function sanitizeSafeText(raw: unknown, maxLen: number): string {
  return String(raw || "")
    .replace(/[<>]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLen);
}

export function ensureLeaderboardUser(
  store: LeaderboardStore,
  uid: string,
  defaults?: { displayName?: string; avatarUrl?: string; primaryExamId?: string; medium?: string }
): LeaderboardUserRecord {
  const nowIso = new Date().toISOString();
  let user = store.users[uid];
  if (!user) {
    let code = generateFriendCode();
    const existingCodes = new Set(Object.values(store.users).map((u) => u.friendCode));
    while (existingCodes.has(code)) {
      code = generateFriendCode();
    }
    user = {
      uid,
      displayName: sanitizeDisplayName(defaults?.displayName),
      avatarUrl:
        defaults?.avatarUrl && defaults.avatarUrl.startsWith("https://")
          ? defaults.avatarUrl.slice(0, 400)
          : undefined,
      friendCode: code,
      participateInLeaderboard: true,
      showPublicProfile: true,
      voluntaryState: "",
      medium: sanitizeSafeText(defaults?.medium || "EM", 16) || "EM",
      primaryExamId: sanitizeSafeText(defaults?.primaryExamId || "", 128),
      totalXp: 0,
      currentStreak: 0,
      longestStreak: 0,
      activeDaysAllTime: [],
      dailyXpLedger: {},
      dailyQuestionLedger: {},
      subjectStats: {},
      periods: {
        all_time: createEmptyBucket("all_time", nowIso),
      },
      achievements: {},
      friends: [],
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    store.users[uid] = user;
  } else {
    if (!user.friendCode) user.friendCode = generateFriendCode();
    if (!user.periods) user.periods = { all_time: createEmptyBucket("all_time", nowIso) };
    if (!user.periods.all_time) user.periods.all_time = createEmptyBucket("all_time", nowIso);
    if (!user.achievements) user.achievements = {};
    if (!Array.isArray(user.friends)) user.friends = [];
    if (!Array.isArray(user.activeDaysAllTime)) user.activeDaysAllTime = [];
    if (!user.dailyXpLedger) user.dailyXpLedger = {};
    if (!user.dailyQuestionLedger) user.dailyQuestionLedger = {};
    if (!user.subjectStats) user.subjectStats = {};
    if (defaults?.avatarUrl && !user.avatarUrl && defaults.avatarUrl.startsWith("https://")) {
      user.avatarUrl = defaults.avatarUrl.slice(0, 400);
    }
  }
  return user;
}

// ---------------------------------------------------------------------------
// Streak Calculation (Non-punitive: tracks active momentum & best streak)
// ---------------------------------------------------------------------------
function recomputeStreaks(activeDays: string[]): { currentStreak: number; longestStreak: number } {
  const unique = Array.from(new Set(activeDays.filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)))).sort();
  if (unique.length === 0) return { currentStreak: 0, longestStreak: 0 };

  let longest = 1;
  let run = 1;
  for (let i = 1; i < unique.length; i++) {
    const prevMs = Date.parse(`${unique[i - 1]}T00:00:00Z`);
    const curMs = Date.parse(`${unique[i]}T00:00:00Z`);
    const diffDays = Math.round((curMs - prevMs) / 86400000);
    if (diffDays === 1) {
      run += 1;
      if (run > longest) longest = run;
    } else if (diffDays > 1) {
      run = 1;
    }
  }

  // Current streak is active if last active day is today or yesterday (UTC)
  const todayKey = getUtcDateKey(new Date());
  const yesterdayKey = getUtcDateKey(new Date(Date.now() - 86400000));
  const lastDay = unique[unique.length - 1];
  if (lastDay !== todayKey && lastDay !== yesterdayKey) {
    return { currentStreak: 0, longestStreak: longest };
  }

  let current = 1;
  for (let i = unique.length - 1; i > 0; i--) {
    const curMs = Date.parse(`${unique[i]}T00:00:00Z`);
    const prevMs = Date.parse(`${unique[i - 1]}T00:00:00Z`);
    if (Math.round((curMs - prevMs) / 86400000) === 1) {
      current += 1;
    } else {
      break;
    }
  }
  return { currentStreak: current, longestStreak: Math.max(longest, current) };
}

// ---------------------------------------------------------------------------
// Verified Achievement Evaluator (8 Badges)
// ---------------------------------------------------------------------------
export function evaluateUserAchievements(user: LeaderboardUserRecord, nowIso: string): AchievementStatus[] {
  const all = user.periods.all_time || createEmptyBucket("all_time", nowIso);
  const accuracyPct = all.questionsAttempted > 0 ? Math.round((all.correctAnswers / all.questionsAttempted) * 100) : 0;
  const avgMockPct = all.mockTestsCompleted > 0 ? Math.round(all.mockScoreSumPct / all.mockTestsCompleted) : 0;
  const avgSec = all.validTimedQuestions > 0 ? all.totalStudySeconds / all.validTimedQuestions : 0;

  let bestSubjectCorrectRatio = 0;
  let bestSubjectQuestions = 0;
  let hasSubjectSpecialist = false;
  let hasComeback = false;

  Object.values(user.subjectStats || {}).forEach((st) => {
    const acc = st.attempted > 0 ? (st.correct / st.attempted) * 100 : 0;
    if (st.attempted >= 25 && acc >= 80) hasSubjectSpecialist = true;
    if (st.attempted > bestSubjectQuestions) {
      bestSubjectQuestions = st.attempted;
      bestSubjectCorrectRatio = Math.round(acc);
    }
    if (st.comebackAchieved) hasComeback = true;
  });

  const defs: Array<{
    id: string;
    title: string;
    description: string;
    category: AchievementStatus["category"];
    qualified: boolean;
    progressCurrent: number;
    progressTarget: number;
  }> = [
    {
      id: "first_100_questions",
      title: "First 100 Questions",
      description: "Answer 100 verified practice or mock questions.",
      category: "milestone",
      qualified: all.questionsAttempted >= 100,
      progressCurrent: Math.min(100, all.questionsAttempted),
      progressTarget: 100,
    },
    {
      id: "accuracy_master",
      title: "Accuracy Master",
      description: "Maintain at least 85% accuracy across 30+ verified questions.",
      category: "accuracy",
      qualified: all.questionsAttempted >= 30 && accuracyPct >= 85,
      progressCurrent: all.questionsAttempted < 30 ? all.questionsAttempted : accuracyPct,
      progressTarget: all.questionsAttempted < 30 ? 30 : 85,
    },
    {
      id: "streak_7_days",
      title: "7-Day Learning Streak",
      description: "Study on 7 consecutive calendar days.",
      category: "consistency",
      qualified: user.longestStreak >= 7,
      progressCurrent: Math.min(7, user.longestStreak),
      progressTarget: 7,
    },
    {
      id: "consistency_30_days",
      title: "30-Day Consistency",
      description: "Log verified learning sessions on 30 active days.",
      category: "consistency",
      qualified: user.activeDaysAllTime.length >= 30,
      progressCurrent: Math.min(30, user.activeDaysAllTime.length),
      progressTarget: 30,
    },
    {
      id: "mock_test_champion",
      title: "Mock Test Champion",
      description: "Complete 3+ mock tests with 75%+ average (or 85%+ on a full mock).",
      category: "mock",
      qualified:
        (all.mockTestsCompleted >= 3 && avgMockPct >= 75) ||
        (all.mockTestsCompleted >= 1 && avgMockPct >= 85),
      progressCurrent: Math.min(3, all.mockTestsCompleted),
      progressTarget: 3,
    },
    {
      id: "subject_specialist",
      title: "Subject Specialist",
      description: "Reach 80%+ accuracy across 25+ questions in a single subject.",
      category: "mastery",
      qualified: hasSubjectSpecialist,
      progressCurrent: hasSubjectSpecialist
        ? 25
        : bestSubjectCorrectRatio >= 80
        ? Math.min(25, bestSubjectQuestions)
        : Math.min(25, Math.round(bestSubjectQuestions * 0.6)),
      progressTarget: 25,
    },
    {
      id: "comeback_learner",
      title: "Comeback Learner",
      description: "Improve a subject from under 60% accuracy to 75%+ in a later session.",
      category: "mastery",
      qualified: hasComeback,
      progressCurrent: hasComeback ? 1 : 0,
      progressTarget: 1,
    },
    {
      id: "fast_learner",
      title: "Fast Learner",
      description: "Solve 20+ valid questions averaging 3s–25s per question at 80%+ accuracy.",
      category: "accuracy",
      qualified: all.validTimedQuestions >= 20 && avgSec >= 3 && avgSec <= 25 && accuracyPct >= 80,
      progressCurrent: Math.min(20, all.validTimedQuestions),
      progressTarget: 20,
    },
  ];

  return defs.map((def) => {
    if (def.qualified && !user.achievements[def.id]) {
      user.achievements[def.id] = { unlockedAt: nowIso };
    }
    const unlockedRecord = user.achievements[def.id];
    return {
      id: def.id,
      title: def.title,
      description: def.description,
      category: def.category,
      unlocked: Boolean(unlockedRecord),
      unlockedAt: unlockedRecord?.unlockedAt,
      progressCurrent: unlockedRecord ? def.progressTarget : def.progressCurrent,
      progressTarget: def.progressTarget,
    };
  });
}

// ---------------------------------------------------------------------------
// Server-Validated Activity Ingestion & Anti-Cheat Engine
// ---------------------------------------------------------------------------
function pushAudit(store: LeaderboardStore, entry: Omit<LeaderboardSubmissionAudit, "id" | "createdAt">) {
  store.auditLogs.push({
    id: `lba_${Date.now()}_${crypto.randomBytes(4).toString("hex")}`,
    createdAt: new Date().toISOString(),
    ...entry,
  });
  if (store.auditLogs.length > 500) {
    store.auditLogs = store.auditLogs.slice(-500);
  }
}

export function recordValidatedActivity(
  db: any,
  uid: string,
  userMeta: { displayName?: string; avatarUrl?: string },
  input: ActivitySubmissionInput
): {
  accepted: boolean;
  duplicate?: boolean;
  flagged?: boolean;
  xpAwarded: number;
  newlyUnlockedBadges: string[];
  reason?: string;
} {
  const store = ensureLeaderboardStore(db);
  const now = new Date();
  const nowIso = now.toISOString();

  // 1. Validate sessionId
  const sessionId = sanitizeSafeText(input.sessionId, 128);
  if (!sessionId || !/^[a-zA-Z0-9_:-]+$/.test(sessionId)) {
    pushAudit(store, { uid, sessionId: sessionId || "invalid", status: "rejected_invalid", xpAwarded: 0, reason: "Invalid session ID" });
    return { accepted: false, xpAwarded: 0, newlyUnlockedBadges: [], reason: "Invalid session identifier." };
  }

  // 2. Duplicate submission guard (idempotent)
  const dedupeKey = `${uid}::${sessionId}`;
  if (store.processedSessions[dedupeKey]) {
    return {
      accepted: true,
      duplicate: true,
      xpAwarded: 0,
      newlyUnlockedBadges: [],
      reason: "Activity already recorded.",
    };
  }

  // 3. Per-user sliding window rate limiter
  const windowStart = Date.now() - 10 * 60 * 1000;
  const recentTimestamps = (userSubmissionRateMap.get(uid) || []).filter((ts) => ts >= windowStart);
  if (recentTimestamps.length >= ANTI_CHEAT_CONFIG.maxSubmissionsPer10Min) {
    pushAudit(store, { uid, sessionId, status: "rate_limited", xpAwarded: 0, reason: "Rate limit exceeded" });
    return {
      accepted: false,
      xpAwarded: 0,
      newlyUnlockedBadges: [],
      reason: "Too many submissions in a short period. Take a short breather and try again.",
    };
  }
  recentTimestamps.push(Date.now());
  userSubmissionRateMap.set(uid, recentTimestamps);

  // 4. Validate bounds & re-verify answers against server question bank if available
  const source: "practice" | "mock" = input.source === "mock" ? "mock" : "practice";
  const appId = sanitizeSafeText(input.appId || "all", 128) || "all";
  const subjectId = sanitizeSafeText(input.subjectId || "", 128);
  const medium = sanitizeSafeText(input.medium || "", 16);

  let attempted = Math.max(0, Math.min(ANTI_CHEAT_CONFIG.maxQuestionsPerSubmission, Math.floor(Number(input.attemptedCount) || 0)));
  let correct = Math.max(0, Math.min(attempted, Math.floor(Number(input.correctCount) || 0)));
  const timeSpentSeconds = Math.max(0, Math.min(18000, Math.floor(Number(input.timeSpentSeconds) || 0)));

  if (attempted === 0) {
    pushAudit(store, { uid, sessionId, status: "rejected_invalid", xpAwarded: 0, reason: "Zero attempted questions" });
    return { accepted: false, xpAwarded: 0, newlyUnlockedBadges: [], reason: "At least one answered question is required." };
  }

  // Server-side answer verification against db.questions where IDs exist
  const submittedAnswers = input.answers && typeof input.answers === "object" ? input.answers : null;
  const submittedQuestionIds = Array.isArray(input.questionIds)
    ? input.questionIds.slice(0, ANTI_CHEAT_CONFIG.maxQuestionsPerSubmission).map((id) => String(id))
    : submittedAnswers
    ? Object.keys(submittedAnswers).slice(0, ANTI_CHEAT_CONFIG.maxQuestionsPerSubmission)
    : [];

  if (submittedAnswers && Array.isArray(db.questions) && db.questions.length > 0) {
    const qLookup = new Map<string, any>();
    for (const q of db.questions) {
      if (q?.id) qLookup.set(String(q.id), q);
    }
    let verifiedInBank = 0;
    let verifiedCorrectInBank = 0;
    for (const [qId, chosen] of Object.entries(submittedAnswers).slice(0, ANTI_CHEAT_CONFIG.maxQuestionsPerSubmission)) {
      const serverQ = qLookup.get(String(qId));
      if (serverQ && serverQ.correctOption) {
        verifiedInBank += 1;
        if (String(chosen).toUpperCase() === String(serverQ.correctOption).toUpperCase()) {
          verifiedCorrectInBank += 1;
        }
      }
    }
    // If all or majority of answers match server question bank, trust server verification strictly
    if (verifiedInBank >= Math.max(1, Math.floor(attempted * 0.5))) {
      attempted = Math.max(verifiedInBank, attempted);
      const unverifiedSlots = Math.max(0, attempted - verifiedInBank);
      correct = Math.min(attempted, verifiedCorrectInBank + Math.min(unverifiedSlots, Math.max(0, correct - verifiedCorrectInBank)));
    }
  }

  const incorrect = Math.max(0, attempted - correct);

  // 5. Determine activity date (clamped: never future, never older than 180 days)
  let activityDate = now;
  if (input.completedAt) {
    const parsed = Date.parse(input.completedAt);
    if (!Number.isNaN(parsed)) {
      const clampedMs = Math.min(now.getTime(), Math.max(now.getTime() - 180 * 86400000, parsed));
      activityDate = new Date(clampedMs);
    }
  }
  const activityIso = activityDate.toISOString();
  const dayKey = getUtcDateKey(activityDate);
  const weekInfo = getIsoWeekInfo(activityDate);
  const monthInfo = getMonthInfo(activityDate);

  const user = ensureLeaderboardUser(store, uid, {
    displayName: userMeta.displayName,
    avatarUrl: userMeta.avatarUrl,
    primaryExamId: appId,
    medium: medium || undefined,
  });

  if (appId && appId !== "all" && !user.primaryExamId) {
    user.primaryExamId = appId;
  }

  // 6. Speed anomaly / automated abuse check (also catches 0-second forged submissions)
  const avgSecPerQ = attempted > 0 ? timeSpentSeconds / attempted : 0;
  const isSuspiciousSpeed = attempted >= 3 && avgSecPerQ < ANTI_CHEAT_CONFIG.minSecondsPerQuestion;

  // 7. Replay farming check: questions already rewarded today earn 0 XP
  const rewardedToday = new Set(user.dailyQuestionLedger[dayKey] || []);
  let freshCount = attempted;
  if (submittedQuestionIds.length > 0) {
    let alreadyCount = 0;
    for (const qId of submittedQuestionIds) {
      if (rewardedToday.has(qId)) alreadyCount += 1;
      else rewardedToday.add(qId);
    }
    freshCount = Math.max(0, attempted - alreadyCount);
    user.dailyQuestionLedger[dayKey] = Array.from(rewardedToday).slice(-400);
  }
  // Prune old daily ledgers (> 14 days) to keep db.json lean
  const ledgerKeys = Object.keys(user.dailyQuestionLedger).sort();
  if (ledgerKeys.length > 14) {
    for (const oldKey of ledgerKeys.slice(0, ledgerKeys.length - 14)) {
      delete user.dailyQuestionLedger[oldKey];
    }
  }

  // 8. Server-calculated XP
  const freshRatio = attempted > 0 ? freshCount / attempted : 0;
  const freshCorrect = Math.round(correct * freshRatio);
  const freshIncorrect = Math.max(0, freshCount - freshCorrect);
  const accuracyPct = attempted > 0 ? (correct / attempted) * 100 : 0;

  let rawXp = 0;
  if (!isSuspiciousSpeed && freshCount > 0) {
    const perCorrect = source === "mock" ? ANTI_CHEAT_CONFIG.mockCorrectXp : ANTI_CHEAT_CONFIG.practiceCorrectXp;
    rawXp += freshCorrect * perCorrect + freshIncorrect * ANTI_CHEAT_CONFIG.validAttemptEffortXp;

    if (freshCount >= 5 && accuracyPct >= 90) {
      rawXp += ANTI_CHEAT_CONFIG.highAccuracyBonusXp;
    } else if (freshCount >= 5 && accuracyPct >= 75) {
      rawXp += ANTI_CHEAT_CONFIG.goodAccuracyBonusXp;
    }

    const alreadyActiveToday = user.activeDaysAllTime.includes(dayKey);
    if (!alreadyActiveToday) {
      rawXp += ANTI_CHEAT_CONFIG.dailyFirstSessionBonusXp;
    }
  }

  // Apply daily XP cap
  const earnedTodaySoFar = user.dailyXpLedger[dayKey] || 0;
  const remainingDailyBudget = Math.max(0, ANTI_CHEAT_CONFIG.maxDailyXp - earnedTodaySoFar);
  const xpAwarded = Math.min(rawXp, remainingDailyBudget);
  user.dailyXpLedger[dayKey] = earnedTodaySoFar + xpAwarded;

  // Prune old daily XP ledger (> 45 days)
  const xpDays = Object.keys(user.dailyXpLedger).sort();
  if (xpDays.length > 45) {
    for (const oldKey of xpDays.slice(0, xpDays.length - 45)) {
      delete user.dailyXpLedger[oldKey];
    }
  }

  // 9. Update Period Buckets (all_time, weekly, monthly)
  const bucketKeys = ["all_time", weekInfo.key, monthInfo.key];
  const normalizedMockPct =
    source === "mock"
      ? Math.max(0, Math.min(100, typeof input.scorePct === "number" ? input.scorePct : accuracyPct))
      : 0;

  for (const bKey of bucketKeys) {
    if (!user.periods[bKey]) {
      user.periods[bKey] = createEmptyBucket(bKey, activityIso);
    }
    const b = user.periods[bKey];
    b.xp += xpAwarded;
    if (!isSuspiciousSpeed) {
      b.questionsAttempted += attempted;
      b.correctAnswers += correct;
      b.incorrectAnswers += incorrect;
      if (timeSpentSeconds >= attempted * ANTI_CHEAT_CONFIG.minSecondsPerQuestion) {
        b.validTimedQuestions += attempted;
        b.totalStudySeconds += timeSpentSeconds;
      }
      if (source === "mock") {
        b.mockTestsCompleted += 1;
        b.mockScoreSumPct += normalizedMockPct;
        b.examMocks[appId] = (b.examMocks[appId] || 0) + 1;
        b.examMockScoreSum[appId] = (b.examMockScoreSum[appId] || 0) + normalizedMockPct;
      } else {
        b.practiceSessions += 1;
      }
      b.examXp[appId] = (b.examXp[appId] || 0) + xpAwarded;
      b.examCorrect[appId] = (b.examCorrect[appId] || 0) + correct;
      b.examAttempted[appId] = (b.examAttempted[appId] || 0) + attempted;
    }

    if (!b.activeDays.includes(dayKey)) {
      b.activeDays.push(dayKey);
    }
    if (appId && appId !== "all") {
      if (!b.examActiveDays) b.examActiveDays = {};
      if (!b.examActiveDays[appId]) b.examActiveDays[appId] = [];
      if (!b.examActiveDays[appId].includes(dayKey)) {
        b.examActiveDays[appId].push(dayKey);
      }
    }
    if (activityIso < b.firstActivityAt) b.firstActivityAt = activityIso;
    if (activityIso > b.lastActivityAt) b.lastActivityAt = activityIso;
  }

  // 10. Update user totals, streaks & subject stats
  user.totalXp = user.periods.all_time.xp;
  if (!user.activeDaysAllTime.includes(dayKey)) {
    user.activeDaysAllTime.push(dayKey);
  }
  const streakInfo = recomputeStreaks(user.activeDaysAllTime);
  user.currentStreak = streakInfo.currentStreak;
  user.longestStreak = Math.max(user.longestStreak, streakInfo.longestStreak);

  if (subjectId && !isSuspiciousSpeed) {
    const prevSub = user.subjectStats[subjectId] || { attempted: 0, correct: 0 };
    if (attempted >= 3 && accuracyPct < 60) {
      prevSub.lowSessionSeen = true;
    } else if (prevSub.lowSessionSeen && attempted >= 3 && accuracyPct >= 75) {
      prevSub.comebackAchieved = true;
    }
    prevSub.attempted += attempted;
    prevSub.correct += correct;
    user.subjectStats[subjectId] = prevSub;
  }

  // 11. Evaluate Achievements & detect newly unlocked badges
  const prevUnlocked = new Set(Object.keys(user.achievements));
  evaluateUserAchievements(user, nowIso);
  const newlyUnlockedBadges = Object.keys(user.achievements).filter((id) => !prevUnlocked.has(id));

  user.updatedAt = nowIso;
  store.processedSessions[dedupeKey] = { uid, xpAwarded, createdAt: nowIso };
  store.lastUpdatedAt = nowIso;

  // Prune processedSessions map if it ever gets very large (keep most recent 10,000)
  const procKeys = Object.keys(store.processedSessions);
  if (procKeys.length > 10000) {
    for (const oldK of procKeys.slice(0, procKeys.length - 8000)) {
      delete store.processedSessions[oldK];
    }
  }

  pushAudit(store, {
    uid,
    sessionId,
    status: isSuspiciousSpeed ? "flagged_speed" : "accepted",
    xpAwarded,
    reason: isSuspiciousSpeed ? `Avg ${avgSecPerQ.toFixed(1)}s/Q below minimum threshold` : undefined,
  });

  return {
    accepted: true,
    flagged: isSuspiciousSpeed,
    xpAwarded,
    newlyUnlockedBadges,
    reason: isSuspiciousSpeed
      ? "Session recorded, but response speed was too fast to count toward competitive XP."
      : undefined,
  };
}

// ---------------------------------------------------------------------------
// Ranking, Tie-Breaking & Previous-Period Movement Engine
// ---------------------------------------------------------------------------
export interface RankedLeaderboardEntry {
  rank: number;
  uid: string;
  displayName: string;
  isAnonymousPublic: boolean;
  avatarUrl?: string;
  xp: number;
  totalXp: number;
  level: number;
  leagueId: string;
  leagueName: string;
  accuracy: number;
  questionsAttempted: number;
  mockTestsCompleted: number;
  mockAvgScore: number;
  activeDays: number;
  currentStreak: number;
  primaryMetricValue: number;
  primaryMetricLabel: string;
  rankMovement: "up" | "down" | "same" | "new";
  rankDelta: number;
  topBadgeId?: string;
  topBadgeTitle?: string;
  badgesCount: number;
  state?: string;
  medium?: string;
  isCurrentUser: boolean;
  isFriend: boolean;
}

function getBucketForFilter(
  user: LeaderboardUserRecord,
  periodKey: string,
  examId: string
): {
  xp: number;
  attempted: number;
  correct: number;
  accuracy: number;
  mockTests: number;
  mockAvgPct: number;
  activeDays: number;
  firstActivityAt: string;
} {
  const b = user.periods?.[periodKey];
  if (!b) {
    return {
      xp: 0,
      attempted: 0,
      correct: 0,
      accuracy: 0,
      mockTests: 0,
      mockAvgPct: 0,
      activeDays: 0,
      firstActivityAt: user.createdAt,
    };
  }

  if (examId && examId !== "all") {
    const xp = b.examXp?.[examId] || 0;
    const attempted = b.examAttempted?.[examId] || 0;
    const correct = b.examCorrect?.[examId] || 0;
    const mockTests = b.examMocks?.[examId] || 0;
    const mockSum = b.examMockScoreSum?.[examId] || 0;
    const activeDaysCount = b.examActiveDays
      ? (b.examActiveDays[examId]?.length || 0)
      : attempted > 0
      ? b.activeDays?.length || 0
      : 0;
    return {
      xp,
      attempted,
      correct,
      accuracy: attempted > 0 ? Math.round((correct / attempted) * 1000) / 10 : 0,
      mockTests,
      mockAvgPct: mockTests > 0 ? Math.round((mockSum / mockTests) * 10) / 10 : 0,
      activeDays: activeDaysCount,
      firstActivityAt: b.firstActivityAt || user.createdAt,
    };
  }

  return {
    xp: b.xp || 0,
    attempted: b.questionsAttempted || 0,
    correct: b.correctAnswers || 0,
    accuracy: b.questionsAttempted > 0 ? Math.round((b.correctAnswers / b.questionsAttempted) * 1000) / 10 : 0,
    mockTests: b.mockTestsCompleted || 0,
    mockAvgPct: b.mockTestsCompleted > 0 ? Math.round((b.mockScoreSumPct / b.mockTestsCompleted) * 10) / 10 : 0,
    activeDays: b.activeDays?.length || 0,
    firstActivityAt: b.firstActivityAt || user.createdAt,
  };
}

function resolveMetricForCategory(
  category: LeaderboardCategory,
  stats: ReturnType<typeof getBucketForFilter>,
  user: LeaderboardUserRecord
): { eligible: boolean; primaryScore: number; label: string } {
  switch (category) {
    case "accuracy_masters": {
      const eligible = stats.attempted >= ANTI_CHEAT_CONFIG.accuracyMastersMinQuestions;
      return {
        eligible,
        primaryScore: stats.accuracy,
        label: `${stats.accuracy.toFixed(1)}% Acc`,
      };
    }
    case "consistency_champions": {
      const consistencyScore = stats.activeDays * 10 + user.currentStreak * 5;
      const eligible = stats.activeDays >= 1;
      return {
        eligible,
        primaryScore: consistencyScore,
        label: `${stats.activeDays}d active · ${user.currentStreak}d streak`,
      };
    }
    case "mock_test_champions": {
      const eligible = stats.mockTests >= ANTI_CHEAT_CONFIG.mockChampionsMinTests;
      return {
        eligible,
        primaryScore: stats.mockAvgPct,
        label: `${stats.mockAvgPct.toFixed(1)}% Avg (${stats.mockTests} tests)`,
      };
    }
    case "weekly_champions":
    case "monthly_legends":
    case "all_time_leaders":
    case "xp_earners":
    default: {
      const eligible = stats.xp > 0 || stats.attempted > 0;
      return {
        eligible,
        primaryScore: stats.xp,
        label: `${stats.xp.toLocaleString()} XP`,
      };
    }
  }
}

function rankUsersForPeriodKey(
  users: LeaderboardUserRecord[],
  periodKey: string,
  category: LeaderboardCategory,
  examId: string,
  sortBy: "default" | "xp" | "accuracy" | "questions" | "streak"
): Array<{ user: LeaderboardUserRecord; stats: ReturnType<typeof getBucketForFilter>; metric: ReturnType<typeof resolveMetricForCategory> }> {
  const qualified: Array<{
    user: LeaderboardUserRecord;
    stats: ReturnType<typeof getBucketForFilter>;
    metric: ReturnType<typeof resolveMetricForCategory>;
  }> = [];

  for (const user of users) {
    const stats = getBucketForFilter(user, periodKey, examId);
    const metric = resolveMetricForCategory(category, stats, user);
    if (metric.eligible) {
      qualified.push({ user, stats, metric });
    }
  }

  // Deterministic tie-breaking: primary metric -> accuracy -> verified questions -> earlier timestamp -> uid
  qualified.sort((a, b) => {
    if (sortBy === "xp") {
      if (b.stats.xp !== a.stats.xp) return b.stats.xp - a.stats.xp;
    } else if (sortBy === "accuracy") {
      if (b.stats.accuracy !== a.stats.accuracy) return b.stats.accuracy - a.stats.accuracy;
    } else if (sortBy === "questions") {
      if (b.stats.attempted !== a.stats.attempted) return b.stats.attempted - a.stats.attempted;
    } else if (sortBy === "streak") {
      if (b.user.currentStreak !== a.user.currentStreak) return b.user.currentStreak - a.user.currentStreak;
    } else {
      if (b.metric.primaryScore !== a.metric.primaryScore) return b.metric.primaryScore - a.metric.primaryScore;
    }

    // Consistent tie-breakers
    if (b.stats.accuracy !== a.stats.accuracy) return b.stats.accuracy - a.stats.accuracy;
    if (b.stats.attempted !== a.stats.attempted) return b.stats.attempted - a.stats.attempted;
    if (a.stats.firstActivityAt !== b.stats.firstActivityAt) {
      return a.stats.firstActivityAt.localeCompare(b.stats.firstActivityAt);
    }
    return a.user.uid.localeCompare(b.user.uid);
  });

  return qualified;
}

export function queryLeaderboard(
  db: any,
  params: {
    requesterUid?: string;
    period: LeaderboardPeriod;
    category: LeaderboardCategory;
    scope: LeaderboardScope;
    examId?: string;
    medium?: string;
    state?: string;
    groupId?: string;
    search?: string;
    sortBy?: "default" | "xp" | "accuracy" | "questions" | "streak";
    page?: number;
    pageSize?: number;
  }
) {
  const store = ensureLeaderboardStore(db);
  const now = new Date();
  const nowIso = now.toISOString();
  const weekInfo = getIsoWeekInfo(now);
  const monthInfo = getMonthInfo(now);

  // Align period key based on period parameter
  const periodKey =
    params.period === "weekly" ? weekInfo.key : params.period === "monthly" ? monthInfo.key : "all_time";
  const prevPeriodKey =
    params.period === "weekly" ? weekInfo.prevKey : params.period === "monthly" ? monthInfo.prevKey : monthInfo.prevKey;

  const periodMeta =
    params.period === "weekly"
      ? { period: "weekly" as const, label: `This Week (${weekInfo.label})`, resetAtIso: weekInfo.resetAtIso, resets: true }
      : params.period === "monthly"
      ? { period: "monthly" as const, label: monthInfo.label, resetAtIso: monthInfo.resetAtIso, resets: true }
      : { period: "all_time" as const, label: "All-Time Hall of Fame", resetAtIso: null, resets: false };

  const requester = params.requesterUid ? store.users[params.requesterUid] : undefined;
  const requesterFriendSet = new Set(requester?.friends || []);

  // Scope candidate filtering
  let candidates = Object.values(store.users).filter((u) => {
    if (!u.participateInLeaderboard) return false;
    return true;
  });

  if (params.scope === "friends") {
    if (!requester) {
      candidates = [];
    } else {
      const allowed = new Set<string>([requester.uid, ...requester.friends]);
      candidates = candidates.filter((u) => allowed.has(u.uid));
    }
  } else if (params.scope === "group") {
    const grp = params.groupId ? store.groups[params.groupId] : undefined;
    if (!grp || !requester || !grp.memberUids.includes(requester.uid)) {
      candidates = [];
    } else {
      const memberSet = new Set(grp.memberUids);
      candidates = candidates.filter((u) => memberSet.has(u.uid));
    }
  }

  // Optional voluntary Medium & State filters
  const mediumFilter = sanitizeSafeText(params.medium || "", 16).toUpperCase();
  if (mediumFilter && mediumFilter !== "ALL") {
    candidates = candidates.filter((u) => (u.medium || "").toUpperCase() === mediumFilter);
  }

  const stateFilter = sanitizeSafeText(params.state || "", 64).toLowerCase();
  if (stateFilter && stateFilter !== "all") {
    candidates = candidates.filter((u) => (u.voluntaryState || "").toLowerCase() === stateFilter);
  }

  const examId = sanitizeSafeText(params.examId || "all", 128) || "all";
  const sortBy = params.sortBy || "default";

  // Compute current & previous period rankings for real rank movement
  const currentRanked = rankUsersForPeriodKey(candidates, periodKey, params.category, examId, sortBy);
  const prevRanked = rankUsersForPeriodKey(candidates, prevPeriodKey, params.category, examId, sortBy);
  const prevRankByUid = new Map<string, number>();
  prevRanked.forEach((item, index) => {
    prevRankByUid.set(item.user.uid, index + 1);
  });

  // Compute available category support counts (using current scope & filters)
  const categoryCounts: Record<LeaderboardCategory, number> = {
    weekly_champions: rankUsersForPeriodKey(candidates, weekInfo.key, "weekly_champions", examId, "default").length,
    monthly_legends: rankUsersForPeriodKey(candidates, monthInfo.key, "monthly_legends", examId, "default").length,
    all_time_leaders: rankUsersForPeriodKey(candidates, "all_time", "all_time_leaders", examId, "default").length,
    accuracy_masters: rankUsersForPeriodKey(candidates, periodKey, "accuracy_masters", examId, "default").length,
    consistency_champions: rankUsersForPeriodKey(candidates, periodKey, "consistency_champions", examId, "default").length,
    xp_earners: rankUsersForPeriodKey(candidates, periodKey, "xp_earners", examId, "default").length,
    mock_test_champions: rankUsersForPeriodKey(candidates, periodKey, "mock_test_champions", examId, "default").length,
  };

  // Available voluntary states & mediums across opted-in users
  const availableStates = Array.from(
    new Set(
      Object.values(store.users)
        .filter((u) => u.participateInLeaderboard && u.voluntaryState)
        .map((u) => u.voluntaryState)
    )
  ).sort();

  const availableMediums = Array.from(
    new Set(
      Object.values(store.users)
        .filter((u) => u.participateInLeaderboard && u.medium)
        .map((u) => u.medium.toUpperCase())
    )
  ).sort();

  // Map to safe public entries (zero PII)
  const fullEntries: RankedLeaderboardEntry[] = currentRanked.map((item, idx) => {
    const rank = idx + 1;
    const prevRank = prevRankByUid.get(item.user.uid);
    let rankMovement: RankedLeaderboardEntry["rankMovement"] = "new";
    let rankDelta = 0;
    if (typeof prevRank === "number") {
      rankDelta = prevRank - rank; // positive = moved up
      if (rankDelta > 0) rankMovement = "up";
      else if (rankDelta < 0) rankMovement = "down";
      else rankMovement = "same";
    }

    const levelInfo = computeLevelFromXp(item.user.totalXp);
    const leagueInfo = computeLeagueFromXp(item.user.totalXp);
    const badges = evaluateUserAchievements(item.user, nowIso);
    const unlockedBadges = badges.filter((b) => b.unlocked);
    const topBadge = unlockedBadges[unlockedBadges.length - 1];

    const isCurrentUser = Boolean(params.requesterUid && item.user.uid === params.requesterUid);
    const isFriend = requesterFriendSet.has(item.user.uid);
    const maskIdentity = !item.user.showPublicProfile && !isCurrentUser && !isFriend && params.scope === "global";

    return {
      rank,
      uid: item.user.uid,
      displayName: maskIdentity ? `Aspirant #${item.user.friendCode.slice(-4)}` : item.user.displayName,
      isAnonymousPublic: maskIdentity,
      avatarUrl: maskIdentity ? undefined : item.user.avatarUrl,
      xp: item.stats.xp,
      totalXp: item.user.totalXp,
      level: levelInfo.level,
      leagueId: leagueInfo.current.id,
      leagueName: leagueInfo.current.name,
      accuracy: item.stats.accuracy,
      questionsAttempted: item.stats.attempted,
      mockTestsCompleted: item.stats.mockTests,
      mockAvgScore: item.stats.mockAvgPct,
      activeDays: item.stats.activeDays,
      currentStreak: item.user.currentStreak,
      primaryMetricValue: item.metric.primaryScore,
      primaryMetricLabel: item.metric.label,
      rankMovement,
      rankDelta,
      topBadgeId: topBadge?.id,
      topBadgeTitle: topBadge?.title,
      badgesCount: unlockedBadges.length,
      state: maskIdentity ? undefined : item.user.voluntaryState || undefined,
      medium: item.user.medium || undefined,
      isCurrentUser,
      isFriend,
    };
  });

  // Current user standing (before search filter so pinned card always works)
  const currentUserEntry = params.requesterUid
    ? fullEntries.find((e) => e.uid === params.requesterUid) || null
    : null;

  // Optional display name search
  const search = sanitizeSafeText(params.search || "", 60).toLowerCase();
  const filteredEntries = search
    ? fullEntries.filter(
        (e) =>
          e.displayName.toLowerCase().includes(search) ||
          e.leagueName.toLowerCase().includes(search) ||
          (e.state && e.state.toLowerCase().includes(search))
      )
    : fullEntries;

  const page = Math.max(1, Math.floor(Number(params.page) || 1));
  const pageSize = Math.max(5, Math.min(50, Math.floor(Number(params.pageSize) || 25)));
  const start = (page - 1) * pageSize;
  const paginated = filteredEntries.slice(start, start + pageSize);

  return {
    periodMeta,
    category: params.category,
    scope: params.scope,
    lastUpdatedAt: store.lastUpdatedAt,
    totalParticipants: fullEntries.length,
    filteredCount: filteredEntries.length,
    page,
    pageSize,
    hasMore: start + pageSize < filteredEntries.length,
    podium: search ? [] : fullEntries.slice(0, 3),
    entries: paginated,
    currentUserEntry,
    categoryCounts,
    availableStates,
    availableMediums,
  };
}

// ---------------------------------------------------------------------------
// Personal Profile, Friends & Study Groups Operations
// ---------------------------------------------------------------------------
export function getUserLeaderboardProfile(
  db: any,
  uid: string,
  defaults?: { displayName?: string; avatarUrl?: string; primaryExamId?: string }
) {
  const store = ensureLeaderboardStore(db);
  const nowIso = new Date().toISOString();
  const user = ensureLeaderboardUser(store, uid, defaults);
  const levelInfo = computeLevelFromXp(user.totalXp);
  const leagueInfo = computeLeagueFromXp(user.totalXp);
  const achievements = evaluateUserAchievements(user, nowIso);
  const allStats = user.periods.all_time || createEmptyBucket("all_time", nowIso);

  const friendsList = user.friends
    .map((fUid) => store.users[fUid])
    .filter((f): f is LeaderboardUserRecord => Boolean(f))
    .map((f) => {
      const fLevel = computeLevelFromXp(f.totalXp);
      const fLeague = computeLeagueFromXp(f.totalXp);
      const fAll = f.periods.all_time || createEmptyBucket("all_time", nowIso);
      const fAcc = fAll.questionsAttempted > 0 ? Math.round((fAll.correctAnswers / fAll.questionsAttempted) * 1000) / 10 : 0;
      return {
        uid: f.uid,
        displayName: f.displayName,
        avatarUrl: f.avatarUrl,
        totalXp: f.totalXp,
        level: fLevel.level,
        leagueId: fLeague.current.id,
        leagueName: fLeague.current.name,
        accuracy: fAcc,
        questionsAttempted: fAll.questionsAttempted,
        currentStreak: f.currentStreak,
        mockTestsCompleted: fAll.mockTestsCompleted,
        state: f.voluntaryState || undefined,
      };
    });

  const userGroups = Object.values(store.groups)
    .filter((g) => g.memberUids.includes(uid))
    .map((g) => ({
      id: g.id,
      name: g.name,
      description: g.description,
      examId: g.examId,
      period: g.period,
      inviteCode: g.inviteCode,
      isOwner: g.ownerUid === uid,
      memberCount: g.memberUids.length,
      createdAt: g.createdAt,
    }));

  return {
    uid: user.uid,
    displayName: user.displayName,
    avatarUrl: user.avatarUrl,
    friendCode: user.friendCode,
    participateInLeaderboard: user.participateInLeaderboard,
    showPublicProfile: user.showPublicProfile,
    voluntaryState: user.voluntaryState,
    medium: user.medium,
    primaryExamId: user.primaryExamId,
    totalXp: user.totalXp,
    currentStreak: user.currentStreak,
    longestStreak: user.longestStreak,
    activeDaysCount: user.activeDaysAllTime.length,
    questionsAttempted: allStats.questionsAttempted,
    accuracy: allStats.questionsAttempted > 0 ? Math.round((allStats.correctAnswers / allStats.questionsAttempted) * 1000) / 10 : 0,
    mockTestsCompleted: allStats.mockTestsCompleted,
    levelInfo,
    leagueInfo,
    leagues: LEAGUE_TIERS,
    achievements,
    friends: friendsList,
    groups: userGroups,
  };
}

export function updateUserLeaderboardPreferences(
  db: any,
  uid: string,
  updates: {
    displayName?: string;
    participateInLeaderboard?: boolean;
    showPublicProfile?: boolean;
    voluntaryState?: string;
    medium?: string;
    primaryExamId?: string;
  }
) {
  const store = ensureLeaderboardStore(db);
  const user = ensureLeaderboardUser(store, uid);

  if (typeof updates.displayName === "string" && updates.displayName.trim().length >= 2) {
    user.displayName = sanitizeDisplayName(updates.displayName);
  }
  if (typeof updates.participateInLeaderboard === "boolean") {
    user.participateInLeaderboard = updates.participateInLeaderboard;
  }
  if (typeof updates.showPublicProfile === "boolean") {
    user.showPublicProfile = updates.showPublicProfile;
  }
  if (typeof updates.voluntaryState === "string") {
    user.voluntaryState = sanitizeSafeText(updates.voluntaryState, 64);
  }
  if (typeof updates.medium === "string") {
    user.medium = sanitizeSafeText(updates.medium, 16).toUpperCase();
  }
  if (typeof updates.primaryExamId === "string") {
    user.primaryExamId = sanitizeSafeText(updates.primaryExamId, 128);
  }

  user.updatedAt = new Date().toISOString();
  store.lastUpdatedAt = user.updatedAt;
  return getUserLeaderboardProfile(db, uid);
}

export function addFriendByCode(db: any, uid: string, rawCode: string): { ok: boolean; error?: string; friendName?: string } {
  const store = ensureLeaderboardStore(db);
  const me = ensureLeaderboardUser(store, uid);
  const code = sanitizeSafeText(rawCode, 20).toUpperCase();
  if (!code) return { ok: false, error: "Please enter a valid Friend Code." };
  if (code === me.friendCode.toUpperCase()) return { ok: false, error: "You cannot add your own Friend Code." };

  const target = Object.values(store.users).find((u) => u.friendCode.toUpperCase() === code);
  if (!target) return { ok: false, error: "No aspirant found with that Friend Code." };
  if (me.friends.length >= 100) return { ok: false, error: "Friend list limit reached (100)." };

  if (!me.friends.includes(target.uid)) me.friends.push(target.uid);
  if (!target.friends.includes(me.uid)) target.friends.push(me.uid);

  const nowIso = new Date().toISOString();
  me.updatedAt = nowIso;
  target.updatedAt = nowIso;
  return { ok: true, friendName: target.displayName };
}

export function removeFriend(db: any, uid: string, friendUid: string): boolean {
  const store = ensureLeaderboardStore(db);
  const me = store.users[uid];
  if (!me) return false;
  me.friends = me.friends.filter((id) => id !== friendUid);
  const target = store.users[friendUid];
  if (target) {
    target.friends = target.friends.filter((id) => id !== uid);
  }
  return true;
}

export function createStudyGroup(
  db: any,
  uid: string,
  input: { name: string; description?: string; examId?: string; period?: "weekly" | "monthly" }
): { ok: boolean; error?: string; group?: StudyGroupRecord } {
  const store = ensureLeaderboardStore(db);
  ensureLeaderboardUser(store, uid);

  const name = sanitizeSafeText(input.name, 60);
  if (name.length < 3) return { ok: false, error: "Group name must be at least 3 characters." };

  const ownedCount = Object.values(store.groups).filter((g) => g.ownerUid === uid).length;
  if (ownedCount >= 10) return { ok: false, error: "You can create up to 10 study groups." };

  const existingInvites = new Set(Object.values(store.groups).map((g) => g.inviteCode));
  let inviteCode = generateGroupInviteCode();
  while (existingInvites.has(inviteCode)) {
    inviteCode = generateGroupInviteCode();
  }

  const nowIso = new Date().toISOString();
  const group: StudyGroupRecord = {
    id: `grp_${Date.now()}_${crypto.randomBytes(4).toString("hex")}`,
    name,
    description: sanitizeSafeText(input.description || "", 180),
    examId: sanitizeSafeText(input.examId || "all", 128) || "all",
    period: input.period === "monthly" ? "monthly" : "weekly",
    inviteCode,
    ownerUid: uid,
    memberUids: [uid],
    createdAt: nowIso,
    updatedAt: nowIso,
  };
  store.groups[group.id] = group;
  return { ok: true, group };
}

export function joinStudyGroupByCode(
  db: any,
  uid: string,
  rawInviteCode: string
): { ok: boolean; error?: string; group?: StudyGroupRecord } {
  const store = ensureLeaderboardStore(db);
  ensureLeaderboardUser(store, uid);

  const code = sanitizeSafeText(rawInviteCode, 24).toUpperCase();
  const group = Object.values(store.groups).find((g) => g.inviteCode.toUpperCase() === code);
  if (!group) return { ok: false, error: "Invalid study group invite code." };
  if (group.memberUids.length >= 100) return { ok: false, error: "This study group has reached its 100-member capacity." };

  if (!group.memberUids.includes(uid)) {
    group.memberUids.push(uid);
    group.updatedAt = new Date().toISOString();
  }
  return { ok: true, group };
}

export function leaveStudyGroup(db: any, uid: string, groupId: string): { ok: boolean; error?: string } {
  const store = ensureLeaderboardStore(db);
  const group = store.groups[groupId];
  if (!group) return { ok: false, error: "Study group not found." };
  group.memberUids = group.memberUids.filter((id) => id !== uid);
  if (group.memberUids.length === 0) {
    delete store.groups[groupId];
  } else if (group.ownerUid === uid) {
    group.ownerUid = group.memberUids[0];
    group.updatedAt = new Date().toISOString();
  }
  return { ok: true };
}
