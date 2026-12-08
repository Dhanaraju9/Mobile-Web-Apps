import React, { useState, useMemo } from 'react';
import { MockTest, MockTestAttempt, AppConfig } from '../types';
import {
  Award,
  Clock,
  Play,
  Search,
  Trash2,
  Zap,
  BookOpen,
  Eye,
} from 'lucide-react';
import { motion } from 'motion/react';

interface MockTestsListProps {
  mockTests: MockTest[];
  mockTestAttempts: MockTestAttempt[];
  activeApp: AppConfig;
  userId?: string;
  onOpenGenerator: () => void;
  onStartTest: (test: MockTest) => void;
  onReviewAttempt?: (test: MockTest, attempt: MockTestAttempt) => void;
  onDeleteTest?: (testId: string) => void;
}

export default function MockTestsList({
  mockTests = [],
  mockTestAttempts = [],
  activeApp,
  userId = 'user-guest',
  onOpenGenerator,
  onStartTest,
  onReviewAttempt,
  onDeleteTest,
}: MockTestsListProps) {
  const [activeTab, setActiveTab] = useState<'all' | 'attempted' | 'unattempted'>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Helper to find latest attempt for a test
  const getLatestAttempt = (testId: string) => {
    const attempts = (mockTestAttempts || []).filter((a) => a.mockTestId === testId);
    if (attempts.length === 0) return null;
    return attempts[attempts.length - 1];
  };

  // Filtered User-Created Mock Tests (Official tests hidden from UI; underlying records remain intact)
  const filteredTests = useMemo(() => {
    return (mockTests || []).filter((t) => {
      if (!t) return false;
      if (t.isOfficial || t.creatorType === 'admin' || t.creatorType === 'system') return false;

      // App isolation check
      if (t.appId && t.appId !== activeApp?.id && t.appId !== 'all') return false;

      // Attempt status filter
      const hasAttempt = (mockTestAttempts || []).some((a) => a.mockTestId === t.id);
      if (activeTab === 'attempted' && !hasAttempt) return false;
      if (activeTab === 'unattempted' && hasAttempt) return false;

      // Type Filter
      if (typeFilter !== 'all' && t.config?.testType !== typeFilter) return false;

      // Search Query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const titleMatch = (t.title || '').toLowerCase().includes(q);
        const descMatch = (t.description || '').toLowerCase().includes(q);
        if (!titleMatch && !descMatch) return false;
      }

      return true;
    });
  }, [mockTests, mockTestAttempts, activeApp?.id, activeTab, typeFilter, searchQuery]);

  return (
    <div className="space-y-2.5 sm:space-y-4 font-sans">
      {/* Top Banner Header — Compact Mobile-Friendly */}
      <div className="px-3 py-2 sm:px-4 sm:py-2.5 rounded-xl sm:rounded-2xl bg-gradient-to-r from-[#FFF1CC] via-[#FFF8E7] to-[#DCEBFF] text-[#1E1B4B] shadow-sm border border-amber-300 flex flex-col sm:flex-row sm:items-center justify-between gap-2 relative overflow-hidden">
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 z-10 min-w-0">
          <span className="px-2 py-0.5 rounded-md bg-[#FFFDF7] text-[#1E1B4B] border border-amber-300 text-[10px] font-black uppercase tracking-wider shadow-2xs shrink-0">
            {activeApp?.name || 'Exam'}
          </span>
          <h1 className="text-sm sm:text-base font-black tracking-tight text-[#1E1B4B] truncate">
            My Custom Mock Tests &amp; History
          </h1>
        </div>

        <button
          type="button"
          onClick={onOpenGenerator}
          className="px-3 py-1.5 rounded-lg sm:rounded-xl bg-gradient-to-r from-indigo-600 via-blue-600 to-sky-600 hover:brightness-105 text-white font-black text-[11px] sm:text-xs shadow-sm flex items-center justify-center gap-1.5 cursor-pointer transition-all active:scale-95 shrink-0 z-10"
        >
          <Zap className="w-3.5 h-3.5 fill-current stroke-none text-amber-300" />
          <span>Generate Custom Mock Test</span>
        </button>
      </div>

      {/* Compact Filter Toolbar */}
      <div className="bg-[#FFF8E7] p-2 sm:p-3 rounded-xl sm:rounded-2xl border border-amber-200 flex flex-col sm:flex-row items-center justify-between gap-2 sm:gap-3 shadow-xs">
        {/* History Status Switcher */}
        <div className="grid grid-cols-3 sm:flex items-center gap-1 bg-[#FFFDF7] p-1 rounded-lg sm:rounded-xl border border-amber-300 w-full sm:w-auto shadow-2xs">
          {[
            { id: 'all', label: 'All My Tests' },
            { id: 'attempted', label: 'Attempted' },
            { id: 'unattempted', label: 'New' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-2 sm:px-3 py-1 sm:py-1.5 rounded-md sm:rounded-lg text-[11px] sm:text-xs font-extrabold transition-all cursor-pointer whitespace-nowrap text-center ${
                activeTab === tab.id
                  ? 'bg-gradient-to-r from-indigo-600 to-blue-600 text-white shadow-xs'
                  : 'text-[#1E1B4B] hover:bg-[#FFF1CC]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Category Dropdown & Search Bar */}
        <div className="flex items-center gap-1.5 sm:gap-2 w-full sm:w-auto">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-2 sm:px-2.5 py-1.5 bg-[#FFFDF7] border border-amber-300 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-bold text-[#1E1B4B] focus:outline-none focus:border-indigo-500"
          >
            <option value="all">All Types</option>
            <option value="full_length">Full Length</option>
            <option value="subject_wise">Subject Wise</option>
            <option value="unit_wise">Unit Wise</option>
            <option value="topic_wise">Topic Wise</option>
            <option value="current_affairs">Current Affairs</option>
            <option value="custom_mixed">Custom Mixed</option>
          </select>

          <div className="relative flex-1 sm:w-56">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search custom tests..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-2.5 py-1.5 bg-[#FFFDF7] border border-amber-300 rounded-lg sm:rounded-xl text-xs font-semibold text-[#1E1B4B] placeholder:text-slate-400 focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>
      </div>

      {/* Mock Tests Cards Grid */}
      {filteredTests.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-2.5 sm:gap-3.5">
          {filteredTests.map((test, idx) => {
            const attempt = getLatestAttempt(test.id);
            const isOwner = test.creatorUserId === userId || !test.creatorUserId;
            const cardThemes = [
              'bg-gradient-to-b from-[#FFFCF0] via-[#FFF8E7] to-[#FFF1CC] border-amber-300',
              'bg-gradient-to-b from-[#F4F9FF] via-[#F7FAFF] to-[#DCEBFF] border-sky-300',
              'bg-gradient-to-b from-[#F2FEF7] via-[#F6FEF9] to-[#D9FBE8] border-emerald-300',
              'bg-gradient-to-b from-[#F8F5FF] via-[#FAF7FF] to-[#EDE7FF] border-violet-300',
              'bg-gradient-to-b from-[#FFF5F8] via-[#FFF8FA] to-[#FFE0EA] border-pink-300',
              'bg-gradient-to-b from-[#F2FCFB] via-[#F6FDFC] to-[#D8F7F5] border-teal-300',
            ];
            const cardStyle = cardThemes[idx % cardThemes.length];

            return (
              <motion.div
                key={test.id}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className={`p-3 sm:p-4 rounded-xl sm:rounded-2xl ${cardStyle} border shadow-xs hover:shadow-md transition-all flex flex-col justify-between space-y-2.5`}
              >
                <div className="space-y-1.5">
                  {/* Compact Metadata Header */}
                  <div className="flex items-center justify-between gap-2 text-[10px] sm:text-[11px]">
                    <span className="font-extrabold text-indigo-700">Custom Mock Test</span>
                    <span className="font-bold text-indigo-800 capitalize">
                      {test.config?.stage || 'Prelims'}
                    </span>
                  </div>

                  {/* Title & Description */}
                  <div>
                    <h3 className="font-extrabold text-[#1E1B4B] text-sm sm:text-[15px] leading-snug line-clamp-2">
                      {test.title}
                    </h3>
                    {test.description && (
                      <p className="text-[11px] text-slate-600 font-medium line-clamp-1 mt-0.5">
                        {test.description}
                      </p>
                    )}
                    {test.config?.sections && test.config.sections.length > 0 && (
                      <p className="text-[10px] font-bold text-indigo-800 mt-1 truncate">
                        {test.config.sections.length} Sections:{' '}
                        {test.config.sections
                          .map((s) => `${s.sectionName} (${s.questionCount})`)
                          .join(' · ')}
                      </p>
                    )}
                  </div>

                  {/* Compact Inline Metadata Strip */}
                  <div className="grid grid-cols-3 gap-1.5 pt-0.5 text-[10px] sm:text-[11px] font-bold text-[#1E1B4B]">
                    <div className="px-2 py-1 rounded-lg bg-[#FFFDF8]/90 border border-amber-200/80 flex items-center justify-center gap-1">
                      <BookOpen className="w-3 h-3 text-indigo-600 shrink-0" />
                      <span className="tabular-nums">
                        {test.questionsCount || test.questionIds?.length || 0} Qs
                      </span>
                    </div>

                    <div className="px-2 py-1 rounded-lg bg-[#FFFDF8]/90 border border-amber-200/80 flex items-center justify-center gap-1">
                      <Clock className="w-3 h-3 text-amber-600 shrink-0" />
                      <span className="tabular-nums">{test.durationMinutes}m</span>
                    </div>

                    <div className="px-2 py-1 rounded-lg bg-[#FFFDF8]/90 border border-amber-200/80 flex items-center justify-center gap-1">
                      <Award className="w-3 h-3 text-emerald-600 shrink-0" />
                      <span className="tabular-nums">{test.totalMarks} M</span>
                    </div>
                  </div>
                </div>

                {/* Footer Status & Actions */}
                <div className="pt-2 border-t border-amber-200/80 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    {attempt ? (
                      <span className="text-[11px] font-extrabold text-emerald-700 block truncate tabular-nums">
                        Score: {attempt.score}/{attempt.maxMarks} ({attempt.percentage}%)
                      </span>
                    ) : (
                      <span className="text-[10px] sm:text-[11px] font-semibold text-slate-600 block">
                        Not attempted
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {isOwner && onDeleteTest && (
                      <button
                        type="button"
                        onClick={() => onDeleteTest(test.id)}
                        className="p-1.5 rounded-lg bg-[#FFE0EA] hover:bg-rose-200 text-rose-700 border border-pink-300 transition-colors cursor-pointer"
                        title="Delete Custom Test"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}

                    {attempt && onReviewAttempt && (
                      <button
                        type="button"
                        onClick={() => onReviewAttempt(test, attempt)}
                        className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-emerald-50 text-emerald-800 border border-emerald-300 font-extrabold text-[11px] shadow-2xs transition-all cursor-pointer flex items-center gap-1 active:scale-95 whitespace-nowrap"
                        title="Review Score & Solutions"
                      >
                        <Eye className="w-3 h-3" />
                        <span>Review</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => onStartTest(test)}
                      className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-indigo-600 to-blue-600 hover:brightness-105 text-white font-black text-[11px] shadow-xs transition-all cursor-pointer flex items-center gap-1 active:scale-95 whitespace-nowrap"
                    >
                      <Play className="w-3 h-3 fill-current stroke-none" />
                      <span>{attempt ? 'Retry' : 'Start'}</span>
                    </button>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      ) : (
        <div className="p-6 sm:p-10 text-center rounded-2xl bg-gradient-to-br from-[#FFF8E7] via-[#FFFDF7] to-[#DCEBFF]/60 border border-amber-300 shadow-sm space-y-3">
          <div className="w-12 h-12 rounded-xl bg-[#FFF1CC] text-amber-700 border border-amber-400 flex items-center justify-center mx-auto">
            <BookOpen className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h3 className="text-sm sm:text-base font-black text-[#1E1B4B]">
              No Custom Mock Tests Yet
            </h3>
            <p className="text-xs text-slate-600 font-semibold max-w-sm mx-auto">
              Create your own timed mock test with custom subjects, units, topics, marking rules,
              and instant solution review.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenGenerator}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:brightness-105 text-white font-black text-xs shadow-sm transition-all cursor-pointer"
          >
            Generate Custom Mock Test
          </button>
        </div>
      )}
    </div>
  );
}
