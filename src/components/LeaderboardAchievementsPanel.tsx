/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  AchievementItem,
  LEAGUE_STYLE_MAP,
  LeagueTierInfo,
  UserLeaderboardProfile,
} from '../services/leaderboardService';
import {
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  Flame,
  Lock,
  Shield,
  Sparkles,
  Target,
  TrendingUp,
  Trophy,
  Zap,
} from 'lucide-react';

interface LeaderboardAchievementsPanelProps {
  profile: UserLeaderboardProfile | null;
  compact?: boolean;
  onOpenLeaderboard?: () => void;
}

function getBadgeVisual(id: string) {
  switch (id) {
    case 'first_100_questions':
      return { icon: BookOpen, gradient: 'from-sky-500 to-indigo-600' };
    case 'accuracy_master':
      return { icon: Target, gradient: 'from-emerald-500 to-teal-600' };
    case 'streak_7_days':
      return { icon: Flame, gradient: 'from-orange-500 to-rose-500' };
    case 'consistency_30_days':
      return { icon: Calendar, gradient: 'from-violet-500 to-purple-600' };
    case 'mock_test_champion':
      return { icon: Trophy, gradient: 'from-amber-400 to-orange-500' };
    case 'subject_specialist':
      return { icon: Shield, gradient: 'from-cyan-500 to-blue-600' };
    case 'comeback_learner':
      return { icon: TrendingUp, gradient: 'from-pink-500 to-rose-600' };
    case 'fast_learner':
    default:
      return { icon: Zap, gradient: 'from-indigo-500 to-fuchsia-600' };
  }
}

