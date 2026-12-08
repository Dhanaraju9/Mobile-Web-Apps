/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppConfig, MockTestAttempt } from '../types';
import {
  fetchLeaderboardData,
  fetchMyLeaderboardProfile,
  formatResetCountdown,
  getAvatarGradient,
  getInitials,
  LEADERBOARD_UPDATED_EVENT,
  LeaderboardCategory,
  LeaderboardEntryItem,
  LeaderboardPeriod,
  LeaderboardResponse,
  LEAGUE_STYLE_MAP,
  syncHistoricalActivityToLeaderboard,
  UserLeaderboardProfile,
} from '../services/leaderboardService';
import { LeaderboardPodium } from './LeaderboardPodium';
import { LeaderboardAchievementsPanel } from './LeaderboardAchievementsPanel';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Award,
  BookOpen,
  Calendar,
  Clock,
  Crown,
  Filter,
  Flame,
  Minus,
  RefreshCw,
  Search,
  Sparkles,
  Target,
  Trophy,
  WifiOff,
  Zap,
} from 'lucide-react';
import { motion } from 'motion/react';

interface LeaderboardViewProps {
  activeApp: AppConfig;
  apps?: AppConfig[];
  mockTestAttempts?: MockTestAttempt[];
  userId?: string;
  onStartPractice?: () => void;
  onOpenMockTests?: () => void;
}

interface LeaderboardOptionTheme {
  canvasBg: string;
  canvasBorder: string;
  heroBg: string;
  heroBorder: string;
  heroTitle: string;
  heroSubtext: string;
  heroActionBtn: string;
  heroStripBg: string;
  heroStatTile: string;
  orbTop: string;
  orbBottom: string;
  activeChip: string;
  kickerText: string;
  panelBg: string;
  panelBorder: string;
  optionIdleBg: string;
  listCardBg: string;
}

