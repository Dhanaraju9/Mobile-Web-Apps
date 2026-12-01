/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  getAvatarGradient,
  getInitials,
  LeaderboardEntryItem,
  LEAGUE_STYLE_MAP,
} from '../services/leaderboardService';
import { ArrowDownRight, ArrowUpRight, Award, Crown, Flame, Medal, Minus, Sparkles, Trophy } from 'lucide-react';
import { motion } from 'motion/react';

interface LeaderboardPodiumProps {
  entries: LeaderboardEntryItem[];
}

function AvatarCircle({
  name,
  uid,
  avatarUrl,
  sizeClass,
  ringClass,
}: {
  name: string;
  uid: string;
  avatarUrl?: string;
  sizeClass: string;
  ringClass: string;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const showImage = Boolean(avatarUrl && !imgFailed);

  return (
    <div
      className={`${sizeClass} rounded-full overflow-hidden flex items-center justify-center font-bold text-white shadow-md ring-2 ${ringClass} bg-gradient-to-br ${getAvatarGradient(uid || name)} shrink-0`}
    >
      {showImage ? (
        <img
          src={avatarUrl}
          alt={name}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <span className="select-none tracking-tight">{getInitials(name)}</span>
      )}
    </div>
  );
}

function MovementText({ entry }: { entry: LeaderboardEntryItem }) {
  if (entry.rankMovement === 'up' && entry.rankDelta > 0) {
    return (
      <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
        <ArrowUpRight className="h-3.5 w-3.5" />+{entry.rankDelta}
      </span>
    );
  }
  if (entry.rankMovement === 'down' && entry.rankDelta < 0) {
    return (
      <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
        <ArrowDownRight className="h-3.5 w-3.5" />
        {entry.rankDelta}
      </span>
    );
  }
  if (entry.rankMovement === 'new') {
    return (
      <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
        <Sparkles className="h-3 w-3" />
        New
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-0.5 text-[11px] font-medium text-slate-400 dark:text-slate-500">
      <Minus className="h-3 w-3" />
      Steady
    </span>
  );
}

export const LeaderboardPodium: React.FC<LeaderboardPodiumProps> = ({ entries }) => {
  if (!entries || entries.length === 0) return null;

  const first = entries[0];
  const second = entries[1];
  const third = entries[2];

  // Classic podium order on all viewports: 2nd (left), 1st (elevated center), 3rd (right)
  const slots: Array<{
    entry: LeaderboardEntryItem | undefined;
    place: 1 | 2 | 3;
    orderClass: string;
    heightClass: string;
    cardStyle: string;
    ringClass: string;
    avatarSize: string;
    pedestalBg: string;
    pedestalHeight: string;
  }> = [
    {
      entry: second,
      place: 2 as const,
      orderClass: 'order-1',
      heightClass: 'mt-3 sm:mt-6',
      cardStyle:
        'bg-gradient-to-b from-[#EAF3FF] via-[#E1EFFF] to-[#D6EBFF] border-sky-300/85',
      ringClass: 'ring-sky-300',
      avatarSize: 'h-9 w-9 sm:h-14 sm:w-14 text-xs sm:text-base',
      pedestalBg: 'from-sky-200 to-indigo-200 text-sky-950',
      pedestalHeight: 'h-5 sm:h-9',
    },
    {
      entry: first,
      place: 1 as const,
      orderClass: 'order-2',
      heightClass: '',
      cardStyle:
        'bg-gradient-to-b from-[#FFF7D6] via-[#FEF1BE] to-[#FFE7C4] border-amber-300 shadow-md shadow-amber-500/15',
      ringClass: 'ring-amber-400',
      avatarSize: 'h-11 w-11 sm:h-16 sm:w-16 text-xs sm:text-xl',
      pedestalBg: 'from-amber-400 via-yellow-400 to-orange-400 text-amber-950',
      pedestalHeight: 'h-6 sm:h-11',
    },
    {
      entry: third,
      place: 3 as const,
      orderClass: 'order-3',
      heightClass: 'mt-4 sm:mt-8',
      cardStyle:
        'bg-gradient-to-b from-[#FFF0E5] via-[#FFE7D4] to-[#FDEBD0] border-orange-300/80',
      ringClass: 'ring-orange-300',
      avatarSize: 'h-9 w-9 sm:h-14 sm:w-14 text-xs sm:text-base',
      pedestalBg: 'from-orange-200 to-amber-200 text-orange-950',
      pedestalHeight: 'h-5 sm:h-8',
    },
  ].filter((s) => Boolean(s.entry));

  return (
    <div className="grid grid-cols-3 gap-1.5 sm:gap-3 lg:gap-4 items-end">
      {slots.map((slot, idx) => {
        const entry = slot.entry!;
        const leagueStyle = LEAGUE_STYLE_MAP[entry.leagueId] || LEAGUE_STYLE_MAP.novice;
        return (
          <motion.div
            key={entry.uid}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.24, delay: idx * 0.05 }}
            className={`${slot.orderClass} ${slot.heightClass} rounded-xl sm:rounded-2xl border overflow-hidden flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5 ${slot.cardStyle}`}
          >
            <div className="p-2 sm:p-4 flex flex-col items-center text-center">
              {/* Place Indicator */}
              <div className="w-full flex items-center justify-between mb-1 sm:mb-2">
                <span className="inline-flex items-center gap-0.5 sm:gap-1 text-[10px] sm:text-xs font-bold tabular-nums text-slate-600">
                  {slot.place === 1 ? (
                    <Crown className="h-3 w-3 sm:h-4 sm:w-4 text-amber-500 fill-amber-400" />
                  ) : slot.place === 2 ? (
                    <Medal className="h-3 w-3 sm:h-4 sm:w-4 text-sky-500" />
                  ) : (
                    <Trophy className="h-3 w-3 sm:h-4 sm:w-4 text-orange-500" />
                  )}
                  <span className="sm:hidden">#{entry.rank}</span>
                  <span className="hidden sm:inline">Rank #{entry.rank}</span>
                </span>
                <span className="hidden sm:inline-flex">
                  <MovementText entry={entry} />
                </span>
              </div>

              {/* Avatar */}
              <div className="relative my-0.5 sm:my-1.5">
                <AvatarCircle
                  name={entry.displayName}
                  uid={entry.uid}
                  avatarUrl={entry.avatarUrl}
                  sizeClass={slot.avatarSize}
                  ringClass={slot.ringClass}
                />
                {slot.place === 1 && (
                  <span
                    className="absolute -top-1.5 -right-1.5 h-4 w-4 sm:h-5 sm:w-5 rounded-full bg-gradient-to-br from-amber-400 to-orange-500 text-white flex items-center justify-center shadow-sm"
                    aria-label="First Place Champion"
                  >
                    <Crown className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                  </span>
                )}
              </div>

              {/* Display Name */}
              <div className="mt-1 sm:mt-2 w-full min-w-0">
                <h4 className="text-[11px] sm:text-sm font-bold text-slate-900 truncate leading-tight">
                  {entry.displayName}
                  {entry.isCurrentUser && (
                    <span className="ml-1 text-[9px] sm:text-[11px] font-semibold text-indigo-600">(You)</span>
                  )}
                </h4>
                <p className="text-[9px] sm:text-xs text-slate-500 mt-0.5 truncate">
                  <span className={`font-semibold ${leagueStyle.text}`}>{entry.leagueName}</span>
                  <span aria-hidden="true" className="mx-1 hidden sm:inline">·</span>
                  <span className="tabular-nums hidden sm:inline">Lv {entry.level}</span>
                </p>
              </div>

              {/* Primary Metric */}
              <div className="mt-1.5 sm:mt-2.5 pt-1.5 sm:pt-2.5 border-t border-slate-200/70 w-full space-y-0.5">
                <p className="text-xs sm:text-lg font-extrabold text-slate-900 tabular-nums truncate">
                  {entry.primaryMetricLabel}
                </p>
                <div className="flex items-center justify-center gap-1.5 text-[9px] sm:text-[11px] text-slate-500 tabular-nums">
                  <span>{entry.accuracy.toFixed(0)}%</span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-0.5">
                    <Flame className="h-2.5 w-2.5 sm:h-3 sm:w-3 text-orange-500" />
                    {entry.currentStreak}d
                  </span>
                </div>
                {entry.topBadgeTitle && (
                  <p className="hidden sm:flex text-[11px] font-medium text-indigo-600 items-center justify-center gap-1 pt-0.5 truncate">
                    <Award className="h-3 w-3 shrink-0" />
                    <span className="truncate">{entry.topBadgeTitle}</span>
                  </p>
                )}
              </div>
            </div>

            {/* Pedestal Base */}
            <div
              className={`${slot.pedestalHeight} w-full bg-gradient-to-r ${slot.pedestalBg} flex items-center justify-center text-[9px] sm:text-xs font-extrabold tracking-wider tabular-nums`}
            >
              <span className="sm:hidden">{slot.place === 1 ? '1ST' : slot.place === 2 ? '2ND' : '3RD'}</span>
              <span className="hidden sm:inline">{slot.place === 1 ? '1ST PLACE' : slot.place === 2 ? '2ND PLACE' : '3RD PLACE'}</span>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
};