export const LeaderboardAchievementsPanel: React.FC<LeaderboardAchievementsPanelProps> = ({
  profile,
  compact = false,
  onOpenLeaderboard,
}) => {
  if (!profile) {
    return (
      <div className="rounded-2xl border border-indigo-200/80 bg-[#F2F5FF] p-6 text-center space-y-2">
        <Award className="h-8 w-8 text-indigo-600 mx-auto" />
        <h4 className="text-sm font-bold text-slate-900">
          Sign in to unlock verified XP, Leagues & Badges
        </h4>
        <p className="text-xs text-slate-600 max-w-md mx-auto">
          Complete practice sets and mock tests to earn verified XP, climb through 8 competitive leagues, and unlock achievement badges.
        </p>
      </div>
    );
  }

  const unlockedCount = profile.achievements.filter((a) => a.unlocked).length;
  const leagueStyle = LEAGUE_STYLE_MAP[profile.leagueInfo.current.id] || LEAGUE_STYLE_MAP.novice;

  return (
    <div className="space-y-3 sm:space-y-4">
      {/* Level & League Progression Card */}
      <div className="rounded-xl sm:rounded-2xl border border-amber-300/80 bg-gradient-to-br from-[#FFF4D6] via-[#EFEAFF] to-[#E0EEFF] p-3 sm:p-5 space-y-3 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5">
            <div
              className={`h-10 w-10 sm:h-11 sm:w-11 rounded-xl bg-gradient-to-br ${leagueStyle.gradient} text-white flex flex-col items-center justify-center shadow-sm shrink-0`}
            >
              <span className="text-[9px] font-semibold opacity-90 leading-none">LV</span>
              <span className="text-sm sm:text-base font-extrabold leading-tight tabular-nums">{profile.levelInfo.level}</span>
            </div>
            <div>
              <div className="flex items-center gap-1.5 flex-wrap">
                <h3 className="text-sm sm:text-base font-bold text-slate-900">
                  {profile.leagueInfo.current.name} League
                </h3>
                <span className="text-[11px] sm:text-xs font-semibold text-slate-500 tabular-nums">
                  · {profile.totalXp.toLocaleString()} XP
                </span>
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                {profile.leagueInfo.next
                  ? `${profile.leagueInfo.xpToNextLeague.toLocaleString()} XP to ${profile.leagueInfo.next.name}`
                  : 'Highest League achieved!'}
              </p>
            </div>
          </div>

          {compact && onOpenLeaderboard && (
            <button
              type="button"
              onClick={onOpenLeaderboard}
              className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Open Leaderboard
            </button>
          )}
        </div>

        {/* Dual Progress Bars: Level + League */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 sm:gap-4">
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold text-slate-700">
                Level {profile.levelInfo.level}
              </span>
              <span className="font-semibold text-indigo-600 tabular-nums">
                {profile.levelInfo.xpIntoLevel} / {profile.levelInfo.nextLevelXp - profile.levelInfo.currentLevelFloorXp} XP
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-indigo-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-violet-500 to-fuchsia-500 transition-all duration-500"
                style={{ width: `${profile.levelInfo.progressPct}%` }}
              />
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold text-slate-700">
                {profile.leagueInfo.next ? `Next: ${profile.leagueInfo.next.name}` : 'Max Tier'}
              </span>
              <span className="font-semibold text-amber-600 tabular-nums">
                {profile.leagueInfo.leagueProgressPct}%
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-indigo-100 overflow-hidden">
              <div
                className={`h-full rounded-full bg-gradient-to-r ${leagueStyle.gradient} transition-all duration-500`}
                style={{ width: `${profile.leagueInfo.leagueProgressPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* 8-Tier League Ladder (full view) */}
        {!compact && profile.leagues && profile.leagues.length > 0 && (
          <div className="pt-2 border-t border-indigo-200/60">
            <p className="text-[11px] font-semibold text-slate-500 mb-2">
              League Progression
            </p>
            <div className="grid grid-cols-4 lg:grid-cols-8 gap-1.5 sm:gap-2">
              {profile.leagues.map((tier: LeagueTierInfo) => {
                const isCurrent = tier.id === profile.leagueInfo.current.id;
                const isPassed = profile.totalXp >= tier.minXp;
                const tStyle = LEAGUE_STYLE_MAP[tier.id] || LEAGUE_STYLE_MAP.novice;
                return (
                  <div
                    key={tier.id}
                    className={`rounded-lg sm:rounded-xl p-1.5 sm:p-2 border text-center transition-all ${
                      isCurrent
                        ? `${tStyle.bg} ${tStyle.border} ring-2 ${tStyle.ring}`
                        : isPassed
                        ? 'bg-[#EAEFFF] border-indigo-200/80'
                        : 'bg-[#F4F2FF] border-indigo-100/90 opacity-75'
                    }`}
                  >
                    <div
                      className={`h-5 w-5 rounded-md mx-auto mb-1 bg-gradient-to-br ${tStyle.gradient} text-white flex items-center justify-center text-[9px] font-bold`}
                    >
                      {tier.order}
                    </div>
                    <p className="text-[10px] sm:text-xs font-bold text-slate-900 truncate">{tier.name}</p>
                    <p className="text-[9px] sm:text-[10px] text-slate-500 tabular-nums">
                      {tier.minXp.toLocaleString()}+
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Verified Achievement Badges Gallery */}
      <div className="rounded-xl sm:rounded-2xl border border-purple-300/80 bg-gradient-to-br from-[#F3ECFF] via-[#FFF4DF] to-[#E0F4F2] p-3 sm:p-5 space-y-3 shadow-xs">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-amber-500" />
              Achievement Badges
            </h3>
            <p className="text-[11px] text-slate-600 tabular-nums">
              {unlockedCount} of {profile.achievements.length} unlocked
            </p>
          </div>
        </div>

        <div className={`grid grid-cols-1 ${compact ? 'sm:grid-cols-2' : 'sm:grid-cols-2 lg:grid-cols-4'} gap-2 sm:gap-2.5`}>
          {profile.achievements.map((badge: AchievementItem) => {
            const visual = getBadgeVisual(badge.id);
            const Icon = visual.icon;
            const pct = Math.min(100, Math.round((badge.progressCurrent / Math.max(1, badge.progressTarget)) * 100));

            return (
              <div
                key={badge.id}
                className={`rounded-xl p-2.5 sm:p-3 border transition-all flex flex-col justify-between gap-2 ${
                  badge.unlocked
                    ? 'bg-gradient-to-br from-[#FFF7DF] via-[#F1ECFF] to-[#E4F7F5] border-amber-300/90 shadow-xs'
                    : 'bg-gradient-to-br from-[#F0ECFF]/90 to-[#E8F1FF]/90 border-purple-200/80'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <div
                    className={`h-8 w-8 sm:h-9 sm:w-9 rounded-lg flex items-center justify-center shrink-0 ${
                      badge.unlocked
                        ? `bg-gradient-to-br ${visual.gradient} text-white shadow-sm`
                        : 'bg-indigo-100 text-slate-400'
                    }`}
                  >
                    {badge.unlocked ? <Icon className="h-4 w-4" /> : <Lock className="h-3.5 w-3.5" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1">
                      <h4 className="text-xs font-bold text-slate-900 truncate">{badge.title}</h4>
                      {badge.unlocked && <CheckCircle2 className="h-3 w-3 text-emerald-500 shrink-0" />}
                    </div>
                    <p className="text-[10px] sm:text-[11px] text-slate-500 leading-snug mt-0.5 line-clamp-2">
                      {badge.description}
                    </p>
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[10px] tabular-nums">
                    <span className={badge.unlocked ? 'font-semibold text-emerald-600' : 'text-slate-500'}>
                      {badge.unlocked
                        ? `Unlocked ${badge.unlockedAt ? new Date(badge.unlockedAt).toLocaleDateString() : ''}`
                        : `${badge.progressCurrent} / ${badge.progressTarget}`}
                    </span>
                    <span className="font-semibold text-slate-600">{pct}%</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-indigo-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        badge.unlocked ? `bg-gradient-to-r ${visual.gradient}` : 'bg-slate-400'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
