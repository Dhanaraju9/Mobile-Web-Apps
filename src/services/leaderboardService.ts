/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { auth } from '../lib/firebase';
import { MockTestAttempt } from '../types';
import { PRACTICE_HISTORY_KEY } from './performanceAnalyticsService';

export const LEADERBOARD_UPDATED_EVENT = 'aspirant_leaderboard_updated';
const CACHE_KEY_PREFIX = 'aspirant_leaderboard_cache_v1_';
const PROFILE_CACHE_PREFIX = 'aspirant_leaderboard_profile_v1_';
const SYNCED_FLAG_PREFIX = 'aspirant_leaderboard_backfill_v1_';

export type LeaderboardPeriod = 'weekly' | 'monthly' | 'all_time';
export type LeaderboardCategory =
  | 'weekly_champions'
  | 'monthly_legends'
  | 'all_time_leaders'
  | 'accuracy_masters'
  | 'consistency_champions'
  | 'xp_earners'
  | 'mock_test_champions';
export type LeaderboardScope = 'global' | 'friends' | 'group';

export interface LeagueTierInfo {
  id: string;
  name: string;
  minXp: number;
  maxXp: number | null;
  order: number;
}

export interface AchievementItem {
  id: string;
  title: string;
  description: string;
  unlocked: boolean;
  unlockedAt?: string;
  progressCurrent: number;
  progressTarget: number;
  category: 'milestone' | 'accuracy' | 'consistency' | 'mastery' | 'mock';
}

export interface LeaderboardEntryItem {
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
  rankMovement: 'up' | 'down' | 'same' | 'new';
  rankDelta: number;
  topBadgeId?: string;
  topBadgeTitle?: string;
  badgesCount: number;
  state?: string;
  medium?: string;
  isCurrentUser: boolean;
  isFriend: boolean;
}

export interface LeaderboardResponse {
  periodMeta: {
    period: LeaderboardPeriod;
    label: string;
    resetAtIso: string | null;
    resets: boolean;
  };
  category: LeaderboardCategory;
  scope: LeaderboardScope;
  lastUpdatedAt: string;
  totalParticipants: number;
  filteredCount: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
  podium: LeaderboardEntryItem[];
  entries: LeaderboardEntryItem[];
  currentUserEntry: LeaderboardEntryItem | null;
  categoryCounts: Record<LeaderboardCategory, number>;
  availableStates: string[];
  availableMediums: string[];
  isStaleCache?: boolean;
}

export interface FriendSummary {
  uid: string;
  displayName: string;
  avatarUrl?: string;
  totalXp: number;
  level: number;
  leagueId: string;
  leagueName: string;
  accuracy: number;
  questionsAttempted: number;
  currentStreak: number;
  mockTestsCompleted: number;
  state?: string;
}

export interface StudyGroupSummary {
  id: string;
  name: string;
  description: string;
  examId: string;
  period: 'weekly' | 'monthly';
  inviteCode: string;
  isOwner: boolean;
  memberCount: number;
  createdAt: string;
}

export interface UserLeaderboardProfile {
  uid: string;
  displayName: string;
  avatarUrl?: string;
  friendCode: string;
  participateInLeaderboard: boolean;
  showPublicProfile: boolean;
  voluntaryState: string;
  medium: string;
  primaryExamId: string;
  totalXp: number;
  currentStreak: number;
  longestStreak: number;
  activeDaysCount: number;
  questionsAttempted: number;
  accuracy: number;
  mockTestsCompleted: number;
  levelInfo: {
    level: number;
    currentLevelFloorXp: number;
    nextLevelXp: number;
    xpIntoLevel: number;
    xpNeededForNext: number;
    progressPct: number;
  };
  leagueInfo: {
    current: LeagueTierInfo;
    next: LeagueTierInfo | null;
    xpToNextLeague: number;
    leagueProgressPct: number;
  };
  leagues: LeagueTierInfo[];
  achievements: AchievementItem[];
  friends: FriendSummary[];
  groups: StudyGroupSummary[];
}

