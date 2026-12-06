import React, { useState, useMemo } from 'react';
import { Subject, CurrentAffairsItem } from '../types';
import {
  Check,
  ChevronDown,
  ChevronRight,
  CheckSquare,
  Square,
  BookOpen,
  Newspaper,
  Calendar,
  RotateCcw,
  Sparkles,
  Layers,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export interface QuestionSourceSelection {
  subjectIds: string[];
  unitIds: string[];
  topicIds: string[];
  subjectQuestionCounts: Record<string, number>;
  caCategories: string[];
  caMonths: string[];
  caQuestionCount: number;
}

export interface CountMaps {
  bySubject: Record<string, number>;
  byUnit: Record<string, number>;
  byTopic: Record<string, number>;
  totalForStage: number;
}

interface MockTestQuestionSourcePickerProps {
  syllabus: Subject[];
  countMaps: CountMaps;
  currentAffairs: CurrentAffairsItem[];
  appId: string;
  selection: QuestionSourceSelection;
  targetQuestionCount: number;
  onChange: (next: QuestionSourceSelection) => void;
  compact?: boolean;
  defaultTab?: 'syllabus' | 'current_affairs';
}

const SUBJECT_CARD_PALETTES = [
  {
    idleBg: 'bg-gradient-to-r from-[#EEF4FF] via-[#F4F7FF] to-[#E9F0FF] border-indigo-200/90 hover:border-indigo-400',
    activeBg: 'bg-gradient-to-r from-[#DCE8FF] via-[#E8EFFF] to-[#DFEAFF] border-indigo-500 ring-2 ring-indigo-500/20',
    badgeBg: 'bg-gradient-to-br from-indigo-600 to-violet-600 text-white',
    pillBg: 'bg-indigo-100/90 text-indigo-900 border-indigo-300',
  },
  {
    idleBg: 'bg-gradient-to-r from-[#ECFDF5] via-[#F2FEF8] to-[#E6FAF0] border-emerald-200/90 hover:border-emerald-400',
    activeBg: 'bg-gradient-to-r from-[#D1FAE5] via-[#E2FCEF] to-[#D5F8E8] border-emerald-500 ring-2 ring-emerald-500/20',
    badgeBg: 'bg-gradient-to-br from-emerald-600 to-teal-600 text-white',
    pillBg: 'bg-emerald-100/90 text-emerald-900 border-emerald-300',
  },
  {
    idleBg: 'bg-gradient-to-r from-[#FFF8EB] via-[#FFFBF2] to-[#FEF2DC] border-amber-200/90 hover:border-amber-400',
    activeBg: 'bg-gradient-to-r from-[#FDE6B8] via-[#FEF0D1] to-[#FCE4B2] border-amber-500 ring-2 ring-amber-500/20',
    badgeBg: 'bg-gradient-to-br from-amber-600 to-orange-600 text-white',
    pillBg: 'bg-amber-100/90 text-amber-900 border-amber-300',
  },
  {
    idleBg: 'bg-gradient-to-r from-[#F3EEFF] via-[#F8F4FF] to-[#EDE5FF] border-violet-200/90 hover:border-violet-400',
    activeBg: 'bg-gradient-to-r from-[#E2D6FF] via-[#ECE3FF] to-[#DDD0FF] border-violet-500 ring-2 ring-violet-500/20',
    badgeBg: 'bg-gradient-to-br from-violet-600 to-purple-600 text-white',
    pillBg: 'bg-violet-100/90 text-violet-900 border-violet-300',
  },
  {
    idleBg: 'bg-gradient-to-r from-[#ECFEFF] via-[#F2FEFF] to-[#E2FAFD] border-cyan-200/90 hover:border-cyan-400',
    activeBg: 'bg-gradient-to-r from-[#CFFAFE] via-[#E0FCFF] to-[#C8F7FC] border-cyan-500 ring-2 ring-cyan-500/20',
    badgeBg: 'bg-gradient-to-br from-cyan-600 to-sky-600 text-white',
    pillBg: 'bg-cyan-100/90 text-cyan-900 border-cyan-300',
  },
  {
    idleBg: 'bg-gradient-to-r from-[#FFF1F5] via-[#FFF6F9] to-[#FFE9F0] border-rose-200/90 hover:border-rose-400',
    activeBg: 'bg-gradient-to-r from-[#FFD9E4] via-[#FFE6EE] to-[#FFD2DF] border-rose-500 ring-2 ring-rose-500/20',
    badgeBg: 'bg-gradient-to-br from-rose-600 to-pink-600 text-white',
    pillBg: 'bg-rose-100/90 text-rose-900 border-rose-300',
  },
];

const DEFAULT_CA_CATEGORIES: Array<{ id: string; label: string; desc: string; activeBg: string; idleBg: string }> = [
  {
    id: 'state',
    label: 'State Affairs',
    desc: 'State schemes, policies & regional updates',
    activeBg: 'bg-gradient-to-br from-teal-600 to-emerald-600 text-white border-teal-700 shadow-sm',
    idleBg: 'bg-gradient-to-br from-[#E6FCF5] to-[#F2FEF9] text-teal-950 border-teal-300/90 hover:border-teal-500',
  },
  {
    id: 'national',
    label: 'National Affairs',
    desc: 'India polity, economy, science & summits',
    activeBg: 'bg-gradient-to-br from-indigo-600 to-violet-600 text-white border-indigo-700 shadow-sm',
    idleBg: 'bg-gradient-to-br from-[#EBF0FF] to-[#F4F6FF] text-indigo-950 border-indigo-300/90 hover:border-indigo-500',
  },
  {
    id: 'international',
    label: 'International',
    desc: 'Global indices, treaties & world events',
    activeBg: 'bg-gradient-to-br from-sky-600 to-blue-600 text-white border-sky-700 shadow-sm',
    idleBg: 'bg-gradient-to-br from-[#E6F6FF] to-[#F2FAFF] text-sky-950 border-sky-300/90 hover:border-sky-500',
  },
  {
    id: 'education_jobs',
    label: 'Education & Jobs',
    desc: 'Recruitments, committees & portals',
    activeBg: 'bg-gradient-to-br from-amber-600 to-orange-600 text-white border-amber-700 shadow-sm',
    idleBg: 'bg-gradient-to-br from-[#FFF4D6] to-[#FFF9EB] text-amber-950 border-amber-300/90 hover:border-amber-500',
  },
];

function formatCategoryLabel(cat: string): string {
  const found = DEFAULT_CA_CATEGORIES.find((c) => c.id.toLowerCase() === cat.toLowerCase());
  if (found) return found.label;
  return cat
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export default function MockTestQuestionSourcePicker({
  syllabus,
  countMaps,
  currentAffairs,
  appId,
  selection,
  targetQuestionCount,
  onChange,
  compact = false,
  defaultTab = 'syllabus',
}: MockTestQuestionSourcePickerProps) {
  const [activeTab, setActiveTab] = useState<'syllabus' | 'current_affairs'>(defaultTab);

  // Active Current Affairs items for this app
  const activeCaItems = useMemo(() => {
    return (currentAffairs || []).filter((item) => {
      if (!item || !item.id || !item.title || !item.content) return false;
      if (item.status === 'disabled' || item.status === 'draft') return false;
      const appMatch =
        !appId ||
        !item.appIds ||
        item.appIds.length === 0 ||
        item.appIds.includes(appId) ||
        item.appIds.includes('all');
      return appMatch;
    });
  }, [currentAffairs, appId]);

  // Available CA categories (standard + any custom ones in DB)
  const caCategoryList = useMemo(() => {
    const counts: Record<string, number> = {};
    activeCaItems.forEach((item) => {
      const key = (item.category || 'general').toLowerCase();
      counts[key] = (counts[key] || 0) + 1;
    });

    const knownIds = new Set(DEFAULT_CA_CATEGORIES.map((c) => c.id));
    const extras = Object.keys(counts)
      .filter((k) => !knownIds.has(k))
      .map((k) => ({
        id: k,
        label: formatCategoryLabel(k),
        desc: 'Special current affairs category',
        activeBg: 'bg-gradient-to-br from-violet-600 to-purple-600 text-white border-violet-700 shadow-sm',
        idleBg: 'bg-gradient-to-br from-[#F1EAFF] to-[#F7F3FF] text-violet-950 border-violet-300/90 hover:border-violet-500',
      }));

    return [...DEFAULT_CA_CATEGORIES, ...extras].map((cat) => ({
      ...cat,
      count: counts[cat.id.toLowerCase()] || 0,
    }));
  }, [activeCaItems]);

  // Available CA months
  const caMonthList = useMemo(() => {
    const counts: Record<string, number> = {};
    activeCaItems.forEach((item) => {
      if (item.month) {
        counts[item.month] = (counts[item.month] || 0) + 1;
      }
    });
    return Object.entries(counts).map(([month, count]) => ({ month, count }));
  }, [activeCaItems]);

  // Matched CA count for current selection
  const matchedCaCount = useMemo(() => {
    const hasMonths = selection.caMonths.length > 0;
    const hasCats = selection.caCategories.length > 0;
    if (!hasMonths && !hasCats) return 0;

    const lowerCats = selection.caCategories.map((c) => c.toLowerCase());
    return activeCaItems.filter((item) => {
      if (hasMonths) {
        const monthMatch =
          selection.caMonths.includes(item.month) ||
          selection.caMonths.some((m) => item.publishedDate?.includes(m));
        if (!monthMatch) return false;
      }
      if (hasCats) {
        const cat = (item.category || 'general').toLowerCase();
        if (!lowerCats.includes(cat)) return false;
      }
      return true;
    }).length;
  }, [activeCaItems, selection.caMonths, selection.caCategories]);

  const hasCaSelected = selection.caCategories.length > 0 || selection.caMonths.length > 0;
  const hasSyllabusSelected = selection.subjectIds.length > 0;

  // Syllabus Toggle Handlers
  const handleToggleSubject = (sId: string) => {
    const subj = syllabus.find((s) => s.id === sId);
    const subjUnitIds = (subj?.units || []).map((u) => u.id);
    const subjTopicIds = (subj?.units || []).flatMap((u) => (u.topics || []).map((t) => t.id));
    const exists = selection.subjectIds.includes(sId);

    if (exists) {
      onChange({
        ...selection,
        subjectIds: selection.subjectIds.filter((id) => id !== sId),
        unitIds: selection.unitIds.filter((id) => !subjUnitIds.includes(id)),
        topicIds: selection.topicIds.filter((id) => !subjTopicIds.includes(id)),
      });
    } else {
      onChange({
        ...selection,
        subjectIds: [...selection.subjectIds, sId],
      });
    }
  };

  const handleSelectAllSubjects = () => {
    const allIds = syllabus.map((s) => s.id);
    const allSelected = allIds.length > 0 && allIds.every((id) => selection.subjectIds.includes(id));

    if (allSelected) {
      onChange({
        ...selection,
        subjectIds: [],
        unitIds: [],
        topicIds: [],
      });
    } else {
      onChange({
        ...selection,
        subjectIds: allIds,
      });
    }
  };

  const handleToggleUnit = (uId: string) => {
    const parentSubj = syllabus.find((s) => (s.units || []).some((u) => u.id === uId));
    const unitObj = parentSubj?.units?.find((u) => u.id === uId);
    const unitTopicIds = (unitObj?.topics || []).map((t) => t.id);
    const exists = selection.unitIds.includes(uId);

    if (exists) {
      onChange({
        ...selection,
        unitIds: selection.unitIds.filter((id) => id !== uId),
        topicIds: selection.topicIds.filter((id) => !unitTopicIds.includes(id)),
      });
    } else {
      onChange({
        ...selection,
        unitIds: [...selection.unitIds, uId],
      });
    }
  };

  const handleSelectAllUnitsInSubject = (subjectId: string) => {
    const subj = syllabus.find((s) => s.id === subjectId);
    if (!subj) return;
    const subjUnitIds = (subj.units || []).map((u) => u.id);
    const allSelected = subjUnitIds.length > 0 && subjUnitIds.every((id) => selection.unitIds.includes(id));

    if (allSelected) {
      const subjTopicIds = (subj.units || []).flatMap((u) => (u.topics || []).map((t) => t.id));
      onChange({
        ...selection,
        unitIds: selection.unitIds.filter((id) => !subjUnitIds.includes(id)),
        topicIds: selection.topicIds.filter((id) => !subjTopicIds.includes(id)),
      });
    } else {
      onChange({
        ...selection,
        unitIds: Array.from(new Set([...selection.unitIds, ...subjUnitIds])),
      });
    }
  };

  const handleToggleTopic = (tId: string) => {
    const exists = selection.topicIds.includes(tId);
    onChange({
      ...selection,
      topicIds: exists ? selection.topicIds.filter((id) => id !== tId) : [...selection.topicIds, tId],
    });
  };

  const handleSelectAllTopicsInUnit = (subjectId: string, unitId: string) => {
    const subj = syllabus.find((s) => s.id === subjectId);
    const unit = subj?.units?.find((u) => u.id === unitId);
    if (!unit) return;
    const unitTopicIds = (unit.topics || []).map((t) => t.id);
    const allSelected = unitTopicIds.length > 0 && unitTopicIds.every((id) => selection.topicIds.includes(id));

    if (allSelected) {
      onChange({
        ...selection,
        topicIds: selection.topicIds.filter((id) => !unitTopicIds.includes(id)),
      });
    } else {
      onChange({
        ...selection,
        topicIds: Array.from(new Set([...selection.topicIds, ...unitTopicIds])),
      });
    }
  };

  const handleSubjectTargetCountChange = (sId: string, val: number) => {
    onChange({
      ...selection,
      subjectQuestionCounts: {
        ...selection.subjectQuestionCounts,
        [sId]: Math.max(1, val),
      },
    });
  };

  // Current Affairs Toggle Handlers
  const handleToggleCaCategory = (catId: string) => {
    const exists = selection.caCategories.includes(catId);
    const nextCats = exists
      ? selection.caCategories.filter((c) => c !== catId)
      : [...selection.caCategories, catId];
    const nextCount =
      selection.caQuestionCount > 0
        ? selection.caQuestionCount
        : Math.min(targetQuestionCount, Math.max(1, Math.min(10, targetQuestionCount)));
    onChange({
      ...selection,
      caCategories: nextCats,
      caQuestionCount: nextCount,
    });
  };

  const handleToggleCaMonth = (month: string) => {
    const exists = selection.caMonths.includes(month);
    const nextMonths = exists
      ? selection.caMonths.filter((m) => m !== month)
      : [...selection.caMonths, month];
    const nextCount =
      selection.caQuestionCount > 0
        ? selection.caQuestionCount
        : Math.min(targetQuestionCount, Math.max(1, Math.min(10, targetQuestionCount)));
    onChange({
      ...selection,
      caMonths: nextMonths,
      caQuestionCount: nextCount,
    });
  };

  const handleClearSources = () => {
    onChange({
      subjectIds: [],
      unitIds: [],
      topicIds: [],
      subjectQuestionCounts: {},
      caCategories: [],
      caMonths: [],
      caQuestionCount: Math.min(10, Math.max(1, targetQuestionCount)),
    });
  };

  const allSubjectsSelected =
    syllabus.length > 0 && syllabus.every((s) => selection.subjectIds.includes(s.id));

  return (
    <div className="space-y-3">
      {/* 1. Properly Arranged 2-Column Source Mode Selector Cards */}
      <div className="grid grid-cols-2 gap-2 sm:gap-3">
        {/* Card A: Syllabus Subjects */}
        <button
          type="button"
          onClick={() => setActiveTab('syllabus')}
          className={`p-2.5 sm:p-3 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between gap-2 ${
            activeTab === 'syllabus'
              ? 'bg-gradient-to-br from-indigo-600 via-indigo-700 to-violet-700 text-white border-indigo-700 ring-2 ring-indigo-500/30 shadow-sm'
              : 'bg-gradient-to-br from-[#EEF4FF] via-[#F4F7FF] to-[#E8F0FF] text-indigo-950 border-indigo-300/90 hover:border-indigo-500'
          }`}
        >
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
            <div
              className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                activeTab === 'syllabus'
                  ? 'bg-white/20 text-white'
                  : 'bg-indigo-600 text-white'
              }`}
            >
              <BookOpen className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs sm:text-sm font-black leading-tight">
                Syllabus Subjects
              </div>
              <div
                className={`text-[10px] sm:text-[11px] font-bold leading-tight mt-0.5 ${
                  activeTab === 'syllabus' ? 'text-indigo-100' : 'text-indigo-800/80'
                }`}
              >
                {selection.subjectIds.length > 0
                  ? `${selection.subjectIds.length} of ${syllabus.length} Selected`
                  : `${syllabus.length} Subjects · ${countMaps.totalForStage} Qs`}
              </div>
            </div>
          </div>

          <span
            className={`px-2 py-0.5 rounded-md text-[10px] font-black tabular-nums shrink-0 ${
              activeTab === 'syllabus'
                ? 'bg-white text-indigo-900'
                : 'bg-indigo-100 text-indigo-900 border border-indigo-300'
            }`}
          >
            {selection.subjectIds.length > 0 ? `${selection.subjectIds.length} Picked` : 'All'}
          </span>
        </button>

        {/* Card B: Current Affairs */}
        <button
          type="button"
          onClick={() => setActiveTab('current_affairs')}
          className={`p-2.5 sm:p-3 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between gap-2 ${
            activeTab === 'current_affairs'
              ? 'bg-gradient-to-br from-amber-500 via-amber-600 to-orange-600 text-white border-amber-700 ring-2 ring-amber-500/30 shadow-sm'
              : 'bg-gradient-to-br from-[#FFF4D8] via-[#FFF9EB] to-[#FFEDD0] text-amber-950 border-amber-300/90 hover:border-amber-500'
          }`}
        >
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
            <div
              className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                activeTab === 'current_affairs'
                  ? 'bg-white/20 text-white'
                  : 'bg-amber-600 text-white'
              }`}
            >
              <Newspaper className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs sm:text-sm font-black leading-tight">
                Current Affairs
              </div>
              <div
                className={`text-[10px] sm:text-[11px] font-bold leading-tight mt-0.5 ${
                  activeTab === 'current_affairs' ? 'text-amber-100' : 'text-amber-900/80'
                }`}
              >
                {hasCaSelected
                  ? `${matchedCaCount} Matched Qs`
                  : `${activeCaItems.length} Articles · Optional`}
              </div>
            </div>
          </div>

          <span
            className={`px-2 py-0.5 rounded-md text-[10px] font-black tabular-nums shrink-0 ${
              activeTab === 'current_affairs'
                ? 'bg-white text-amber-950'
                : 'bg-amber-100 text-amber-950 border border-amber-300'
            }`}
          >
            {hasCaSelected
              ? `${selection.caCategories.length + selection.caMonths.length} Picked`
              : 'Pick'}
          </span>
        </button>
      </div>

      {/* 2. Clean Action & Status Bar */}
      <div className="px-3 py-2 rounded-xl bg-gradient-to-r from-[#EBF3FF] via-[#F2F7FF] to-[#E8FAF5] border border-sky-200/90 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[11px] sm:text-xs font-bold text-slate-800 min-w-0">
          <Sparkles className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
          <span className="leading-snug">
            {activeTab === 'syllabus' ? (
              hasSyllabusSelected ? (
                <>
                  Selected{' '}
                  <strong className="text-indigo-900">
                    {selection.subjectIds.length}{' '}
                    {selection.subjectIds.length === 1 ? 'Subject' : 'Subjects'}
                  </strong>
                  {selection.unitIds.length > 0 && ` · ${selection.unitIds.length} Units`}
                  {selection.topicIds.length > 0 && ` · ${selection.topicIds.length} Topics`}
                </>
              ) : (
                <>
                  Default: <strong className="text-indigo-900">Full Syllabus Mixed</strong> (or tap any subject below to filter)
                </>
              )
            ) : hasCaSelected ? (
              <>
                Current Affairs Active:{' '}
                <strong className="text-amber-900 tabular-nums">{matchedCaCount} Qs</strong> matched
              </>
            ) : (
              <>
                Tap any <strong className="text-amber-900">Category</strong> or{' '}
                <strong className="text-amber-900">Month</strong> below to include Current Affairs MCQs
              </>
            )}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0 ml-auto">
          {activeTab === 'syllabus' && syllabus.length > 0 && (
            <button
              type="button"
              onClick={handleSelectAllSubjects}
              className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-indigo-50 border border-indigo-300 text-[11px] font-extrabold text-indigo-950 flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors shadow-2xs"
            >
              {allSubjectsSelected ? (
                <CheckSquare className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
              ) : (
                <Square className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
              )}
              <span>{allSubjectsSelected ? 'Unselect All' : 'Select All Subjects'}</span>
            </button>
          )}

          {(hasSyllabusSelected || hasCaSelected) && (
            <button
              type="button"
              onClick={handleClearSources}
              className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-rose-50 border border-rose-300 text-[11px] font-extrabold text-rose-700 flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors shadow-2xs"
            >
              <RotateCcw className="w-3 h-3 shrink-0" />
              <span>Clear Selection</span>
            </button>
          )}
        </div>
      </div>

      {/* TAB 1: SYLLABUS SUBJECTS -> UNITS -> TOPICS */}
      {activeTab === 'syllabus' && (
        <div className="space-y-2">
          {syllabus.length === 0 ? (
            <div className="p-4 rounded-xl bg-gradient-to-r from-[#FFF8EB] to-[#FEF2DC] border border-amber-300 text-xs font-bold text-amber-950">
              No syllabus subjects found for this stage. Questions will be drawn from the full available question bank ({countMaps.totalForStage} Qs).
            </div>
          ) : (
            <div className={compact ? 'space-y-2' : 'space-y-2.5'}>
              {syllabus.map((subject, sIdx) => {
                const isSubjectSelected = selection.subjectIds.includes(subject.id);
                const subjectUnits = subject.units || [];
                const subjectQCount = countMaps.bySubject[subject.id] || 0;
                const selectedUnitsInSubjCount = subjectUnits.filter((u) =>
                  selection.unitIds.includes(u.id)
                ).length;
                const allSubjUnitsSelected =
                  subjectUnits.length > 0 && selectedUnitsInSubjCount === subjectUnits.length;
                const palette = SUBJECT_CARD_PALETTES[sIdx % SUBJECT_CARD_PALETTES.length];

                const defaultSubjAlloc = Math.max(
                  1,
                  Math.ceil(
                    Math.max(1, targetQuestionCount - (hasCaSelected ? selection.caQuestionCount : 0)) /
                      Math.max(1, selection.subjectIds.length)
                  )
                );

                return (
                  <div
                    key={subject.id}
                    className={`rounded-xl border transition-all overflow-hidden shadow-2xs ${
                      isSubjectSelected ? palette.activeBg : palette.idleBg
                    }`}
                  >
                    {/* Subject Header */}
                    <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 px-3 py-2.5">
                      <button
                        type="button"
                        onClick={() => handleToggleSubject(subject.id)}
                        className="flex-1 flex items-start sm:items-center gap-2.5 text-left min-w-0 cursor-pointer"
                      >
                        <div
                          className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 border transition-all font-extrabold text-[11px] tabular-nums mt-0.5 sm:mt-0 ${
                            isSubjectSelected
                              ? `${palette.badgeBg} border-transparent shadow-2xs`
                              : 'bg-white/95 border-slate-300 text-slate-800'
                          }`}
                        >
                          {isSubjectSelected ? (
                            <Check className="w-3.5 h-3.5 stroke-[3]" />
                          ) : (
                            <span>{sIdx + 1}</span>
                          )}
                        </div>

                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="text-xs sm:text-sm font-black text-slate-900 leading-snug break-words">
                            {subject.name}
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold text-slate-700 tabular-nums">
                            <span className="px-2 py-0.5 rounded-md bg-white/85 border border-slate-200/90 text-slate-800">
                              {subjectUnits.length} {subjectUnits.length === 1 ? 'Unit' : 'Units'}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-md border text-[10px] font-extrabold ${palette.pillBg}`}
                            >
                              {subjectQCount} Qs Available
                            </span>
                            {isSubjectSelected && (
                              <span className="text-[10px] font-extrabold text-emerald-900 bg-emerald-100 border border-emerald-300 px-2 py-0.5 rounded-md">
                                {selectedUnitsInSubjCount > 0
                                  ? `${selectedUnitsInSubjCount} Units Picked`
                                  : 'All Units Included'}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-1 text-[11px] font-extrabold text-slate-700 shrink-0 self-center">
                          <span className="px-2 py-1 rounded-lg bg-white/85 border border-slate-200/90 text-[10px] font-extrabold text-slate-800 flex items-center gap-1">
                            <span>{isSubjectSelected ? 'Units' : 'Pick'}</span>
                            {isSubjectSelected ? (
                              <ChevronDown className="w-3.5 h-3.5 text-slate-900 shrink-0" />
                            ) : (
                              <ChevronRight className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                            )}
                          </span>
                        </div>
                      </button>

                      {/* Per-subject target Q allocation when multiple subjects are selected */}
                      {isSubjectSelected && selection.subjectIds.length > 1 && (
                        <div className="flex items-center gap-1.5 shrink-0 pl-2.5 border-l border-slate-300/80">
                          <span className="text-[11px] font-extrabold text-slate-900">
                            Qs:
                          </span>
                          <input
                            type="number"
                            min={1}
                            max={200}
                            value={selection.subjectQuestionCounts[subject.id] || defaultSubjAlloc}
                            onClick={(e) => e.stopPropagation()}
                            onChange={(e) =>
                              handleSubjectTargetCountChange(subject.id, Number(e.target.value) || 1)
                            }
                            aria-label={`Target questions for ${subject.name}`}
                            className="w-13 px-1.5 py-1 text-center text-xs font-extrabold tabular-nums bg-white border-2 border-indigo-400 rounded-lg text-slate-900 focus:outline-none focus:border-indigo-600 shadow-2xs"
                          />
                        </div>
                      )}
                    </div>

                    {/* Inline Cascading Units */}
                    <AnimatePresence initial={false}>
                      {isSubjectSelected && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.16 }}
                          className="border-t border-indigo-200/80 bg-gradient-to-b from-white/95 to-[#F4F8FF] px-3 py-2.5 space-y-2"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-[11px] font-extrabold text-emerald-950">
                              Select Units in {subject.name}{' '}
                              <span className="font-semibold text-slate-600">
                                ({selectedUnitsInSubjCount > 0
                                  ? `${selectedUnitsInSubjCount} selected`
                                  : 'All units included by default'})
                              </span>
                            </span>
                            {subjectUnits.length > 0 && (
                              <button
                                type="button"
                                onClick={() => handleSelectAllUnitsInSubject(subject.id)}
                                className="px-2.5 py-1 rounded-lg bg-emerald-100 hover:bg-emerald-200 border border-emerald-300 text-[10px] font-extrabold text-emerald-950 cursor-pointer shrink-0 whitespace-nowrap transition-colors"
                              >
                                {allSubjUnitsSelected ? 'Clear Units' : 'Select All Units'}
                              </button>
                            )}
                          </div>

                          {subjectUnits.length === 0 ? (
                            <p className="text-xs text-slate-600 bg-slate-100/70 rounded-lg p-2">
                              No separate units configured under this subject. All subject questions are included automatically.
                            </p>
                          ) : (
                            <div className="space-y-1.5">
                              {subjectUnits.map((unit, uIdx) => {
                                const isUnitSelected = selection.unitIds.includes(unit.id);
                                const unitTopics = unit.topics || [];
                                const unitQCount = countMaps.byUnit[unit.id] || 0;
                                const selectedTopicsInUnitCount = unitTopics.filter((t) =>
                                  selection.topicIds.includes(t.id)
                                ).length;
                                const allUnitTopicsSelected =
                                  unitTopics.length > 0 &&
                                  selectedTopicsInUnitCount === unitTopics.length;

                                return (
                                  <div
                                    key={unit.id}
                                    className={`rounded-xl border transition-all overflow-hidden ${
                                      isUnitSelected
                                        ? 'border-emerald-500 bg-gradient-to-r from-[#D9FCE8] via-[#E8FDF1] to-[#DDF9EC] shadow-2xs'
                                        : 'border-emerald-200/90 bg-gradient-to-r from-[#F2FDF7] to-[#F7FEFA] hover:border-emerald-400'
                                    }`}
                                  >
                                    {/* Unit Row */}
                                    <button
                                      type="button"
                                      onClick={() => handleToggleUnit(unit.id)}
                                      className="w-full px-3 py-2 flex items-start sm:items-center justify-between gap-2 text-left cursor-pointer"
                                    >
                                      <div className="flex items-start sm:items-center gap-2 min-w-0 flex-1">
                                        <div
                                          className={`w-4 h-4 rounded-md flex items-center justify-center shrink-0 border transition-colors mt-0.5 sm:mt-0 ${
                                            isUnitSelected
                                              ? 'bg-emerald-600 border-emerald-700 text-white'
                                              : 'bg-white border-emerald-300 text-transparent'
                                          }`}
                                        >
                                          <Check className="w-2.5 h-2.5 stroke-[3]" />
                                        </div>
                                        <span className="text-xs font-extrabold text-slate-900 leading-snug break-words">
                                          Unit {uIdx + 1}: {unit.name}
                                        </span>
                                      </div>

                                      <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-700 tabular-nums shrink-0 self-center">
                                        <span className="hidden sm:inline">{unitTopics.length} Topics</span>
                                        <span className="px-1.5 py-0.5 rounded bg-white/90 border border-emerald-300 text-emerald-900 font-extrabold">
                                          {unitQCount} Qs
                                        </span>
                                        {isUnitSelected ? (
                                          <ChevronDown className="w-3.5 h-3.5 text-emerald-800" />
                                        ) : (
                                          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                                        )}
                                      </div>
                                    </button>

                                    {/* Inline Cascading Topics */}
                                    <AnimatePresence initial={false}>
                                      {isUnitSelected && (
                                        <motion.div
                                          initial={{ opacity: 0, height: 0 }}
                                          animate={{ opacity: 1, height: 'auto' }}
                                          exit={{ opacity: 0, height: 0 }}
                                          transition={{ duration: 0.14 }}
                                          className="border-t border-emerald-300/80 bg-gradient-to-b from-white/95 to-[#F2F9FF] px-3 py-2.5 space-y-2"
                                        >
                                          <div className="flex flex-wrap items-center justify-between gap-2">
                                            <span className="text-[11px] font-extrabold text-sky-950">
                                              Topics in Unit {uIdx + 1} ·{' '}
                                              <span className="font-semibold text-slate-600">
                                                {selectedTopicsInUnitCount > 0
                                                  ? `${selectedTopicsInUnitCount} selected`
                                                  : 'All topics included'}
                                              </span>
                                            </span>
                                            {unitTopics.length > 0 && (
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  handleSelectAllTopicsInUnit(subject.id, unit.id)
                                                }
                                                className="px-2 py-0.5 rounded-md bg-sky-100 hover:bg-sky-200 border border-sky-300 text-[10px] font-extrabold text-sky-900 cursor-pointer shrink-0 whitespace-nowrap"
                                              >
                                                {allUnitTopicsSelected
                                                  ? 'Clear Topics'
                                                  : 'Select All Topics'}
                                              </button>
                                            )}
                                          </div>

                                          {unitTopics.length === 0 ? (
                                            <p className="text-[11px] text-slate-600">
                                              No sub-topics listed. All questions in this unit are included.
                                            </p>
                                          ) : (
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                                              {unitTopics.map((topic) => {
                                                const isTopicSelected = selection.topicIds.includes(topic.id);
                                                const topicQCount = countMaps.byTopic[topic.id] || 0;
                                                return (
                                                  <button
                                                    key={topic.id}
                                                    type="button"
                                                    onClick={() => handleToggleTopic(topic.id)}
                                                    className={`px-2.5 py-2 rounded-lg border text-left flex items-start justify-between gap-2 transition-all cursor-pointer ${
                                                      isTopicSelected
                                                        ? 'bg-gradient-to-r from-[#D8EEFF] to-[#E6F4FF] border-sky-500 text-sky-950 font-extrabold shadow-2xs'
                                                        : 'bg-gradient-to-r from-[#F4F9FF] to-[#F9FCFF] border-sky-200/90 text-slate-800 hover:border-sky-400 font-semibold'
                                                    }`}
                                                  >
                                                    <div className="flex items-start gap-2 min-w-0">
                                                      <div
                                                        className={`w-4 h-4 rounded flex items-center justify-center shrink-0 border mt-0.5 ${
                                                          isTopicSelected
                                                            ? 'bg-sky-600 border-sky-700 text-white'
                                                            : 'bg-white border-sky-300 text-transparent'
                                                        }`}
                                                      >
                                                        <Check className="w-2.5 h-2.5 stroke-[3]" />
                                                      </div>
                                                      <span className="text-[11px] leading-snug break-words">
                                                        {topic.name}
                                                      </span>
                                                    </div>
                                                    <span className="text-[10px] font-extrabold text-sky-900 bg-white/90 px-1.5 py-0.5 rounded border border-sky-200 tabular-nums shrink-0">
                                                      {topicQCount} Qs
                                                    </span>
                                                  </button>
                                                );
                                              })}
                                            </div>
                                          )}
                                        </motion.div>
                                      )}
                                    </AnimatePresence>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: CURRENT AFFAIRS CATEGORIES & MONTHS */}
      {activeTab === 'current_affairs' && (
        <div className="rounded-xl bg-gradient-to-br from-[#FFF3D1] via-[#FFF9E8] to-[#FFEDD5] border border-amber-300/90 p-3 sm:p-4 space-y-3.5 shadow-2xs">
          {/* Top Summary & CA Question Count Control */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-2.5 rounded-xl bg-white/85 border border-amber-300/80">
            <div className="space-y-0.5">
              <h4 className="text-xs sm:text-sm font-black text-amber-950">
                Current Affairs Question Bank
              </h4>
              <p className="text-[11px] font-semibold text-amber-900/85">
                Matched Pool:{' '}
                <strong className="text-amber-950 font-black tabular-nums">
                  {matchedCaCount} Qs
                </strong>{' '}
                (out of {activeCaItems.length} published Current Affairs items)
              </p>
            </div>

            {hasCaSelected && hasSyllabusSelected && (
              <div className="flex items-center justify-between sm:justify-end gap-2 bg-[#FFF8E7] px-3 py-1.5 rounded-xl border border-amber-400">
                <label className="text-[11px] font-extrabold text-amber-950 whitespace-nowrap">
                  CA Questions in Paper:
                </label>
                <input
                  type="number"
                  min={1}
                  max={Math.max(1, targetQuestionCount)}
                  value={selection.caQuestionCount}
                  onChange={(e) =>
                    onChange({
                      ...selection,
                      caQuestionCount: Math.max(
                        1,
                        Math.min(targetQuestionCount, Number(e.target.value) || 1)
                      ),
                    })
                  }
                  className="w-14 px-2 py-0.5 bg-white border border-amber-400 rounded-lg text-xs font-black text-center text-slate-900 tabular-nums focus:outline-none focus:border-amber-600"
                />
              </div>
            )}

            {hasCaSelected && !hasSyllabusSelected && (
              <span className="px-2.5 py-1 rounded-lg bg-amber-600 text-white text-[11px] font-extrabold tabular-nums shadow-2xs self-start sm:self-center">
                All {targetQuestionCount} Qs from Current Affairs
              </span>
            )}
          </div>

          {/* 1. Current Affairs Categories in a Clean 2x2 Grid */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-amber-950">
                1. Select Current Affairs Categories
              </span>
              <span className="text-[10px] font-extrabold text-amber-900 bg-amber-100 px-2 py-0.5 rounded-md border border-amber-300">
                {selection.caCategories.length > 0
                  ? `${selection.caCategories.length} Selected`
                  : 'Tap to Select'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {caCategoryList.map((cat) => {
                const active = selection.caCategories.includes(cat.id);
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => handleToggleCaCategory(cat.id)}
                    className={`p-2.5 sm:p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                      active ? cat.activeBg : cat.idleBg
                    }`}
                  >
                    <div className="flex items-start justify-between gap-1.5 w-full">
                      <span className="text-xs sm:text-sm font-black leading-snug break-words">
                        {cat.label}
                      </span>
                      <div
                        className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 border ${
                          active
                            ? 'bg-white text-slate-900 border-white'
                            : 'bg-white/90 border-slate-300 text-transparent'
                        }`}
                      >
                        <Check className="w-3 h-3 stroke-[3]" />
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-1.5 w-full pt-1 border-t border-current/10">
                      <span
                        className={`text-[10px] leading-tight line-clamp-1 ${
                          active ? 'text-white/90 font-semibold' : 'text-slate-600 font-semibold'
                        }`}
                      >
                        {cat.desc}
                      </span>
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-black tabular-nums shrink-0 ${
                          active
                            ? 'bg-white/20 text-white'
                            : 'bg-white/95 text-slate-900 border border-slate-200'
                        }`}
                      >
                        {cat.count} Qs
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Current Affairs Months in a Clean 2-Column / 4-Column Grid */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-amber-950 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                <span>2. Select Monthly Archives (Optional)</span>
              </span>
              {selection.caMonths.length > 0 && (
                <span className="text-[10px] font-extrabold text-amber-900 bg-amber-100 px-2 py-0.5 rounded-md border border-amber-300">
                  {selection.caMonths.length} Months
                </span>
              )}
            </div>

            {caMonthList.length === 0 ? (
              <p className="text-[11px] font-semibold text-amber-950 bg-white/90 rounded-xl border border-amber-300 px-3 py-2.5">
                No monthly archives found for this exam yet. You can still select categories above or publish Current Affairs entries in Admin Panel.
              </p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                {caMonthList.map(({ month, count }) => {
                  const active = selection.caMonths.includes(month);
                  return (
                    <button
                      key={month}
                      type="button"
                      onClick={() => handleToggleCaMonth(month)}
                      className={`px-3 py-2 rounded-xl border text-xs font-extrabold transition-all cursor-pointer flex items-center justify-between gap-2 ${
                        active
                          ? 'bg-gradient-to-r from-amber-600 to-orange-600 border-amber-700 text-white shadow-2xs'
                          : 'bg-white/95 border-amber-300 text-amber-950 hover:border-amber-500'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        <div
                          className={`w-4 h-4 rounded flex items-center justify-center shrink-0 border ${
                            active
                              ? 'bg-white text-amber-900 border-white'
                              : 'bg-amber-50 border-amber-300 text-transparent'
                          }`}
                        >
                          <Check className="w-2.5 h-2.5 stroke-[3]" />
                        </div>
                        <span className="truncate">{month}</span>
                      </div>
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-black tabular-nums shrink-0 ${
                          active ? 'bg-white/20 text-white' : 'bg-amber-100 text-amber-900'
                        }`}
                      >
                        {count} Qs
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