const LEADERBOARD_OPTION_THEMES: Record<LeaderboardCategory | 'achievements', LeaderboardOptionTheme> = {
  weekly_champions: {
    canvasBg: 'bg-gradient-to-br from-[#FCEEC8] via-[#EFE3FF] via-[#DFF2FF] to-[#D9F4EE]',
    canvasBorder: 'border-[#D9B8FF]',
    heroBg: 'from-[#4C1D95] via-[#2563EB] to-[#0D9488]',
    heroBorder: 'border-amber-300/70',
    heroTitle: 'text-white',
    heroSubtext: 'text-indigo-100',
    heroActionBtn: 'bg-white/15 hover:bg-white/25 border-white/25 text-white',
    heroStripBg: 'bg-white/15 border-white/25 backdrop-blur-md',
    heroStatTile: 'bg-white/12 sm:bg-transparent',
    orbTop: 'bg-amber-300/35',
    orbBottom: 'bg-teal-300/35',
    activeChip: 'bg-gradient-to-r from-[#6D28D9] via-[#4F46E5] to-[#2563EB] border-indigo-600 text-white shadow-sm shadow-purple-500/25',
    kickerText: 'text-amber-300',
    panelBg: 'bg-gradient-to-r from-[#FFF6DC]/95 via-[#F4ECFF]/95 to-[#E5F2FF]/95',
    panelBorder: 'border-[#D3C1F8]',
    optionIdleBg: 'bg-[#EFE8FF] hover:bg-[#E4D9FF] border-[#C9B6F5] text-indigo-950',
    listCardBg: 'bg-gradient-to-b from-[#FAF5FF] via-[#F2F6FF] to-[#FFF7E6]',
  },
  monthly_legends: {
    canvasBg: 'bg-gradient-to-br from-[#F4E6FF] via-[#FFF1D6] to-[#E2EEFF]',
    canvasBorder: 'border-purple-300/90',
    heroBg: 'from-[#6D28D9] via-[#7E22CE] to-[#D97706]',
    heroBorder: 'border-amber-300/70',
    heroTitle: 'text-white',
    heroSubtext: 'text-purple-100',
    heroActionBtn: 'bg-white/15 hover:bg-white/25 border-white/25 text-white',
    heroStripBg: 'bg-white/15 border-white/25 backdrop-blur-md',
    heroStatTile: 'bg-white/12 sm:bg-transparent',
    orbTop: 'bg-amber-300/40',
    orbBottom: 'bg-fuchsia-300/35',
    activeChip: 'bg-gradient-to-r from-purple-700 to-fuchsia-600 border-purple-700 text-white shadow-sm shadow-purple-500/25',
    kickerText: 'text-amber-300',
    panelBg: 'bg-gradient-to-r from-[#F6EEFF]/95 to-[#FFF5DF]/95',
    panelBorder: 'border-purple-300/85',
    optionIdleBg: 'bg-[#EFE3FF] hover:bg-[#E4D1FF] border-purple-200/90 text-purple-950',
    listCardBg: 'bg-gradient-to-b from-[#F8F1FF] to-[#FFF7E8]',
  },
  all_time_leaders: {
    canvasBg: 'bg-gradient-to-br from-[#FCEBC2] via-[#FFF4DC] to-[#EFE6FF]',
    canvasBorder: 'border-amber-300/90',
    heroBg: 'from-[#92400E] via-[#D97706] to-[#6D28D9]',
    heroBorder: 'border-amber-300/80',
    heroTitle: 'text-white',
    heroSubtext: 'text-amber-100',
    heroActionBtn: 'bg-white/15 hover:bg-white/25 border-white/25 text-white',
    heroStripBg: 'bg-white/15 border-white/25 backdrop-blur-md',
    heroStatTile: 'bg-white/12 sm:bg-transparent',
    orbTop: 'bg-yellow-300/40',
    orbBottom: 'bg-purple-400/30',
    activeChip: 'bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 border-amber-600 text-white shadow-sm shadow-amber-500/25',
    kickerText: 'text-amber-200',
    panelBg: 'bg-gradient-to-r from-[#FFF7DF]/95 to-[#F4ECFF]/95',
    panelBorder: 'border-amber-300/85',
    optionIdleBg: 'bg-[#FEF0CA] hover:bg-[#FCE4A6] border-amber-300/85 text-amber-950',
    listCardBg: 'bg-gradient-to-b from-[#FFF9E8] to-[#F5EEFF]',
  },
  accuracy_masters: {
    canvasBg: 'bg-gradient-to-br from-[#D6F7F0] via-[#E5FBF6] to-[#DCEBFF]',
    canvasBorder: 'border-teal-300/90',
    heroBg: 'from-[#0F766E] via-[#0D9488] to-[#2563EB]',
    heroBorder: 'border-teal-300/75',
    heroTitle: 'text-white',
    heroSubtext: 'text-teal-100',
    heroActionBtn: 'bg-white/15 hover:bg-white/25 border-white/25 text-white',
    heroStripBg: 'bg-white/15 border-white/25 backdrop-blur-md',
    heroStatTile: 'bg-white/12 sm:bg-transparent',
    orbTop: 'bg-emerald-300/35',
    orbBottom: 'bg-sky-300/35',
    activeChip: 'bg-gradient-to-r from-teal-600 to-emerald-600 border-teal-600 text-white shadow-sm shadow-teal-500/25',
    kickerText: 'text-amber-200',
    panelBg: 'bg-gradient-to-r from-[#E6FCF6]/95 to-[#E6F1FF]/95',
    panelBorder: 'border-teal-300/85',
    optionIdleBg: 'bg-[#D8F8EE] hover:bg-[#C6F2E4] border-teal-200/90 text-teal-950',
    listCardBg: 'bg-gradient-to-b from-[#ECFCF7] to-[#EDF4FF]',
  },
  consistency_champions: {
    canvasBg: 'bg-gradient-to-br from-[#FFE3DC] via-[#FFF0E6] to-[#FCECC8]',
    canvasBorder: 'border-rose-300/85',
    heroBg: 'from-[#BE123C] via-[#F43F5E] to-[#EA580C]',
    heroBorder: 'border-rose-300/75',
    heroTitle: 'text-white',
    heroSubtext: 'text-rose-100',
    heroActionBtn: 'bg-white/15 hover:bg-white/25 border-white/25 text-white',
    heroStripBg: 'bg-white/15 border-white/25 backdrop-blur-md',
    heroStatTile: 'bg-white/12 sm:bg-transparent',
    orbTop: 'bg-amber-300/35',
    orbBottom: 'bg-rose-300/35',
    activeChip: 'bg-gradient-to-r from-rose-600 to-orange-500 border-rose-600 text-white shadow-sm shadow-rose-500/25',
    kickerText: 'text-amber-200',
    panelBg: 'bg-gradient-to-r from-[#FFF0EC]/95 to-[#FFF6DF]/95',
    panelBorder: 'border-rose-300/80',
    optionIdleBg: 'bg-[#FFE4DC] hover:bg-[#FFD3C7] border-rose-200/90 text-rose-950',
    listCardBg: 'bg-gradient-to-b from-[#FFF3F0] to-[#FFF8E8]',
  },
  xp_earners: {
    canvasBg: 'bg-gradient-to-br from-[#D8EDFF] via-[#E8F4FF] to-[#EDE5FF]',
    canvasBorder: 'border-blue-300/90',
    heroBg: 'from-[#1E40AF] via-[#2563EB] to-[#6D28D9]',
    heroBorder: 'border-sky-300/75',
    heroTitle: 'text-white',
    heroSubtext: 'text-sky-100',
    heroActionBtn: 'bg-white/15 hover:bg-white/25 border-white/25 text-white',
    heroStripBg: 'bg-white/15 border-white/25 backdrop-blur-md',
    heroStatTile: 'bg-white/12 sm:bg-transparent',
    orbTop: 'bg-cyan-300/35',
    orbBottom: 'bg-purple-300/35',
    activeChip: 'bg-gradient-to-r from-blue-600 to-indigo-600 border-blue-600 text-white shadow-sm shadow-blue-500/25',
    kickerText: 'text-amber-300',
    panelBg: 'bg-gradient-to-r from-[#E6F2FF]/95 to-[#F1ECFF]/95',
    panelBorder: 'border-blue-300/85',
    optionIdleBg: 'bg-[#DCEBFF] hover:bg-[#CCE0FF] border-blue-200/90 text-blue-950',
    listCardBg: 'bg-gradient-to-b from-[#EDF5FF] to-[#F4F0FF]',
  },
  mock_test_champions: {
    canvasBg: 'bg-gradient-to-br from-[#FFE0ED] via-[#F2E6FF] to-[#FFF2D4]',
    canvasBorder: 'border-pink-300/85',
    heroBg: 'from-[#9D174D] via-[#7E22CE] to-[#2563EB]',
    heroBorder: 'border-pink-300/75',
    heroTitle: 'text-white',
    heroSubtext: 'text-pink-100',
    heroActionBtn: 'bg-white/15 hover:bg-white/25 border-white/25 text-white',
    heroStripBg: 'bg-white/15 border-white/25 backdrop-blur-md',
    heroStatTile: 'bg-white/12 sm:bg-transparent',
    orbTop: 'bg-amber-300/35',
    orbBottom: 'bg-pink-300/35',
    activeChip: 'bg-gradient-to-r from-rose-600 to-purple-600 border-rose-600 text-white shadow-sm shadow-rose-500/25',
    kickerText: 'text-amber-200',
    panelBg: 'bg-gradient-to-r from-[#FFEDF5]/95 to-[#F3EAFF]/95',
    panelBorder: 'border-pink-300/80',
    optionIdleBg: 'bg-[#FFE2EE] hover:bg-[#FFD0E4] border-pink-200/90 text-rose-950',
    listCardBg: 'bg-gradient-to-b from-[#FFF1F7] to-[#F6EEFF]',
  },
  achievements: {
    canvasBg: 'bg-gradient-to-br from-[#FCEEC8] via-[#F2E7FF] to-[#DCEEFF]',
    canvasBorder: 'border-amber-300/90',
    heroBg: 'from-[#5B21B6] via-[#2563EB] to-[#D97706]',
    heroBorder: 'border-amber-300/80',
    heroTitle: 'text-white',
    heroSubtext: 'text-indigo-100',
    heroActionBtn: 'bg-white/15 hover:bg-white/25 border-white/25 text-white',
    heroStripBg: 'bg-white/15 border-white/25 backdrop-blur-md',
    heroStatTile: 'bg-white/12 sm:bg-transparent',
    orbTop: 'bg-amber-300/40',
    orbBottom: 'bg-teal-300/35',
    activeChip: 'bg-gradient-to-r from-amber-500 via-purple-600 to-indigo-600 border-amber-500 text-white shadow-sm',
    kickerText: 'text-amber-200',
    panelBg: 'bg-gradient-to-r from-[#FFF5DB]/95 via-[#F4ECFF]/95 to-[#E5F2FF]/95',
    panelBorder: 'border-amber-300/85',
    optionIdleBg: 'bg-[#F0E9FF] hover:bg-[#E4D9FF] border-purple-200/85 text-indigo-950',
    listCardBg: 'bg-gradient-to-b from-[#FAF5FF] to-[#FFF7E6]',
  },
};

