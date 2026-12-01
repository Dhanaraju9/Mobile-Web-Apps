/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import {
  HeatmapDayCell,
  PersonalRecordItem,
  formatStudyDuration,
} from '../services/performanceAnalyticsService';
import {
  Calendar,
  Flame,
  Trophy,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Award,
  CheckCircle2,
} from 'lucide-react';

interface PerformanceActivityCalendarProps {
  heatmapByDate: Record<string, HeatmapDayCell>;
  activePracticeDaysCount: number;
  currentStreak: number;
  longestStreak: number;
  records: PersonalRecordItem[];
}

const INTENSITY_CLASSES: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: 'bg-[#FDEFC7]/65 border-amber-200/80 text-amber-900/55',
  1: 'bg-emerald-100 border-emerald-300 text-emerald-950',
  2: 'bg-emerald-300 border-emerald-400 text-emerald-950',
  3: 'bg-emerald-500 border-emerald-600 text-white',
  4: 'bg-gradient-to-br from-indigo-600 to-violet-600 border-indigo-700 text-white',
};

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const WEEKDAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const PerformanceActivityCalendar: React.FC<PerformanceActivityCalendarProps> = ({
  heatmapByDate,
  activePracticeDaysCount,
  currentStreak,
  longestStreak,
  records,
}) => {
  const [monthOffset, setMonthOffset] = useState<number>(0); // 0 = current month, -1 = last month, etc.
  const [selectedDayKey, setSelectedDayKey] = useState<string>('');

  const viewedMonthDate = useMemo(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth() + monthOffset, 1);
  }, [monthOffset]);

  const calendarDays = useMemo(() => {
    const year = viewedMonthDate.getFullYear();
    const month = viewedMonthDate.getMonth();
    const firstDayOfWeek = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const cells: Array<{
      empty?: boolean;
      dateKey?: string;
      dayNum?: number;
      data?: HeatmapDayCell;
    }> = [];

    for (let i = 0; i < firstDayOfWeek; i++) {
      cells.push({ empty: true });
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const dateKey = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      cells.push({
        dateKey,
        dayNum: day,
        data: heatmapByDate[dateKey] || {
          date: dateKey,
          questions: 0,
          studySeconds: 0,
          sessions: 0,
          revisions: 0,
          intensity: 0,
        },
      });
    }

    return cells;
  }, [viewedMonthDate, heatmapByDate]);

  // Month summary totals
  const monthTotals = useMemo(() => {
    let q = 0;
    let sec = 0;
    let activeDays = 0;
    calendarDays.forEach((c) => {
      if (c.data && (c.data.questions > 0 || c.data.revisions > 0)) {
        activeDays++;
        q += c.data.questions;
        sec += c.data.studySeconds;
      }
    });
    return { questions: q, studySeconds: sec, activeDays };
  }, [calendarDays]);

  const selectedDayData = selectedDayKey
    ? heatmapByDate[selectedDayKey] || {
        date: selectedDayKey,
        questions: 0,
        studySeconds: 0,
        sessions: 0,
        revisions: 0,
        intensity: 0 as const,
      }
    : null;

  return (
    <div className="space-y-3 sm:space-y-4">
      {/* 1. Study Activity Heatmap Calendar */}
      <section className="bg-gradient-to-br from-[#FFF4D6] via-[#FFF9E8] to-[#FFECC4] border border-amber-300/85 rounded-xl sm:rounded-2xl p-2.5 sm:p-5 shadow-sm space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shrink-0">
              <Calendar className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-extrabold text-slate-900">Study Activity Calendar</h2>
              <p className="hidden sm:block text-xs text-slate-600">
                Daily questions solved, active study time, and consistency streaks
              </p>
            </div>
          </div>

          {/* Month Switcher */}
          <div className="inline-flex items-center gap-1 bg-[#FEF1CE] border border-amber-300/80 rounded-lg p-0.5 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setMonthOffset((m) => Math.max(-11, m - 1))}
              className="p-1 rounded-md hover:bg-amber-200/70 text-amber-950 cursor-pointer transition-colors"
              aria-label="Previous month"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-2 text-[11px] sm:text-xs font-extrabold text-amber-950 min-w-[104px] text-center">
              {MONTH_NAMES[viewedMonthDate.getMonth()]} {viewedMonthDate.getFullYear()}
            </span>
            <button
              type="button"
              onClick={() => setMonthOffset((m) => Math.min(0, m + 1))}
              disabled={monthOffset >= 0}
              className="p-1 rounded-md hover:bg-amber-200/70 disabled:opacity-40 text-amber-950 cursor-pointer transition-colors"
              aria-label="Next month"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Summary KPI row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 sm:gap-2.5">
          <div className="p-2 sm:p-3 rounded-xl bg-gradient-to-br from-[#FFE9B8] to-[#FFF5DB] border border-amber-300/85 flex items-center justify-between">
            <div>
              <div className="text-[10px] sm:text-[11px] font-semibold text-amber-900">Current Streak</div>
              <div className="text-sm sm:text-lg font-extrabold font-mono text-amber-950 tabular-nums">
                {currentStreak}d
              </div>
            </div>
            <Flame className="w-4 h-4 text-amber-600" />
          </div>
          <div className="p-2 sm:p-3 rounded-xl bg-gradient-to-br from-[#E4EAFF] to-[#F1F4FF] border border-indigo-300/80 flex items-center justify-between">
            <div>
              <div className="text-[10px] sm:text-[11px] font-semibold text-indigo-800">Longest Streak</div>
              <div className="text-sm sm:text-lg font-extrabold font-mono text-indigo-950 tabular-nums">
                {longestStreak}d
              </div>
            </div>
            <Trophy className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="p-2 sm:p-3 rounded-xl bg-gradient-to-br from-[#DCFCEB] to-[#EEFEF7] border border-emerald-300/80">
            <div className="text-[10px] sm:text-[11px] font-semibold text-emerald-800">Active Days</div>
            <div className="text-sm sm:text-lg font-extrabold font-mono text-emerald-950 tabular-nums">
              {monthTotals.activeDays}{' '}
              <span className="text-[10px] sm:text-xs font-medium text-emerald-700">/ {activePracticeDaysCount}</span>
            </div>
          </div>
          <div className="p-2 sm:p-3 rounded-xl bg-gradient-to-br from-[#DCF2FF] to-[#EEF9FF] border border-sky-300/80">
            <div className="text-[10px] sm:text-[11px] font-semibold text-sky-800">Month Solved</div>
            <div className="text-xs sm:text-base font-extrabold font-mono text-sky-950 tabular-nums mt-0.5">
              {monthTotals.questions}Q · {formatStudyDuration(monthTotals.studySeconds)}
            </div>
          </div>
        </div>

        {/* Calendar Grid */}
        <div className="space-y-1.5">
          <div className="grid grid-cols-7 gap-1 text-center text-[10px] sm:text-[11px] font-bold text-slate-500">
            {WEEKDAY_LABELS.map((w) => (
              <div key={w}>{w}</div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {calendarDays.map((cell, idx) => {
              if (cell.empty) {
                return <div key={`empty_${idx}`} className="h-9 sm:h-11 rounded-lg bg-transparent" />;
              }
              const data = cell.data!;
              const isSelected = selectedDayKey === cell.dateKey;
              return (
                <button
                  key={cell.dateKey}
                  type="button"
                  onClick={() => setSelectedDayKey(cell.dateKey!)}
                  className={`h-9 sm:h-11 rounded-lg border p-1 flex flex-col items-center justify-center transition-all cursor-pointer ${
                    INTENSITY_CLASSES[data.intensity]
                  } ${isSelected ? 'ring-2 ring-slate-900 ring-offset-1' : 'hover:brightness-95'}`}
                  title={`${data.date}: ${data.questions} Qs, ${formatStudyDuration(data.studySeconds)}`}
                >
                  <span className="text-[11px] sm:text-xs font-extrabold font-mono tabular-nums leading-none">
                    {cell.dayNum}
                  </span>
                  {(data.questions > 0 || data.revisions > 0) && (
                    <span className="text-[8px] sm:text-[9px] font-mono font-bold mt-0.5 tabular-nums opacity-90">
                      {data.questions > 0 ? `${data.questions}Q` : `${data.revisions}R`}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Day Details + Intensity Legend */}
        <div className="pt-3 border-t border-amber-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="text-slate-600">
            {selectedDayData ? (
              <span className="font-medium">
                <strong className="text-slate-900 font-mono">{selectedDayData.date}</strong>:{' '}
                {selectedDayData.questions} questions · {formatStudyDuration(selectedDayData.studySeconds)} ·{' '}
                {selectedDayData.sessions} session{selectedDayData.sessions === 1 ? '' : 's'}
                {selectedDayData.revisions > 0 ? ` · ${selectedDayData.revisions} revisions` : ''}
              </span>
            ) : (
              <span>Tap any calendar day to inspect daily questions, sessions, and study time.</span>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <span className="text-[11px] font-semibold text-slate-500">Less</span>
            {([0, 1, 2, 3, 4] as const).map((lvl) => (
              <span
                key={lvl}
                className={`w-3.5 h-3.5 rounded-sm border ${INTENSITY_CLASSES[lvl]}`}
                title={
                  lvl === 0
                    ? '0 activity'
                    : lvl === 1
                    ? '1–5 Qs'
                    : lvl === 2
                    ? '6–15 Qs'
                    : lvl === 3
                    ? '16–30 Qs'
                    : '31+ Qs'
                }
              />
            ))}
            <span className="text-[11px] font-semibold text-slate-500">More</span>
          </div>
        </div>
      </section>

      {/* 2. Personal Best & Milestones */}
      <section className="bg-gradient-to-br from-[#FFF4D6] via-[#FFF9EB] to-[#EDE9FF] border border-amber-300/85 rounded-xl sm:rounded-2xl p-2.5 sm:p-5 shadow-sm space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-500 to-orange-500 text-white flex items-center justify-center shrink-0">
              <Award className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-extrabold text-slate-900">Personal Best & Milestones</h2>
              <p className="hidden sm:block text-xs text-slate-600">
                Your verified personal records computed directly from real practice and mock attempts
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-1.5 sm:gap-2.5">
          {records.map((rec) => (
            <div
              key={rec.id}
              className={`p-2.5 sm:p-3.5 rounded-xl border transition-all space-y-1 ${
                rec.isNewRecord
                  ? 'bg-gradient-to-br from-[#FFEAB8] via-[#FFF6DC] to-[#E6ECFF] border-amber-300 shadow-sm'
                  : rec.achieved
                  ? 'bg-[#FEF3D5]/80 border-amber-200/90 hover:border-amber-400'
                  : 'bg-[#FFF5DC]/60 border-dashed border-amber-200/80 opacity-80'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-[11px] sm:text-xs font-bold text-slate-700 truncate">{rec.label}</span>
                {rec.isNewRecord ? (
                  <span className="inline-flex items-center gap-0.5 text-[10px] font-extrabold text-amber-700 shrink-0">
                    <Sparkles className="w-3 h-3 text-amber-500" />
                    New
                  </span>
                ) : rec.achieved ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                ) : null}
              </div>
              <div className="text-base sm:text-xl font-extrabold font-mono text-slate-900 tabular-nums">
                {rec.value}
              </div>
              <p className="text-[10px] sm:text-[11px] text-slate-500 leading-snug line-clamp-2">{rec.subtext}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