export interface LeaderboardActivityPayload {
  sessionId: string;
  source: 'practice' | 'mock';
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

export const LEAGUE_STYLE_MAP: Record<
  string,
  {
    bg: string;
    text: string;
    border: string;
    gradient: string;
    ring: string;
  }
> = {
  novice: {
    bg: 'bg-slate-100 dark:bg-slate-800',
    text: 'text-slate-700 dark:text-slate-200',
    border: 'border-slate-200 dark:border-slate-700',
    gradient: 'from-slate-500 to-slate-700',
    ring: 'ring-slate-300 dark:ring-slate-600',
  },
  bronze: {
    bg: 'bg-amber-50 dark:bg-amber-950/40',
    text: 'text-amber-800 dark:text-amber-300',
    border: 'border-amber-200 dark:border-amber-800/60',
    gradient: 'from-amber-600 to-orange-700',
    ring: 'ring-amber-400/60',
  },
  silver: {
    bg: 'bg-sky-50 dark:bg-sky-950/40',
    text: 'text-sky-800 dark:text-sky-300',
    border: 'border-sky-200 dark:border-sky-800/60',
    gradient: 'from-slate-400 to-sky-500',
    ring: 'ring-sky-300/70',
  },
  gold: {
    bg: 'bg-yellow-50 dark:bg-yellow-950/40',
    text: 'text-yellow-800 dark:text-yellow-300',
    border: 'border-yellow-300 dark:border-yellow-700/60',
    gradient: 'from-amber-400 via-yellow-500 to-orange-500',
    ring: 'ring-amber-400',
  },
  platinum: {
    bg: 'bg-teal-50 dark:bg-teal-950/40',
    text: 'text-teal-800 dark:text-teal-300',
    border: 'border-teal-200 dark:border-teal-800/60',
    gradient: 'from-teal-500 to-cyan-600',
    ring: 'ring-teal-400/70',
  },
  diamond: {
    bg: 'bg-indigo-50 dark:bg-indigo-950/40',
    text: 'text-indigo-800 dark:text-indigo-300',
    border: 'border-indigo-200 dark:border-indigo-800/60',
    gradient: 'from-blue-500 via-indigo-500 to-violet-600',
    ring: 'ring-indigo-400/70',
  },
  elite: {
    bg: 'bg-fuchsia-50 dark:bg-fuchsia-950/40',
    text: 'text-fuchsia-800 dark:text-fuchsia-300',
    border: 'border-fuchsia-200 dark:border-fuchsia-800/60',
    gradient: 'from-violet-600 via-fuchsia-600 to-pink-600',
    ring: 'ring-fuchsia-400/70',
  },
  legend: {
    bg: 'bg-rose-50 dark:bg-rose-950/40',
    text: 'text-rose-800 dark:text-rose-300',
    border: 'border-rose-300 dark:border-rose-700/60',
    gradient: 'from-amber-500 via-rose-500 to-indigo-600',
    ring: 'ring-amber-400',
  },
};

export const INDIAN_STATES_OPTIONAL = [
  'Andhra Pradesh',
  'Telangana',
  'Tamil Nadu',
  'Karnataka',
  'Kerala',
  'Maharashtra',
  'Gujarat',
  'Rajasthan',
  'Madhya Pradesh',
  'Uttar Pradesh',
  'Bihar',
  'West Bengal',
  'Odisha',
  'Delhi',
  'Punjab',
  'Haryana',
  'Assam',
  'Jharkhand',
  'Chhattisgarh',
  'Uttarakhand',
  'Himachal Pradesh',
  'Jammu & Kashmir',
  'Goa',
];

async function getAuthHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };
  try {
    const user = auth.currentUser;
    if (user) {
      const token = await user.getIdToken();
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }
    }
  } catch {
    // Proceed unauthenticated if token fetch fails (public endpoints still work)
  }
  return headers;
}