const PERIOD_ACTIVE_STYLES: Record<LeaderboardPeriod, string> = {
  weekly: 'bg-gradient-to-r from-indigo-600 to-blue-600 text-white shadow-xs',
  monthly: 'bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white shadow-xs',
  all_time: 'bg-gradient-to-r from-amber-500 to-orange-600 text-white shadow-xs',
};

const CATEGORY_META: Array<{
  id: LeaderboardCategory;
  label: string;
  shortLabel: string;
  icon: React.FC<{ className?: string }>;
  eligibilityNote: string;
  lockedPeriod?: LeaderboardPeriod;
}> = [
  {
    id: 'weekly_champions',
    label: 'Weekly Champions',
    shortLabel: 'Weekly Champs',
    icon: Crown,
    eligibilityNote: 'Ranked by verified XP earned this week (resets Monday 00:00 UTC).',
    lockedPeriod: 'weekly',
  },
  {
    id: 'monthly_legends',
    label: 'Monthly Legends',
    shortLabel: 'Monthly Legends',
    icon: Trophy,
    eligibilityNote: 'Ranked by verified XP earned this calendar month.',
    lockedPeriod: 'monthly',
  },
  {
    id: 'all_time_leaders',
    label: 'All-Time Leaders',
    shortLabel: 'All-Time',
    icon: Award,
    eligibilityNote: 'Cumulative lifetime verified XP — never resets.',
    lockedPeriod: 'all_time',
  },
  {
    id: 'accuracy_masters',
    label: 'Accuracy Masters',
    shortLabel: 'Accuracy',
    icon: Target,
    eligibilityNote: 'Requires at least 10 verified questions in the selected period.',
  },
  {
    id: 'consistency_champions',
    label: 'Consistency Champions',
    shortLabel: 'Consistency',
    icon: Flame,
    eligibilityNote: 'Celebrates active study days and learning momentum without punishing rest days.',
  },
  {
    id: 'xp_earners',
    label: 'XP Earners',
    shortLabel: 'XP Earners',
    icon: Zap,
    eligibilityNote: 'Total verified XP earned from practice sets, accuracy bonuses, and mock tests.',
  },
  {
    id: 'mock_test_champions',
    label: 'Mock Test Champions',
    shortLabel: 'Mock Champs',
    icon: BookOpen,
    eligibilityNote: 'Requires at least 1 completed mock test in the selected period.',
  },
];

function RowAvatar({ name, uid, avatarUrl }: { name: string; uid: string; avatarUrl?: string }) {
  const [failed, setFailed] = useState(false);
  return (
    <div
      className={`h-8 w-8 sm:h-10 sm:w-10 rounded-full overflow-hidden flex items-center justify-center text-[11px] sm:text-xs font-bold text-white bg-gradient-to-br ${getAvatarGradient(uid || name)} shrink-0 shadow-2xs`}
    >
      {avatarUrl && !failed ? (
        <img
          src={avatarUrl}
          alt={name}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <span className="select-none">{getInitials(name)}</span>
      )}
    </div>
  );
}

function RankMovementChip({ entry }: { entry: LeaderboardEntryItem }) {
  if (entry.rankMovement === 'up' && entry.rankDelta > 0) {
    return (
      <span
        className="inline-flex items-center gap-0.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums"
        title={`Moved up ${entry.rankDelta} places from previous period`}
      >
        <ArrowUpRight className="h-3.5 w-3.5" />+{entry.rankDelta}
      </span>
    );
  }
  if (entry.rankMovement === 'down' && entry.rankDelta < 0) {
    return (
      <span
        className="inline-flex items-center gap-0.5 text-xs font-semibold text-rose-600 dark:text-rose-400 tabular-nums"
        title={`Moved ${entry.rankDelta} places from previous period`}
      >
        <ArrowDownRight className="h-3.5 w-3.5" />
        {entry.rankDelta}
      </span>
    );
  }
  if (entry.rankMovement === 'new') {
    return (
      <span
        className="inline-flex items-center gap-0.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400"
        title="New entrant this period"
      >
        <Sparkles className="h-3 w-3" />
        New
      </span>
    );
  }
  return (
    <span
      className="inline-flex items-center gap-0.5 text-xs font-medium text-slate-400 dark:text-slate-500"
      title="No rank change from previous period"
    >
      <Minus className="h-3 w-3" />
      <span>0</span>
    </span>
  );
}

function LeaderboardSkeleton() {
  return (
    <div className="space-y-4 animate-pulse" aria-busy="true" aria-label="Loading leaderboard rankings">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 items-end">
        {[1, 0, 2].map((i) => (
          <div
            key={i}
            className={`rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col items-center gap-3 ${
              i === 0 ? 'sm:h-60' : 'sm:h-52'
            }`}
          >
            <div className="h-14 w-14 rounded-full bg-slate-200 dark:bg-slate-800" />
            <div className="h-4 w-28 rounded bg-slate-200 dark:bg-slate-800" />
            <div className="h-3 w-20 rounded bg-slate-100 dark:bg-slate-800/80" />
            <div className="h-5 w-24 rounded bg-slate-200 dark:bg-slate-800 mt-auto" />
          </div>
        ))}
      </div>
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
        {[1, 2, 3, 4, 5].map((row) => (
          <div key={row} className="p-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="h-8 w-8 rounded-lg bg-slate-200 dark:bg-slate-800" />
              <div className="h-10 w-10 rounded-full bg-slate-200 dark:bg-slate-800" />
              <div className="space-y-1.5">
                <div className="h-3.5 w-32 rounded bg-slate-200 dark:bg-slate-800" />
                <div className="h-3 w-44 rounded bg-slate-100 dark:bg-slate-800/80" />
              </div>
            </div>
            <div className="h-5 w-16 rounded bg-slate-200 dark:bg-slate-800" />
          </div>
        ))}
      </div>
    </div>
  );
}

