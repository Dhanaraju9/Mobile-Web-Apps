import React, { useState, useMemo, useEffect } from 'react';
import { AppConfig, Question, CurrentAffairsItem, MockTest, MockTestConfig, MockTestSubjectConfig } from '../types';
import {
  Sparkles, Check, AlertCircle, Layers, BookOpen, Clock, Award,
  ChevronDown, ChevronRight, CheckCircle2, RotateCcw,
  Calendar, FileText, Zap, Shield, Play, CheckSquare, Square, ArrowLeft, Sliders
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import {
  calculateAvailableQuestionPool,
  generateMockTestQuestions,
  validateTestConfiguration
} from '../utils/mockTestGenerator';
import { saveMockTestToFirestore } from '../services/mockTestService';

interface MockTestGeneratorProps {
  onClose: () => void;
  activeApp?: AppConfig;
  questions?: Question[];
  currentAffairs?: CurrentAffairsItem[];
  userEmail?: string;
  userName?: string;
  userId?: string;
  onTestCreated?: (newTest: MockTest, startImmediately?: boolean) => void;
}

export default function MockTestGenerator({
  onClose,
  activeApp,
  questions = [],
  currentAffairs = [],
  userEmail,
  userName,
  userId = 'user-guest',
  onTestCreated,
}: MockTestGeneratorProps) {
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [genError, setGenError] = useState<string | null>(null);

  // General Test Details
  const [testTitle, setTestTitle] = useState<string>('');
  const [testType, setTestType] = useState<MockTestConfig['testType']>('custom_mixed');
  const [examStage, setExamStage] = useState<'prelims' | 'mains' | 'both'>('prelims');
  const [difficulty, setDifficulty] = useState<MockTestConfig['difficulty']>('mixed');
  const [totalQuestions, setTotalQuestions] = useState<number>(30);
  const [durationMinutes, setDurationMinutes] = useState<number>(30);
  const [positiveMarks, setPositiveMarks] = useState<number>(1);
  const [negativeMarks, setNegativeMarks] = useState<number>(0.25);
  const [totalMarks, setTotalMarks] = useState<number>(30);

  // Granular Selection State
  const syllabus = activeApp?.syllabus || [];
  const [selectedSubjectIds, setSelectedSubjectIds] = useState<string[]>([]);
  const [selectedUnitIds, setSelectedUnitIds] = useState<string[]>([]);
  const [selectedTopicIds, setSelectedTopicIds] = useState<string[]>([]);
  const [selectedCaMonths, setSelectedCaMonths] = useState<string[]>([]);

  const [itemQuestionCounts, setItemQuestionCounts] = useState<Record<string, number>>({});
  const [caQuestionCount, setCaQuestionCount] = useState<number>(10);

  useEffect(() => {
    const stageName = examStage === 'both' ? 'Prelims & Mains' : examStage === 'prelims' ? 'Prelims' : 'Mains';
    setTestTitle(prev => {
      if (!prev || prev.includes('Custom Mock Test')) {
        return `${activeApp?.name || 'Exam'} Custom Mock Test (${stageName})`;
      }
      return prev;
    });
  }, [examStage, activeApp?.name]);

  useEffect(() => {
    setTotalMarks(Number((totalQuestions * positiveMarks).toFixed(2)));
  }, [totalQuestions, positiveMarks]);

  const availableCaMonths = useMemo(() => {
    const monthsSet = new Set<string>();
    (currentAffairs || []).forEach(ca => {
      if (ca && ca.month) monthsSet.add(ca.month);
    });
    return Array.from(monthsSet);
  }, [currentAffairs]);

  // Helper: build subject-scoped configs so unitIds/topicIds only filter their own parent subject
  const buildScopedSubjectConfigs = (): MockTestSubjectConfig[] => {
    return selectedSubjectIds.map(sId => {
      const subj = syllabus.find(s => s.id === sId);
      const subjUnitIds = new Set((subj?.units || []).map(u => u.id));
      const scopedUnitIds = selectedUnitIds.filter(id => subjUnitIds.has(id));
      const subjTopicIds = new Set(
        (subj?.units || []).flatMap(u => (u.topics || []).map(t => t.id))
      );
      const scopedTopicIds = selectedTopicIds.filter(id => subjTopicIds.has(id));
      const defaultAlloc = Math.max(1, Math.ceil((totalQuestions - (selectedCaMonths.length > 0 ? caQuestionCount : 0)) / Math.max(1, selectedSubjectIds.length)));

      return {
        subjectId: sId,
        subjectName: subj?.name,
        unitIds: scopedUnitIds,
        topicIds: scopedTopicIds,
        questionCount: itemQuestionCounts[sId] || defaultAlloc
      };
    });
  };

  // Precompute question counts per subject / unit / topic for crisp UI badges
  const countMaps = useMemo(() => {
    const appId = activeApp?.id || '';
    const appQuestions = (questions || []).filter(q => {
      if (!q || !q.id) return false;
      if (q.appId && appId && q.appId !== appId && q.appId !== 'all') return false;
      if (examStage !== 'both' && q.category && q.category !== 'both' && q.category !== examStage) return false;
      return true;
    });

    const bySubject: Record<string, number> = {};
    const byUnit: Record<string, number> = {};
    const byTopic: Record<string, number> = {};

    appQuestions.forEach(q => {
      if (q.subjectId) bySubject[q.subjectId] = (bySubject[q.subjectId] || 0) + 1;
      if (q.unitId) byUnit[q.unitId] = (byUnit[q.unitId] || 0) + 1;
      if (q.topicId) byTopic[q.topicId] = (byTopic[q.topicId] || 0) + 1;
    });

    return { bySubject, byUnit, byTopic, totalForStage: appQuestions.length };
  }, [questions, activeApp?.id, examStage]);

  const poolResult = useMemo(() => {
    const currentConfig: Partial<MockTestConfig> = {
      testType,
      stage: examStage,
      difficulty,
      subjects: buildScopedSubjectConfigs(),
      caConfig: {
        months: selectedCaMonths,
        totalCaQuestions: selectedCaMonths.length > 0 ? caQuestionCount : 0
      }
    };

    return calculateAvailableQuestionPool(
      questions,
      currentAffairs,
      activeApp?.id || '',
      currentConfig
    );
  }, [questions, currentAffairs, activeApp?.id, testType, examStage, difficulty, selectedSubjectIds, selectedUnitIds, selectedTopicIds, selectedCaMonths, itemQuestionCounts, caQuestionCount, totalQuestions]);

  const totalCaPoolAvailable = useMemo(() => {
    if (selectedCaMonths.length === 0) return 0;
    return selectedCaMonths.reduce((acc, m) => acc + (poolResult.breakdown[`ca-${m}`] || 0), 0);
  }, [selectedCaMonths, poolResult.breakdown]);

  const validation = useMemo(() => {
    return validateTestConfiguration({
      questionCount: totalQuestions,
      durationMinutes,
      positiveMarks,
      negativeMarks,
      totalMarks
    });
  }, [totalQuestions, durationMinutes, positiveMarks, negativeMarks, totalMarks]);

  const handleToggleSubject = (sId: string) => {
    const subj = syllabus.find(s => s.id === sId);
    const subjUnitIds = (subj?.units || []).map(u => u.id);
    const subjTopicIds = (subj?.units || []).flatMap(u => (u.topics || []).map(t => t.id));

    setSelectedSubjectIds(prev => {
      const exists = prev.includes(sId);
      if (exists) {
        setSelectedUnitIds(uPrev => uPrev.filter(id => !subjUnitIds.includes(id)));
        setSelectedTopicIds(tPrev => tPrev.filter(id => !subjTopicIds.includes(id)));
        return prev.filter(id => id !== sId);
      } else {
        return [...prev, sId];
      }
    });
  };

  const handleSelectAllSubjects = () => {
    if (selectedSubjectIds.length === syllabus.length) {
      setSelectedSubjectIds([]);
      setSelectedUnitIds([]);
      setSelectedTopicIds([]);
    } else {
      setSelectedSubjectIds(syllabus.map(s => s.id));
    }
  };

  const handleToggleUnit = (uId: string) => {
    const parentSubj = syllabus.find(s => (s.units || []).some(u => u.id === uId));
    const unitObj = parentSubj?.units?.find(u => u.id === uId);
    const unitTopicIds = (unitObj?.topics || []).map(t => t.id);

    setSelectedUnitIds(prev => {
      const exists = prev.includes(uId);
      if (exists) {
        setSelectedTopicIds(tPrev => tPrev.filter(id => !unitTopicIds.includes(id)));
        return prev.filter(id => id !== uId);
      } else {
        return [...prev, uId];
      }
    });
  };

  const handleSelectAllUnitsInSubject = (subjectId: string) => {
    const subj = syllabus.find(s => s.id === subjectId);
    if (!subj) return;
    const subjUnitIds = (subj.units || []).map(u => u.id);
    const allSelected = subjUnitIds.length > 0 && subjUnitIds.every(id => selectedUnitIds.includes(id));

    if (allSelected) {
      const subjTopicIds = (subj.units || []).flatMap(u => (u.topics || []).map(t => t.id));
      setSelectedUnitIds(prev => prev.filter(id => !subjUnitIds.includes(id)));
      setSelectedTopicIds(prev => prev.filter(id => !subjTopicIds.includes(id)));
    } else {
      setSelectedUnitIds(prev => Array.from(new Set([...prev, ...subjUnitIds])));
    }
  };

  const handleToggleTopic = (tId: string) => {
    setSelectedTopicIds(prev =>
      prev.includes(tId) ? prev.filter(id => id !== tId) : [...prev, tId]
    );
  };

  const handleSelectAllTopicsInUnit = (subjectId: string, unitId: string) => {
    const subj = syllabus.find(s => s.id === subjectId);
    const unit = subj?.units?.find(u => u.id === unitId);
    if (!unit) return;
    const unitTopicIds = (unit.topics || []).map(t => t.id);
    const allSelected = unitTopicIds.length > 0 && unitTopicIds.every(id => selectedTopicIds.includes(id));

    if (allSelected) {
      setSelectedTopicIds(prev => prev.filter(id => !unitTopicIds.includes(id)));
    } else {
      setSelectedTopicIds(prev => Array.from(new Set([...prev, ...unitTopicIds])));
    }
  };

  const handleToggleCaMonth = (m: string) => {
    setSelectedCaMonths(prev =>
      prev.includes(m) ? prev.filter(item => item !== m) : [...prev, m]
    );
  };

  const handleResetFilters = () => {
    setSelectedSubjectIds([]);
    setSelectedUnitIds([]);
    setSelectedTopicIds([]);
    setSelectedCaMonths([]);
    setItemQuestionCounts({});
    setGenError(null);
  };

  const handleGenerate = async (startImmediately: boolean = false) => {
    setGenError(null);
    if (!validation.isValid) {
      setGenError(validation.errors[0] || 'Invalid mock test configuration.');
      return;
    }

    setIsGenerating(true);

    try {
      const subjectConfigs = buildScopedSubjectConfigs();

      const derivedType: MockTestConfig['testType'] =
        selectedCaMonths.length > 0 && selectedSubjectIds.length === 0
          ? 'current_affairs'
          : selectedTopicIds.length > 0
          ? 'topic_wise'
          : selectedUnitIds.length > 0
          ? 'unit_wise'
          : selectedSubjectIds.length === 1
          ? 'subject_wise'
          : selectedSubjectIds.length === 0
          ? 'full_length'
          : testType;

      const config: MockTestConfig = {
        testType: derivedType,
        stage: examStage,
        subjects: subjectConfigs,
        caConfig: {
          months: selectedCaMonths,
          totalCaQuestions: selectedCaMonths.length > 0 ? caQuestionCount : 0
        },
        difficulty,
        questionCount: totalQuestions,
        durationMinutes,
        totalMarks,
        positiveMarks,
        negativeMarks
      };

      const result = generateMockTestQuestions(
        questions,
        currentAffairs,
        activeApp?.id || '',
        config
      );

      if (result.error && result.questions.length === 0) {
        setGenError(result.error);
        setIsGenerating(false);
        return;
      }

      const testId = `mock-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
      const selectedSubjectNames = syllabus
        .filter(s => selectedSubjectIds.includes(s.id))
        .map(s => s.name);

      const summaryNote = selectedSubjectNames.length > 0
        ? `Subjects: ${selectedSubjectNames.slice(0, 3).join(', ')}${selectedSubjectNames.length > 3 ? ` +${selectedSubjectNames.length - 3} more` : ''}`
        : 'Full Syllabus Mock Test';

      const newMockTest: MockTest = {
        id: testId,
        title: testTitle.trim() || `${activeApp?.name || 'Exam'} Mock Test`,
        description: `${summaryNote} • ${result.questions.length} Qs • ${durationMinutes} mins`,
        appId: activeApp?.id || 'all',
        appName: activeApp?.name,
        creatorType: 'user',
        creatorUserId: userId,
        creatorUserName: userName || userEmail || 'Aspirant',
        status: 'published',
        config,
        questionIds: result.questions.map(q => q.id),
        questions: result.questions,
        questionsCount: result.questions.length,
        durationMinutes,
        totalMarks: Number((result.questions.length * positiveMarks).toFixed(2)),
        positiveMarks,
        negativeMarks,
        createdAt: new Date().toISOString()
      };

      await saveMockTestToFirestore(newMockTest);

      if (onTestCreated) onTestCreated(newMockTest, startImmediately);
      setIsGenerating(false);
      onClose();
    } catch (err: any) {
      setGenError(err.message || 'Failed to generate test.');
      setIsGenerating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#FFF8E7] overflow-y-auto text-[#1E1B4B] font-sans">
      <div className="max-w-5xl mx-auto min-h-screen flex flex-col pb-28 sm:pb-12">
        {/* Sticky Full-Screen Header */}
        <header className="sticky top-0 bg-[#FFF8E7]/95 backdrop-blur-md px-4 py-3 sm:px-6 sm:py-4 border-b-2 border-amber-300/80 flex items-center justify-between gap-3 z-20 shadow-2xs">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-white hover:bg-[#FFF1CC] border border-amber-300 text-[#1E1B4B] transition-colors cursor-pointer shrink-0"
              aria-label="Back"
            >
              <ArrowLeft className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
                <h1 className="text-base sm:text-xl font-black tracking-tight truncate">
                  Custom Mock Test Generator
                </h1>
              </div>
              <p className="text-[11px] sm:text-xs font-semibold text-slate-600 truncate">
                {activeApp?.name || 'Exam Portal'} • Select Subjects → Units → Topics inline
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-amber-300 text-xs font-black text-indigo-900 shadow-2xs">
              <Layers className="w-3.5 h-3.5 text-indigo-600" />
              <span>Pool: {poolResult.totalAvailable + totalCaPoolAvailable} Qs</span>
            </div>
            {(selectedSubjectIds.length > 0 || selectedCaMonths.length > 0) && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="px-2.5 py-1.5 rounded-xl bg-white hover:bg-rose-50 border border-amber-300 hover:border-rose-300 text-[11px] font-bold text-slate-700 hover:text-rose-700 flex items-center gap-1 cursor-pointer transition-colors"
              >
                <RotateCcw className="w-3 h-3" />
                <span className="hidden sm:inline">Reset</span>
              </button>
            )}
          </div>
        </header>

        {/* Main Full-Screen Content */}
        <main className="p-3 sm:p-6 space-y-5 flex-1">
          {/* Error Banner */}
          {genError && (
            <div className="p-3.5 rounded-2xl bg-rose-50 border-2 border-rose-300 text-rose-800 text-xs font-bold flex items-start gap-2.5 shadow-xs">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span className="flex-1">{genError}</span>
            </div>
          )}

          {/* SECTION 1: EXAM PARAMETERS & MARKING RULES */}
          <section className="bg-white/95 rounded-3xl border-2 border-amber-200 p-4 sm:p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-xl bg-[#FFF1CC] text-amber-800 border border-amber-300 flex items-center justify-center">
                  <Sliders className="w-4 h-4" />
                </div>
                <h2 className="text-sm sm:text-base font-black text-[#1E1B4B]">
                  1. Exam Blueprint & Marking Scheme
                </h2>
              </div>
              <span className="text-[11px] font-extrabold text-indigo-700 bg-[#DCEBFF] px-2.5 py-0.5 rounded-full border border-sky-300">
                Max {totalMarks} Marks
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {/* Test Title */}
              <div className="md:col-span-2">
                <label className="text-[11px] font-extrabold text-slate-600 uppercase tracking-wider block mb-1">
                  Mock Test Title
                </label>
                <input
                  type="text"
                  value={testTitle}
                  onChange={(e) => setTestTitle(e.target.value)}
                  placeholder="Enter custom test title..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFDF8] border-2 border-amber-200 focus:border-indigo-500 text-xs sm:text-sm font-bold text-[#1E1B4B] focus:outline-none"
                />
              </div>

              {/* Exam Stage & Difficulty */}
              <div className="space-y-1">
                <label className="text-[11px] font-extrabold text-slate-600 uppercase tracking-wider block">
                  Exam Stage
                </label>
                <div className="grid grid-cols-3 gap-1.5 bg-[#FFF8E7] p-1 rounded-xl border border-amber-200">
                  {(['prelims', 'mains', 'both'] as const).map(st => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setExamStage(st)}
                      className={`py-1.5 rounded-lg text-xs font-extrabold capitalize transition-all cursor-pointer ${
                        examStage === st
                          ? 'bg-gradient-to-r from-indigo-600 to-blue-600 text-white shadow-xs'
                          : 'text-slate-700 hover:bg-[#FFF1CC]'
                      }`}
                    >
                      {st === 'both' ? 'All Stages' : st}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-extrabold text-slate-600 uppercase tracking-wider block">
                  Difficulty Level
                </label>
                <div className="grid grid-cols-4 gap-1 bg-[#FFF8E7] p-1 rounded-xl border border-amber-200">
                  {(['mixed', 'easy', 'medium', 'hard'] as const).map(diff => (
                    <button
                      key={diff}
                      type="button"
                      onClick={() => setDifficulty(diff)}
                      className={`py-1.5 rounded-lg text-[11px] font-extrabold capitalize transition-all cursor-pointer ${
                        difficulty === diff
                          ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-xs'
                          : 'text-slate-700 hover:bg-[#FFF1CC]'
                      }`}
                    >
                      {diff}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Numeric Parameters Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
              <div className="p-2.5 rounded-2xl bg-[#FFFDF8] border border-amber-200 space-y-1">
                <label className="text-[10px] font-black text-slate-500 uppercase flex items-center gap-1">
                  <BookOpen className="w-3 h-3 text-indigo-600" /> Questions
                </label>
                <input
                  type="number"
                  min={1}
                  max={200}
                  value={totalQuestions}
                  onChange={(e) => setTotalQuestions(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full bg-white border border-amber-300 rounded-lg px-2.5 py-1.5 text-sm font-black text-[#1E1B4B] focus:outline-none focus:border-indigo-500"
                />
                <div className="flex gap-1 pt-0.5">
                  {[15, 30, 50, 100].map(preset => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => {
                        setTotalQuestions(preset);
                        setDurationMinutes(preset);
                      }}
                      className={`flex-1 py-0.5 rounded text-[10px] font-black cursor-pointer ${
                        totalQuestions === preset ? 'bg-indigo-600 text-white' : 'bg-[#FFF1CC] text-amber-900'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-2.5 rounded-2xl bg-[#FFFDF8] border border-amber-200 space-y-1">
                <label className="text-[10px] font-black text-slate-500 uppercase flex items-center gap-1">
                  <Clock className="w-3 h-3 text-amber-600" /> Minutes
                </label>
                <input
                  type="number"
                  min={1}
                  max={300}
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full bg-white border border-amber-300 rounded-lg px-2.5 py-1.5 text-sm font-black text-[#1E1B4B] focus:outline-none focus:border-indigo-500"
                />
                <div className="flex gap-1 pt-0.5">
                  {[15, 30, 60, 120].map(preset => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setDurationMinutes(preset)}
                      className={`flex-1 py-0.5 rounded text-[10px] font-black cursor-pointer ${
                        durationMinutes === preset ? 'bg-amber-600 text-white' : 'bg-[#FFF1CC] text-amber-900'
                      }`}
                    >
                      {preset}m
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-2.5 rounded-2xl bg-[#F2FEF7] border border-emerald-200 space-y-1">
                <label className="text-[10px] font-black text-emerald-800 uppercase flex items-center gap-1">
                  <Award className="w-3 h-3 text-emerald-600" /> + Marks / Q
                </label>
                <input
                  type="number"
                  step="0.25"
                  min={0.25}
                  value={positiveMarks}
                  onChange={(e) => setPositiveMarks(Math.max(0.25, Number(e.target.value) || 1))}
                  className="w-full bg-white border border-emerald-300 rounded-lg px-2.5 py-1.5 text-sm font-black text-emerald-900 focus:outline-none focus:border-emerald-500"
                />
                <div className="flex gap-1 pt-0.5">
                  {[1, 2].map(pm => (
                    <button
                      key={pm}
                      type="button"
                      onClick={() => setPositiveMarks(pm)}
                      className={`flex-1 py-0.5 rounded text-[10px] font-black cursor-pointer ${
                        positiveMarks === pm ? 'bg-emerald-600 text-white' : 'bg-emerald-100 text-emerald-900'
                      }`}
                    >
                      +{pm}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-2.5 rounded-2xl bg-[#FFF5F8] border border-rose-200 space-y-1">
                <label className="text-[10px] font-black text-rose-800 uppercase flex items-center gap-1">
                  <Shield className="w-3 h-3 text-rose-600" /> - Negative
                </label>
                <input
                  type="number"
                  step="0.05"
                  min={0}
                  value={negativeMarks}
                  onChange={(e) => setNegativeMarks(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full bg-white border border-rose-300 rounded-lg px-2.5 py-1.5 text-sm font-black text-rose-900 focus:outline-none focus:border-rose-500"
                />
                <div className="flex gap-1 pt-0.5">
                  {[0, 0.25, 0.33, 0.5].map(nm => (
                    <button
                      key={nm}
                      type="button"
                      onClick={() => setNegativeMarks(nm)}
                      className={`flex-1 py-0.5 rounded text-[10px] font-black cursor-pointer ${
                        negativeMarks === nm ? 'bg-rose-600 text-white' : 'bg-rose-100 text-rose-900'
                      }`}
                    >
                      {nm === 0 ? 'No' : `-${nm}`}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {!validation.isValid && validation.errors.length > 0 && (
              <div className="text-xs font-bold text-rose-700 bg-rose-50 px-3 py-2 rounded-xl border border-rose-200">
                {validation.errors[0]}
              </div>
            )}
          </section>

          {/* SECTION 2: INLINE CASCADING SYLLABUS SELECTION (SUBJECT -> UNITS -> TOPICS) */}
          <section className="bg-white/95 rounded-3xl border-2 border-amber-200 p-4 sm:p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-xl bg-[#DCEBFF] text-indigo-800 border border-sky-300 flex items-center justify-center">
                  <Layers className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm sm:text-base font-black text-[#1E1B4B]">
                    2. Select Subjects, Units & Topics
                  </h2>
                  <p className="text-[11px] font-semibold text-slate-600">
                    Tap a Subject to reveal its Units directly below it; tap a Unit to reveal its Topics directly below it. Leave empty for Full Syllabus.
                  </p>
                </div>
              </div>

              {syllabus.length > 0 && (
                <button
                  type="button"
                  onClick={handleSelectAllSubjects}
                  className="px-3 py-1.5 rounded-xl bg-[#FFF8E7] hover:bg-[#FFF1CC] border border-amber-300 text-xs font-extrabold text-[#1E1B4B] flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  {selectedSubjectIds.length === syllabus.length ? (
                    <CheckSquare className="w-3.5 h-3.5 text-indigo-600" />
                  ) : (
                    <Square className="w-3.5 h-3.5 text-slate-500" />
                  )}
                  <span>{selectedSubjectIds.length === syllabus.length ? 'Deselect All' : 'Select All Subjects'}</span>
                </button>
              )}
            </div>

            {syllabus.length === 0 ? (
              <div className="p-6 text-center rounded-2xl bg-[#FFF8E7] border border-amber-200 text-xs font-bold text-slate-600">
                No syllabus subjects found for this exam app. Full question bank ({countMaps.totalForStage} Qs) will be used.
              </div>
            ) : (
              <div className="space-y-2.5">
                {syllabus.map((subject, sIdx) => {
                  const isSubjectSelected = selectedSubjectIds.includes(subject.id);
                  const subjectUnits = subject.units || [];
                  const subjectQCount = countMaps.bySubject[subject.id] || 0;
                  const selectedUnitsInSubjCount = subjectUnits.filter(u => selectedUnitIds.includes(u.id)).length;
                  const allSubjUnitsSelected = subjectUnits.length > 0 && selectedUnitsInSubjCount === subjectUnits.length;

                  return (
                    <div
                      key={subject.id}
                      className={`rounded-2xl border-2 transition-all overflow-hidden ${
                        isSubjectSelected
                          ? 'border-amber-500 bg-[#FFFDF4] shadow-sm'
                          : 'border-slate-200 bg-white hover:border-amber-300'
                      }`}
                    >
                      {/* Subject Header Button */}
                      <div className="flex items-center justify-between gap-2 p-3 sm:p-3.5">
                        <button
                          type="button"
                          onClick={() => handleToggleSubject(subject.id)}
                          className="flex-1 flex items-center gap-3 text-left min-w-0 cursor-pointer"
                        >
                          <div className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 border transition-colors ${
                            isSubjectSelected
                              ? 'bg-amber-500 border-amber-600 text-white'
                              : 'bg-slate-50 border-slate-300 text-transparent'
                          }`}>
                            <Check className="w-3.5 h-3.5 stroke-[3]" />
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-xs sm:text-sm font-black text-[#1E1B4B]">
                                {sIdx + 1}. {subject.name}
                              </span>
                              <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                                {subjectUnits.length} {subjectUnits.length === 1 ? 'Unit' : 'Units'}
                              </span>
                              <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-[#DCEBFF] text-indigo-900 border border-sky-200">
                                {subjectQCount} Qs
                              </span>
                            </div>
                          </div>

                          {isSubjectSelected ? (
                            <ChevronDown className="w-4 h-4 text-amber-700 shrink-0" />
                          ) : (
                            <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                          )}
                        </button>

                        {/* Optional per-subject target Q count when subject is selected */}
                        {isSubjectSelected && (
                          <div className="flex items-center gap-1.5 shrink-0 pl-2 border-l border-amber-200">
                            <span className="text-[10px] font-bold text-slate-500 hidden sm:inline">Target Qs:</span>
                            <input
                              type="number"
                              min={1}
                              max={200}
                              value={itemQuestionCounts[subject.id] || Math.max(1, Math.ceil(totalQuestions / Math.max(1, selectedSubjectIds.length)))}
                              onClick={(e) => e.stopPropagation()}
                              onChange={(e) => {
                                const val = Math.max(1, Number(e.target.value) || 1);
                                setItemQuestionCounts(prev => ({ ...prev, [subject.id]: val }));
                              }}
                              className="w-12 sm:w-14 px-1.5 py-1 text-center text-xs font-black bg-white border border-amber-400 rounded-lg text-[#1E1B4B] focus:outline-none"
                              title="Questions from this subject"
                            />
                          </div>
                        )}
                      </div>

                      {/* IMMEDIATELY BELOW THIS SUBJECT: DISPLAY ITS UNITS */}
                      <AnimatePresence initial={false}>
                        {isSubjectSelected && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ duration: 0.2 }}
                            className="border-t border-amber-200/80 bg-gradient-to-b from-[#FFF8E7]/70 to-white px-3 pb-3 pt-2.5 sm:px-4 sm:pb-4 space-y-2.5"
                          >
                            <div className="flex items-center justify-between gap-2 pl-2 border-l-4 border-emerald-500">
                              <span className="text-[11px] font-black uppercase tracking-wider text-emerald-900">
                                Units in {subject.name} ({selectedUnitsInSubjCount > 0 ? `${selectedUnitsInSubjCount} selected` : 'All units active'})
                              </span>
                              {subjectUnits.length > 0 && (
                                <button
                                  type="button"
                                  onClick={() => handleSelectAllUnitsInSubject(subject.id)}
                                  className="text-[11px] font-extrabold text-emerald-700 hover:text-emerald-900 underline cursor-pointer shrink-0"
                                >
                                  {allSubjUnitsSelected ? 'Clear Units' : 'Select All Units'}
                                </button>
                              )}
                            </div>

                            {subjectUnits.length === 0 ? (
                              <p className="text-xs font-semibold text-slate-500 pl-3">
                                No units configured under this subject. All subject questions are included.
                              </p>
                            ) : (
                              <div className="space-y-2 pl-1 sm:pl-3">
                                {subjectUnits.map((unit, uIdx) => {
                                  const isUnitSelected = selectedUnitIds.includes(unit.id);
                                  const unitTopics = unit.topics || [];
                                  const unitQCount = countMaps.byUnit[unit.id] || 0;
                                  const selectedTopicsInUnitCount = unitTopics.filter(t => selectedTopicIds.includes(t.id)).length;
                                  const allUnitTopicsSelected = unitTopics.length > 0 && selectedTopicsInUnitCount === unitTopics.length;

                                  return (
                                    <div
                                      key={unit.id}
                                      className={`rounded-xl border transition-all overflow-hidden ${
                                        isUnitSelected
                                          ? 'border-emerald-500 bg-[#F3FEF8] shadow-2xs'
                                          : 'border-slate-200 bg-white hover:border-emerald-300'
                                      }`}
                                    >
                                      {/* Unit Row */}
                                      <button
                                        type="button"
                                        onClick={() => handleToggleUnit(unit.id)}
                                        className="w-full p-2.5 sm:p-3 flex items-center justify-between gap-2.5 text-left cursor-pointer"
                                      >
                                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                          <div className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 border transition-colors ${
                                            isUnitSelected
                                              ? 'bg-emerald-600 border-emerald-700 text-white'
                                              : 'bg-slate-50 border-slate-300 text-transparent'
                                          }`}>
                                            <Check className="w-3 h-3 stroke-[3]" />
                                          </div>
                                          <span className="text-xs font-extrabold text-[#1E1B4B] truncate">
                                            Unit {uIdx + 1}: {unit.name}
                                          </span>
                                        </div>

                                        <div className="flex items-center gap-1.5 shrink-0">
                                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-600">
                                            {unitTopics.length} Topics
                                          </span>
                                          <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-[#D9FBE8] text-emerald-900 border border-emerald-300">
                                            {unitQCount} Qs
                                          </span>
                                          {isUnitSelected ? (
                                            <ChevronDown className="w-3.5 h-3.5 text-emerald-700" />
                                          ) : (
                                            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                                          )}
                                        </div>
                                      </button>

                                      {/* IMMEDIATELY BELOW THIS UNIT: DISPLAY ITS TOPICS */}
                                      <AnimatePresence initial={false}>
                                        {isUnitSelected && (
                                          <motion.div
                                            initial={{ opacity: 0, height: 0 }}
                                            animate={{ opacity: 1, height: 'auto' }}
                                            exit={{ opacity: 0, height: 0 }}
                                            transition={{ duration: 0.18 }}
                                            className="border-t border-emerald-200 bg-white/90 px-3 py-2.5 space-y-2"
                                          >
                                            <div className="flex items-center justify-between gap-2 pl-2 border-l-4 border-blue-500">
                                              <span className="text-[10px] font-black uppercase tracking-wider text-blue-900">
                                                Topics in {unit.name} ({selectedTopicsInUnitCount > 0 ? `${selectedTopicsInUnitCount} selected` : 'All topics active'})
                                              </span>
                                              {unitTopics.length > 0 && (
                                                <button
                                                  type="button"
                                                  onClick={() => handleSelectAllTopicsInUnit(subject.id, unit.id)}
                                                  className="text-[10px] font-extrabold text-blue-700 hover:text-blue-900 underline cursor-pointer shrink-0"
                                                >
                                                  {allUnitTopicsSelected ? 'Clear Topics' : 'Select All Topics'}
                                                </button>
                                              )}
                                            </div>

                                            {unitTopics.length === 0 ? (
                                              <p className="text-[11px] font-semibold text-slate-500 pl-2">
                                                No specific topics listed. All questions in this unit are included.
                                              </p>
                                            ) : (
                                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pl-1">
                                                {unitTopics.map((topic) => {
                                                  const isTopicSelected = selectedTopicIds.includes(topic.id);
                                                  const topicQCount = countMaps.byTopic[topic.id] || 0;
                                                  return (
                                                    <button
                                                      key={topic.id}
                                                      type="button"
                                                      onClick={() => handleToggleTopic(topic.id)}
                                                      className={`px-2.5 py-2 rounded-lg border text-left flex items-center justify-between gap-2 transition-all cursor-pointer ${
                                                        isTopicSelected
                                                          ? 'bg-[#DCEBFF] border-blue-500 text-blue-950 font-extrabold shadow-2xs'
                                                          : 'bg-slate-50/80 border-slate-200 text-slate-700 hover:border-blue-300 font-semibold'
                                                      }`}
                                                    >
                                                      <div className="flex items-center gap-2 min-w-0">
                                                        <div className={`w-4 h-4 rounded flex items-center justify-center shrink-0 border ${
                                                          isTopicSelected
                                                            ? 'bg-blue-600 border-blue-700 text-white'
                                                            : 'bg-white border-slate-300 text-transparent'
                                                        }`}>
                                                          <Check className="w-2.5 h-2.5 stroke-[3]" />
                                                        </div>
                                                        <span className="text-[11px] truncate">{topic.name}</span>
                                                      </div>
                                                      <span className="text-[10px] font-black text-blue-800 bg-white/90 px-1.5 py-0.5 rounded border border-blue-200 shrink-0">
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
          </section>

          {/* SECTION 3: MONTHLY CURRENT AFFAIRS INCLUSION */}
          {availableCaMonths.length > 0 && (
            <section className="bg-white/95 rounded-3xl border-2 border-amber-200 p-4 sm:p-5 shadow-sm space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-xl bg-[#FFF1CC] text-amber-800 border border-amber-300 flex items-center justify-center">
                    <Calendar className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-sm sm:text-base font-black text-[#1E1B4B]">
                      3. Include Monthly Current Affairs (Optional)
                    </h2>
                    <p className="text-[11px] font-semibold text-slate-600">
                      Mix dynamic current affairs MCQs from specific months into your test.
                    </p>
                  </div>
                </div>

                {selectedCaMonths.length > 0 && (
                  <div className="flex items-center gap-2 bg-[#FFF8E7] px-3 py-1.5 rounded-xl border border-amber-300">
                    <span className="text-[11px] font-bold text-slate-700">CA Questions:</span>
                    <input
                      type="number"
                      min={1}
                      max={100}
                      value={caQuestionCount}
                      onChange={(e) => setCaQuestionCount(Math.max(1, Number(e.target.value) || 5))}
                      className="w-14 px-2 py-0.5 bg-white border border-amber-400 rounded-lg text-xs font-black text-center text-[#1E1B4B]"
                    />
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                {availableCaMonths.map(month => {
                  const active = selectedCaMonths.includes(month);
                  return (
                    <button
                      key={month}
                      type="button"
                      onClick={() => handleToggleCaMonth(month)}
                      className={`px-3 py-1.5 rounded-xl border text-xs font-extrabold transition-all cursor-pointer flex items-center gap-1.5 ${
                        active
                          ? 'bg-gradient-to-r from-amber-500 to-orange-500 border-amber-600 text-white shadow-xs'
                          : 'bg-[#FFFDF8] border-amber-200 text-[#1E1B4B] hover:border-amber-400'
                      }`}
                    >
                      {active && <Check className="w-3.5 h-3.5" />}
                      <span>{month}</span>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* SECTION 4: SUMMARY & ACTION BUTTONS */}
          <section className="bg-gradient-to-r from-[#FFF1CC] via-[#FFF8E7] to-[#DCEBFF] rounded-3xl border-2 border-amber-300 p-4 sm:p-5 shadow-md space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
              <div className="p-2.5 rounded-2xl bg-white/90 border border-amber-200">
                <p className="text-[10px] font-black text-slate-500 uppercase">Available Pool</p>
                <p className="text-base sm:text-lg font-black text-indigo-900">
                  {poolResult.totalAvailable + totalCaPoolAvailable} Qs
                </p>
              </div>
              <div className="p-2.5 rounded-2xl bg-white/90 border border-amber-200">
                <p className="text-[10px] font-black text-slate-500 uppercase">Selected Scope</p>
                <p className="text-base sm:text-lg font-black text-amber-800">
                  {selectedSubjectIds.length > 0 ? `${selectedSubjectIds.length} Subj` : 'Full Syllabus'}
                </p>
              </div>
              <div className="p-2.5 rounded-2xl bg-white/90 border border-amber-200">
                <p className="text-[10px] font-black text-slate-500 uppercase">Test Length</p>
                <p className="text-base sm:text-lg font-black text-emerald-800">
                  {totalQuestions} Qs • {durationMinutes}m
                </p>
              </div>
              <div className="p-2.5 rounded-2xl bg-white/90 border border-amber-200">
                <p className="text-[10px] font-black text-slate-500 uppercase">Marking</p>
                <p className="text-base sm:text-lg font-black text-[#1E1B4B]">
                  +{positiveMarks} / -{negativeMarks}
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={() => handleGenerate(false)}
                disabled={isGenerating || !validation.isValid}
                className="flex-1 py-3.5 px-5 rounded-2xl bg-white hover:bg-[#FFF8E7] text-[#1E1B4B] border-2 border-indigo-600 font-black text-xs sm:text-sm shadow-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 transition-all"
              >
                <FileText className="w-4 h-4 text-indigo-600" />
                <span>{isGenerating ? 'Generating...' : 'Save to My Tests'}</span>
              </button>

              <button
                type="button"
                onClick={() => handleGenerate(true)}
                disabled={isGenerating || !validation.isValid}
                className="flex-[1.5] py-3.5 px-6 rounded-2xl bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-600 hover:brightness-105 text-white font-black text-xs sm:text-sm shadow-lg flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 transition-all"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>{isGenerating ? 'Preparing Exam Hall...' : 'Generate & Start Test Now'}</span>
              </button>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
