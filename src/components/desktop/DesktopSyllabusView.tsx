import React, { useState, useMemo } from 'react';
import { 
  Layers, 
  BookOpen, 
  Play, 
  CheckCircle2, 
  ChevronRight, 
  Sparkles,
  ArrowLeft,
  FileText
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { AppConfig, Question, Subject, Unit, Topic } from '../../types';
import { 
  getCuratedSubjectImage, 
  getCuratedUnitImage, 
  getCuratedTopicImage, 
  getBrightCardTheme, 
  SmartCardImage, 
  ReferenceStatStrip, 
  computeSetsFromQuestions 
} from '../../lib/subjectVisuals';
import LevelSetsView from '../LevelSetsView';
import TheoryReaderModal from '../TheoryReaderModal';

interface DesktopSyllabusViewProps {
  activeApp: AppConfig;
  questions?: Question[];
  selectedSubjectId?: string;
  onSelectSubtopic: (subjectId: string, unitId: string, topicId: string, subtopic: string) => void;
  onSelectSet?: (subjectId: string, unitId: string, topicId: string, setId: number, setName: string, questionList?: Question[]) => void;
  onSelectSubject?: (subjectId: string) => void;
  onBackToHome?: () => void;
  onOpenTheoryNotes?: (subjectId: string, unitId: string, topicId: string) => void;
  selectedLanguage?: string;
}

export default function DesktopSyllabusView({
  activeApp,
  questions = [],
  selectedSubjectId,
  onSelectSubtopic,
  onSelectSet,
  onSelectSubject,
  onBackToHome,
  onOpenTheoryNotes,
  selectedLanguage = 'en',
}: DesktopSyllabusViewProps) {
  const syllabus = activeApp?.syllabus || [];

  const [currentSubjectId, setCurrentSubjectId] = useState<string>(() => {
    return selectedSubjectId || syllabus[0]?.id || '';
  });

  // null = view all units of the current subject; string = view topics of this specific unit
  const [selectedUnitId, setSelectedUnitId] = useState<string | null>(null);

  // Theory reader modal state
  const [readingTheoryTopic, setReadingTheoryTopic] = useState<{ topic: Topic; unitName: string } | null>(null);

  // Resolved Subject & Unit objects
  const currentSubject: Subject = syllabus.find((s) => s.id === currentSubjectId) || syllabus[0] || {
    id: 'default',
    name: 'General Studies',
    icon: 'BookOpen',
    units: [],
  };

  const selectedUnit: Unit | undefined = currentSubject.units?.find((u) => u.id === selectedUnitId);
  const subjectUnits = currentSubject.units || [];
  const totalSubjectTopicsCount = subjectUnits.reduce((acc, u) => acc + (u.topics?.length || 0), 0);

  // Filter questions for this exam
  const appQuestions = useMemo(() => {
    return (questions || []).filter((q) => q && (!q.appId || q.appId === activeApp?.id));
  }, [questions, activeApp?.id]);

  // Precomputed Question Counts Map (Single O(N) pass)
  const { topicQuestionsCountMap, unitQuestionsCountMap, subjectQuestionsCount } = useMemo(() => {
    const tMap: Record<string, number> = {};
    const uMap: Record<string, number> = {};
    let sCount = 0;

    appQuestions.forEach((q) => {
      if (!q) return;
      if (q.subjectId === currentSubject.id) {
        sCount++;
        if (q.unitId) {
          const uKey = `${q.subjectId}_${q.unitId}`;
          uMap[uKey] = (uMap[uKey] || 0) + 1;
        }
        if (q.topicId) {
          const tKey = `${q.subjectId}_${q.topicId}`;
          tMap[tKey] = (tMap[tKey] || 0) + 1;
        }
      }
    });

    return {
      topicQuestionsCountMap: tMap,
      unitQuestionsCountMap: uMap,
      subjectQuestionsCount: sCount,
    };
  }, [appQuestions, currentSubject.id]);

  // Sets calculation
  const getUnitSetsCount = (u: Unit) => {
    const count = unitQuestionsCountMap[`${currentSubject.id}_${u.id}`] || 0;
    return Math.max(1, Math.ceil(count / 10));
  };

  const getTopicSetsCount = (t: Topic) => {
    const count = topicQuestionsCountMap[`${currentSubject.id}_${t.id}`] || 0;
    return Math.max(1, Math.ceil(count / 10));
  };

  const totalSubjectSetsCount = useMemo(() => {
    return Math.max(1, Math.ceil(subjectQuestionsCount / 10));
  }, [subjectQuestionsCount]);

  // Hero image resolution for top banner
  const currentHeroImage = selectedUnit
    ? getCuratedUnitImage(selectedUnit, currentSubject.name, 0)
    : getCuratedSubjectImage(currentSubject, 0);

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto pb-16 font-sans">
      
      {/* 1. TOP SUBJECT / UNIT DASHBOARD BANNER (BIGGER, WIDER, DAYLIGHT EDITORIAL BLEND) */}
      <div className="relative overflow-hidden rounded-3xl p-6 sm:p-8 text-[#1E1B4B] shadow-lg bg-[#FFF9ED] border-2 border-amber-200/90">
        {/* Curated Subject / Unit Background Image with Daylight Gradient Overlay */}
        <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
          <SmartCardImage
            src={currentHeroImage}
            alt={currentSubject.name}
            fallbackLabel={currentSubject.name}
            className="w-full h-full object-cover object-center opacity-40 scale-100 transition-transform duration-1000"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#FFF9ED]/95 via-[#FFF9ED]/85 to-[#E0EDFF]/70" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#FFF9ED]/95 via-[#FFF9ED]/50 to-transparent" />
        </div>

        <div className="relative z-10 space-y-4">
          {/* Top Breadcrumb & Subject Switcher Strip */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => {
                if (selectedUnitId) {
                  setSelectedUnitId(null);
                } else if (onBackToHome) {
                  onBackToHome();
                }
              }}
              className="px-4 py-2 bg-white/95 hover:bg-white backdrop-blur-md rounded-xl text-xs font-black transition-all flex items-center gap-2 cursor-pointer w-fit text-[#1E1B4B] border border-amber-300 shadow-xs hover:scale-105 active:scale-95"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{selectedUnitId ? `Back to ${currentSubject.name} Units` : 'Back to Dashboard'}</span>
            </button>

            {/* Subject Selector Buttons (Horizontal Scroll/Wrap) */}
            <div className="flex flex-wrap gap-2">
              {syllabus.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    setCurrentSubjectId(s.id);
                    setSelectedUnitId(null);
                    onSelectSubject?.(s.id);
                  }}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
                    s.id === currentSubject.id
                      ? 'bg-slate-900 text-white shadow-md'
                      : 'bg-white/90 hover:bg-white text-slate-700 border border-slate-300'
                  }`}
                >
                  {s.name.split('&')[0].trim()}
                </button>
              ))}
            </div>
          </div>

          {/* Title & Metadata */}
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-200/80 text-amber-950 border border-amber-400 text-xs font-black uppercase tracking-wider mb-2">
              <Layers className="w-3.5 h-3.5 text-amber-800" />
              <span>
                {selectedUnit
                  ? `${currentSubject.name} • Unit Breakdown`
                  : currentSubject.category === 'mains'
                    ? 'Mains Core Subject'
                    : 'Prelims & Mains Curriculum'}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black text-[#1E1B4B] tracking-tight leading-tight">
              {selectedUnit ? selectedUnit.name : currentSubject.name}
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 mt-1 max-w-3xl font-medium">
              Explore syllabus units, structured practice sets, bilingual explanations, and official revision notes.
            </p>
          </div>

          {/* Quick Metrics Strip */}
          <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-amber-200/80">
            {selectedUnit ? (
              <>
                <span className="inline-flex items-center gap-1.5 bg-white/95 border border-amber-300 px-3 py-1 rounded-xl text-xs font-black text-[#1E1B4B] tabular-nums shadow-2xs">
                  <span className="text-slate-500 font-bold">Topics:</span>
                  <span>{selectedUnit.topics?.length || 0}</span>
                </span>
                <span className="inline-flex items-center gap-1.5 bg-white/95 border border-amber-300 px-3 py-1 rounded-xl text-xs font-black text-[#1E1B4B] tabular-nums shadow-2xs">
                  <span className="text-slate-500 font-bold">Sets:</span>
                  <span>{getUnitSetsCount(selectedUnit)}</span>
                </span>
                <span className="inline-flex items-center gap-1.5 bg-white/95 border border-amber-300 px-3 py-1 rounded-xl text-xs font-black text-[#1E1B4B] tabular-nums shadow-2xs">
                  <span className="text-slate-500 font-bold">MCQs:</span>
                  <span>{(unitQuestionsCountMap[`${currentSubject.id}_${selectedUnit.id}`] || 0).toLocaleString()}</span>
                </span>
              </>
            ) : (
              <>
                <span className="inline-flex items-center gap-1.5 bg-white/95 border border-amber-300 px-3 py-1 rounded-xl text-xs font-black text-[#1E1B4B] tabular-nums shadow-2xs">
                  <span className="text-slate-500 font-bold">Units:</span>
                  <span>{subjectUnits.length}</span>
                </span>
                <span className="inline-flex items-center gap-1.5 bg-white/95 border border-amber-300 px-3 py-1 rounded-xl text-xs font-black text-[#1E1B4B] tabular-nums shadow-2xs">
                  <span className="text-slate-500 font-bold">Topics:</span>
                  <span>{totalSubjectTopicsCount}</span>
                </span>
                <span className="inline-flex items-center gap-1.5 bg-white/95 border border-amber-300 px-3 py-1 rounded-xl text-xs font-black text-[#1E1B4B] tabular-nums shadow-2xs">
                  <span className="text-slate-500 font-bold">Sets:</span>
                  <span>{totalSubjectSetsCount}</span>
                </span>
                <span className="inline-flex items-center gap-1.5 bg-white/95 border border-amber-300 px-3 py-1 rounded-xl text-xs font-black text-[#1E1B4B] tabular-nums shadow-2xs">
                  <span className="text-slate-500 font-bold">Total MCQs:</span>
                  <span>{subjectQuestionsCount.toLocaleString()}</span>
                </span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* 2. DYNAMIC CONTENT RENDERING: LEVEL 1 (UNITS VIEW) OR LEVEL 2 (TOPICS VIEW) */}
      <AnimatePresence mode="wait">
        {selectedUnit ? (
          /* =========================================================================
             LEVEL 2: SELECTED UNIT'S TOPICS VIEW (WITH EXACT TOPIC CARD IMAGES)
             ========================================================================= */
          <motion.div
            key={`unit-${selectedUnit.id}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="space-y-6"
          >
            {/* Unit Direct Sets Arena */}
            <LevelSetsView
              activeApp={activeApp}
              subjectId={currentSubject.id}
              unitId={selectedUnit.id}
              questions={appQuestions}
              onSelectSet={(setId, setName, qList) => {
                if (onSelectSet) {
                  onSelectSet(currentSubject.id, selectedUnit.id, '', setId, setName, qList);
                } else {
                  onSelectSubtopic(currentSubject.id, selectedUnit.id, '', setName);
                }
              }}
              title={`${selectedUnit.name} Unit Sets`}
              subtitle={`Practise sets organized directly under ${selectedUnit.name}`}
            />

            {/* Topics Section Header */}
            <div className="flex items-center justify-between p-4 rounded-2xl bg-white border border-indigo-100 shadow-xs">
              <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
                <BookOpen className="h-5 w-5 text-orange-600 shrink-0" />
                <span>Topics in {selectedUnit.name} ({selectedUnit.topics?.length || 0})</span>
              </h3>
              <span className="text-xs font-bold text-slate-500 bg-slate-100 px-3 py-1 rounded-full">
                Click any topic card to practice
              </span>
            </div>

            {/* TOPIC CARDS GRID (BIGGER, WIDER, PREMIUM WITH EXACT MOBILE VISUALS) */}
            {selectedUnit.topics && selectedUnit.topics.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 lg:gap-8">
                {selectedUnit.topics.map((topic, idx) => {
                  const topicImg = getCuratedTopicImage(topic, selectedUnit, currentSubject.name, idx);
                  const cardTheme = getBrightCardTheme(`${topic.name || ''} ${selectedUnit.name || ''}`, idx);
                  const topicQuestionsCount = topicQuestionsCountMap[`${currentSubject.id}_${topic.id}`] || 0;
                  const topicSetsCount = getTopicSetsCount(topic);
                  const hasTheory = (topic as any).hasTheory === true || !!(topic as any).theoryContent || !!(topic as any).theorySummary;

                  return (
                    <motion.div
                      key={topic.id}
                      whileHover={{ y: -4, scale: 1.006 }}
                      whileTap={{ scale: 0.99 }}
                      onClick={() => onSelectSubtopic(currentSubject.id, selectedUnit.id, topic.id, topic.name)}
                      className={`${cardTheme.cardBgClass} rounded-3xl overflow-hidden border-2 ${cardTheme.borderClass} shadow-md hover:shadow-xl transition-all cursor-pointer flex flex-col group relative p-3 sm:p-4`}
                    >
                      {/* Prominent Bright Topic Image (Bigger & Wider for Desktop: h-60 sm:h-72 lg:h-80) */}
                      <div className="relative h-60 sm:h-72 md:h-80 w-full overflow-hidden rounded-2xl bg-sky-100 z-10 shrink-0">
                        <SmartCardImage
                          src={topicImg}
                          alt={topic.name}
                          fallbackLabel={topic.name}
                          className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-700"
                        />

                        {/* Top Bar: Topic Badge, Optional Theory Pill & MCQ Counter */}
                        <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2 z-10">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className={`px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider shadow-md border ${cardTheme.badgeBgClass} flex items-center gap-1 backdrop-blur-md`}>
                              <span>⚡</span>
                              <span>TOPIC {idx + 1}</span>
                            </span>

                            {hasTheory && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setReadingTheoryTopic({ topic, unitName: selectedUnit.name });
                                }}
                                className="px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider shadow-md border border-amber-400 bg-[#FFF1CC] hover:bg-amber-200 text-[#1E1B4B] flex items-center gap-1 cursor-pointer transition-colors backdrop-blur-md"
                                title="Open Concept Notes"
                              >
                                📖 Notes
                              </button>
                            )}
                          </div>

                          <span className="px-3 py-1 rounded-full text-xs font-black shadow-md bg-white/95 text-[#1E1B4B] border border-slate-200 flex items-center gap-1.5 tracking-tight shrink-0 backdrop-blur-md">
                            <span className="text-xs">📝</span>
                            <span className="font-extrabold">{topicQuestionsCount.toLocaleString()} MCQs</span>
                          </span>
                        </div>
                      </div>

                      {/* Compact Single-Row Bottom Bar */}
                      <div className={`px-3 py-3 min-h-[72px] relative z-10 flex flex-row items-center justify-between gap-3 ${cardTheme.bodyBgClass} rounded-b-2xl shrink-0 mt-2`}>
                        <div className="min-w-0 flex-1">
                          <div className={`h-1.5 w-10 rounded-full bg-gradient-to-r ${cardTheme.accentBarClass} mb-1.5`} />
                          <h4 className="text-sm sm:text-base font-black text-[#1E1B4B] leading-tight line-clamp-2">
                            {topic.name}
                          </h4>
                        </div>

                        <ReferenceStatStrip
                          themeId={cardTheme.id}
                          percentage={0}
                          tiles={[
                            { type: 'sets', count: topicSetsCount, label: 'Sets' },
                            { type: 'mcqs', count: topicQuestionsCount, label: "MCQ's" },
                          ]}
                        />
                      </div>

                      {/* Desktop Quick Launch Strip */}
                      <div className="pt-3 flex items-center gap-2 z-10">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectSubtopic(currentSubject.id, selectedUnit.id, topic.id, topic.name);
                          }}
                          className="flex-1 py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-black text-xs shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer hover:scale-[1.02] active:scale-95"
                        >
                          <Play className="w-3.5 h-3.5 fill-white" />
                          <span>Start Practice Sets</span>
                        </button>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            ) : (
              <div className="bg-white rounded-3xl p-12 text-center border border-dashed border-slate-300 space-y-3 shadow-xs">
                <div className="h-14 w-14 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto text-2xl font-black">
                  📝
                </div>
                <h4 className="text-base font-black text-slate-900">No Topics Configured in this Unit Yet</h4>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  Topics and MCQs can be added to this Unit using the Admin Panel.
                </p>
              </div>
            )}
          </motion.div>
        ) : (
          /* =========================================================================
             LEVEL 1: PRIMARY SUBJECT UNITS OVERVIEW (WITH EXACT UNIT CARD IMAGES)
             ========================================================================= */
          <motion.div
            key={`units-overview-${currentSubject.id}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="space-y-6"
          >
            {/* Direct Subject Foundation Sets */}
            <LevelSetsView
              activeApp={activeApp}
              subjectId={currentSubject.id}
              questions={appQuestions}
              onSelectSet={(setId, setName, qList) => {
                if (onSelectSet) {
                  onSelectSet(currentSubject.id, '', '', setId, setName, qList);
                } else {
                  onSelectSubtopic(currentSubject.id, '', '', setName);
                }
              }}
              title={`${currentSubject.name} Direct Sets`}
              subtitle={`Foundation sets for ${currentSubject.name}`}
            />

            {/* Units Section Header */}
            <div className="flex items-center justify-between p-4 rounded-2xl bg-white border border-indigo-100 shadow-xs">
              <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
                <Layers className="h-5 w-5 text-indigo-600 shrink-0" />
                <span>Select Unit to Explore Topics ({subjectUnits.length} Units)</span>
              </h3>
              <span className="text-xs font-bold text-slate-500 bg-slate-100 px-3 py-1 rounded-full">
                Interactive Unit Visuals
              </span>
            </div>

            {/* UNIT CARDS GRID (BIGGER, WIDER, PREMIUM WITH EXACT MOBILE VISUALS) */}
            {subjectUnits.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 lg:gap-8">
                {subjectUnits.map((unit, uIdx) => {
                  const unitTopics = unit.topics || [];
                  const unitMcqCount = unitQuestionsCountMap[`${currentSubject.id}_${unit.id}`] || 0;
                  const unitSetsCount = getUnitSetsCount(unit);
                  const unitImg = getCuratedUnitImage(unit, currentSubject.name, uIdx);
                  const cardTheme = getBrightCardTheme(`${unit.name || ''} ${currentSubject.name || ''}`, uIdx);

                  let displayUnitName = unit.name;
                  if (/^\d+$/.test(unit.name.trim())) {
                    displayUnitName = `Unit ${unit.name.trim()}: Syllabus Core`;
                  }

                  return (
                    <motion.div
                      key={unit.id || uIdx}
                      whileHover={{ y: -4, scale: 1.006 }}
                      whileTap={{ scale: 0.99 }}
                      onClick={() => setSelectedUnitId(unit.id)}
                      className={`${cardTheme.cardBgClass} rounded-3xl overflow-hidden border-2 ${cardTheme.borderClass} shadow-md hover:shadow-xl transition-all cursor-pointer flex flex-col group relative p-3 sm:p-4`}
                    >
                      {/* Prominent Bright Unit Image (Bigger & Wider for Desktop: h-60 sm:h-72 lg:h-80) */}
                      <div className="relative h-60 sm:h-72 md:h-80 w-full overflow-hidden rounded-2xl bg-sky-100 z-10 shrink-0">
                        <SmartCardImage
                          src={unitImg}
                          alt={unit.name}
                          fallbackLabel={displayUnitName}
                          className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-700"
                        />

                        {/* Top Bar: Unit Badge & MCQ Counter */}
                        <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2 z-10">
                          <span className={`px-3.5 py-1.5 rounded-full text-xs font-black uppercase tracking-wider shadow-md border ${cardTheme.badgeBgClass} flex items-center gap-1.5 backdrop-blur-md`}>
                            <span>🎯</span>
                            <span>UNIT {uIdx + 1}</span>
                          </span>

                          <span className="px-3.5 py-1.5 rounded-full text-xs font-black shadow-md bg-white/95 text-[#1E1B4B] border border-slate-200 flex items-center gap-1.5 tracking-tight shrink-0 backdrop-blur-md">
                            <span className="text-xs">📝</span>
                            <span className="font-extrabold">{unitMcqCount.toLocaleString()} MCQs</span>
                          </span>
                        </div>
                      </div>

                      {/* Compact Single-Row Bottom Bar matching Mobile Card Design */}
                      <div className={`px-3 py-3 min-h-[72px] relative z-10 flex flex-row items-center justify-between gap-3 ${cardTheme.bodyBgClass} rounded-b-2xl shrink-0 mt-2`}>
                        <div className="min-w-0 flex-1">
                          <div className={`h-1.5 w-10 rounded-full bg-gradient-to-r ${cardTheme.accentBarClass} mb-1.5`} />
                          <h4 className="text-sm sm:text-base font-black text-[#1E1B4B] leading-tight line-clamp-2">
                            {displayUnitName}
                          </h4>
                        </div>

                        <ReferenceStatStrip
                          themeId={cardTheme.id}
                          percentage={0}
                          tiles={[
                            { type: 'topics', count: unitTopics.length, label: 'Topics' },
                            { type: 'sets', count: unitSetsCount, label: 'Sets' },
                            { type: 'mcqs', count: unitMcqCount, label: "MCQ's" },
                          ]}
                        />
                      </div>

                      {/* Action Button */}
                      <div className="pt-3 flex items-center gap-2 z-10">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedUnitId(unit.id);
                          }}
                          className="flex-1 py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-black text-xs shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer hover:scale-[1.02] active:scale-95"
                        >
                          <span>Explore {unitTopics.length} Topics</span>
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            ) : (
              <div className="bg-white rounded-3xl p-12 text-center border border-dashed border-slate-300 space-y-4 shadow-xs">
                <div className="h-16 w-16 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto text-3xl font-black">
                  📁
                </div>
                <h4 className="text-lg font-black text-slate-900">No Units Configured for this Subject</h4>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  You can configure Units, Topics, and MCQs for "{currentSubject.name}" in the Admin Panel.
                </p>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Theory Reader Modal */}
      {readingTheoryTopic && (
        <TheoryReaderModal
          isOpen={!!readingTheoryTopic}
          onClose={() => setReadingTheoryTopic(null)}
          topic={readingTheoryTopic.topic}
          unitName={readingTheoryTopic.unitName}
          subjectName={currentSubject.name}
          activeApp={activeApp}
          onStartPractice={() => {
            const t = readingTheoryTopic.topic;
            const uId = selectedUnit?.id || '';
            setReadingTheoryTopic(null);
            onSelectSubtopic(currentSubject.id, uId, t.id, t.name);
          }}
        />
      )}
    </div>
  );
}