export function getInitials(name: string): string {
  const parts = String(name || 'A')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'AS';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function getAvatarGradient(seed: string): string {
  const palette = [
    'from-indigo-500 to-violet-600',
    'from-emerald-500 to-teal-600',
    'from-amber-500 to-orange-600',
    'from-sky-500 to-blue-600',
    'from-rose-500 to-pink-600',
    'from-cyan-500 to-indigo-600',
    'from-fuchsia-500 to-purple-600',
  ];
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return palette[hash % palette.length];
}

export function formatResetCountdown(resetAtIso: string | null): string {
  if (!resetAtIso) return 'Never resets';
  const diffMs = Date.parse(resetAtIso) - Date.now();
  if (Number.isNaN(diffMs) || diffMs <= 0) return 'Resets soon';
  const totalHours = Math.floor(diffMs / 3600000);
  const days = Math.floor(totalHours / 24);
  const hours = totalHours % 24;
  if (days > 0) return `Resets in ${days}d ${hours}h`;
  const mins = Math.floor((diffMs % 3600000) / 60000);
  return `Resets in ${hours}h ${mins}m`;
}

export async function fetchLeaderboardData(params: {
  period: LeaderboardPeriod;
  category: LeaderboardCategory;
  scope: LeaderboardScope;
  examId?: string;
  medium?: string;
  state?: string;
  groupId?: string;
  search?: string;
  sortBy?: 'default' | 'xp' | 'accuracy' | 'questions' | 'streak';
  page?: number;
  pageSize?: number;
}): Promise<LeaderboardResponse> {
  const qs = new URLSearchParams();
  qs.set('period', params.period);
  qs.set('category', params.category);
  qs.set('scope', params.scope);
  if (params.examId) qs.set('examId', params.examId);
  if (params.medium) qs.set('medium', params.medium);
  if (params.state) qs.set('state', params.state);
  if (params.groupId) qs.set('groupId', params.groupId);
  if (params.search) qs.set('search', params.search);
  if (params.sortBy) qs.set('sortBy', params.sortBy);
  qs.set('page', String(params.page || 1));
  qs.set('pageSize', String(params.pageSize || 25));

  const cacheKey = `${CACHE_KEY_PREFIX}${qs.toString()}`;
  try {
    const headers = await getAuthHeaders();
    const res = await fetch(`/api/leaderboard?${qs.toString()}`, { method: 'GET', headers });
    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      throw new Error(errBody.error || `Leaderboard request failed (${res.status})`);
    }
    const data = (await res.json()) as LeaderboardResponse;
    try {
      localStorage.setItem(cacheKey, JSON.stringify(data));
    } catch {
      // ignore storage quota errors
    }
    return data;
  } catch (err) {
    try {
      const cachedRaw = localStorage.getItem(cacheKey);
      if (cachedRaw) {
        const cached = JSON.parse(cachedRaw) as LeaderboardResponse;
        return { ...cached, isStaleCache: true };
      }
    } catch {
      // ignore
    }
    throw err;
  }
}

export async function fetchMyLeaderboardProfile(examId?: string): Promise<UserLeaderboardProfile | null> {
  const user = auth.currentUser;
  if (!user) return null;
  const cacheKey = `${PROFILE_CACHE_PREFIX}${user.uid}`;
  try {
    const headers = await getAuthHeaders();
    const qs = examId ? `?examId=${encodeURIComponent(examId)}` : '';
    const res = await fetch(`/api/leaderboard/me${qs}`, { method: 'GET', headers });
    if (!res.ok) return null;
    const data = (await res.json()) as UserLeaderboardProfile;
    try {
      localStorage.setItem(cacheKey, JSON.stringify(data));
    } catch {
      // ignore
    }
    return data;
  } catch {
    try {
      const cached = localStorage.getItem(cacheKey);
      if (cached) return JSON.parse(cached) as UserLeaderboardProfile;
    } catch {
      // ignore
    }
    return null;
  }
}

