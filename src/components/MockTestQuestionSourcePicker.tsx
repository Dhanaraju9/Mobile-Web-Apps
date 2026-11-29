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

const DEFAULT_CA_CATEGORIES: Array<{ id: string; label: string; activeBg: string; idleBg: string }> = [
  { id: 'state', label: 'State Affairs', activeBg: 'bg-teal-600 text-white border-teal-700', idleBg: 'bg-[#F0FDFA] text-teal-900 border-teal-200 hover:border-teal-400' },
  { id: 'national', label: 'National', activeBg: 'bg-indigo-600 text-white border-indigo-700', idleBg: 'bg-[#EEF2FF] text-indigo-900 border-indigo-200 hover:border-indigo-400' },
  { id: 'international', label: 'International', activeBg: 'bg-sky-600 text-white border-sky-700', idleBg: 'bg-[#F0F9FF] text-sky-900 border-sky-200 hover:border-sky-400' },
  { id: 'education_jobs', label: 'Education & Jobs', activeBg: 'bg-amber-600 text-white border-amber-700', idleBg: 'bg-[#FFFBEB] text-amber-900 border-amber-200 hover:border-amber-400' },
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
        activeBg: 'bg-violet-600 text-white border-violet-700',
        idleBg: 'bg-[#F5F3FF] text-violet-900 border-violet-200 hover:border-violet-400',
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
      {/* Compact Source Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 border border-slate-200">
          <button
            type="button"
            onClick={() => setActiveTab('syllabus')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'syllabus'
                ? 'bg-indigo-600 text-white shadow-2xs'
                : 'text-slate-700 hover:bg-white'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5 shrink-0" />
            <span>Subjects, Units & Topics</span>
            {selection.subjectIds.length > 0 && (
              <span className="tabular-nums opacity-90">({selection.subjectIds.length})</span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('current_affairs')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'current_affairs'
                ? 'bg-amber-600 text-white shadow-2xs'
                : 'text-slate-700 hover:bg-white'
            }`}
          >
            <Newspaper className="w-3.5 h-3.5 shrink-0" />
            <span>Current Affairs</span>
            {hasCaSelected && (
              <span className="tabular-nums opacity-90">
                ({selection.caCategories.length + selection.caMonths.length})
              </span>
            )}
          </button>
        </div>

        <div className="flex items-center gap-2">
          {activeTab === 'syllabus' && syllabus.length > 0 && (
            <button
              type="button"
              onClick={handleSelectAllSubjects}
              className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-[11px] font-bold text-slate-700 flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
            >
              {allSubjectsSelected ? (
                <CheckSquare className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
              ) : (
                <Square className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              )}
              <span>{allSubjectsSelected ? 'Deselect All' : 'Select All'}</span>
            </button>
          )}

          {(hasSyllabusSelected || hasCaSelected) && (
            <button
              type="button"
              onClick={handleClearSources}
              className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-rose-50 border border-slate-200 hover:border-rose-200 text-[11px] font-bold text-slate-600 hover:text-rose-700 flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
            >
              <RotateCcw className="w-3 h-3 shrink-0" />
              <span>Clear</span>
            </button>
          )}
        </div>
      </div>

      {/* TAB 1: SYLLABUS SUBJECTS -> UNITS -> TOPICS */}
      {activeTab === 'syllabus' && (
        <div className="space-y-2">
          {syllabus.length === 0 ? (
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-600">
              No syllabus subjects found for this category. Leave unselected to use the full available question bank ({countMaps.totalForStage} Qs).
            </div>
          ) : (
            <div className={compact ? 'space-y-1.5' : 'space-y-2'}>
              {syllabus.map((subject, sIdx) => {
                const isSubjectSelected = selection.subjectIds.includes(subject.id);
                const subjectUnits = subject.units || [];
                const subjectQCount = countMaps.bySubject[subject.id] || 0;
                const selectedUnitsInSubjCount = subjectUnits.filter((u) =>
                  selection.unitIds.includes(u.id)
                ).length;
                const allSubjUnitsSelected =
                  subjectUnits.length > 0 && selectedUnitsInSubjCount === subjectUnits.length;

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
                    className={`rounded-xl border transition-colors overflow-hidden ${
                      isSubjectSelected
                        ? 'border-indigo-400 bg-[#EEF2FF]'
                        : 'border-slate-200 bg-white hover:border-indigo-300'
                    }`}
                  >
                    {/* Subject Header */}
                    <div className="flex items-center justify-between gap-2 px-3 py-2.5">
                      <button
                        type="button"
                        onClick={() => handleToggleSubject(subject.id)}
                        className="flex-1 flex items-center gap-2.5 text-left min-w-0 cursor-pointer"
                      >
                        <div
                          className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 border transition-colors ${
                            isSubjectSelected
                              ? 'bg-indigo-600 border-indigo-700 text-white'
                              : 'bg-white border-slate-300 text-transparent'
                          }`}
                        >
                          <Check className="w-3 h-3 stroke-[3]" />
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="text-xs sm:text-[13px] font-bold text-slate-900 truncate">
                            {sIdx + 1}. {subject.name}
                          </div>
                          <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-600 tabular-nums">
                            <span>
                              {subjectUnits.length} {subjectUnits.length === 1 ? 'Unit' : 'Units'}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className={subjectQCount > 0 ? 'text-indigo-700 font-semibold' : 'text-slate-500'}>
                              {subjectQCount} Qs
                            </span>
                            {isSubjectSelected && selectedUnitsInSubjCount > 0 && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-emerald-700 font-semibold">
                                  {selectedUnitsInSubjCount} selected
                                </span>
                              </>
                            )}
                          </div>
                        </div>

                        {isSubjectSelected ? (
                          <ChevronDown className="w-4 h-4 text-indigo-700 shrink-0" />
                        ) : (
                          <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                        )}
                      </button>

                      {/* Per-subject target Q allocation when multiple subjects are selected */}
                      {isSubjectSelected && selection.subjectIds.length > 1 && (
                        <div className="flex items-center gap-1.5 shrink-0 pl-2 border-l border-indigo-200">
                          <span className="text-[11px] font-semibold text-slate-600 hidden sm:inline">Qs:</span>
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
                            className="w-12 px-1.5 py-1 text-center text-xs font-bold tabular-nums bg-white border border-indigo-300 rounded-lg text-slate-900 focus:outline-none focus:border-indigo-600"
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
                          className="border-t border-indigo-200 bg-white px-3 py-2.5 space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-bold text-emerald-800">
                              Units in {subject.name} ·{' '}
                              <span className="font-semibold text-slate-600">
                                {selectedUnitsInSubjCount > 0
                                  ? `${selectedUnitsInSubjCount} selected`
                                  : 'All units included'}
                              </span>
                            </span>
                            {subjectUnits.length > 0 && (
                              <button
                                type="button"
                                onClick={() => handleSelectAllUnitsInSubject(subject.id)}
                                className="text-[11px] font-bold text-emerald-700 hover:text-emerald-900 underline cursor-pointer shrink-0 whitespace-nowrap"
                              >
                                {allSubjUnitsSelected ? 'Clear Units' : 'Select All Units'}
                              </button>
                            )}
                          </div>

                          {subjectUnits.length === 0 ? (
                            <p className="text-xs text-slate-500">
                              No units configured under this subject. All subject questions are included.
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
                                    className={`rounded-lg border transition-colors overflow-hidden ${
                                      isUnitSelected
                                        ? 'border-emerald-400 bg-[#ECFDF5]'
                                        : 'border-slate-200 bg-slate-50 hover:border-emerald-300'
                                    }`}
                                  >
                                    {/* Unit Row */}
                                    <button
                                      type="button"
                                      onClick={() => handleToggleUnit(unit.id)}
                                      className="w-full px-2.5 py-2 flex items-center justify-between gap-2 text-left cursor-pointer"
                                    >
                                      <div className="flex items-center gap-2 min-w-0 flex-1">
                                        <div
                                          className={`w-4 h-4 rounded flex items-center justify-center shrink-0 border transition-colors ${
                                            isUnitSelected
                                              ? 'bg-emerald-600 border-emerald-700 text-white'
                                              : 'bg-white border-slate-300 text-transparent'
                                          }`}
                                        >
                                          <Check className="w-2.5 h-2.5 stroke-[3]" />
                                        </div>
                                        <span className="text-xs font-bold text-slate-900 truncate">
                                          Unit {uIdx + 1}: {unit.name}
                                        </span>
                                      </div>

                                      <div className="flex items-center gap-2 text-[11px] font-semibold text-slate-600 tabular-nums shrink-0">
                                        <span>{unitTopics.length} Topics</span>
                                        <span aria-hidden="true">·</span>
                                        <span className="text-emerald-800 font-bold">{unitQCount} Qs</span>
                                        {isUnitSelected ? (
                                          <ChevronDown className="w-3.5 h-3.5 text-emerald-700" />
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
                                          className="border-t border-emerald-200 bg-white px-2.5 py-2 space-y-2"
                                        >
                                          <div className="flex items-center justify-between gap-2">
                                            <span className="text-[11px] font-bold text-sky-800">
                                              Topics ·{' '}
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
                                                className="text-[11px] font-bold text-sky-700 hover:text-sky-900 underline cursor-pointer shrink-0 whitespace-nowrap"
                                              >
                                                {allUnitTopicsSelected
                                                  ? 'Clear Topics'
                                                  : 'Select All Topics'}
                                              </button>
                                            )}
                                          </div>

                                          {unitTopics.length === 0 ? (
                                            <p className="text-[11px] text-slate-500">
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
                                                    className={`px-2.5 py-1.5 rounded-lg border text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                                                      isTopicSelected
                                                        ? 'bg-[#EFF6FF] border-sky-500 text-sky-950 font-bold'
                                                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-sky-300 font-medium'
                                                    }`}
                                                  >
                                                    <div className="flex items-center gap-2 min-w-0">
                                                      <div
                                                        className={`w-3.5 h-3.5 rounded flex items-center justify-center shrink-0 border ${
                                                          isTopicSelected
                                                            ? 'bg-sky-600 border-sky-700 text-white'
                                                            : 'bg-white border-slate-300 text-transparent'
                                                        }`}
                                                      >
                                                        <Check className="w-2.5 h-2.5 stroke-[3]" />
                                                      </div>
                                                      <span className="text-[11px] truncate">{topic.name}</span>
                                                    </div>
                                                    <span className="text-[11px] font-bold text-sky-800 tabular-nums shrink-0">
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
        <div className="rounded-xl bg-[#FFFBEB] border border-amber-200 p-3 sm:p-3.5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="text-xs font-bold text-slate-900">
                Current Affairs Categories & Monthly Archives
              </h4>
              <p className="text-[11px] text-slate-600">
                Select categories, months, or both. Matched pool:{' '}
                <strong className="text-amber-800 tabular-nums">{matchedCaCount} Qs</strong>{' '}
                (of {activeCaItems.length} total articles)
              </p>
            </div>

            {hasCaSelected && hasSyllabusSelected && (
              <div className="flex items-center gap-2 bg-white px-2.5 py-1.5 rounded-lg border border-amber-300">
                <label className="text-[11px] font-bold text-slate-700 whitespace-nowrap">
                  CA Questions:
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
                  className="w-14 px-2 py-0.5 bg-[#FFFBEB] border border-amber-300 rounded-md text-xs font-bold text-center text-slate-900 tabular-nums focus:outline-none focus:border-amber-600"
                />
              </div>
            )}

            {hasCaSelected && !hasSyllabusSelected && (
              <span className="text-[11px] font-bold text-amber-800 tabular-nums">
                All {targetQuestionCount} Qs from Current Affairs
              </span>
            )}
          </div>

          {/* Current Affairs Categories */}
          <div className="space-y-1.5">
            <span className="text-[11px] font-bold text-slate-700 block">
              Categories
            </span>
            <div className="flex flex-wrap gap-1.5">
              {caCategoryList.map((cat) => {
                const active = selection.caCategories.includes(cat.id);
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => handleToggleCaCategory(cat.id)}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                      active ? cat.activeBg : cat.idleBg
                    }`}
                  >
                    {active && <Check className="w-3.5 h-3.5 shrink-0" />}
                    <span>{cat.label}</span>
                    <span className="tabular-nums opacity-80">({cat.count})</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Current Affairs Months */}
          <div className="space-y-1.5">
            <span className="text-[11px] font-bold text-slate-700 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-amber-700 shrink-0" />
              <span>Available Months</span>
            </span>

            {caMonthList.length === 0 ? (
              <p className="text-[11px] text-slate-600 bg-white rounded-lg border border-amber-200 px-3 py-2">
                No published Current Affairs articles found for this exam yet. You can still select categories above or publish Current Affairs entries in Admin Panel.
              </p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {caMonthList.map(({ month, count }) => {
                  const active = selection.caMonths.includes(month);
                  return (
                    <button
                      key={month}
                      type="button"
                      onClick={() => handleToggleCaMonth(month)}
                      className={`px-3 py-1.5 rounded-lg border text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-amber-600 border-amber-700 text-white'
                          : 'bg-white border-amber-200 text-slate-800 hover:border-amber-400'
                      }`}
                    >
                      {active && <Check className="w-3.5 h-3.5 shrink-0" />}
                      <span>{month}</span>
                      <span className="tabular-nums opacity-80">({count})</span>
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
