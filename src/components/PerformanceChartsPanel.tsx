/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  ZAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
  Cell,
} from 'recharts';
import { TrendBucketPoint, SpeedAccuracyPoint } from '../services/performanceAnalyticsService';
import { TrendingUp, Gauge, Clock, BarChart3, Info } from 'lucide-react';

interface PerformanceChartsPanelProps {
  trends: {
    daily: TrendBucketPoint[];
    weekly: TrendBucketPoint[];
    monthly: TrendBucketPoint[];
  };
  speedAccuracy: {
    isEligible: boolean;
    points: SpeedAccuracyPoint[];
    quadrantCounts: Record<'fast_accurate' | 'slow_accurate' | 'fast_inaccurate' | 'slow_inaccurate', number>;
    guidance: string;
  };
}

const QUADRANT_META: Record<
  SpeedAccuracyPoint['quadrant'],
  { label: string; color: string; bg: string; text: string; border: string }
> = {
  fast_accurate: {
    label: 'Fast & Accurate',
    color: '#10b981',
    bg: 'bg-gradient-to-br from-[#DCFCEB] to-[#EAFDF4]',
    text: 'text-emerald-900',
    border: 'border-emerald-300/80',
  },
  slow_accurate: {
    label: 'Slow & Accurate',
    color: '#0284c7',
    bg: 'bg-gradient-to-br from-[#DBF2FF] to-[#EAF7FF]',
    text: 'text-sky-900',
    border: 'border-sky-300/80',
  },
  fast_inaccurate: {
    label: 'Fast & Inaccurate',
    color: '#f59e0b',
    bg: 'bg-gradient-to-br from-[#FEF0C7] to-[#FFF7DF]',
    text: 'text-amber-900',
    border: 'border-amber-300/85',
  },
  slow_inaccurate: {
    label: 'Slow & Inaccurate',
    color: '#e11d48',
    bg: 'bg-gradient-to-br from-[#FFE4EC] to-[#FFF0F4]',
    text: 'text-rose-900',
    border: 'border-rose-300/80',
  },
};