export async function recordLeaderboardActivity(
  payload: LeaderboardActivityPayload
): Promise<{ xpAwarded: number; newlyUnlockedBadges: string[] } | null> {
  if (!auth.currentUser) return null;
  try {
    const headers = await getAuthHeaders();
    const res = await fetch('/api/leaderboard/record-activity', {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (data?.profile) {
      try {
        localStorage.setItem(`${PROFILE_CACHE_PREFIX}${auth.currentUser.uid}`, JSON.stringify(data.profile));
      } catch {}
    }
    try {
      window.dispatchEvent(new CustomEvent(LEADERBOARD_UPDATED_EVENT, { detail: data }));
    } catch {}
    return {
      xpAwarded: Number(data?.xpAwarded || 0),
      newlyUnlockedBadges: Array.isArray(data?.newlyUnlockedBadges) ? data.newlyUnlockedBadges : [],
    };
  } catch {
    return null;
  }
}

/**
 * Idempotently syncs existing real local practice sessions & completed Firestore mock attempts
 * to the server leaderboard once per signed-in user, so existing activity is immediately reflected.
 */
export async function syncHistoricalActivityToLeaderboard(
  mockAttempts: MockTestAttempt[] = [],
  defaultAppId = 'all'
): Promise<boolean> {
  const user = auth.currentUser;
  if (!user) return false;

  const sessions: LeaderboardActivityPayload[] = [];
  try {
    const rawHistory = localStorage.getItem(PRACTICE_HISTORY_KEY);
    if (rawHistory) {
      const parsed = JSON.parse(rawHistory);
      if (Array.isArray(parsed)) {
        for (const item of parsed.slice(-25)) {
          if (item?.userId && item.userId !== user.uid) continue;
          const attempted = Number(item?.attemptedCount ?? (item?.answers ? Object.keys(item.answers).length : item?.total) ?? 0);
          const correct = Number(item?.correctCount ?? Math.max(0, Math.round(Number(item?.score) || 0)));
          if (attempted <= 0) continue;
          const sid = String(item?.id || `prac_${item?.createdAt || Date.now()}_${attempted}`).replace(/[^a-zA-Z0-9_:-]/g, '_');
          sessions.push({
            sessionId: sid,
            source: 'practice',
            appId: String(item?.appId || defaultAppId || 'all'),
            subjectId: item?.subjectId ? String(item.subjectId) : undefined,
            topicId: item?.topicId ? String(item.topicId) : undefined,
            attemptedCount: attempted,
            correctCount: Math.min(attempted, Math.max(0, correct)),
            timeSpentSeconds: Math.max(attempted * 4, Number(item?.timeSpentSeconds) || attempted * 10),
            answers: item?.answers && typeof item.answers === 'object' ? item.answers : undefined,
            completedAt: typeof item?.createdAt === 'string' ? item.createdAt : undefined,
          });
        }
      }
    }
  } catch {
    // ignore malformed local storage
  }

  for (const m of (mockAttempts || []).slice(-15)) {
    if (!m || (m.status !== 'completed' && m.status !== 'submitted')) continue;
    if (m.userId && m.userId !== user.uid) continue;
    const attempted = Number(m.attemptedCount ?? (m.answers ? Object.keys(m.answers).length : m.totalQuestions) ?? 0);
    const correct = Number(m.correctCount ?? 0);
    if (attempted <= 0) continue;
    sessions.push({
      sessionId: `mock_${String(m.id || Date.now()).replace(/[^a-zA-Z0-9_:-]/g, '_')}`,
      source: 'mock',
      appId: String(m.appId || defaultAppId || 'all'),
      attemptedCount: attempted,
      correctCount: Math.min(attempted, Math.max(0, correct)),
      totalQuestions: Number(m.totalQuestions || attempted),
      timeSpentSeconds: Math.max(attempted * 5, Number(m.timeSpentSeconds) || attempted * 15),
      scorePct: typeof m.percentage === 'number' ? m.percentage : undefined,
      answers: m.answers,
      completedAt: m.completedAt || m.startedAt,
    });
  }

  if (sessions.length === 0) return false;

  const signature = `${user.uid}_${sessions.length}_${sessions[sessions.length - 1]?.sessionId || ''}`;
  try {
    if (sessionStorage.getItem(`${SYNCED_FLAG_PREFIX}${user.uid}`) === signature) {
      return false;
    }
  } catch {}

  try {
    const headers = await getAuthHeaders();
    const res = await fetch('/api/leaderboard/record-activity', {
      method: 'POST',
      headers,
      body: JSON.stringify({ sessions }),
    });
    if (!res.ok) return false;
    try {
      sessionStorage.setItem(`${SYNCED_FLAG_PREFIX}${user.uid}`, signature);
    } catch {}
    return true;
  } catch {
    return false;
  }
}

export async function updateLeaderboardPreferences(updates: {
  displayName?: string;
  participateInLeaderboard?: boolean;
  showPublicProfile?: boolean;
  voluntaryState?: string;
  medium?: string;
  primaryExamId?: string;
}): Promise<UserLeaderboardProfile> {
  const headers = await getAuthHeaders();
  const res = await fetch('/api/leaderboard/preferences', {
    method: 'PATCH',
    headers,
    body: JSON.stringify(updates),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Could not update leaderboard settings.');
  window.dispatchEvent(new CustomEvent(LEADERBOARD_UPDATED_EVENT));
  return data.profile as UserLeaderboardProfile;
}

export async function addLeaderboardFriend(friendCode: string): Promise<{ friendName: string; profile: UserLeaderboardProfile }> {
  const headers = await getAuthHeaders();
  const res = await fetch('/api/leaderboard/friends/add', {
    method: 'POST',
    headers,
    body: JSON.stringify({ friendCode }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Could not add friend.');
  window.dispatchEvent(new CustomEvent(LEADERBOARD_UPDATED_EVENT));
  return { friendName: data.friendName, profile: data.profile };
}

export async function removeLeaderboardFriend(friendUid: string): Promise<UserLeaderboardProfile> {
  const headers = await getAuthHeaders();
  const res = await fetch(`/api/leaderboard/friends/${encodeURIComponent(friendUid)}`, {
    method: 'DELETE',
    headers,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Could not remove friend.');
  window.dispatchEvent(new CustomEvent(LEADERBOARD_UPDATED_EVENT));
  return data.profile as UserLeaderboardProfile;
}

export async function createLeaderboardStudyGroup(input: {
  name: string;
  description?: string;
  examId?: string;
  period?: 'weekly' | 'monthly';
}): Promise<{ group: StudyGroupSummary; profile: UserLeaderboardProfile }> {
  const headers = await getAuthHeaders();
  const res = await fetch('/api/leaderboard/groups', {
    method: 'POST',
    headers,
    body: JSON.stringify(input),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Could not create study group.');
  window.dispatchEvent(new CustomEvent(LEADERBOARD_UPDATED_EVENT));
  return { group: data.group, profile: data.profile };
}

export async function joinLeaderboardStudyGroup(inviteCode: string): Promise<{ group: StudyGroupSummary; profile: UserLeaderboardProfile }> {
  const headers = await getAuthHeaders();
  const res = await fetch('/api/leaderboard/groups/join', {
    method: 'POST',
    headers,
    body: JSON.stringify({ inviteCode }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Could not join study group.');
  window.dispatchEvent(new CustomEvent(LEADERBOARD_UPDATED_EVENT));
  return { group: data.group, profile: data.profile };
}

export async function leaveLeaderboardStudyGroup(groupId: string): Promise<UserLeaderboardProfile> {
  const headers = await getAuthHeaders();
  const res = await fetch(`/api/leaderboard/groups/${encodeURIComponent(groupId)}/leave`, {
    method: 'DELETE',
    headers,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Could not leave study group.');
  window.dispatchEvent(new CustomEvent(LEADERBOARD_UPDATED_EVENT));
  return data.profile as UserLeaderboardProfile;
}
