/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { AppConfig, BookmarkItem, MockTest, MockTestAttempt, Question } from '../types';
import {
  computePerformanceReport,
  formatStudyDuration,
  PerformanceFilterState,
  PRACTICE_HISTORY_UPDATED_EVENT,
  StudyRecommendation,
  SubjectMasteryNode,
  WeakAreaItem,
} from '../services/performanceAnalyticsService';
import { BOOKMARKS_CHANGED_EVENT } from '../services/bookmarkService';
import { PerformanceChartsPanel } from './PerformanceChartsPanel';
import { PerformanceActivityCalendar } from './PerformanceActivityCalendar';
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Award,
  BarChart3,
  BookmarkCheck,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Compass,
  Flame,
  Gauge,
  Info,
  Layers,
  Play,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Target,
  TrendingUp,
  Trophy,
  XCircle,
} from 'lucide-react';
import { motion } from 'motion/react';

interface PerformanceBoardProps {
  activeApp: AppConfig;
  apps?: AppConfig[];
  questions: Question[];
  mockTests?: MockTest[];
  mockTestAttempts?: MockTestAttempt[];
  bookmarks?: BookmarkItem[];
  userId?: string;
  isLoading?: boolean;
  onStartTopicPractice?: (subjectId: string, unitId: string, topicId: string, subtopic?: string) => void;
  onStartFocusedQuiz?: (questions: Question[], title: string) => void;
  onOpenBookmarks?: () => void;
  onOpenMockTests?: () => void;
  onOpenSyllabus?: (subjectId?: string) => void;
}

type DashboardTab = 'overview' | 'trends' | 'mastery' | 'weak_areas' | 'calendar';

interface PerformanceOptionTheme {
  canvasBg: string;
  canvasBorder: string;
  orbPrimary: string;
  orbSecondary: string;
  activeTabBg: string;
  optionIdleBg: string;
  inactiveHover: string;
  iconAccent: string;
  headerBg: string;
  title: string;
  subtitle: string;
}

const PERFORMANCE_TAB_THEMES: Record<DashboardTab, PerformanceOptionTheme> = {
  overview: {
    canvasBg: 'bg-gradient-to-br from-[#CFE6FF] via-[#E5F2FF] via-[#EBF5FF] to-[#E5DBFF]',
    canvasBorder: 'border-[#9CC3F9]',
    orbPrimary: 'bg-sky-400/30',
    orbSecondary: 'bg-violet-400/30',
    activeTabBg: 'bg-gradient-to-r from-[#1D4ED8] via-[#4F46E5] to-[#7C3AED] text-white border-indigo-700 shadow-sm shadow-indigo-500/25',
    optionIdleBg: 'bg-gradient-to-r from-[#E2ECFF] to-[#EDE9FF] text-indigo-950 border-[#B6C8FA]',
    inactiveHover: 'hover:from-[#D2E2FF] hover:to-[#E2DAFF] hover:border-indigo-400',
    iconAccent: 'from-[#1D4ED8] via-[#4F46E5] to-[#7C3AED]',
    headerBg: 'bg-gradient-to-r from-[#E9F2FF]/95 via-[#F2F6FF]/95 to-[#EDE9FF]/95 border-[#A8C6FA]',
    title: 'Performance Analytics · Executive Overview',
    subtitle: 'Real-time accuracy, exam readiness, and period-over-period growth.',
  },
  trends: {
    canvasBg: 'bg-gradient-to-br from-[#C8F1FE] via-[#E2F7FF] to-[#D4E9FF]',
    canvasBorder: 'border-cyan-400/80',
    orbPrimary: 'bg-cyan-400/35',
    orbSecondary: 'bg-blue-400/30',
    activeTabBg: 'bg-gradient-to-r from-[#0284C7] via-[#0EA5E9] to-[#2563EB] text-white border-cyan-700 shadow-sm shadow-cyan-500/25',
    optionIdleBg: 'bg-gradient-to-r from-[#D7F3FF] to-[#E2EEFF] text-sky-950 border-cyan-300/85',
    inactiveHover: 'hover:from-[#C4EDFF] hover:to-[#D3E5FF] hover:border-cyan-400',
    iconAccent: 'from-[#0284C7] to-[#2563EB]',
    headerBg: 'bg-gradient-to-r from-[#E3F7FF]/95 via-[#EEFAFF]/95 to-[#E5F0FF]/95 border-cyan-300/85',
    title: 'Trends & Speed Intelligence',
    subtitle: 'Daily, weekly, and monthly progression paired with speed-vs-accuracy pacing.',
  },
  mastery: {
    canvasBg: 'bg-gradient-to-br from-[#CAF9E4] via-[#E2FDF0] to-[#CCF2EE]',
    canvasBorder: 'border-emerald-400/80',
    orbPrimary: 'bg-emerald-400/30',
    orbSecondary: 'bg-teal-400/30',
    activeTabBg: 'bg-gradient-to-r from-[#059669] via-[#0D9488] to-[#0891B2] text-white border-emerald-700 shadow-sm shadow-emerald-500/25',
    optionIdleBg: 'bg-gradient-to-r from-[#D6FAE8] to-[#DFF7F2] text-emerald-950 border-emerald-300/85',
    inactiveHover: 'hover:from-[#C1F6DC] hover:to-[#CEEEE7] hover:border-emerald-400',
    iconAccent: 'from-[#059669] to-[#0891B2]',
    headerBg: 'bg-gradient-to-r from-[#E4FDF1]/95 via-[#EEFEF7]/95 to-[#E2FAF5]/95 border-emerald-300/85',
    title: 'Subject Mastery Map',
    subtitle: 'Drill down from subjects into units, topics, and subtopics with direct practice.',
  },
  weak_areas: {
    canvasBg: 'bg-gradient-to-br from-[#FFDCE6] via-[#FFEAE3] to-[#FFE0C4]',
    canvasBorder: 'border-rose-300/90',
    orbPrimary: 'bg-rose-400/30',
    orbSecondary: 'bg-amber-400/30',
    activeTabBg: 'bg-gradient-to-r from-[#E11D48] via-[#F43F5E] to-[#EA580C] text-white border-rose-700 shadow-sm shadow-rose-500/25',
    optionIdleBg: 'bg-gradient-to-r from-[#FFE3EC] to-[#FFECE2] text-rose-950 border-rose-300/85',
    inactiveHover: 'hover:from-[#FFD2DF] hover:to-[#FFE0D1] hover:border-rose-400',
    iconAccent: 'from-[#E11D48] to-[#EA580C]',
    headerBg: 'bg-gradient-to-r from-[#FFEDF2]/95 via-[#FFF3F0]/95 to-[#FFEEE4]/95 border-rose-300/85',
    title: 'Weak Areas & Recovery Plan',
    subtitle: 'Priority revision targets, mistake retention, and focused action drills.',
  },
  calendar: {
    canvasBg: 'bg-gradient-to-br from-[#FFE7B3] via-[#FFF3D1] to-[#FFE0B8]',
    canvasBorder: 'border-amber-400/80',
    orbPrimary: 'bg-amber-400/35',
    orbSecondary: 'bg-orange-400/30',
    activeTabBg: 'bg-gradient-to-r from-[#D97706] via-[#F59E0B] to-[#EA580C] text-white border-amber-600 shadow-sm shadow-amber-500/25',
    optionIdleBg: 'bg-gradient-to-r from-[#FEECC0] to-[#FFE8CF] text-amber-950 border-amber-300/85',
    inactiveHover: 'hover:from-[#FDE0A0] hover:to-[#FFDCBA] hover:border-amber-400',
    iconAccent: 'from-[#D97706] to-[#EA580C]',
    headerBg: 'bg-gradient-to-r from-[#FFF5D8]/95 via-[#FFF8E6]/95 to-[#FFEFD8]/95 border-amber-300/85',
    title: 'Study Calendar & Personal Records',
    subtitle: 'Consistency heatmap, learning streaks, and verified personal milestones.',
  },
};

function formatDelta(val: number, suffix = ''): string {
  if (val > 0) return `+${val}${suffix}`;
  if (val < 0) return `${val}${suffix}`;
  return `0${suffix}`;
}