export default function LeaderboardView({
  activeApp,
  apps = [],
  mockTestAttempts = [],
  userId,
  onStartPractice,
  onOpenMockTests,
}: LeaderboardViewProps) {
  const [arenaTab, setArenaTab] = useState<'rankings' | 'achievements'>('rankings');
  const [period, setPeriod] = useState<LeaderboardPeriod>('weekly');
  const [category, setCategory] = useState<LeaderboardCategory>('weekly_champions');
  const [examFilter, setExamFilter] = useState<string>(activeApp?.id || 'all');
  const [mediumFilter, setMediumFilter] = useState<string>('ALL');
  const [stateFilter, setStateFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'default' | 'xp' | 'accuracy' | 'questions' | 'streak'>('default');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [debouncedSearch, setDebouncedSearch] = useState<string>('');
  const [showAdvancedFilters, setShowAdvancedFilters] = useState<boolean>(false);

  const [page, setPage] = useState<number>(1);
  const [allLoadedEntries, setAllLoadedEntries] = useState<LeaderboardEntryItem[]>([]);
  const [boardData, setBoardData] = useState<LeaderboardResponse | null>(null);
  const [myProfile, setMyProfile] = useState<UserLeaderboardProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadingMore, setLoadingMore] = useState<boolean>(false);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Pull-to-refresh touch tracking for mobile
  const touchStartYRef = useRef<number | null>(null);
  const [pullHint, setPullHint] = useState<boolean>(false);

  // Sync exam filter when user changes active exam app
  useEffect(() => {
    setExamFilter(activeApp?.id || 'all');
  }, [activeApp?.id]);

  // Debounce search input
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchQuery.trim()), 260);
    return () => clearTimeout(t);
  }, [searchQuery]);

  // One-time idempotent historical sync + load user's progression profile
  const loadProfile = useCallback(async () => {
    if (!userId) {
      setMyProfile(null);
      return;
    }
    try {
      await syncHistoricalActivityToLeaderboard(mockTestAttempts, activeApp?.id || 'all');
    } catch {
      // non-fatal
    }
    const prof = await fetchMyLeaderboardProfile(activeApp?.id);
    if (prof) setMyProfile(prof);
  }, [userId, activeApp?.id, mockTestAttempts]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const loadBoard = useCallback(
    async (targetPage = 1, append = false, isManualRefresh = false) => {
      if (append) setLoadingMore(true);
      else if (isManualRefresh) setRefreshing(true);
      else setLoading(true);

      setErrorMsg(null);
      try {
        const res = await fetchLeaderboardData({
          period,
          category,
          scope: 'global',
          examId: examFilter,
          medium: mediumFilter === 'ALL' ? '' : mediumFilter,
          state: stateFilter === 'all' ? '' : stateFilter,
          groupId: '',
          search: debouncedSearch,
          sortBy,
          page: targetPage,
          pageSize: 25,
        });
        setBoardData(res);
        setPage(targetPage);
        if (append) {
          setAllLoadedEntries((prev) => {
            const seen = new Set(prev.map((e) => e.uid));
            const next = [...prev];
            for (const item of res.entries) {
              if (!seen.has(item.uid)) next.push(item);
            }
            return next;
          });
        } else {
          setAllLoadedEntries(res.entries);
        }
      } catch (err: any) {
        setErrorMsg(err?.message || 'Unable to load leaderboard right now.');
      } finally {
        setLoading(false);
        setLoadingMore(false);
        setRefreshing(false);
      }
    },
    [period, category, examFilter, mediumFilter, stateFilter, debouncedSearch, sortBy]
  );

  useEffect(() => {
    loadBoard(1, false, false);
  }, [loadBoard]);

  // Auto-refresh whenever new practice/mock XP or social preferences change
  useEffect(() => {
    const onUpdated = () => {
      loadProfile();
      loadBoard(1, false, true);
    };
    window.addEventListener(LEADERBOARD_UPDATED_EVENT, onUpdated);
    return () => window.removeEventListener(LEADERBOARD_UPDATED_EVENT, onUpdated);
  }, [loadProfile, loadBoard]);

  const handleSelectPeriod = (nextPeriod: LeaderboardPeriod) => {
    setPeriod(nextPeriod);
    // Keep champion categories intuitively aligned with selected period
    if (
      category === 'weekly_champions' ||
      category === 'monthly_legends' ||
      category === 'all_time_leaders'
    ) {
      if (nextPeriod === 'weekly') setCategory('weekly_champions');
      else if (nextPeriod === 'monthly') setCategory('monthly_legends');
      else setCategory('all_time_leaders');
    }
  };

  const handleSelectCategory = (nextCat: LeaderboardCategory) => {
    setCategory(nextCat);
    const meta = CATEGORY_META.find((c) => c.id === nextCat);
    if (meta?.lockedPeriod) {
      setPeriod(meta.lockedPeriod);
    }
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (window.scrollY <= 4 && e.touches.length === 1) {
      touchStartYRef.current = e.touches[0].clientY;
    } else {
      touchStartYRef.current = null;
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (touchStartYRef.current !== null && e.touches.length === 1) {
      const delta = e.touches[0].clientY - touchStartYRef.current;
      if (delta > 65) setPullHint(true);
      else setPullHint(false);
    }
  };

  const handleTouchEnd = () => {
    if (pullHint) {
      setPullHint(false);
      loadProfile();
      loadBoard(1, false, true);
    }
    touchStartYRef.current = null;
  };

  const activeCategoryMeta = useMemo(
    () => CATEGORY_META.find((c) => c.id === category) || CATEGORY_META[0],
    [category]
  );

  // Visible rows below podium (if podium is rendered, list shows rank #4+; if searching, list shows all matches)
  const showPodium = Boolean(boardData && boardData.podium.length > 0 && !debouncedSearch);
  const listEntries = useMemo(() => {
    if (!showPodium) return allLoadedEntries;
    const podiumUids = new Set((boardData?.podium || []).map((p) => p.uid));
    return allLoadedEntries.filter((e) => !podiumUids.has(e.uid));
  }, [allLoadedEntries, showPodium, boardData?.podium]);

  // Determine whether pinned current-user panel should display (when user is ranked outside visible top rows)
  const isCurrentUserVisibleInLoaded = useMemo(() => {
    const cu = boardData?.currentUserEntry;
    if (!cu) return true;
    const inPodium = showPodium && (boardData?.podium || []).some((p) => p.uid === cu.uid);
    const inList = listEntries.some((e) => e.uid === cu.uid);
    return inPodium || inList;
  }, [boardData?.currentUserEntry, boardData?.podium, showPodium, listEntries]);

  const leagueStyle = myProfile
    ? LEAGUE_STYLE_MAP[myProfile.leagueInfo.current.id] || LEAGUE_STYLE_MAP.novice
    : LEAGUE_STYLE_MAP.novice;

  const unlockedBadgesCount = myProfile ? myProfile.achievements.filter((a) => a.unlocked).length : 0;
  const activeOptionTheme =
    arenaTab === 'achievements'
      ? LEADERBOARD_OPTION_THEMES.achievements
      : LEADERBOARD_OPTION_THEMES[category] || LEADERBOARD_OPTION_THEMES.weekly_champions;

  return (
    <div
      className="w-full max-w-full px-1.5 sm:px-4 lg:px-6 py-1.5 sm:py-4 pb-20 sm:pb-14 font-sans"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      <div
        className={`relative overflow-hidden rounded-xl sm:rounded-3xl border transition-colors duration-300 p-2 sm:p-4 lg:p-5 space-y-2.5 sm:space-y-4 shadow-sm ${activeOptionTheme.canvasBg} ${activeOptionTheme.canvasBorder}`}
      >
        {/* Pull-to-refresh mobile indicator */}
        {pullHint && (
          <div className="text-center py-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
            Release to refresh live rankings...
          </div>
        )}

        {/* 1. COMPACT RADIANT DAYLIGHT ARENA HERO & PERSONAL STANDING HEADER */}
        <div
          className={`relative overflow-hidden rounded-xl sm:rounded-2xl border bg-gradient-to-br ${activeOptionTheme.heroBg} ${activeOptionTheme.heroBorder} shadow-sm transition-all duration-500`}
        >
          <div
            className={`pointer-events-none absolute -top-24 -right-24 h-56 w-56 rounded-full blur-3xl transition-colors duration-500 ${activeOptionTheme.orbTop}`}
            aria-hidden="true"
          />
          <div
            className={`pointer-events-none absolute -bottom-24 -left-16 h-56 w-56 rounded-full blur-3xl transition-colors duration-500 ${activeOptionTheme.orbBottom}`}
            aria-hidden="true"
          />

          <div className="relative p-2.5 sm:p-5 space-y-2.5 sm:space-y-3.5">
            {/* Top Title & Top-Right Refresh Action Row */}
            <div className="space-y-1">
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-0.5 min-w-0 flex-1">
                  <div className={`flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[10px] sm:text-xs ${activeOptionTheme.heroSubtext}`}>
                    <span className={`font-bold ${activeOptionTheme.kickerText}`}>
                      {arenaTab === 'achievements' ? 'Hall of Mastery & Leagues' : activeCategoryMeta.label}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium">{boardData?.periodMeta.label || 'Weekly Rankings'}</span>
                    {boardData?.periodMeta && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-0.5 font-medium">
                          <Clock className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                          {formatResetCountdown(boardData.periodMeta.resetAtIso)}
                        </span>
                      </>
                    )}
                  </div>
                  <h2 className={`text-base sm:text-xl lg:text-2xl font-extrabold tracking-tight ${activeOptionTheme.heroTitle}`}>
                    Aspirant Leaderboard
                  </h2>
                </div>

                {/* Refresh Action Button — Top Right */}
                <button
                  type="button"
                  onClick={() => {
                    loadProfile();
                    loadBoard(1, false, true);
                  }}
                  disabled={refreshing}
                  className="min-h-[30px] sm:min-h-[34px] px-2.5 sm:px-3.5 py-1 rounded-lg sm:rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white text-[11px] sm:text-xs font-bold inline-flex items-center justify-center gap-1 transition-colors whitespace-nowrap shrink-0 self-start cursor-pointer disabled:opacity-60 shadow-xs"
                  title="Refresh leaderboard"
                >
                  <RefreshCw className={`h-3 w-3 sm:h-3.5 sm:w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                  Refresh
                </button>
              </div>
              <p className={`hidden sm:block text-xs max-w-2xl leading-relaxed ${activeOptionTheme.heroSubtext}`}>
                Server-verified rankings powered by real practice accuracy, mock tests, and steady daily consistency.
              </p>
            </div>

            {/* Personal Level, League & Momentum Summary Strip */}
            {myProfile && (
              <div className={`rounded-xl border p-2.5 sm:p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 sm:gap-4 ${activeOptionTheme.heroStripBg}`}>
                <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                  <div
                    className={`h-9 w-9 sm:h-11 sm:w-11 rounded-xl bg-gradient-to-br ${leagueStyle.gradient} text-white flex flex-col items-center justify-center shadow-sm ring-2 ring-white/30 shrink-0`}
                  >
                    <span className="text-[8px] font-bold opacity-90 leading-none">LV</span>
                    <span className="text-sm sm:text-base font-extrabold tabular-nums leading-tight">
                      {myProfile.levelInfo.level}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] sm:text-xs">
                      <span className="font-extrabold truncate text-white">{myProfile.displayName}</span>
                      <span className="px-2 py-0.5 rounded-full bg-amber-400/25 border border-amber-300/50 text-amber-200 text-[10px] font-bold">{myProfile.leagueInfo.current.name}</span>
                      <span className="tabular-nums font-extrabold text-amber-200">
                        {myProfile.totalXp.toLocaleString()} XP
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 max-w-xs h-1.5 rounded-full bg-white/25 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-amber-300 via-yellow-300 to-teal-300 transition-all duration-500"
                          style={{ width: `${myProfile.levelInfo.progressPct}%` }}
                        />
                      </div>
                      <span className="text-[10px] sm:text-[11px] font-semibold tabular-nums whitespace-nowrap text-white/85">
                        {myProfile.levelInfo.xpNeededForNext} XP to Lv {myProfile.levelInfo.level + 1}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Compact 4-Column Row on All Viewports */}
                <div className="grid grid-cols-4 gap-1.5 sm:gap-4 text-xs tabular-nums shrink-0 border-t lg:border-t-0 border-white/20 pt-2 lg:pt-0">
                  <div className={`${activeOptionTheme.heroStatTile} rounded-lg p-1.5 sm:p-0 text-center sm:text-left`}>
                    <p className="text-white/75 text-[9px] sm:text-[11px] font-medium truncate">Rank</p>
                    <p className="text-xs sm:text-base font-black text-amber-200">
                      {boardData?.currentUserEntry ? `#${boardData.currentUserEntry.rank}` : '—'}
                    </p>
                  </div>
                  <div className={`${activeOptionTheme.heroStatTile} rounded-lg p-1.5 sm:p-0 text-center sm:text-left`}>
                    <p className="text-white/75 text-[9px] sm:text-[11px] font-medium truncate">Accuracy</p>
                    <p className="text-xs sm:text-base font-black text-emerald-200">{myProfile.accuracy}%</p>
                  </div>
                  <div className={`${activeOptionTheme.heroStatTile} rounded-lg p-1.5 sm:p-0 text-center sm:text-left`}>
                    <p className="text-white/75 text-[9px] sm:text-[11px] font-medium truncate">Streak</p>
                    <p className="text-xs sm:text-base font-black text-orange-200 inline-flex items-center justify-center sm:justify-start gap-0.5">
                      <Flame className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-amber-300" />
                      {myProfile.currentStreak}d
                    </p>
                  </div>
                  <div className={`${activeOptionTheme.heroStatTile} rounded-lg p-1.5 sm:p-0 text-center sm:text-left`}>
                    <p className="text-white/75 text-[9px] sm:text-[11px] font-medium truncate">Badges</p>
                    <p className="text-xs sm:text-base font-black text-sky-200">
                      {unlockedBadgesCount}/{myProfile.achievements.length}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Offline / Stale Cache Banner */}
        {boardData?.isStaleCache && (
          <div className="px-4 py-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 flex items-center justify-between gap-3 text-xs text-amber-800 dark:text-amber-300">
            <span className="inline-flex items-center gap-2 font-medium">
              <WifiOff className="h-4 w-4 shrink-0" />
              Showing cached rankings because the server could not be reached.
            </span>
            <button
              type="button"
              onClick={() => loadBoard(1, false, true)}
              className="font-bold underline cursor-pointer whitespace-nowrap"
            >
              Retry now
            </button>
          </div>
        )}

        {/* 2. TOP ARENA SECTION TABS & PERIOD SWITCHER */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          {/* Rankings vs Achievements & Leagues */}
          <div className={`grid grid-cols-2 sm:inline-flex p-1 rounded-xl border w-full sm:w-fit gap-1 shadow-2xs ${activeOptionTheme.panelBg} ${activeOptionTheme.panelBorder}`}>
            <button
              type="button"
              onClick={() => setArenaTab('rankings')}
              className={`min-h-[32px] sm:min-h-[36px] px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-lg text-[11px] sm:text-xs font-bold transition-all inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                arenaTab === 'rankings'
                  ? 'bg-gradient-to-r from-indigo-600 to-blue-600 text-white shadow-xs'
                  : 'text-slate-700 hover:text-slate-950'
              }`}
            >
              <Trophy className={`h-3.5 w-3.5 ${arenaTab === 'rankings' ? 'text-amber-300' : 'text-amber-500'}`} />
              Live Rankings
            </button>
            <button
              type="button"
              onClick={() => setArenaTab('achievements')}
              className={`min-h-[32px] sm:min-h-[36px] px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-lg text-[11px] sm:text-xs font-bold transition-all inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                arenaTab === 'achievements'
                  ? 'bg-gradient-to-r from-amber-500 to-indigo-600 text-white shadow-xs'
                  : 'text-slate-700 hover:text-slate-950'
              }`}
            >
              <Award className={`h-3.5 w-3.5 ${arenaTab === 'achievements' ? 'text-amber-200' : 'text-indigo-500'}`} />
              Badges & Leagues
            </button>
          </div>

          {/* Period Switcher */}
          {arenaTab === 'rankings' && (
            <div className={`grid grid-cols-3 sm:inline-flex p-1 rounded-xl border w-full sm:w-fit gap-1 shadow-2xs ${activeOptionTheme.panelBg} ${activeOptionTheme.panelBorder}`}>
              {[
                { id: 'weekly' as const, label: 'Weekly' },
                { id: 'monthly' as const, label: 'Monthly' },
                { id: 'all_time' as const, label: 'All-Time' },
              ].map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleSelectPeriod(p.id)}
                  className={`min-h-[32px] sm:min-h-[36px] px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg text-[11px] sm:text-xs font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer text-center ${
                    period === p.id
                      ? PERIOD_ACTIVE_STYLES[p.id]
                      : 'text-slate-700 hover:text-slate-950'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* ACHIEVEMENTS & LEAGUES VIEW */}
        {arenaTab === 'achievements' ? (
          <LeaderboardAchievementsPanel profile={myProfile} />
        ) : (
          <div className="space-y-3 sm:space-y-4">
            {/* 3. CATEGORIES BAR + SCOPE & FILTERS */}
            <div className={`rounded-xl sm:rounded-2xl border backdrop-blur-md p-2 sm:p-3.5 space-y-2 sm:space-y-2.5 shadow-2xs transition-colors duration-300 ${activeOptionTheme.panelBg} ${activeOptionTheme.panelBorder}`}>
              {/* Categories horizontal snap-scroll strip */}
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-0.5">
                {CATEGORY_META.map((cat) => {
                  const Icon = cat.icon;
                  const count = boardData?.categoryCounts?.[cat.id];
                  const isActive = category === cat.id;
                  const catTheme = LEADERBOARD_OPTION_THEMES[cat.id];
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => handleSelectCategory(cat.id)}
                      className={`snap-start min-h-[32px] sm:min-h-[36px] px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg text-[11px] sm:text-xs font-bold transition-all inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer border ${
                        isActive
                          ? catTheme.activeChip
                          : catTheme.optionIdleBg
                      }`}
                    >
                      <Icon className="h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0" />
                      <span>{cat.shortLabel}</span>
                      {typeof count === 'number' && count > 0 && (
                        <span
                          className={`text-[10px] tabular-nums ${
                            isActive ? 'text-white/90' : 'opacity-70'
                          }`}
                        >
                          ({count})
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Search + Filter Toggle Row */}
              <div className="flex items-center gap-1.5 sm:gap-2 pt-2 border-t border-indigo-200/50">
                <div className="relative flex-1">
                  <Search className="h-3.5 w-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Find aspirant or league..."
                    className="w-full min-h-[34px] sm:min-h-[36px] pl-8 pr-2.5 py-1.5 rounded-lg sm:rounded-xl border border-indigo-200/80 bg-[#EBF1FF] text-xs text-slate-900 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setShowAdvancedFilters((v) => !v)}
                  className={`min-h-[34px] sm:min-h-[36px] px-2.5 sm:px-3 py-1.5 rounded-lg sm:rounded-xl border text-[11px] sm:text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    showAdvancedFilters ||
                    examFilter !== 'all' ||
                    mediumFilter !== 'ALL' ||
                    stateFilter !== 'all' ||
                    sortBy !== 'default'
                      ? 'bg-indigo-100 border-indigo-300 text-indigo-800'
                      : activeOptionTheme.optionIdleBg
                  }`}
                >
                  <Filter className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                  Filters
                </button>
              </div>

              {/* Expandable Exam / Medium / State / Sort Filters */}
              {showAdvancedFilters && (
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 pt-2 border-t border-indigo-200/50">
                <div>
                  <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">
                    Exam
                  </label>
                  <select
                    value={examFilter}
                    onChange={(e) => setExamFilter(e.target.value)}
                    className="w-full min-h-[34px] px-2.5 py-1.5 rounded-lg border border-indigo-200/80 bg-[#EBF1FF] text-xs text-slate-900"
                  >
                    <option value="all">All Exams</option>
                    {apps.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">
                    Medium
                  </label>
                  <select
                    value={mediumFilter}
                    onChange={(e) => setMediumFilter(e.target.value)}
                    className="w-full min-h-[34px] px-2.5 py-1.5 rounded-lg border border-indigo-200/80 bg-[#EBF1FF] text-xs text-slate-900"
                  >
                    <option value="ALL">All Mediums</option>
                    <option value="EM">English (EM)</option>
                    <option value="TM">Telugu (TM)</option>
                    <option value="HM">Hindi (HM)</option>
                    <option value="UM">Urdu (UM)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">
                    State
                  </label>
                  <select
                    value={stateFilter}
                    onChange={(e) => setStateFilter(e.target.value)}
                    className="w-full min-h-[34px] px-2.5 py-1.5 rounded-lg border border-indigo-200/80 bg-[#EBF1FF] text-xs text-slate-900"
                  >
                    <option value="all">All States</option>
                    {(boardData?.availableStates || []).map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">
                    Sort Order
                  </label>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as any)}
                    className="w-full min-h-[34px] px-2.5 py-1.5 rounded-lg border border-indigo-200/80 bg-[#EBF1FF] text-xs text-slate-900"
                  >
                    <option value="default">Category Default</option>
                    <option value="xp">Highest XP</option>
                    <option value="accuracy">Highest Accuracy</option>
                    <option value="questions">Most Questions Solved</option>
                    <option value="streak">Longest Active Streak</option>
                  </select>
                </div>
              </div>
            )}

            {/* Category eligibility & last-updated metadata line */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-0.5 text-[10px] sm:text-[11px] text-slate-600">
              <span>{activeCategoryMeta.eligibilityNote}</span>
              {boardData?.lastUpdatedAt && (
                <span className="tabular-nums shrink-0">
                  Updated {new Date(boardData.lastUpdatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  <span aria-hidden="true"> · </span>
                  {boardData.totalParticipants} {boardData.totalParticipants === 1 ? 'aspirant' : 'aspirants'}
                </span>
              )}
            </div>
          </div>

          {/* 4. MAIN RANKINGS BODY */}
          {loading ? (
            <LeaderboardSkeleton />
          ) : errorMsg ? (
            <div className="rounded-2xl border border-rose-200 dark:border-rose-900 bg-rose-50/50 dark:bg-rose-950/20 p-8 text-center space-y-3">
              <AlertTriangle className="h-8 w-8 text-rose-500 mx-auto" />
              <div className="space-y-1">
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                  Could not load leaderboard
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-400 max-w-md mx-auto">{errorMsg}</p>
              </div>
              <button
                type="button"
                onClick={() => loadBoard(1, false, true)}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
              >
                Try Again
              </button>
            </div>
          ) : !boardData || (boardData.podium.length === 0 && listEntries.length === 0) ? (
            <div className={`rounded-2xl border p-8 sm:p-12 text-center space-y-4 ${activeOptionTheme.listCardBg} ${activeOptionTheme.panelBorder}`}>
              <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-white flex items-center justify-center mx-auto shadow-md">
                <Trophy className="h-7 w-7" />
              </div>
              <div className="space-y-1.5 max-w-md mx-auto">
                <h4 className="text-base font-bold text-slate-900">
                  {debouncedSearch
                    ? `No aspirants matched "${debouncedSearch}"`
                    : `Be the First on ${activeCategoryMeta.label}`}
                </h4>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Every verified practice session and mock test earns real XP and unlocks your spot on the leaderboard — never fake or placeholder ranks.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                {onStartPractice && (
                  <button
                    type="button"
                    onClick={onStartPractice}
                    className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
                  >
                    Start Practice Set
                  </button>
                )}
                {onOpenMockTests && (
                  <button
                    type="button"
                    onClick={onOpenMockTests}
                    className={`px-4 py-2.5 rounded-xl border text-xs font-semibold cursor-pointer ${activeOptionTheme.optionIdleBg}`}
                  >
                    Take a Mock Test
                  </button>
                )}
                {(examFilter !== 'all' || mediumFilter !== 'ALL' || stateFilter !== 'all' || debouncedSearch) && (
                  <button
                    type="button"
                    onClick={() => {
                      setExamFilter('all');
                      setMediumFilter('ALL');
                      setStateFilter('all');
                      setSearchQuery('');
                      setSortBy('default');
                    }}
                    className={`px-4 py-2.5 rounded-xl border text-xs font-semibold cursor-pointer ${activeOptionTheme.optionIdleBg}`}
                  >
                    Clear Filters
                  </button>
                )}
              </div>
            </div>
          ) : (
            <>
              {/* Top 3 Premium Podium */}
              {showPodium && <LeaderboardPodium entries={boardData.podium} />}

              {/* Ranked Aspirants Table / List */}
              {listEntries.length > 0 && (
                <div className={`rounded-xl sm:rounded-2xl border overflow-hidden shadow-sm ${activeOptionTheme.listCardBg} ${activeOptionTheme.panelBorder}`}>
                  <div className="px-2.5 sm:px-4 py-2.5 bg-gradient-to-r from-[#EDE5FF]/75 via-[#E4EEFF]/75 to-[#FFF3D8]/75 border-b border-purple-200/70 flex items-center justify-between text-[10px] sm:text-[11px] font-bold text-slate-700">
                    <span>Aspirant & League</span>
                    <div className="flex items-center gap-4 sm:gap-8">
                      <span className="hidden sm:inline">Movement</span>
                      <span>Score / Metric</span>
                    </div>
                  </div>

                  <div className="divide-y divide-purple-200/55">
                    {listEntries.map((entry, idx) => {
                      const lStyle = LEAGUE_STYLE_MAP[entry.leagueId] || LEAGUE_STYLE_MAP.novice;
                      return (
                        <motion.div
                          key={entry.uid}
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.18, delay: Math.min(idx * 0.02, 0.2) }}
                          className={`px-2.5 sm:px-4 py-2.5 sm:py-3 flex items-center justify-between gap-2 sm:gap-3 transition-colors ${
                            entry.isCurrentUser
                              ? 'bg-gradient-to-r from-[#EAE1FF] via-[#E1EEFF] to-[#FFF2D4] ring-1 ring-inset ring-purple-400/75'
                              : idx % 2 === 0
                              ? 'hover:bg-purple-100/35'
                              : 'bg-white/25 hover:bg-purple-100/35'
                          }`}
                        >
                          {/* Left: Rank + Avatar + Details */}
                          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                            <span
                              className={`h-7 w-7 sm:h-8 sm:w-8 rounded-lg flex items-center justify-center text-[11px] sm:text-xs font-black tabular-nums shrink-0 shadow-2xs ${
                                entry.rank === 1
                                  ? 'bg-gradient-to-br from-amber-400 to-orange-500 text-white'
                                  : entry.rank === 2
                                  ? 'bg-gradient-to-br from-blue-500 to-sky-500 text-white'
                                  : entry.rank === 3
                                  ? 'bg-gradient-to-br from-rose-500 to-orange-500 text-white'
                                  : 'bg-gradient-to-br from-purple-100 to-indigo-100 text-purple-900 border border-purple-200/80'
                              }`}
                            >
                              #{entry.rank}
                            </span>

                            <RowAvatar name={entry.displayName} uid={entry.uid} avatarUrl={entry.avatarUrl} />

                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <h4 className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                                  {entry.displayName}
                                </h4>
                                {entry.isCurrentUser && (
                                  <span className="text-[10px] font-bold text-indigo-700 shrink-0">
                                    You
                                  </span>
                                )}
                              </div>
                              <p className="text-[10px] sm:text-xs text-slate-600 truncate tabular-nums">
                                <span className={`font-semibold ${lStyle.text}`}>{entry.leagueName}</span>
                                <span aria-hidden="true" className="mx-1">·</span>
                                <span>Lv {entry.level}</span>
                                <span aria-hidden="true" className="mx-1">·</span>
                                <span>{entry.accuracy.toFixed(0)}%</span>
                                <span aria-hidden="true" className="mx-1">·</span>
                                <span>{entry.questionsAttempted}Q</span>
                                {entry.state && (
                                  <>
                                    <span aria-hidden="true" className="mx-1 hidden sm:inline">·</span>
                                    <span className="hidden sm:inline">{entry.state}</span>
                                  </>
                                )}
                              </p>
                            </div>
                          </div>

                          {/* Right: Movement + Metric */}
                          <div className="flex items-center gap-3 sm:gap-6 shrink-0">
                            <div className="hidden sm:flex justify-end min-w-[44px]">
                              <RankMovementChip entry={entry} />
                            </div>
                            <div className="text-right tabular-nums">
                              <p className="text-xs sm:text-sm font-extrabold text-slate-900">
                                {entry.primaryMetricLabel}
                              </p>
                              <div className="flex items-center justify-end gap-1.5 text-[10px] sm:text-[11px] text-slate-600">
                                <span className="sm:hidden">
                                  <RankMovementChip entry={entry} />
                                </span>
                                <span className="inline-flex items-center gap-0.5">
                                  <Flame className="h-2.5 w-2.5 sm:h-3 sm:w-3 text-orange-500" />
                                  {entry.currentStreak}d
                                </span>
                              </div>
                            </div>
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>

                  {/* Pagination Load More */}
                  {boardData.hasMore && (
                    <div className="p-2.5 sm:p-3.5 border-t border-indigo-100/80 text-center">
                      <button
                        type="button"
                        disabled={loadingMore}
                        onClick={() => loadBoard(page + 1, true, false)}
                        className={`px-4 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer disabled:opacity-50 ${activeOptionTheme.optionIdleBg}`}
                      >
                        {loadingMore ? 'Loading more...' : 'Load More Rankings'}
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Pinned Current-User Rank Panel */}
              {boardData.currentUserEntry && !isCurrentUserVisibleInLoaded && (
                <div className="sticky bottom-3 z-20 rounded-xl sm:rounded-2xl border border-indigo-300 bg-[#EBF1FF]/95 backdrop-blur-md shadow-lg p-2.5 sm:p-3.5 flex items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="h-7 w-7 sm:h-8 sm:w-8 rounded-lg bg-indigo-600 text-white text-[11px] sm:text-xs font-extrabold flex items-center justify-center tabular-nums shrink-0">
                      #{boardData.currentUserEntry.rank}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 truncate">
                        You — {boardData.currentUserEntry.displayName}
                      </p>
                      <p className="text-[10px] sm:text-[11px] text-slate-600 tabular-nums truncate">
                        {boardData.currentUserEntry.leagueName} · Lv {boardData.currentUserEntry.level} ·{' '}
                        {boardData.currentUserEntry.accuracy.toFixed(0)}%
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <RankMovementChip entry={boardData.currentUserEntry} />
                    <div className="text-right tabular-nums">
                      <p className="text-xs sm:text-sm font-extrabold text-indigo-700">
                        {boardData.currentUserEntry.primaryMetricLabel}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

          {/* Healthy Learning Encouragement Footer */}
          <div className={`rounded-xl border px-3 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-[10px] sm:text-xs text-slate-700 ${activeOptionTheme.panelBg} ${activeOptionTheme.panelBorder}`}>
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
              Consistency beats cramming — rest days never deduct earned XP or badges.
            </span>
            <span className="text-[10px] sm:text-[11px] text-slate-600 shrink-0">
              Tie-breakers: Accuracy → Verified Qs → Time
            </span>
          </div>
        </div>
      )}

      </div>
    </div>
  );
}