export const PerformanceChartsPanel: React.FC<PerformanceChartsPanelProps> = ({
  trends,
  speedAccuracy,
}) => {
  const [granularity, setGranularity] = useState<'daily' | 'weekly' | 'monthly'>('daily');
  const [chartView, setChartView] = useState<'accuracy' | 'volume' | 'time'>('accuracy');

  const activeData = trends[granularity] || [];

  return (
    <div className="space-y-3 sm:space-y-4">
      {/* 1. Performance Trends Interactive Module */}
      <section className="bg-gradient-to-br from-[#DFF4FF] via-[#EEF9FF] to-[#E3ECFF] border border-cyan-300/90 rounded-xl sm:rounded-2xl p-3 sm:p-5 shadow-sm space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#0284C7] via-[#0EA5E9] to-[#4F46E5] text-white flex items-center justify-center shrink-0 shadow-xs">
              <TrendingUp className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-extrabold text-slate-900">Performance Trends</h2>
              <p className="hidden sm:block text-xs text-slate-600">
                Track real accuracy, solved volume, correct vs incorrect, and study time over time
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {/* Granularity Switch */}
            <div className="inline-flex items-center p-0.5 rounded-lg bg-[#D8F0FE] border border-cyan-300/80">
              {(['daily', 'weekly', 'monthly'] as const).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGranularity(g)}
                  className={`px-2 sm:px-2.5 py-1 rounded-md text-[11px] sm:text-xs font-bold capitalize transition-colors cursor-pointer whitespace-nowrap ${
                    granularity === g
                      ? 'bg-gradient-to-r from-cyan-600 to-sky-600 text-white shadow-2xs'
                      : 'text-sky-950 hover:text-cyan-950 hover:bg-cyan-200/45'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>

            {/* Metric Switch */}
            <div className="inline-flex items-center p-0.5 rounded-lg bg-[#E4EBFF] border border-indigo-300/80 overflow-x-auto no-scrollbar">
              <button
                type="button"
                onClick={() => setChartView('accuracy')}
                className={`px-2 py-1 rounded-md text-[11px] sm:text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  chartView === 'accuracy'
                    ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-2xs'
                    : 'text-indigo-950 hover:bg-indigo-200/50'
                }`}
              >
                Accuracy
              </button>
              <button
                type="button"
                onClick={() => setChartView('volume')}
                className={`px-2 py-1 rounded-md text-[11px] sm:text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  chartView === 'volume'
                    ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-2xs'
                    : 'text-indigo-950 hover:bg-indigo-200/50'
                }`}
              >
                Volume
              </button>
              <button
                type="button"
                onClick={() => setChartView('time')}
                className={`px-2 py-1 rounded-md text-[11px] sm:text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  chartView === 'time'
                    ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-2xs'
                    : 'text-indigo-950 hover:bg-indigo-200/50'
                }`}
              >
                Time
              </button>
            </div>
          </div>
        </div>

        {activeData.length === 0 ? (
          <div className="py-8 text-center rounded-xl bg-gradient-to-br from-[#DCF2FF] to-[#E8F4FF] border border-dashed border-cyan-300/85 space-y-1">
            <BarChart3 className="w-7 h-7 text-cyan-600 mx-auto" />
            <p className="text-xs sm:text-sm font-bold text-slate-800">Not enough dated sessions yet</p>
            <p className="text-[11px] text-slate-600">
              Complete practice sessions or mock tests to populate {granularity} trend charts.
            </p>
          </div>
        ) : (
          <div className="w-full h-52 sm:h-72">
            <ResponsiveContainer width="100%" height="100%">
              {chartView === 'accuracy' ? (
                <AreaChart data={activeData} margin={{ top: 10, right: 16, left: -12, bottom: 4 }}>
                  <defs>
                    <linearGradient id="perfAccGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.32} />
                      <stop offset="95%" stopColor="#4f46e5" stopOpacity={0.02} />
                    </linearGradient>
                    <linearGradient id="perfScoreGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    axisLine={{ stroke: '#cbd5e1' }}
                    tickLine={false}
                  />
                  <YAxis
                    domain={[0, 100]}
                    unit="%"
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '14px',
                      border: '1px solid #e2e8f0',
                      boxShadow: '0 10px 25px -5px rgba(15,23,42,0.12)',
                      fontSize: '12px',
                    }}
                    formatter={(value: any, name: any) => [`${value}%`, name]}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                  <Area
                    type="monotone"
                    dataKey="accuracy"
                    name="Accuracy %"
                    stroke="#4f46e5"
                    strokeWidth={2.5}
                    fill="url(#perfAccGrad)"
                    activeDot={{ r: 5 }}
                  />
                  <Area
                    type="monotone"
                    dataKey="scoreTrend"
                    name="Performance Score"
                    stroke="#10b981"
                    strokeWidth={2.2}
                    fill="url(#perfScoreGrad)"
                    activeDot={{ r: 5 }}
                  />
                </AreaChart>
              ) : chartView === 'volume' ? (
                <BarChart data={activeData} margin={{ top: 10, right: 16, left: -12, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    axisLine={{ stroke: '#cbd5e1' }}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '14px',
                      border: '1px solid #e2e8f0',
                      boxShadow: '0 10px 25px -5px rgba(15,23,42,0.12)',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                  <Bar dataKey="correct" name="Correct" stackId="a" fill="#10b981" radius={[0, 0, 4, 4]} />
                  <Bar dataKey="incorrect" name="Incorrect" stackId="a" fill="#f43f5e" radius={[6, 6, 0, 0]} />
                </BarChart>
              ) : (
                <BarChart data={activeData} margin={{ top: 10, right: 16, left: -12, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    axisLine={{ stroke: '#cbd5e1' }}
                    tickLine={false}
                  />
                  <YAxis
                    unit="m"
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '14px',
                      border: '1px solid #e2e8f0',
                      boxShadow: '0 10px 25px -5px rgba(15,23,42,0.12)',
                      fontSize: '12px',
                    }}
                    formatter={(value: any, name: any) =>
                      name === 'Study Time' ? [`${value} min`, name] : [`${value} Qs`, name]
                    }
                  />
                  <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                  <Bar dataKey="studyMinutes" name="Study Time" fill="#f59e0b" radius={[8, 8, 0, 0]} />
                  <Bar dataKey="questionsSolved" name="Questions Solved" fill="#6366f1" radius={[8, 8, 0, 0]} />
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>
        )}
      </section>

      {/* 2. Accuracy vs Speed Quadrant Analysis */}
      <section className="bg-gradient-to-br from-[#DCF7F2] via-[#ECFBFF] to-[#E2EEFF] border border-teal-300/90 rounded-xl sm:rounded-2xl p-3 sm:p-5 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#0D9488] to-[#0284C7] text-white flex items-center justify-center shrink-0 shadow-xs">
              <Gauge className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-extrabold text-slate-900">Accuracy & Speed Analysis</h2>
              <p className="hidden sm:block text-xs text-slate-500">
                Compare response pace against accuracy across topics with at least 3 timed questions
              </p>
            </div>
          </div>
          <div className="text-[10px] sm:text-xs font-mono text-slate-500 tabular-nums">
            Target: &ge;70% accuracy
          </div>
        </div>

        {/* 4 Quadrant Summary Tiles */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-1.5 sm:gap-2.5">
          {(['fast_accurate', 'slow_accurate', 'fast_inaccurate', 'slow_inaccurate'] as const).map((qKey) => {
            const meta = QUADRANT_META[qKey];
            return (
              <div
                key={qKey}
                className={`p-2 sm:p-3 rounded-xl border ${meta.bg} ${meta.border} flex items-center justify-between gap-1.5`}
              >
                <div className="min-w-0">
                  <div className={`text-[11px] sm:text-xs font-bold truncate ${meta.text}`}>{meta.label}</div>
                  <div className="text-[10px] text-slate-600 truncate">
                    {qKey === 'fast_accurate'
                      ? 'Optimal'
                      : qKey === 'slow_accurate'
                      ? 'Accurate'
                      : qKey === 'fast_inaccurate'
                      ? 'Verify'
                      : 'Review'}
                  </div>
                </div>
                <span className={`text-base sm:text-lg font-extrabold font-mono tabular-nums ${meta.text}`}>
                  {speedAccuracy.quadrantCounts[qKey]}
                </span>
              </div>
            );
          })}
        </div>

        {!speedAccuracy.isEligible ? (
          <div className="p-5 text-center rounded-xl bg-gradient-to-br from-[#DCF4F8] to-[#E8F5FF] border border-dashed border-cyan-300/85 space-y-1.5">
            <Clock className="w-7 h-7 text-cyan-600 mx-auto" />
            <h3 className="text-xs sm:text-sm font-bold text-slate-900">Insufficient Timed Data</h3>
            <p className="text-[11px] sm:text-xs text-slate-600 max-w-md mx-auto">
              {speedAccuracy.guidance}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="w-full h-56 sm:h-72">
              <ResponsiveContainer width="100%" height="100%">
                <ScatterChart margin={{ top: 10, right: 16, bottom: 14, left: -10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis
                    type="number"
                    dataKey="avgSeconds"
                    name="Avg Time"
                    unit="s"
                    tick={{ fontSize: 10, fill: '#64748b' }}
                    label={{ value: 'Avg Sec / Q', position: 'insideBottom', offset: -6, fontSize: 10, fill: '#64748b' }}
                  />
                  <YAxis
                    type="number"
                    dataKey="accuracy"
                    name="Accuracy"
                    unit="%"
                    domain={[0, 100]}
                    tick={{ fontSize: 10, fill: '#64748b' }}
                  />
                  <ZAxis type="number" dataKey="attempted" range={[60, 220]} name="Attempted" />
                  <ReferenceLine x={40} stroke="#94a3b8" strokeDasharray="4 4" />
                  <ReferenceLine y={70} stroke="#94a3b8" strokeDasharray="4 4" />
                  <Tooltip
                    cursor={{ strokeDasharray: '3 3' }}
                    content={({ active, payload }) => {
                      if (!active || !payload || !payload.length) return null;
                      const pt = payload[0].payload as SpeedAccuracyPoint;
                      const meta = QUADRANT_META[pt.quadrant];
                      return (
                        <div className="bg-[#EDF6FF] border border-sky-200 rounded-xl p-2.5 shadow-lg text-xs space-y-1">
                          <div className="font-bold text-slate-900">{pt.name}</div>
                          <div className="text-slate-500">{pt.subjectName}</div>
                          <div className="font-mono text-slate-800 tabular-nums pt-0.5">
                            Accuracy: <strong>{pt.accuracy}%</strong> · Pace: <strong>{pt.avgSeconds}s/Q</strong>
                          </div>
                          <div className="text-[11px] text-slate-600 tabular-nums">
                            {pt.attempted} questions · <span className={`font-bold ${meta.text}`}>{meta.label}</span>
                          </div>
                        </div>
                      );
                    }}
                  />
                  <Scatter name="Topics" data={speedAccuracy.points}>
                    {speedAccuracy.points.map((pt) => (
                      <Cell key={pt.id} fill={QUADRANT_META[pt.quadrant].color} />
                    ))}
                  </Scatter>
                </ScatterChart>
              </ResponsiveContainer>
            </div>

            <div className="p-2.5 sm:p-3.5 rounded-xl bg-gradient-to-r from-[#DDF3FF] to-[#E4ECFF] border border-sky-300/80 flex items-start gap-2 text-[11px] sm:text-xs text-slate-800 leading-relaxed">
              <Info className="w-4 h-4 text-sky-700 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold text-slate-950">Pacing Guidance: </span>
                {speedAccuracy.guidance}
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