export default function PerformanceBoard({
  activeApp,
  apps = [],
  questions,
  mockTests = [],
  mockTestAttempts = [],
  bookmarks = [],
  userId,
  isLoading = false,
  onStartTopicPractice,
  onStartFocusedQuiz,
  onOpenBookmarks,
  onOpenMockTests,
  onOpenSyllabus,
}: PerformanceBoardProps) {
  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');
  const [comparisonWindow, setComparisonWindow] = useState<'week' | 'month' | 'rolling30'>('week');
  const [expandedSubjectId, setExpandedSubjectId] = useState<string>('');
  const [expandedUnitId, setExpandedUnitId] = useState<string>('');
  const [showFiltersBar, setShowFiltersBar] = useState<boolean>(false);
  const [refreshTick, setRefreshTick] = useState<number>(0);

  const [filters, setFilters] = useState<PerformanceFilterState>({
    examId: activeApp?.id || 'all',
    subjectId: '',
    unitId: '',
    topicId: '',
    dateRange: 'all',
    sourceType: 'all',
  });

  // Keep exam filter aligned when user switches active exam app
  useEffect(() => {
    setFilters((prev) => ({
      ...prev,
      examId: activeApp?.id || 'all',
      subjectId: '',
      unitId: '',
      topicId: '',
    }));
  }, [activeApp?.id]);

  // Listen to real-time practice completion & bookmark updates
  useEffect(() => {
    const bump = () => setRefreshTick((t) => t + 1);
    window.addEventListener(PRACTICE_HISTORY_UPDATED_EVENT, bump);
    window.addEventListener(BOOKMARKS_CHANGED_EVENT, bump);
    return () => {
      window.removeEventListener(PRACTICE_HISTORY_UPDATED_EVENT, bump);
      window.removeEventListener(BOOKMARKS_CHANGED_EVENT, bump);
    };
  }, []);

  const targetExamApp = useMemo(() => {
    if (filters.examId && filters.examId !== 'all') {
      return apps.find((a) => a.id === filters.examId) || activeApp;
    }
    return activeApp;
  }, [filters.examId, apps, activeApp]);

  const filterUnits = useMemo(() => {
    if (!filters.subjectId) return [];
    const subj = targetExamApp?.syllabus?.find((s) => s.id === filters.subjectId);
    return subj?.units || [];
  }, [targetExamApp, filters.subjectId]);

  const filterTopics = useMemo(() => {
    if (!filters.unitId) return [];
    const unit = filterUnits.find((u) => u.id === filters.unitId);
    return unit?.topics || [];
  }, [filterUnits, filters.unitId]);

  // Compute full verified report safely without side-effects in render
  const { report, computeError } = useMemo(() => {
    try {
      return {
        report: computePerformanceReport({
          activeApp: targetExamApp,
          apps,
          questions,
          mockTests,
          mockTestAttempts,
          bookmarks,
          userId,
          filters,
        }),
        computeError: null as string | null,
      };
    } catch (err: any) {
      return {
        report: null,
        computeError: err?.message || 'Unable to compute performance analytics right now.',
      };
    }
  }, [targetExamApp, apps, questions, mockTests, mockTestAttempts, bookmarks, userId, filters, refreshTick]);

  const hasActiveFilters = Boolean(
    filters.subjectId ||
      filters.unitId ||
      filters.topicId ||
      filters.dateRange !== 'all' ||
      filters.sourceType !== 'all' ||
      (filters.examId !== 'all' && filters.examId !== activeApp?.id)
  );

  const handleResetFilters = () => {
    setFilters({
      examId: activeApp?.id || 'all',
      subjectId: '',
      unitId: '',
      topicId: '',
      dateRange: 'all',
      sourceType: 'all',
    });
  };

  // Helper to launch a focused quiz from question IDs or a topic's questions
  const launchQuestionIdsQuiz = useCallback(
    (qIds: string[], title: string, fallbackTopic?: { subjectId: string; unitId: string; topicId: string }) => {
      if (!onStartFocusedQuiz) {
        if (fallbackTopic && onStartTopicPractice) {
          onStartTopicPractice(fallbackTopic.subjectId, fallbackTopic.unitId, fallbackTopic.topicId);
        }
        return;
      }

      const idSet = new Set(qIds);
      let matched = (questions || []).filter((q) => q?.id && idSet.has(q.id));
      if (matched.length === 0 && fallbackTopic) {
        matched = (questions || []).filter(
          (q) =>
            q &&
            q.subjectId === fallbackTopic.subjectId &&
            (!fallbackTopic.topicId || q.topicId === fallbackTopic.topicId)
        );
      }

      if (matched.length > 0) {
        onStartFocusedQuiz(matched.slice(0, 20), title);
      } else if (fallbackTopic && onStartTopicPractice) {
        onStartTopicPractice(fallbackTopic.subjectId, fallbackTopic.unitId, fallbackTopic.topicId);
      }
    },
    [questions, onStartFocusedQuiz, onStartTopicPractice]
  );

  const handleRecommendationClick = (rec: StudyRecommendation) => {
    switch (rec.actionType) {
      case 'practice_topic':
        if (rec.payload?.subjectId && rec.payload?.topicId && onStartTopicPractice) {
          onStartTopicPractice(
            rec.payload.subjectId,
            rec.payload.unitId || '',
            rec.payload.topicId,
            rec.payload.subtopic
          );
        } else if (onOpenSyllabus) {
          onOpenSyllabus(rec.payload?.subjectId);
        }
        break;
      case 'focused_quiz':
        launchQuestionIdsQuiz(rec.payload?.questionIds || [], rec.payload?.title || 'Focused Revision Quiz');
        break;
      case 'open_bookmarks':
        onOpenBookmarks?.();
        break;
      case 'open_mocks':
        onOpenMockTests?.();
        break;
      case 'open_syllabus':
      default:
        onOpenSyllabus?.(rec.payload?.subjectId);
        break;
    }
  };

  // 15. Skeleton Loading State
  if (isLoading) {
    return (
      <div className="w-full max-w-full px-3 sm:px-6 py-5 space-y-5 animate-pulse">
        <div className="h-28 rounded-3xl bg-slate-200/80" />
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-24 rounded-2xl bg-slate-200/70" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-5 h-72 rounded-3xl bg-slate-200/70" />
          <div className="lg:col-span-7 h-72 rounded-3xl bg-slate-200/70" />
        </div>
      </div>
    );
  }

  // 15. Error State with Retry
  if (computeError || !report) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12">
        <div className="bg-gradient-to-br from-[#FFE8EE] via-[#FFF3F5] to-[#FFEEDB] border border-rose-300/85 rounded-3xl p-8 text-center space-y-4 shadow-sm">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-rose-500 to-orange-500 text-white flex items-center justify-center mx-auto shadow-sm">
            <AlertTriangle className="w-7 h-7" />
          </div>
          <h2 className="text-lg font-extrabold text-slate-900">Couldn't Load Performance Insights</h2>
          <p className="text-sm text-slate-700">
            {computeError || 'An unexpected issue occurred while calculating your analytics.'}
          </p>
          <button
            type="button"
            onClick={() => setRefreshTick((t) => t + 1)}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:brightness-105 text-white text-sm font-bold inline-flex items-center gap-2 cursor-pointer shadow-sm"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Retry Calculation</span>
          </button>
        </div>
      </div>
    );
  }

  // 15. New-User Empty State (Zero real activity across practice & mock tests)
  if (!report.hasAnyRawActivity) {
    return (
      <div className="max-w-3xl mx-auto px-3 sm:px-6 py-8">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-gradient-to-br from-[#EAEFFF] via-[#F2F0FF] to-[#FFF2D9] border border-indigo-200/90 rounded-3xl p-8 sm:p-12 text-center shadow-sm space-y-6"
        >
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-600 via-violet-600 to-amber-500 text-white flex items-center justify-center mx-auto shadow-md">
            <BarChart3 className="w-8 h-8" />
          </div>

          <div className="space-y-2 max-w-lg mx-auto">
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">
              Your Personal Exam Intelligence Awaits
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              Complete your first practice set or timed mock test to unlock real accuracy trends, syllabus mastery drill-downs, weak-area detection, speed-accuracy pacing, and your Exam Readiness indicator.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-left max-w-2xl mx-auto pt-2">
            <div className="p-3.5 rounded-2xl bg-[#ECF1FF] border border-indigo-200/80 space-y-1">
              <div className="text-xs font-bold text-indigo-700 flex items-center gap-1.5">
                <Target className="w-3.5 h-3.5" /> Weak Areas Radar
              </div>
              <p className="text-[11px] text-slate-600">Pinpoints low-accuracy and repeatedly missed topics automatically.</p>
            </div>
            <div className="p-3.5 rounded-2xl bg-[#E8FCF2] border border-emerald-200/80 space-y-1">
              <div className="text-xs font-bold text-emerald-700 flex items-center gap-1.5">
                <Gauge className="w-3.5 h-3.5" /> Readiness & Trends
              </div>
              <p className="text-[11px] text-slate-600">Tracks daily, weekly, and monthly score progression from real attempts.</p>
            </div>
            <div className="p-3.5 rounded-2xl bg-[#FFF4DC] border border-amber-200/85 space-y-1">
              <div className="text-xs font-bold text-amber-800 flex items-center gap-1.5">
                <Flame className="w-3.5 h-3.5" /> Streaks & Records
              </div>
              <p className="text-[11px] text-slate-600">Monitors daily consistency, study time, and personal milestones.</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            {onOpenSyllabus && (
              <button
                type="button"
                onClick={() => onOpenSyllabus()}
                className="px-5 py-2.5 rounded-2xl bg-gradient-to-r from-indigo-600 via-violet-600 to-indigo-600 hover:brightness-105 text-white text-sm font-bold shadow-md flex items-center gap-2 cursor-pointer transition-all"
              >
                <Play className="w-4 h-4 fill-white" />
                <span>Start Practicing Topics</span>
              </button>
            )}
            {onOpenMockTests && (
              <button
                type="button"
                onClick={onOpenMockTests}
                className="px-5 py-2.5 rounded-2xl bg-gradient-to-r from-[#FFF1CC] to-[#FFE6B5] hover:brightness-95 border border-amber-300/90 text-amber-950 text-sm font-bold flex items-center gap-2 cursor-pointer transition-all shadow-xs"
              >
                <Trophy className="w-4 h-4 text-amber-600" />
                <span>Take a Mock Test</span>
              </button>
            )}
          </div>
        </motion.div>
      </div>
    );
  }

  const { overview, readiness, comparisons } = report;
  const activeComparison = comparisons[comparisonWindow];

  // Readiness SVG ring math
  const ringRadius = 46;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference - (readiness.score / 100) * ringCircumference;

  const navTabs: Array<{ id: DashboardTab; label: string; icon: React.ComponentType<{ className?: string }>; badge?: number }> = [
    { id: 'overview', label: 'Overview', icon: Activity },
    { id: 'trends', label: 'Trends & Speed', icon: TrendingUp },
    { id: 'mastery', label: 'Subject Mastery', icon: Layers, badge: report.subjectMastery.filter((s) => s.attempted > 0).length },
    { id: 'weak_areas', label: 'Weak Areas & Plan', icon: Target, badge: report.weakAreas.length },
    { id: 'calendar', label: 'Calendar & Records', icon: Calendar },
  ];

  const overviewKpis = [
    {
      label: 'Questions Solved',
      value: overview.totalAttempted.toLocaleString(),
      sub: `${overview.totalSessions} sessions`,
      accent: 'from-[#D8E5FF] via-[#E8EEFF] to-[#EEE8FF] border-[#9EB8FA]',
      iconBg: 'from-[#2563EB] to-[#4F46E5]',
      valueText: 'text-[#1E3A8A]',
      icon: BookOpen,
    },
    {
      label: 'Overall Accuracy',
      value: `${overview.overallAccuracy}%`,
      sub: `${overview.correctAnswers} correct · ${overview.incorrectAnswers} wrong`,
      accent: 'from-[#CCF9E5] via-[#E2FDF0] to-[#D4F7ED] border-[#7FDDB3]',
      iconBg: 'from-[#059669] to-[#0D9488]',
      valueText: 'text-[#064E3B]',
      icon: CheckCircle2,
    },
    {
      label: 'Active Study Time',
      value: formatStudyDuration(overview.totalStudySeconds),
      sub: overview.avgTimePerQuestion > 0 ? `${overview.avgTimePerQuestion}s avg / Q` : 'Timed sessions',
      accent: 'from-[#CCEFFF] via-[#E3F7FF] to-[#D5ECFF] border-[#82CDF6]',
      iconBg: 'from-[#0284C7] to-[#06B6D4]',
      valueText: 'text-[#0C4A6E]',
      icon: Clock,
    },
    {
      label: 'Learning Streak',
      value: `${overview.currentStreak}d`,
      sub: `Best streak: ${overview.longestStreak}d`,
      accent: 'from-[#FFE8B3] via-[#FFF3D1] to-[#FFE3BD] border-[#F0C165]',
      iconBg: 'from-[#D97706] to-[#F59E0B]',
      valueText: 'text-[#78350F]',
      icon: Flame,
    },
    {
      label: 'Practice · Mocks',
      value: `${overview.totalPracticeSessions} · ${overview.totalCompletedMocks}`,
      sub: 'Validated sessions',
      accent: 'from-[#EBD9FF] via-[#F3E9FF] to-[#FFE2F0] border-[#C7A6F9]',
      iconBg: 'from-[#7C3AED] to-[#DB2777]',
      valueText: 'text-[#581C87]',
      icon: Trophy,
    },
  ];

  const activeTheme = PERFORMANCE_TAB_THEMES[activeTab];
  const ActiveTabIcon = navTabs.find((t) => t.id === activeTab)?.icon || Activity;

  return (
    <div className="w-full max-w-full px-1.5 sm:px-4 lg:px-6 py-1.5 sm:py-4 pb-20 sm:pb-14">
      <div
        className={`relative overflow-hidden rounded-xl sm:rounded-3xl border transition-colors duration-300 p-2 sm:p-4 lg:p-5 space-y-3 sm:space-y-4 shadow-sm text-slate-900 ${activeTheme.canvasBg} ${activeTheme.canvasBorder}`}
      >
        {/* Atmospheric Ambient Orbs Unique to Active Option */}
        <div
          className={`pointer-events-none absolute -top-24 -right-24 h-60 w-60 rounded-full blur-3xl transition-colors duration-500 ${activeTheme.orbPrimary}`}
          aria-hidden="true"
        />
        <div
          className={`pointer-events-none absolute -bottom-24 -left-20 h-60 w-60 rounded-full blur-3xl transition-colors duration-500 ${activeTheme.orbSecondary}`}
          aria-hidden="true"
        />

        <div className="relative space-y-3 sm:space-y-4">
          {/* Compact Workspace Navigation & Filters Control Bar */}
          <section className={`backdrop-blur-md border rounded-xl sm:rounded-2xl p-2.5 sm:p-3.5 shadow-xs space-y-2 transition-colors duration-300 ${activeTheme.headerBg}`}>
            {/* Active Option Context Title + Quick Source Filter Row */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <div
                  className={`h-8 w-8 sm:h-10 sm:w-10 rounded-xl bg-gradient-to-br ${activeTheme.iconAccent} text-white flex items-center justify-center shadow-sm shrink-0`}
                >
                  <ActiveTabIcon className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-sm sm:text-base font-extrabold text-slate-900 truncate">
                    {activeTheme.title}
                  </h2>
                  <p className="hidden sm:block text-xs text-slate-600 truncate">
                    {activeTheme.subtitle}
                  </p>
                </div>
              </div>

              {/* Source Filter & Granular Filter Toggle */}
              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                <div className="grid grid-cols-3 sm:inline-flex items-center p-0.5 rounded-lg bg-[#E7EEFF] border border-indigo-200/80 flex-1 sm:flex-initial gap-0.5">
                  {([
                    { id: 'all' as const, label: 'All', activeStyle: 'bg-indigo-600 text-white shadow-xs' },
                    { id: 'practice' as const, label: 'Practice', activeStyle: 'bg-emerald-600 text-white shadow-xs' },
                    { id: 'mock' as const, label: 'Mocks', activeStyle: 'bg-amber-500 text-white shadow-xs' },
                  ]).map((src) => (
                    <button
                      key={src.id}
                      type="button"
                      onClick={() => setFilters((f) => ({ ...f, sourceType: src.id }))}
                      className={`min-h-[30px] sm:min-h-[32px] px-2 py-1 rounded-md text-[11px] sm:text-xs font-bold transition-all cursor-pointer whitespace-nowrap text-center ${
                        filters.sourceType === src.id
                          ? src.activeStyle
                          : 'text-slate-700 hover:text-slate-950'
                      }`}
                    >
                      {src.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setShowFiltersBar((v) => !v)}
                    className={`min-h-[32px] px-2.5 py-1 rounded-lg text-[11px] sm:text-xs font-bold border flex items-center justify-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                      showFiltersBar || hasActiveFilters
                        ? 'bg-indigo-100 border-indigo-300 text-indigo-800'
                        : activeTheme.optionIdleBg
                    }`}
                  >
                    <SlidersHorizontal className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                    <span>Filters</span>
                  </button>

                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={handleResetFilters}
                      className="min-h-[32px] px-2.5 py-1 rounded-lg bg-rose-100/80 hover:bg-rose-200/80 text-rose-800 border border-rose-200 text-[11px] sm:text-xs font-bold cursor-pointer whitespace-nowrap"
                    >
                      Reset
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Interactive Per-Option Colored Tab Switcher */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar snap-x snap-mandatory pt-1.5 border-t border-indigo-200/50">
              {navTabs.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                const tabTheme = PERFORMANCE_TAB_THEMES[tab.id];
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`snap-start min-h-[32px] sm:min-h-[36px] px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-lg text-[11px] sm:text-xs font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1 border ${
                      isActive
                        ? tabTheme.activeTabBg
                        : `${tabTheme.optionIdleBg} ${tabTheme.inactiveHover}`
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span>{tab.label}</span>
                    {typeof tab.badge === 'number' && tab.badge > 0 && (
                      <span
                        className={`font-mono text-[10px] tabular-nums ml-0.5 ${
                          isActive ? 'text-white/90' : 'opacity-70'
                        }`}
                      >
                        ({tab.badge})
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Collapsible Granular Filters */}
            {showFiltersBar && (
              <div className="grid grid-cols-2 lg:grid-cols-5 gap-2 pt-2 border-t border-indigo-200/50">
                {apps.length > 1 && (
                  <select
                    value={filters.examId}
                    onChange={(e) =>
                      setFilters((f) => ({
                        ...f,
                        examId: e.target.value,
                        subjectId: '',
                        unitId: '',
                        topicId: '',
                      }))
                    }
                    className="min-h-[34px] bg-[#EBF1FF] border border-indigo-200/90 rounded-lg px-2.5 py-1 text-xs font-semibold text-slate-900 outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
                    aria-label="Filter by exam"
                  >
                    <option value="all">All Exams</option>
                    {apps.map((app) => (
                      <option key={app.id} value={app.id}>
                        {app.name}
                      </option>
                    ))}
                  </select>
                )}

                <select
                  value={filters.subjectId}
                  onChange={(e) =>
                    setFilters((f) => ({
                      ...f,
                      subjectId: e.target.value,
                      unitId: '',
                      topicId: '',
                    }))
                  }
                  className="min-h-[34px] bg-[#EBF1FF] border border-indigo-200/90 rounded-lg px-2.5 py-1 text-xs font-semibold text-slate-900 outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
                  aria-label="Filter by subject"
                >
                  <option value="">All Subjects</option>
                  {(targetExamApp?.syllabus || []).map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>

                <select
                  value={filters.unitId}
                  disabled={filterUnits.length === 0}
                  onChange={(e) =>
                    setFilters((f) => ({
                      ...f,
                      unitId: e.target.value,
                      topicId: '',
                    }))
                  }
                  className="min-h-[34px] bg-[#EBF1FF] border border-indigo-200/90 rounded-lg px-2.5 py-1 text-xs font-semibold text-slate-900 outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer disabled:opacity-50"
                  aria-label="Filter by unit"
                >
                  <option value="">All Units</option>
                  {filterUnits.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name}
                    </option>
                  ))}
                </select>

                <select
                  value={filters.topicId}
                  disabled={filterTopics.length === 0}
                  onChange={(e) => setFilters((f) => ({ ...f, topicId: e.target.value }))}
                  className="min-h-[34px] bg-[#EBF1FF] border border-indigo-200/90 rounded-lg px-2.5 py-1 text-xs font-semibold text-slate-900 outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer disabled:opacity-50"
                  aria-label="Filter by topic"
                >
                  <option value="">All Topics</option>
                  {filterTopics.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>

                <select
                  value={filters.dateRange}
                  onChange={(e) =>
                    setFilters((f) => ({
                      ...f,
                      dateRange: e.target.value as PerformanceFilterState['dateRange'],
                    }))
                  }
                  className="min-h-[34px] bg-[#EBF1FF] border border-indigo-200/90 rounded-lg px-2.5 py-1 text-xs font-semibold text-slate-900 outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
                  aria-label="Filter by date range"
                >
                  <option value="all">All Time</option>
                  <option value="7d">Last 7 Days</option>
                  <option value="30d">Last 30 Days</option>
                  <option value="90d">Last 90 Days</option>
                </select>
              </div>
            )}
          </section>

      {/* Filter No-Results State */}
      {report.filteredSessionCount === 0 && hasActiveFilters ? (
        <div className="bg-gradient-to-br from-[#ECEFFF] via-[#F3EEFF] to-[#FFF1DF] border border-indigo-300/85 rounded-3xl p-8 sm:p-10 text-center space-y-4 shadow-sm">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white flex items-center justify-center mx-auto shadow-sm">
            <Compass className="w-7 h-7" />
          </div>
          <div className="space-y-1">
            <h3 className="text-lg font-extrabold text-slate-900">No Activity Matches These Filters</h3>
            <p className="text-sm text-slate-700 max-w-md mx-auto">
              You have recorded exam activity, but no sessions match the current subject, date range, or source filters.
            </p>
          </div>
          <button
            type="button"
            onClick={handleResetFilters}
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:brightness-105 text-white text-sm font-bold inline-flex items-center gap-2 cursor-pointer shadow-sm"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Clear Active Filters</span>
          </button>
        </div>
      ) : (
        <>
          {/* TAB 1: EXECUTIVE OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-3 sm:space-y-4 screen-open-combo">
              {/* 5 Primary Colorful KPI Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 sm:gap-3">
                {overviewKpis.map((kpi, idx) => {
                  const Icon = kpi.icon;
                  const mobileSpanClass = idx === overviewKpis.length - 1 ? 'col-span-2 sm:col-span-1' : '';
                  return (
                    <div
                      key={kpi.label}
                      className={`${mobileSpanClass} rounded-xl sm:rounded-2xl p-2.5 sm:p-3.5 bg-gradient-to-br border shadow-sm transition-[transform,box-shadow] duration-200 lg:hover:-translate-y-0.5 lg:hover:shadow-md ${kpi.accent}`}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="text-[10px] sm:text-[11px] font-bold text-slate-700 truncate">{kpi.label}</span>
                        <span className={`w-6 h-6 rounded-lg bg-gradient-to-br ${kpi.iconBg} text-white flex items-center justify-center shadow-2xs shrink-0`}>
                          <Icon className="w-3.5 h-3.5" />
                        </span>
                      </div>
                      <div className={`text-lg sm:text-2xl font-black font-mono tabular-nums mt-1.5 ${kpi.valueText}`}>
                        {kpi.value}
                      </div>
                      <div className="text-[10px] font-semibold text-slate-600 mt-0.5 truncate tabular-nums">
                        {kpi.sub}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Exam Readiness Score + Self Period Comparison */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-4 items-stretch">
                {/* Exam Readiness Card */}
                <section className="lg:col-span-6 bg-gradient-to-br from-[#ECF0FF] via-[#F3F5FF] to-[#ECE6FF] border border-indigo-300/80 rounded-xl sm:rounded-2xl p-3 sm:p-5 shadow-sm flex flex-col justify-between space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-600 to-violet-600 text-white flex items-center justify-center shrink-0">
                        <ShieldCheck className="w-4 h-4" />
                      </div>
                      <div>
                        <h2 className="text-sm sm:text-base font-extrabold text-slate-900">Exam Readiness Score</h2>
                        <p className="hidden sm:block text-xs text-slate-500">
                          Weighted estimate across coverage, mastery, accuracy & consistency
                        </p>
                      </div>
                    </div>
                    {readiness.isEligible && readiness.deltaFromPrevious !== null && (
                      <span
                        className={`inline-flex items-center gap-0.5 text-[11px] font-mono font-bold tabular-nums shrink-0 ${
                          readiness.deltaFromPrevious >= 0 ? 'text-emerald-700' : 'text-rose-700'
                        }`}
                      >
                        {readiness.deltaFromPrevious >= 0 ? (
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        ) : (
                          <ArrowDownRight className="w-3.5 h-3.5" />
                        )}
                        {formatDelta(readiness.deltaFromPrevious, ' pts')}
                      </span>
                    )}
                  </div>

                  {!readiness.isEligible ? (
                    <div className="p-4 rounded-xl bg-[#EDF2FF] border border-dashed border-indigo-200 text-center space-y-2 my-auto">
                      <Gauge className="w-7 h-7 text-indigo-500 mx-auto" />
                      <h3 className="text-xs sm:text-sm font-extrabold text-slate-900">
                        Insufficient Activity for Readiness Estimate
                      </h3>
                      <p className="text-[11px] sm:text-xs text-slate-600 max-w-sm mx-auto leading-relaxed">
                        Solve at least <strong>{readiness.requiredAttempts} questions</strong> so your readiness score reflects real performance.
                      </p>
                      <div className="max-w-xs mx-auto space-y-1">
                        <div className="flex justify-between text-[10px] font-mono font-bold text-indigo-700 tabular-nums">
                          <span>Progress</span>
                          <span>
                            {readiness.currentAttempts} / {readiness.requiredAttempts} Qs
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-indigo-200/70 overflow-hidden">
                          <div
                            className="h-full bg-indigo-600 rounded-full transition-all"
                            style={{
                              width: `${Math.min(100, Math.round((readiness.currentAttempts / readiness.requiredAttempts) * 100))}%`,
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex flex-col sm:flex-row items-center gap-3 sm:gap-4">
                        {/* Circular Readiness Gauge */}
                        <div className="relative w-20 h-20 sm:w-24 sm:h-24 shrink-0 flex items-center justify-center">
                          <svg className="w-20 h-20 sm:w-24 sm:h-24 -rotate-90" viewBox="0 0 108 108">
                            <circle
                              cx="54"
                              cy="54"
                              r={ringRadius}
                              fill="none"
                              stroke="#dbe4ff"
                              strokeWidth="9"
                            />
                            <circle
                              cx="54"
                              cy="54"
                              r={ringRadius}
                              fill="none"
                              stroke={
                                readiness.score >= 75
                                  ? '#10b981'
                                  : readiness.score >= 50
                                  ? '#4f46e5'
                                  : '#f59e0b'
                              }
                              strokeWidth="9"
                              strokeLinecap="round"
                              strokeDasharray={ringCircumference}
                              strokeDashoffset={ringOffset}
                              className="transition-all duration-500"
                            />
                          </svg>
                          <div className="absolute inset-0 flex flex-col items-center justify-center">
                            <span className="text-lg sm:text-xl font-extrabold font-mono text-slate-900 tabular-nums">
                              {readiness.score}
                            </span>
                            <span className="text-[9px] font-bold text-slate-500">/ 100</span>
                          </div>
                        </div>

                        {/* Component Breakdown Bars */}
                        <div className="flex-1 w-full space-y-2">
                          {readiness.components.map((comp) => (
                            <div key={comp.id} className="space-y-0.5">
                              <div className="flex items-center justify-between text-[11px] sm:text-xs">
                                <span className="font-semibold text-slate-700">
                                  {comp.label}{' '}
                                  <span className="text-[10px] text-slate-400 font-normal">
                                    ({comp.weightPct}%)
                                  </span>
                                </span>
                                <span className="font-mono font-bold text-slate-900 tabular-nums">
                                  {comp.score}%
                                </span>
                              </div>
                              <div className="h-1.5 rounded-full bg-indigo-100 overflow-hidden">
                                <div
                                  className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all"
                                  style={{ width: `${comp.score}%` }}
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Strongest vs Needs Work */}
                      <div className="grid grid-cols-2 gap-2 pt-2 border-t border-indigo-200/60 text-[11px] sm:text-xs">
                        <div>
                          <div className="font-bold text-emerald-800 mb-0.5">Strongest Areas</div>
                          <div className="text-slate-600 space-y-0.5">
                            {readiness.strongestAreas.length > 0
                              ? readiness.strongestAreas.map((a) => <div key={a} className="truncate">· {a}</div>)
                              : 'Keep practicing'}
                          </div>
                        </div>
                        <div>
                          <div className="font-bold text-rose-800 mb-0.5">Priority Focus</div>
                          <div className="text-slate-600 space-y-0.5">
                            {readiness.improvementAreas.length > 0
                              ? readiness.improvementAreas.map((a) => <div key={a} className="truncate">· {a}</div>)
                              : 'No critical weak areas'}
                          </div>
                        </div>
                      </div>
                    </>
                  )}

                  <div className="text-[10px] text-slate-500 flex items-start gap-1.5 pt-2 border-t border-indigo-200/60">
                    <Info className="w-3 h-3 text-slate-400 shrink-0 mt-0.5" />
                    <span>
                      Estimated readiness indicator derived solely from your recorded study activity.
                    </span>
                  </div>
                </section>

                {/* Performance Comparison (Self vs Previous Period Only) */}
                <section className="lg:col-span-6 bg-gradient-to-br from-[#E7F7FA] via-[#F0FAFF] to-[#E6EEFF] border border-sky-300/80 rounded-xl sm:rounded-2xl p-3 sm:p-5 shadow-sm flex flex-col justify-between space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shrink-0">
                        <TrendingUp className="w-4 h-4" />
                      </div>
                      <div>
                        <h2 className="text-sm sm:text-base font-extrabold text-slate-900">Your Period Comparison</h2>
                        <p className="hidden sm:block text-xs text-slate-600">
                          Compare your recent effort against your own previous period
                        </p>
                      </div>
                    </div>

                    <div className="inline-flex items-center p-0.5 rounded-lg bg-[#D9EFFD] border border-sky-300/80">
                      {([
                        { id: 'week', label: 'Week' },
                        { id: 'month', label: 'Month' },
                        { id: 'rolling30', label: '30d' },
                      ] as const).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setComparisonWindow(opt.id)}
                          className={`px-2 py-1 rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
                            comparisonWindow === opt.id
                              ? 'bg-gradient-to-r from-sky-600 to-indigo-600 text-white shadow-2xs'
                              : 'text-sky-950 hover:bg-sky-200/50'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="text-[11px] font-semibold text-slate-500">
                    <strong className="text-slate-900">{activeComparison.periodLabel}</strong> vs{' '}
                    <strong className="text-slate-700">{activeComparison.previousLabel}</strong>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5 sm:gap-2.5">
                    {[
                      {
                        label: 'Accuracy',
                        curr: `${activeComparison.current.accuracy}%`,
                        prev: `${activeComparison.previous.accuracy}%`,
                        delta: activeComparison.deltas.accuracy,
                        deltaStr: formatDelta(activeComparison.deltas.accuracy, '%'),
                      },
                      {
                        label: 'Questions',
                        curr: `${activeComparison.current.questions}`,
                        prev: `${activeComparison.previous.questions}`,
                        delta: activeComparison.deltas.questions,
                        deltaStr: formatDelta(activeComparison.deltas.questions, 'Q'),
                      },
                      {
                        label: 'Study Time',
                        curr: formatStudyDuration(activeComparison.current.studySeconds),
                        prev: formatStudyDuration(activeComparison.previous.studySeconds),
                        delta: activeComparison.deltas.studySeconds,
                        deltaStr:
                          activeComparison.deltas.studySeconds >= 0
                            ? `+${formatStudyDuration(activeComparison.deltas.studySeconds)}`
                            : `-${formatStudyDuration(Math.abs(activeComparison.deltas.studySeconds))}`,
                      },
                      {
                        label: 'Mastery Index',
                        curr: `${activeComparison.current.masteryAvg}%`,
                        prev: `${activeComparison.previous.masteryAvg}%`,
                        delta: activeComparison.deltas.masteryAvg,
                        deltaStr: formatDelta(activeComparison.deltas.masteryAvg, 'pt'),
                      },
                    ].map((row, rIdx) => {
                      const tilePalette =
                        rIdx === 0
                          ? 'bg-gradient-to-br from-[#DCFCEB] to-[#EEFEF6] border-emerald-300/80'
                          : rIdx === 1
                          ? 'bg-gradient-to-br from-[#E2ECFF] to-[#EEF3FF] border-indigo-300/80'
                          : rIdx === 2
                          ? 'bg-gradient-to-br from-[#DBF3FF] to-[#ECF9FF] border-sky-300/80'
                          : 'bg-gradient-to-br from-[#EDE4FF] to-[#F6F1FF] border-violet-300/80';
                      return (
                      <div
                        key={row.label}
                        className={`p-2 sm:p-3 rounded-xl border space-y-0.5 ${tilePalette}`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[10px] sm:text-xs font-bold text-slate-600 truncate">{row.label}</span>
                          <span
                            className={`text-[10px] font-mono font-bold inline-flex items-center gap-0.5 tabular-nums shrink-0 ${
                              row.delta > 0
                                ? 'text-emerald-700'
                                : row.delta < 0
                                ? 'text-rose-700'
                                : 'text-slate-500'
                            }`}
                          >
                            {row.delta > 0 && <ArrowUpRight className="w-3 h-3" />}
                            {row.delta < 0 && <ArrowDownRight className="w-3 h-3" />}
                            {row.deltaStr}
                          </span>
                        </div>
                        <div className="text-sm sm:text-lg font-extrabold font-mono text-slate-900 tabular-nums">
                          {row.curr}
                        </div>
                        <div className="text-[10px] text-slate-500 font-mono tabular-nums">
                          Prev: {row.prev}
                        </div>
                      </div>
                      );
                    })}
                  </div>

                  {/* Mock Comparison Strip */}
                  <div className="p-2.5 sm:p-3 rounded-xl bg-gradient-to-r from-[#DFEAFF] to-[#EDE5FF] border border-indigo-300/80 flex items-center justify-between gap-2 text-[11px] sm:text-xs">
                    <div className="min-w-0">
                      <div className="font-bold text-indigo-900">Mock Test Average</div>
                      <div className="text-slate-600 font-mono tabular-nums truncate">
                        {activeComparison.current.mockAvgPct !== null
                          ? `${activeComparison.current.mockAvgPct}% (${activeComparison.periodLabel})`
                          : 'No completed mocks in period'}
                        {activeComparison.previous.mockAvgPct !== null
                          ? ` · Prev: ${activeComparison.previous.mockAvgPct}%`
                          : ''}
                      </div>
                    </div>
                    {activeComparison.deltas.mockAvgPct !== null && (
                      <span
                        className={`font-mono font-extrabold tabular-nums shrink-0 ${
                          activeComparison.deltas.mockAvgPct >= 0 ? 'text-emerald-700' : 'text-rose-700'
                        }`}
                      >
                        {formatDelta(activeComparison.deltas.mockAvgPct, '%')}
                      </span>
                    )}
                  </div>
                </section>
              </div>

              {/* Smart Study Recommendations Preview */}
              {report.recommendations.length > 0 && (
                <section className="bg-gradient-to-br from-[#FFF4DC] via-[#FFF9EC] to-[#F1ECFF] border border-amber-300/85 rounded-xl sm:rounded-2xl p-3 sm:p-5 shadow-sm space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-500 to-orange-500 text-white flex items-center justify-center shrink-0">
                        <Sparkles className="w-4 h-4" />
                      </div>
                      <div>
                        <h2 className="text-sm sm:text-base font-extrabold text-slate-900">Smart Study Next Steps</h2>
                        <p className="hidden sm:block text-xs text-slate-600">
                          Data-driven recommendations tailored to your weak topics, mistakes, and revision queue
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('weak_areas')}
                      className="text-[11px] sm:text-xs font-bold text-indigo-700 hover:underline cursor-pointer shrink-0"
                    >
                      Weak Areas →
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2 sm:gap-3">
                    {report.recommendations.slice(0, 3).map((rec) => {
                      const recBg =
                        rec.priority === 'high'
                          ? 'bg-gradient-to-br from-[#FFE7EE] to-[#FFF2F0] border-rose-300/80 hover:border-rose-400'
                          : rec.priority === 'medium'
                          ? 'bg-gradient-to-br from-[#FEF0CA] to-[#FFF8E4] border-amber-300/85 hover:border-amber-400'
                          : 'bg-gradient-to-br from-[#E4EBFF] to-[#EFF2FF] border-indigo-300/80 hover:border-indigo-400';
                      return (
                      <div
                        key={rec.id}
                        className={`p-2.5 sm:p-3.5 rounded-xl border transition-all flex flex-col justify-between gap-2 ${recBg}`}
                      >
                        <div className="space-y-1">
                          <span
                            className={`text-[10px] font-bold block ${
                              rec.priority === 'high'
                                ? 'text-rose-700'
                                : rec.priority === 'medium'
                                ? 'text-amber-700'
                                : 'text-indigo-700'
                            }`}
                          >
                            {rec.priority === 'high'
                              ? 'High Priority'
                              : rec.priority === 'medium'
                              ? 'Recommended'
                              : 'Growth Opportunity'}
                          </span>
                          <h3 className="text-xs sm:text-sm font-extrabold text-slate-900">{rec.title}</h3>
                          <p className="text-[11px] text-slate-600 leading-snug line-clamp-2">{rec.description}</p>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleRecommendationClick(rec)}
                          className="w-full py-1.5 px-2.5 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 hover:brightness-105 text-white text-[11px] sm:text-xs font-bold flex items-center justify-center gap-1 transition-all cursor-pointer shadow-2xs"
                        >
                          <span>{rec.actionLabel}</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      </div>
                      );
                    })}
                  </div>
                </section>
              )}
            </div>
          )}

          {/* TAB 2: PERFORMANCE TRENDS & SPEED-ACCURACY ANALYSIS */}
          {activeTab === 'trends' && (
            <div className="screen-open-combo">
              <PerformanceChartsPanel
                trends={report.trends}
                speedAccuracy={report.speedAccuracy}
              />
            </div>
          )}

          {/* TAB 3: SUBJECT MASTERY & SYLLABUS DRILL-DOWN */}
          {activeTab === 'mastery' && (
            <section className="space-y-2.5 sm:space-y-3.5 screen-open-combo">
              <div className="bg-gradient-to-r from-[#E6FCF0] via-[#F0FEF7] to-[#E4F7F4] border border-emerald-300/85 rounded-xl sm:rounded-2xl p-2.5 sm:p-4 shadow-sm flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-600 to-teal-600 text-white flex items-center justify-center shrink-0">
                    <Layers className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-sm sm:text-base font-extrabold text-slate-900">Subject Mastery & Syllabus</h2>
                    <p className="hidden sm:block text-xs text-slate-600">
                      Click any subject to inspect unit, topic, and subtopic accuracy and launch practice directly
                    </p>
                  </div>
                </div>
                <span className="text-[11px] sm:text-xs font-mono font-bold text-emerald-900 tabular-nums">
                  {report.subjectMastery.filter((s) => s.attempted > 0).length} / {report.subjectMastery.length} active
                </span>
              </div>

              <div className="space-y-2.5">
                {report.subjectMastery.map((subj: SubjectMasteryNode) => {
                  const isExpanded = expandedSubjectId === subj.subjectId;
                  const masteryBarColor =
                    subj.masteryScore >= 75
                      ? 'from-emerald-500 to-teal-500'
                      : subj.masteryScore >= 50
                      ? 'from-blue-500 to-indigo-600'
                      : subj.attempted > 0
                      ? 'from-amber-500 to-rose-500'
                      : 'from-slate-300 to-slate-300';
                  const subjCardTheme =
                    subj.masteryScore >= 75
                      ? 'bg-gradient-to-r from-[#DDFCEE] via-[#ECFEF5] to-[#DEF8F3] border-emerald-300/90 lg:hover:border-emerald-400'
                      : subj.masteryScore >= 50
                      ? 'bg-gradient-to-r from-[#E2EEFF] via-[#EDF4FF] to-[#EAE6FF] border-blue-300/90 lg:hover:border-blue-400'
                      : subj.attempted > 0
                      ? 'bg-gradient-to-r from-[#FFF0D8] via-[#FFF6E8] to-[#FFE8EA] border-amber-300/90 lg:hover:border-amber-400'
                      : 'bg-gradient-to-r from-[#EBF7F4] via-[#F2FAF8] to-[#EAEFF8] border-teal-200/80 lg:hover:border-teal-400';

                  return (
                    <div
                      key={subj.subjectId}
                      className={`border rounded-xl sm:rounded-2xl shadow-sm overflow-hidden transition-[transform,box-shadow,border-color] duration-200 ${subjCardTheme}`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setExpandedSubjectId(isExpanded ? '' : subj.subjectId);
                          setExpandedUnitId('');
                        }}
                        className="w-full p-2.5 sm:p-4 text-left flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 cursor-pointer"
                      >
                        <div className="space-y-1 flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {isExpanded ? (
                              <ChevronDown className="w-4 h-4 text-emerald-700 shrink-0" />
                            ) : (
                              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                            )}
                            <h3 className="text-xs sm:text-sm font-extrabold text-slate-900 truncate">
                              {subj.subjectName}
                            </h3>
                            {subj.trend === 'improving' && (
                              <span className="text-[11px] font-bold text-emerald-700 inline-flex items-center gap-0.5">
                                <ArrowUpRight className="w-3 h-3" />+{subj.trendDelta}%
                              </span>
                            )}
                            {subj.trend === 'declining' && (
                              <span className="text-[11px] font-bold text-rose-700 inline-flex items-center gap-0.5">
                                <ArrowDownRight className="w-3 h-3" />{subj.trendDelta}%
                              </span>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] sm:text-xs text-slate-600 font-mono tabular-nums pl-5">
                            <span>{subj.attempted}Q</span>
                            <span aria-hidden="true">·</span>
                            <span className="text-emerald-700">{subj.correct}✓</span>
                            <span aria-hidden="true">·</span>
                            <span className="text-rose-700">{subj.incorrect}✗</span>
                            {subj.avgSeconds > 0 && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span>{subj.avgSeconds}s/Q</span>
                              </>
                            )}
                            {subj.lastPracticedAt && (
                              <>
                                <span aria-hidden="true" className="hidden sm:inline">·</span>
                                <span className="hidden sm:inline">Last: {new Date(subj.lastPracticedAt).toLocaleDateString()}</span>
                              </>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-3 sm:gap-4 pl-5 lg:pl-0 shrink-0">
                          <div className="w-28 sm:w-40 space-y-1">
                            <div className="flex justify-between text-[10px] font-bold">
                              <span className="text-slate-500">Mastery</span>
                              <span className="font-mono text-slate-900 tabular-nums">{subj.masteryScore}/100</span>
                            </div>
                            <div className="h-1.5 rounded-full bg-emerald-100 overflow-hidden">
                              <div
                                className={`h-full rounded-full bg-gradient-to-r ${masteryBarColor}`}
                                style={{ width: `${subj.masteryScore}%` }}
                              />
                            </div>
                          </div>

                          <div className="text-right min-w-[46px]">
                            <div className="text-sm sm:text-base font-extrabold font-mono text-slate-900 tabular-nums">
                              {subj.attempted > 0 ? `${subj.accuracy}%` : '—'}
                            </div>
                            <div className="text-[9px] font-semibold text-slate-500">Accuracy</div>
                          </div>
                        </div>
                      </button>

                      {/* Drill-Down: Units -> Topics -> Subtopics */}
                      {isExpanded && (
                        <div className="border-t border-emerald-200/70 bg-[#E8FAF1]/70 p-2.5 sm:p-4 space-y-2">
                          {subj.units.length === 0 ? (
                            <p className="text-xs text-slate-500">No units configured under this subject yet.</p>
                          ) : (
                            subj.units.map((unit) => {
                              const isUnitOpen = expandedUnitId === unit.unitId || subj.units.length === 1;
                              return (
                                <div
                                  key={unit.unitId}
                                  className="bg-[#F6FDF9] border border-emerald-200/80 rounded-xl overflow-hidden"
                                >
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setExpandedUnitId(expandedUnitId === unit.unitId ? '' : unit.unitId)
                                    }
                                    className="w-full px-3 py-2 flex items-center justify-between gap-2 text-left hover:bg-emerald-50 transition-colors cursor-pointer"
                                  >
                                    <div className="flex items-center gap-1.5 min-w-0">
                                      {isUnitOpen ? (
                                        <ChevronDown className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                                      ) : (
                                        <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                      )}
                                      <span className="text-xs font-bold text-slate-900 truncate">
                                        {unit.unitName}
                                      </span>
                                    </div>
                                    <div className="flex items-center gap-2 text-[11px] font-mono tabular-nums shrink-0">
                                      <span className="text-slate-500">{unit.attempted}Q</span>
                                      <span className="font-bold text-emerald-700">
                                        {unit.attempted > 0 ? `${unit.accuracy}%` : '—'}
                                      </span>
                                    </div>
                                  </button>

                                  {isUnitOpen && (
                                    <div className="border-t border-emerald-100 divide-y divide-emerald-100">
                                      {unit.topics.map((topic) => (
                                        <div key={topic.topicId} className="p-2.5 sm:px-3.5 space-y-1.5">
                                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
                                            <div className="min-w-0">
                                              <div className="text-xs font-bold text-slate-900">
                                                {topic.topicName}
                                              </div>
                                              <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[10px] text-slate-500 font-mono tabular-nums mt-0.5">
                                                <span>{topic.attempted}Q</span>
                                                <span aria-hidden="true">·</span>
                                                <span>{topic.attempted > 0 ? `${topic.accuracy}%` : 'Unstarted'}</span>
                                                <span aria-hidden="true">·</span>
                                                <span>M {topic.masteryScore}</span>
                                                {topic.avgSeconds > 0 && (
                                                  <>
                                                    <span aria-hidden="true">·</span>
                                                    <span>{topic.avgSeconds}s/Q</span>
                                                  </>
                                                )}
                                              </div>
                                            </div>

                                            <div className="flex items-center gap-1.5 shrink-0">
                                              {onStartTopicPractice && (
                                                <button
                                                  type="button"
                                                  onClick={() =>
                                                    onStartTopicPractice(
                                                      subj.subjectId,
                                                      unit.unitId,
                                                      topic.topicId,
                                                      topic.subtopics[0]?.name
                                                    )
                                                  }
                                                  className="px-2.5 py-1 rounded-lg bg-emerald-100 hover:bg-emerald-200 text-emerald-800 border border-emerald-300 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                                                >
                                                  <Play className="w-3 h-3" />
                                                  <span>Practice</span>
                                                </button>
                                              )}
                                            </div>
                                          </div>

                                          {/* Subtopics mini-list */}
                                          {topic.subtopics.length > 0 && (
                                            <div className="pl-2.5 border-l border-emerald-200 space-y-1">
                                              {topic.subtopics.map((sub) => (
                                                <div
                                                  key={sub.name}
                                                  className="flex flex-wrap items-center justify-between gap-1.5 text-[11px] py-0.5"
                                                >
                                                  <span className="text-slate-700 font-medium truncate">
                                                    {sub.name}
                                                  </span>
                                                  <div className="flex items-center gap-2 shrink-0">
                                                    <span className="font-mono text-[10px] text-slate-500 tabular-nums">
                                                      {sub.attempted > 0
                                                        ? `${sub.correct}/${sub.attempted} (${sub.accuracy}%)`
                                                        : 'New'}
                                                    </span>
                                                    {onStartTopicPractice && (
                                                      <button
                                                        type="button"
                                                        onClick={() =>
                                                          onStartTopicPractice(
                                                            subj.subjectId,
                                                            unit.unitId,
                                                            topic.topicId,
                                                            sub.name
                                                          )
                                                        }
                                                        className="text-[10px] font-bold text-indigo-600 hover:underline cursor-pointer"
                                                      >
                                                        Practice
                                                      </button>
                                                    )}
                                                  </div>
                                                </div>
                                              ))}
                                            </div>
                                          )}
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              );
                            })
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* TAB 4: WEAK AREAS INTELLIGENCE, REVISION RETENTION & RECOMMENDATIONS */}
          {activeTab === 'weak_areas' && (
            <div className="space-y-3 sm:space-y-4 screen-open-combo">
              {/* Weak Areas Section */}
              <section className="bg-gradient-to-br from-[#FFECEF] via-[#FFF4F1] to-[#FFEDE0] border border-rose-300/85 rounded-xl sm:rounded-2xl p-2.5 sm:p-5 shadow-sm space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-rose-500 to-orange-500 text-white flex items-center justify-center shrink-0">
                      <Target className="w-4 h-4" />
                    </div>
                    <div>
                      <h2 className="text-sm sm:text-base font-extrabold text-slate-900">Weak Areas Intelligence</h2>
                      <p className="hidden sm:block text-xs text-slate-500">
                        Topics require at least 3 attempts before being flagged
                      </p>
                    </div>
                  </div>
                  <span className="text-[11px] font-mono font-bold text-rose-700 tabular-nums shrink-0">
                    {report.weakAreas.length} Flagged
                  </span>
                </div>

                {report.weakAreas.length === 0 ? (
                  <div className="p-5 text-center rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-1.5">
                    <CheckCircle2 className="w-7 h-7 text-emerald-600 mx-auto" />
                    <h3 className="text-xs sm:text-sm font-extrabold text-emerald-950">
                      No Critical Weak Areas Detected
                    </h3>
                    <p className="text-[11px] sm:text-xs text-emerald-800 max-w-md mx-auto">
                      All your practiced topics (&ge;3 attempts) are performing steadily.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {report.weakAreas.map((weak: WeakAreaItem) => (
                      <div
                        key={weak.id}
                        className="p-2.5 sm:p-3.5 rounded-xl border border-rose-300/80 bg-gradient-to-r from-[#FFE3EA] to-[#FFECE3] hover:border-rose-400 transition-colors space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="space-y-0.5 min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                              <span
                                className={`font-extrabold uppercase tracking-wider ${
                                  weak.priorityLevel === 'critical'
                                    ? 'text-rose-700'
                                    : weak.priorityLevel === 'high'
                                    ? 'text-amber-700'
                                    : 'text-indigo-700'
                                }`}
                              >
                                {weak.priorityLevel}
                              </span>
                              <span aria-hidden="true" className="text-slate-300">·</span>
                              <span className="text-slate-600 font-semibold truncate">{weak.subjectName}</span>
                              <span aria-hidden="true" className="text-slate-300 hidden sm:inline">·</span>
                              <span className="text-slate-500 hidden sm:inline">{weak.unitName}</span>
                            </div>
                            <h3 className="text-xs sm:text-sm font-extrabold text-slate-900">
                              {weak.topicName}
                            </h3>
                            <div className="flex flex-wrap items-center gap-x-1.5 text-[11px] text-rose-700 font-semibold">
                              {weak.reasonLabels.map((lbl, idx) => (
                                <span key={lbl}>
                                  {lbl}
                                  {idx < weak.reasonLabels.length - 1 ? ' · ' : ''}
                                </span>
                              ))}
                            </div>
                          </div>

                          <div className="text-right font-mono tabular-nums shrink-0">
                            <div className="text-base sm:text-lg font-extrabold text-rose-700">{weak.accuracy}%</div>
                            <div className="text-[10px] text-slate-500">
                              {weak.attempted}Q{weak.avgSeconds > 0 ? ` · ${weak.avgSeconds}s` : ''}
                            </div>
                          </div>
                        </div>

                        {/* Compact Action Buttons */}
                        <div className="flex flex-wrap items-center gap-1.5 pt-1.5 border-t border-rose-200/70">
                          {onStartTopicPractice && (
                            <button
                              type="button"
                              onClick={() =>
                                onStartTopicPractice(weak.subjectId, weak.unitId, weak.topicId, weak.subtopic)
                              }
                              className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                            >
                              <Play className="w-3 h-3 fill-white" />
                              <span>Practice</span>
                            </button>
                          )}

                          {weak.wrongQuestionIds.length > 0 && (
                            <button
                              type="button"
                              onClick={() =>
                                launchQuestionIdsQuiz(
                                  weak.wrongQuestionIds,
                                  `Incorrect Drill · ${weak.topicName}`,
                                  { subjectId: weak.subjectId, unitId: weak.unitId, topicId: weak.topicId }
                                )
                              }
                              className="px-2.5 py-1 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-800 border border-rose-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                            >
                              <XCircle className="w-3 h-3" />
                              <span>Wrong ({weak.wrongQuestionIds.length})</span>
                            </button>
                          )}

                          {onOpenBookmarks && (
                            <button
                              type="button"
                              onClick={onOpenBookmarks}
                              className="px-2.5 py-1 rounded-lg bg-amber-100/80 hover:bg-amber-200/80 text-amber-900 border border-amber-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                            >
                              <BookmarkCheck className="w-3 h-3" />
                              <span>
                                Saved{weak.bookmarkedCount > 0 ? ` (${weak.bookmarkedCount})` : ''}
                              </span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() =>
                              launchQuestionIdsQuiz(
                                weak.wrongQuestionIds,
                                `Focused Quiz · ${weak.topicName}`,
                                { subjectId: weak.subjectId, unitId: weak.unitId, topicId: weak.topicId }
                              )
                            }
                            className="px-2.5 py-1 rounded-lg bg-[#F5F7FF] hover:bg-indigo-100 text-slate-800 border border-indigo-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                          >
                            <Sparkles className="w-3 h-3 text-indigo-600" />
                            <span>Quiz</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Revision & Retention Insights */}
              <section className="bg-gradient-to-br from-[#F1EAFF] via-[#F7F3FF] to-[#FFEBF0] border border-violet-300/80 rounded-xl sm:rounded-2xl p-2.5 sm:p-5 shadow-sm space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-600 to-indigo-600 text-white flex items-center justify-center shrink-0">
                      <RefreshCw className="w-4 h-4" />
                    </div>
                    <div>
                      <h2 className="text-sm sm:text-base font-extrabold text-slate-900">Revision & Retention</h2>
                      <p className="hidden sm:block text-xs text-slate-500">
                        Live metrics linked directly to your Bookmarked Revision Library and mistake history
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {report.revision.trackedWrongIds.length > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          launchQuestionIdsQuiz(
                            report.revision.trackedWrongIds,
                            'Mistake Recovery Session'
                          )
                        }
                        className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold cursor-pointer"
                      >
                        Drill {report.revision.trackedWrongIds.length} Mistakes
                      </button>
                    )}
                    {onOpenBookmarks && (
                      <button
                        type="button"
                        onClick={onOpenBookmarks}
                        className="px-2.5 py-1 rounded-lg bg-indigo-100 hover:bg-indigo-200 text-indigo-800 border border-indigo-200 text-[11px] font-bold cursor-pointer"
                      >
                        Revision Vault
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-3 lg:grid-cols-6 gap-1.5 sm:gap-2.5">
                  {[
                    { label: 'Wrong', value: report.revision.previouslyIncorrectCount, tone: 'bg-rose-50/80 border-rose-200 text-rose-800' },
                    { label: 'Repeated', value: report.revision.repeatedMistakesCount, tone: 'bg-orange-50/80 border-orange-200 text-orange-800' },
                    { label: 'Revised', value: report.revision.revisedBookmarksCount, tone: 'bg-indigo-50/80 border-indigo-200 text-indigo-800' },
                    { label: 'Mastered', value: report.revision.masteredBookmarksCount, tone: 'bg-emerald-50/80 border-emerald-200 text-emerald-800' },
                    { label: 'Due Now', value: report.revision.dueForRevisionCount, tone: 'bg-amber-50/80 border-amber-200 text-amber-900' },
                    {
                      label: 'Recovery',
                      value:
                        report.revision.improvementAfterRevisionPct !== null
                          ? `${report.revision.improvementAfterRevisionPct}%`
                          : '—',
                      tone: 'bg-violet-50/80 border-violet-200 text-violet-800',
                    },
                  ].map((tile) => (
                    <div key={tile.label} className={`p-2 sm:p-3 rounded-xl border ${tile.tone}`}>
                      <div className="text-[10px] sm:text-[11px] font-semibold opacity-85 truncate">{tile.label}</div>
                      <div className="text-sm sm:text-lg font-extrabold font-mono tabular-nums mt-0.5">
                        {tile.value}
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* Full Smart Recommendations List */}
              {report.recommendations.length > 0 && (
                <section className="bg-gradient-to-br from-[#FFF2DA] via-[#FFF8EA] to-[#FFECEF] border border-amber-300/85 rounded-xl sm:rounded-2xl p-2.5 sm:p-5 shadow-sm space-y-2.5">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-amber-500" />
                    <h2 className="text-sm sm:text-base font-extrabold text-slate-900">Actionable Study Plan</h2>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {report.recommendations.map((rec) => (
                      <div
                        key={rec.id}
                        className="p-2.5 sm:p-3.5 rounded-xl border border-amber-300/80 bg-gradient-to-r from-[#FFECC9]/75 to-[#FFEAEF]/80 flex items-center justify-between gap-2.5"
                      >
                        <div className="space-y-0.5 min-w-0">
                          <h3 className="text-xs sm:text-sm font-extrabold text-slate-900 truncate">{rec.title}</h3>
                          <p className="text-[11px] text-slate-600 leading-snug line-clamp-2">{rec.description}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRecommendationClick(rec)}
                          className="px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          {rec.actionLabel}
                        </button>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}

          {/* TAB 5: STUDY ACTIVITY CALENDAR & PERSONAL BEST MILESTONES */}
          {activeTab === 'calendar' && (
            <div className="screen-open-combo">
              <PerformanceActivityCalendar
                heatmapByDate={report.heatmapByDate}
                activePracticeDaysCount={report.activePracticeDaysCount}
                currentStreak={report.overview.currentStreak}
                longestStreak={report.overview.longestStreak}
                records={report.records}
              />
            </div>
          )}
        </>
      )}
        </div>
      </div>
    </div>
  );
}
