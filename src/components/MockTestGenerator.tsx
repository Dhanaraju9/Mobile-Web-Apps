import React, { useState, useMemo, useEffect } from 'react';
import {
  AppConfig,
  Question,
  CurrentAffairsItem,
  MockTest,
  MockTestConfig,
  MockTestSubjectConfig,
  MockTestSectionConfig,
  Subject,
} from '../types';
import {
  Check,
  AlertCircle,
  AlertTriangle,
  Layers,
  BookOpen,
  Clock,
  Award,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  FileText,
  Shield,
  Play,
  ArrowLeft,
  Plus,
  Trash2,
  LayoutGrid,
  ArrowUp,
  ArrowDown,
  History,
  Sparkles,
  Zap,
  Sliders,
  CheckCircle2,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import {
  calculateAvailableQuestionPool,
  calculateAllSectionsAvailability,
  generateMockTestQuestions,
  validateTestConfiguration,
} from '../utils/mockTestGenerator';
import { saveMockTestToFirestore } from '../services/mockTestService';
import MockTestQuestionSourcePicker, {
  QuestionSourceSelection,
  CountMaps,
} from './MockTestQuestionSourcePicker';

interface MockTestGeneratorProps {
  onClose: () => void;
  activeApp?: AppConfig;
  questions?: Question[];
  currentAffairs?: CurrentAffairsItem[];
  userEmail?: string;
  userName?: string;
  userId?: string;
  onTestCreated?: (newTest: MockTest, startImmediately?: boolean) => void;
  isDesktopMode?: boolean;
}

interface CustomSectionDraft {
  id: string;
  sectionName: string;
  questionCount: number;
  expanded: boolean;
  defaultTab?: 'syllabus' | 'current_affairs';
  sources: QuestionSourceSelection;
}

const EMPTY_SOURCES: QuestionSourceSelection = {
  subjectIds: [],
  unitIds: [],
  topicIds: [],
  subjectQuestionCounts: {},
  caCategories: [],
  caMonths: [],
  caQuestionCount: 10,
};

const SECTION_CARD_PALETTE = [
  {
    bg: 'bg-gradient-to-br from-[#DFF0FF] via-[#EBF6FF] to-[#E2ECFF]',
    border: 'border-sky-300/95',
    numBg: 'bg-gradient-to-br from-sky-600 to-indigo-600 text-white',
    accent: 'text-sky-950',
    badgeBg: 'bg-sky-100 text-sky-900 border-sky-300',
  },
  {
    bg: 'bg-gradient-to-br from-[#D8FBE8] via-[#E8FDF1] to-[#DCF8EE]',
    border: 'border-emerald-300/95',
    numBg: 'bg-gradient-to-br from-emerald-600 to-teal-600 text-white',
    accent: 'text-emerald-950',
    badgeBg: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  },
  {
    bg: 'bg-gradient-to-br from-[#FFEEC8] via-[#FFF6DE] to-[#FFECD2]',
    border: 'border-amber-300/95',
    numBg: 'bg-gradient-to-br from-amber-600 to-orange-600 text-white',
    accent: 'text-amber-950',
    badgeBg: 'bg-amber-100 text-amber-900 border-amber-300',
  },
  {
    bg: 'bg-gradient-to-br from-[#FCDFEB] via-[#FDECF3] to-[#FCE2F1]',
    border: 'border-pink-300/95',
    numBg: 'bg-gradient-to-br from-pink-600 to-rose-600 text-white',
    accent: 'text-pink-950',
    badgeBg: 'bg-pink-100 text-pink-900 border-pink-300',
  },
  {
    bg: 'bg-gradient-to-br from-[#D6FAFE] via-[#E8FDFF] to-[#DCF6FD]',
    border: 'border-cyan-300/95',
    numBg: 'bg-gradient-to-br from-cyan-600 to-sky-600 text-white',
    accent: 'text-cyan-950',
    badgeBg: 'bg-cyan-100 text-cyan-900 border-cyan-300',
  },
  {
    bg: 'bg-gradient-to-br from-[#EAE2FF] via-[#F3EEFF] to-[#E6DCFF]',
    border: 'border-violet-300/95',
    numBg: 'bg-gradient-to-br from-violet-600 to-purple-600 text-white',
    accent: 'text-violet-950',
    badgeBg: 'bg-violet-100 text-violet-900 border-violet-300',
  },
];

const QUICK_SECTION_PRESETS = [
  { name: 'Arithmetic', keywords: ['mental ability', 'arithmetic', 'math', 'quant', 'numerical'], isCa: false },
  { name: 'Reasoning', keywords: ['mental ability', 'reasoning', 'logic', 'analytical'], isCa: false },
  { name: 'General Studies', keywords: ['history', 'geography', 'society', 'constitution', 'economy', 'science'], isCa: false },
  { name: 'Current Affairs', keywords: ['current'], isCa: true },
];

const QUICK_TEST_TEMPLATES = [
  {
    id: 'mini_15',
    title: 'Quick Daily Drill',
    badge: '15 Mins · Fast',
    desc: '15 MCQs · +1 / -0.25 · Great for daily warm-up',
    questions: 15,
    duration: 15,
    pos: 1,
    neg: 0.25,
    difficulty: 'mixed' as const,
    useSections: false,
    cardBg: 'bg-gradient-to-br from-[#DCFCEB] via-[#EAFDF3] to-[#D6F5E8] border-emerald-400/90 hover:border-emerald-600',
    activeRing: 'ring-2 ring-emerald-600 border-emerald-600',
    iconBg: 'bg-gradient-to-br from-emerald-600 to-teal-600 text-white',
    badgeBg: 'bg-emerald-700 text-white',
  },
  {
    id: 'standard_30',
    title: 'Standard Chapter Mock',
    badge: '30 Mins · Balanced',
    desc: '30 MCQs · +1 / -0.25 · Ideal topic & subject test',
    questions: 30,
    duration: 30,
    pos: 1,
    neg: 0.25,
    difficulty: 'mixed' as const,
    useSections: false,
    cardBg: 'bg-gradient-to-br from-[#DCEBFF] via-[#EAF3FF] to-[#E0E7FF] border-indigo-400/90 hover:border-indigo-600',
    activeRing: 'ring-2 ring-indigo-600 border-indigo-600',
    iconBg: 'bg-gradient-to-br from-indigo-600 to-blue-600 text-white',
    badgeBg: 'bg-indigo-700 text-white',
  },
  {
    id: 'power_60',
    title: 'Sectional Power Test',
    badge: '60 Mins · Intensive',
    desc: '60 MCQs · +1 / -0.33 · Deep practice across syllabus',
    questions: 60,
    duration: 60,
    pos: 1,
    neg: 0.33,
    difficulty: 'medium' as const,
    useSections: false,
    cardBg: 'bg-gradient-to-br from-[#FFECC4] via-[#FFF5DC] to-[#FFE4C4] border-amber-400/90 hover:border-amber-600',
    activeRing: 'ring-2 ring-amber-600 border-amber-600',
    iconBg: 'bg-gradient-to-br from-amber-600 to-orange-600 text-white',
    badgeBg: 'bg-amber-700 text-white',
  },
  {
    id: 'grand_150',
    title: 'Full Exam Hall Paper',
    badge: '150 Mins · Exam Pattern',
    desc: '150 MCQs · +1 / -0.33 · Full-length simulation',
    questions: 150,
    duration: 150,
    pos: 1,
    neg: 0.33,
    difficulty: 'mixed' as const,
    useSections: false,
    cardBg: 'bg-gradient-to-br from-[#EADFFF] via-[#F3ECFF] to-[#FCE4F2] border-violet-400/90 hover:border-violet-600',
    activeRing: 'ring-2 ring-violet-600 border-violet-600',
    iconBg: 'bg-gradient-to-br from-violet-600 to-purple-600 text-white',
    badgeBg: 'bg-violet-700 text-white',
  },
];

function createEmptySectionDraft(
  name: string,
  questionCount = 15,
  overrides?: Partial<CustomSectionDraft>
): CustomSectionDraft {
  return {
    id: `sec-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    sectionName: name,
    questionCount,
    expanded: true,
    defaultTab: 'syllabus',
    sources: { ...EMPTY_SOURCES, caQuestionCount: Math.min(10, questionCount) },
    ...overrides,
  };
}

function buildScopedSubjectConfigsFromSelection(
  selection: QuestionSourceSelection,
  syllabus: Subject[],
  targetTotal: number
): MockTestSubjectConfig[] {
  const hasCa = selection.caCategories.length > 0 || selection.caMonths.length > 0;
  const caReserve = hasCa ? Math.min(targetTotal, selection.caQuestionCount || 0) : 0;
  const defaultAlloc = Math.max(
    1,
    Math.ceil(Math.max(1, targetTotal - caReserve) / Math.max(1, selection.subjectIds.length))
  );

  return selection.subjectIds.map((sId) => {
    const subj = syllabus.find((s) => s.id === sId);
    const subjUnitIds = new Set((subj?.units || []).map((u) => u.id));
    const scopedUnitIds = selection.unitIds.filter((id) => subjUnitIds.has(id));
    const subjTopicIds = new Set(
      (subj?.units || []).flatMap((u) => (u.topics || []).map((t) => t.id))
    );
    const scopedTopicIds = selection.topicIds.filter((id) => subjTopicIds.has(id));

    return {
      subjectId: sId,
      subjectName: subj?.name,
      unitIds: scopedUnitIds,
      topicIds: scopedTopicIds,
      questionCount: selection.subjectQuestionCounts[sId] || defaultAlloc,
    };
  });
}

function summarizeSourceSelection(selection: QuestionSourceSelection, syllabus: Subject[]): string {
  const parts: string[] = [];
  if (selection.subjectIds.length > 0) {
    const names = syllabus
      .filter((s) => selection.subjectIds.includes(s.id))
      .map((s) => s.name);
    const subjText =
      names.length <= 2
        ? names.join(', ')
        : `${names.slice(0, 2).join(', ')} +${names.length - 2}`;
    parts.push(subjText);
    if (selection.unitIds.length > 0) {
      parts.push(`${selection.unitIds.length} ${selection.unitIds.length === 1 ? 'Unit' : 'Units'}`);
    }
    if (selection.topicIds.length > 0) {
      parts.push(`${selection.topicIds.length} ${selection.topicIds.length === 1 ? 'Topic' : 'Topics'}`);
    }
  }

  const caParts: string[] = [];
  if (selection.caCategories.length > 0) {
    caParts.push(`${selection.caCategories.length} Cat`);
  }
  if (selection.caMonths.length > 0) {
    caParts.push(`${selection.caMonths.length} Mo`);
  }
  if (caParts.length > 0) {
    parts.push(`Current Affairs (${caParts.join(', ')})`);
  }

  return parts.length > 0 ? parts.join(' · ') : 'All syllabus questions in category';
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
  isDesktopMode = false,
}: MockTestGeneratorProps) {
  const appId = activeApp?.id || '';
  const layoutStorageKey = `mock_test_section_layout_${appId || 'default'}`;

  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [genError, setGenError] = useState<string | null>(null);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('standard_30');
  const [activeNavSection, setActiveNavSection] = useState<string>('mtg-blueprints');

  const scrollToGeneratorSection = (sectionId: string) => {
    setActiveNavSection(sectionId);
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // Step 1: Syllabus Category
  const [examStage, setExamStage] = useState<'prelims' | 'mains' | 'both'>('prelims');

  // Step 2: Basic Test Settings
  const [testTitle, setTestTitle] = useState<string>('');
  const [difficulty, setDifficulty] = useState<MockTestConfig['difficulty']>('mixed');
  const [totalQuestions, setTotalQuestions] = useState<number>(30);
  const [durationMinutes, setDurationMinutes] = useState<number>(30);
  const [positiveMarks, setPositiveMarks] = useState<number>(1);
  const [negativeMarks, setNegativeMarks] = useState<number>(0.25);
  const [totalMarks, setTotalMarks] = useState<number>(30);

  // Step 3: Paper Structure Mode (Simple Unified Paper vs Multi-Section Paper)
  const [useCustomSections, setUseCustomSections] = useState<boolean>(false);
  const [customSections, setCustomSections] = useState<CustomSectionDraft[]>([]);
  const [hasSavedLayout, setHasSavedLayout] = useState<boolean>(() => {
    try {
      const raw = localStorage.getItem(layoutStorageKey);
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) && parsed.length > 0;
    } catch {
      return false;
    }
  });

  // Step 4: Main-Screen Question Sources (Used ONLY when useCustomSections is false)
  const [mainSources, setMainSources] = useState<QuestionSourceSelection>({ ...EMPTY_SOURCES });

  const fullSyllabus = activeApp?.syllabus || [];

  // Filter syllabus subjects by selected Syllabus Category (Prelims / Mains / Both)
  const stageSyllabus = useMemo(() => {
    if (examStage === 'both') return fullSyllabus;
    const filtered = fullSyllabus.filter(
      (s) => !s.category || s.category === 'both' || s.category === examStage
    );
    return filtered.length > 0 ? filtered : fullSyllabus;
  }, [fullSyllabus, examStage]);

  // Stage-wise summary counts for Step 1 cards
  const stageOverview = useMemo(() => {
    const appQs = (questions || []).filter((q) => {
      if (!q || !q.id) return false;
      if (q.appId && appId && q.appId !== appId && q.appId !== 'all') return false;
      return true;
    });

    const calcStage = (st: 'prelims' | 'mains' | 'both') => {
      const subjs =
        st === 'both'
          ? fullSyllabus
          : fullSyllabus.filter((s) => !s.category || s.category === 'both' || s.category === st);
      const qs =
        st === 'both'
          ? appQs
          : appQs.filter((q) => !q.category || q.category === 'both' || q.category === st);
      return { subjects: subjs.length, questions: qs.length };
    };

    return {
      prelims: calcStage('prelims'),
      mains: calcStage('mains'),
      both: calcStage('both'),
    };
  }, [fullSyllabus, questions, appId]);

  // Sync default title when examStage or app name changes
  useEffect(() => {
    const stageName =
      examStage === 'both' ? 'Prelims & Mains' : examStage === 'prelims' ? 'Prelims' : 'Mains';
    setTestTitle((prev) => {
      if (!prev || prev.includes('Custom Mock Test')) {
        return `${activeApp?.name || 'Exam'} Custom Mock Test (${stageName})`;
      }
      return prev;
    });
  }, [examStage, activeApp?.name]);

  // Auto-sync totalQuestions with sum of custom sections when Custom Sections are enabled
  useEffect(() => {
    if (useCustomSections && customSections.length > 0) {
      const sum = customSections.reduce((acc, sec) => acc + Math.max(0, Number(sec.questionCount || 0)), 0);
      if (sum > 0 && sum !== totalQuestions) {
        setTotalQuestions(sum);
      }
    }
  }, [useCustomSections, customSections, totalQuestions]);

  // Auto-sync totalMarks with totalQuestions * positiveMarks
  useEffect(() => {
    setTotalMarks(Number((totalQuestions * positiveMarks).toFixed(2)));
  }, [totalQuestions, positiveMarks]);

  // Precompute question counts per subject / unit / topic for the active Syllabus Category
  const countMaps: CountMaps = useMemo(() => {
    const appQuestions = (questions || []).filter((q) => {
      if (!q || !q.id) return false;
      if (q.appId && appId && q.appId !== appId && q.appId !== 'all') return false;
      if (examStage !== 'both' && q.category && q.category !== 'both' && q.category !== examStage) {
        return false;
      }
      if (difficulty && difficulty !== 'mixed' && (q as any).difficulty && (q as any).difficulty !== difficulty) {
        return false;
      }
      return true;
    });

    const bySubject: Record<string, number> = {};
    const byUnit: Record<string, number> = {};
    const byTopic: Record<string, number> = {};

    appQuestions.forEach((q) => {
      if (q.subjectId) bySubject[q.subjectId] = (bySubject[q.subjectId] || 0) + 1;
      if (q.unitId) byUnit[q.unitId] = (byUnit[q.unitId] || 0) + 1;
      if (q.topicId) byTopic[q.topicId] = (byTopic[q.topicId] || 0) + 1;
    });

    return { bySubject, byUnit, byTopic, totalForStage: appQuestions.length };
  }, [questions, appId, examStage, difficulty]);

  // Build normalized MockTestSectionConfig[] from customSections state
  const builtSectionsConfig: MockTestSectionConfig[] = useMemo(() => {
    return customSections.map((sec) => {
      const subjects = buildScopedSubjectConfigsFromSelection(
        sec.sources,
        fullSyllabus,
        sec.questionCount
      );
      const hasCa = sec.sources.caCategories.length > 0 || sec.sources.caMonths.length > 0;
      const caTarget = hasCa
        ? subjects.length === 0
          ? sec.questionCount
          : Math.min(sec.questionCount, sec.sources.caQuestionCount || 0)
        : 0;

      return {
        id: sec.id,
        sectionName: sec.sectionName.trim(),
        questionCount: Math.max(0, Number(sec.questionCount || 0)),
        subjects,
        caConfig: {
          months: sec.sources.caMonths,
          categories: sec.sources.caCategories,
          totalCaQuestions: caTarget,
        },
      };
    });
  }, [customSections, fullSyllabus]);

  // Live availability for Custom Sections Mode
  const sectionsAvailability = useMemo(() => {
    if (!useCustomSections || builtSectionsConfig.length === 0) return null;
    return calculateAllSectionsAvailability(
      questions,
      currentAffairs,
      appId,
      builtSectionsConfig,
      examStage,
      difficulty
    );
  }, [useCustomSections, builtSectionsConfig, questions, currentAffairs, appId, examStage, difficulty]);

  // Live availability for Standard Mode (and unified pool summary)
  const mainSubjectConfigs = useMemo(
    () => buildScopedSubjectConfigsFromSelection(mainSources, fullSyllabus, totalQuestions),
    [mainSources, fullSyllabus, totalQuestions]
  );

  const poolResult = useMemo(() => {
    const hasMainCa = mainSources.caCategories.length > 0 || mainSources.caMonths.length > 0;
    const currentConfig: Partial<MockTestConfig> = {
      testType: 'custom_mixed',
      stage: examStage,
      useCustomSections,
      difficulty,
      subjects: useCustomSections ? [] : mainSubjectConfigs,
      sections: useCustomSections ? builtSectionsConfig : [],
      caConfig: useCustomSections
        ? { months: [], categories: [], totalCaQuestions: 0 }
        : {
            months: mainSources.caMonths,
            categories: mainSources.caCategories,
            totalCaQuestions: hasMainCa
              ? mainSubjectConfigs.length === 0
                ? totalQuestions
                : Math.min(totalQuestions, mainSources.caQuestionCount || 0)
              : 0,
          },
    };

    return calculateAvailableQuestionPool(questions, currentAffairs, appId, currentConfig);
  }, [
    questions,
    currentAffairs,
    appId,
    examStage,
    useCustomSections,
    difficulty,
    mainSubjectConfigs,
    builtSectionsConfig,
    mainSources,
    totalQuestions,
  ]);

  const totalUniqueAvailable = useCustomSections
    ? sectionsAvailability?.combinedUniqueTotal || 0
    : poolResult.totalAvailable + poolResult.totalCaAvailable;

  // Validate basic settings + section configuration + live pool availability
  const configValidation = useMemo(() => {
    return validateTestConfiguration({
      questionCount: totalQuestions,
      durationMinutes,
      positiveMarks,
      negativeMarks,
      totalMarks,
      useCustomSections,
      sections: useCustomSections ? builtSectionsConfig : undefined,
    });
  }, [
    totalQuestions,
    durationMinutes,
    positiveMarks,
    negativeMarks,
    totalMarks,
    useCustomSections,
    builtSectionsConfig,
  ]);

  const poolShortfallIssues = useMemo(() => {
    const issues: string[] = [];
    if (useCustomSections && sectionsAvailability) {
      sectionsAvailability.perSection.forEach((secInfo) => {
        const sim = sectionsAvailability.simulatedShortfalls[secInfo.sectionId];
        if (sim) {
          issues.push(
            `"${secInfo.sectionName || 'Untitled Section'}" requests ${sim.requested} Qs, but only ${sim.assignable} unique Qs are available from its selected sources.`
          );
        }
      });
    } else if (!useCustomSections) {
      if (totalUniqueAvailable < totalQuestions) {
        issues.push(
          `Selected sources contain ${totalUniqueAvailable} available questions, which is fewer than the ${totalQuestions} questions requested.`
        );
      }
    }
    return issues;
  }, [useCustomSections, sectionsAvailability, totalUniqueAvailable, totalQuestions]);

  // Apply 1-Tap Quick Template
  const handleApplyTemplate = (tpl: (typeof QUICK_TEST_TEMPLATES)[number]) => {
    setGenError(null);
    setSelectedTemplateId(tpl.id);
    setUseCustomSections(tpl.useSections);
    const cappedQs =
      totalUniqueAvailable > 0 ? Math.min(tpl.questions, Math.max(5, totalUniqueAvailable)) : tpl.questions;
    setTotalQuestions(cappedQs);
    setDurationMinutes(cappedQs);
    setPositiveMarks(tpl.pos);
    setNegativeMarks(tpl.neg);
    setDifficulty(tpl.difficulty);
  };

  // Custom Section CRUD Handlers
  const handleToggleCustomSections = (enabled: boolean) => {
    setGenError(null);
    setUseCustomSections(enabled);
    if (enabled && customSections.length === 0) {
      const initialCount = Math.max(5, Math.min(15, Math.floor(totalQuestions / 2) || 15));
      setCustomSections([
        createEmptySectionDraft('Section 1', initialCount),
        createEmptySectionDraft('Section 2', Math.max(5, totalQuestions - initialCount), {
          expanded: false,
        }),
      ]);
    }
  };

  const handleAddSection = (preset?: (typeof QUICK_SECTION_PRESETS)[number]) => {
    setGenError(null);
    const nextIdx = customSections.length + 1;
    const sectionName = preset ? preset.name : `Section ${nextIdx}`;
    const defaultCount = 15;

    // Smart source prefill if preset matches a subject or Current Affairs
    const sources: QuestionSourceSelection = {
      ...EMPTY_SOURCES,
      caQuestionCount: defaultCount,
    };
    let defaultTab: 'syllabus' | 'current_affairs' = 'syllabus';

    if (preset?.isCa) {
      defaultTab = 'current_affairs';
      sources.caCategories = ['state', 'national'];
    } else if (preset && preset.keywords.length > 0) {
      const matchedSubj = stageSyllabus.find((s) =>
        preset.keywords.some((kw) => s.name.toLowerCase().includes(kw))
      );
      if (matchedSubj) {
        sources.subjectIds = [matchedSubj.id];
      }
    }

    const newDraft = createEmptySectionDraft(sectionName, defaultCount, {
      expanded: true,
      defaultTab,
      sources,
    });

    setUseCustomSections(true);
    setCustomSections((prev) => [
      ...prev.map((s) => ({ ...s, expanded: false })),
      newDraft,
    ]);
  };

  const handleUpdateSection = (
    sectionId: string,
    updater: (prev: CustomSectionDraft) => CustomSectionDraft
  ) => {
    setGenError(null);
    setCustomSections((prev) =>
      prev.map((sec) => (sec.id === sectionId ? updater(sec) : sec))
    );
  };

  const handleRemoveSection = (sectionId: string) => {
    setGenError(null);
    setCustomSections((prev) => {
      const next = prev.filter((sec) => sec.id !== sectionId);
      if (next.length === 0) {
        setUseCustomSections(false);
      }
      return next;
    });
  };

  const handleMoveSection = (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= customSections.length) return;
    setCustomSections((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(targetIdx, 0, moved);
      return copy;
    });
  };

  const handleLoadSavedLayout = () => {
    try {
      const raw = localStorage.getItem(layoutStorageKey);
      if (!raw) return;
      const parsed = JSON.parse(raw) as CustomSectionDraft[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        setCustomSections(
          parsed.map((sec, idx) => ({
            ...sec,
            id: `sec-${Date.now()}-${idx}`,
            expanded: idx === 0,
            sources: { ...EMPTY_SOURCES, ...(sec.sources || {}) },
          }))
        );
        setUseCustomSections(true);
        setGenError(null);
      }
    } catch {
      // ignore storage errors
    }
  };

  const handleFitCountsToAvailable = () => {
    setGenError(null);
    if (useCustomSections && sectionsAvailability) {
      setCustomSections((prev) =>
        prev.map((sec) => {
          const sim = sectionsAvailability.simulatedShortfalls[sec.id];
          if (!sim) return sec;
          return {
            ...sec,
            questionCount: Math.max(1, sim.assignable),
          };
        })
      );
    } else if (!useCustomSections && totalUniqueAvailable > 0) {
      setTotalQuestions(totalUniqueAvailable);
    }
  };

  const handleResetAll = () => {
    setMainSources({ ...EMPTY_SOURCES });
    setCustomSections([]);
    setUseCustomSections(false);
    setSelectedTemplateId('standard_30');
    setTotalQuestions(30);
    setDurationMinutes(30);
    setPositiveMarks(1);
    setNegativeMarks(0.25);
    setDifficulty('mixed');
    setGenError(null);
  };

  // Switch Syllabus Category cleanly and prune any subject selections outside the new category
  const handleSelectStage = (st: 'prelims' | 'mains' | 'both') => {
    setExamStage(st);
    setGenError(null);

    if (st === 'both') return;
    const allowedSubjects = fullSyllabus.filter(
      (s) => !s.category || s.category === 'both' || s.category === st
    );
    if (allowedSubjects.length === 0) return;

    const allowedSubjIds = new Set(allowedSubjects.map((s) => s.id));
    const allowedUnitIds = new Set(
      allowedSubjects.flatMap((s) => (s.units || []).map((u) => u.id))
    );
    const allowedTopicIds = new Set(
      allowedSubjects.flatMap((s) =>
        (s.units || []).flatMap((u) => (u.topics || []).map((t) => t.id))
      )
    );

    const pruneSelection = (sel: QuestionSourceSelection): QuestionSourceSelection => ({
      ...sel,
      subjectIds: sel.subjectIds.filter((id) => allowedSubjIds.has(id)),
      unitIds: sel.unitIds.filter((id) => allowedUnitIds.has(id)),
      topicIds: sel.topicIds.filter((id) => allowedTopicIds.has(id)),
    });

    setMainSources((prev) => pruneSelection(prev));
    setCustomSections((prev) =>
      prev.map((sec) => ({ ...sec, sources: pruneSelection(sec.sources) }))
    );
  };

  const handleGenerate = async (startImmediately: boolean = false) => {
    setGenError(null);

    if (!testTitle.trim()) {
      setGenError('Please enter a Mock Test Title in Step 2 (Basic Test Settings).');
      return;
    }

    if (!configValidation.isValid) {
      setGenError(configValidation.errors[0] || 'Invalid mock test configuration.');
      return;
    }

    if (totalUniqueAvailable === 0) {
      setGenError(
        'No matching questions were found in the exam database for your selected sources. Please broaden your selection or add questions in Admin Panel.'
      );
      return;
    }

    if (poolShortfallIssues.length > 0) {
      setGenError(
        `${poolShortfallIssues[0]} Click "Auto-Fit to Available Pool" or adjust your selected sources before generating.`
      );
      return;
    }

    setIsGenerating(true);

    try {
      // Persist custom section layout for easy one-click restore later
      if (useCustomSections && customSections.length > 0) {
        try {
          localStorage.setItem(layoutStorageKey, JSON.stringify(customSections));
          setHasSavedLayout(true);
        } catch {
          // ignore quota errors
        }
      }

      const hasMainCa = mainSources.caCategories.length > 0 || mainSources.caMonths.length > 0;
      const derivedType: MockTestConfig['testType'] = useCustomSections
        ? 'custom_mixed'
        : hasMainCa && mainSources.subjectIds.length === 0
        ? 'current_affairs'
        : mainSources.topicIds.length > 0
        ? 'topic_wise'
        : mainSources.unitIds.length > 0
        ? 'unit_wise'
        : mainSources.subjectIds.length === 1
        ? 'subject_wise'
        : mainSources.subjectIds.length === 0
        ? 'full_length'
        : 'custom_mixed';

      const config: MockTestConfig = {
        testType: derivedType,
        stage: examStage,
        useCustomSections,
        subjects: useCustomSections ? [] : mainSubjectConfigs,
        sections: useCustomSections ? builtSectionsConfig : [],
        caConfig: useCustomSections
          ? { months: [], categories: [], totalCaQuestions: 0 }
          : {
              months: mainSources.caMonths,
              categories: mainSources.caCategories,
              totalCaQuestions: hasMainCa
                ? mainSubjectConfigs.length === 0
                  ? totalQuestions
                  : Math.min(totalQuestions, mainSources.caQuestionCount || 0)
                : 0,
            },
        difficulty,
        questionCount: totalQuestions,
        durationMinutes,
        totalMarks,
        positiveMarks,
        negativeMarks,
      };

      const result = generateMockTestQuestions(questions, currentAffairs, appId, config);

      if (result.error) {
        setGenError(result.error);
        setIsGenerating(false);
        return;
      }

      if (result.questions.length === 0) {
        setGenError('Unable to assemble questions for this configuration.');
        setIsGenerating(false);
        return;
      }

      const testId = `mock-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;

      let summaryNote = 'Full Syllabus Mock Test';
      if (useCustomSections && builtSectionsConfig.length > 0) {
        const secNames = builtSectionsConfig
          .slice(0, 3)
          .map((s) => `${s.sectionName} (${s.questionCount})`);
        summaryNote = `Sections: ${secNames.join(', ')}${
          builtSectionsConfig.length > 3 ? ` +${builtSectionsConfig.length - 3} more` : ''
        }`;
      } else if (mainSources.subjectIds.length > 0) {
        const selectedSubjectNames = fullSyllabus
          .filter((s) => mainSources.subjectIds.includes(s.id))
          .map((s) => s.name);
        summaryNote = `Subjects: ${selectedSubjectNames.slice(0, 3).join(', ')}${
          selectedSubjectNames.length > 3 ? ` +${selectedSubjectNames.length - 3} more` : ''
        }`;
      } else if (hasMainCa) {
        summaryNote = 'Current Affairs Special Mock Test';
      }

      const newMockTest: MockTest = {
        id: testId,
        title: testTitle.trim() || `${activeApp?.name || 'Exam'} Mock Test`,
        description: `${summaryNote} · ${result.questions.length} Qs · ${durationMinutes} mins`,
        appId: appId || 'all',
        appName: activeApp?.name,
        creatorType: 'user',
        creatorUserId: userId,
        creatorUserName: userName || userEmail || 'Aspirant',
        status: 'published',
        config,
        questionIds: result.questions.map((q) => q.id),
        questions: result.questions,
        questionsCount: result.questions.length,
        durationMinutes,
        totalMarks: Number((result.questions.length * positiveMarks).toFixed(2)),
        positiveMarks,
        negativeMarks,
        createdAt: new Date().toISOString(),
      };

      await saveMockTestToFirestore(newMockTest);

      if (onTestCreated) onTestCreated(newMockTest, startImmediately);
      setIsGenerating(false);
      onClose();
    } catch (err: any) {
      setGenError(err?.message || 'Failed to generate mock test.');
      setIsGenerating(false);
    }
  };

  const canFitAvailable =
    poolShortfallIssues.length > 0 &&
    ((useCustomSections &&
      sectionsAvailability &&
      sectionsAvailability.combinedUniqueTotal > 0 &&
      Object.values(sectionsAvailability.simulatedShortfalls).some((s) => s.assignable > 0)) ||
      (!useCustomSections && totalUniqueAvailable > 0));

  const isReadyToGenerate =
    configValidation.isValid && poolShortfallIssues.length === 0 && totalUniqueAvailable > 0;

  return (
    <div
      className={`fixed inset-y-0 right-0 bg-gradient-to-br from-[#DEE9FF] via-[#E8F3FF] to-[#E2F7F0] overflow-y-auto text-slate-900 font-sans screen-open-combo ${
        isDesktopMode ? 'left-0 lg:left-64 xl:left-[264px] z-40' : 'left-0 z-50'
      }`}
    >
      <div
        className={`min-h-screen flex flex-col pb-12 ${
          isDesktopMode ? 'w-full max-w-full' : 'max-w-5xl mx-auto'
        }`}
      >
        {/* Premium Tinted Sticky Header */}
        <header className="sticky top-0 z-30 bg-gradient-to-r from-[#E6EEFF]/95 via-[#EDF5FF]/95 to-[#E4F9F3]/95 backdrop-blur-md border-b border-indigo-200/90 px-3.5 py-2.5 sm:px-6 sm:py-3 shadow-xs">
          <div className="flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 hover:brightness-105 text-white transition-all cursor-pointer shrink-0 shadow-2xs"
                aria-label="Back to Mock Tests"
              >
                <ArrowLeft className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h1 className="text-sm sm:text-lg font-black tracking-tight text-indigo-950 truncate">
                    Custom Mock Test Generator
                  </h1>
                  <span className="hidden md:inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-[10px] font-extrabold uppercase tracking-wider">
                    <Sparkles className="w-2.5 h-2.5" />
                    Easy 4-Step Studio
                  </span>
                </div>
                <p className="text-[11px] sm:text-xs font-semibold text-indigo-900/75 truncate">
                  {activeApp?.name || 'Exam Portal'} · Build your custom exam paper in seconds
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <div
                className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl border text-[11px] sm:text-xs font-extrabold tabular-nums shadow-2xs ${
                  totalUniqueAvailable >= totalQuestions
                    ? 'bg-gradient-to-r from-[#D6FBE6] to-[#E6FDF0] border-emerald-400 text-emerald-950'
                    : 'bg-gradient-to-r from-[#FFE8EC] to-[#FFF0F2] border-rose-400 text-rose-950'
                }`}
              >
                <Layers className="w-3.5 h-3.5 shrink-0" />
                <span>Pool: {totalUniqueAvailable} Qs</span>
              </div>

              {(useCustomSections ||
                mainSources.subjectIds.length > 0 ||
                mainSources.caCategories.length > 0 ||
                mainSources.caMonths.length > 0) && (
                <button
                  type="button"
                  onClick={handleResetAll}
                  className="px-2.5 py-1.5 rounded-xl bg-gradient-to-r from-[#FFE4E8] to-[#FFF0F3] hover:from-rose-200 hover:to-rose-100 border border-rose-300 text-xs font-extrabold text-rose-900 flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap shrink-0 shadow-2xs"
                >
                  <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden sm:inline">Reset</span>
                </button>
              )}
            </div>
          </div>

          {/* 4-Step Visual Progress Guide Strip */}
          <div className="grid grid-cols-4 gap-1.5 pt-2 mt-2 border-t border-indigo-200/70">
            {[
              {
                num: '1',
                title: 'Exam Stage',
                val: examStage === 'both' ? 'Full (Both)' : examStage === 'prelims' ? 'Prelims' : 'Mains',
                bg: 'bg-gradient-to-r from-[#D8EEFF] to-[#E6F4FF] border-sky-300 text-sky-950',
                badge: 'bg-sky-600 text-white',
              },
              {
                num: '2',
                title: 'Size & Marks',
                val: `${totalQuestions} Qs · ${durationMinutes}m`,
                bg: 'bg-gradient-to-r from-[#E4E2FF] to-[#EFEeff] border-indigo-300 text-indigo-950',
                badge: 'bg-indigo-600 text-white',
              },
              {
                num: '3',
                title: 'Paper Format',
                val: useCustomSections ? `${customSections.length} Sections` : 'Single Paper',
                bg: 'bg-gradient-to-r from-[#EDE0FF] to-[#F5EEFF] border-violet-300 text-violet-950',
                badge: 'bg-violet-600 text-white',
              },
              {
                num: '4',
                title: 'Topics & Ready',
                val: isReadyToGenerate ? 'Ready to Start' : 'Check Pool',
                bg: isReadyToGenerate
                  ? 'bg-gradient-to-r from-[#D4FAE5] to-[#E6FDF0] border-emerald-400 text-emerald-950'
                  : 'bg-gradient-to-r from-[#FFEEC8] to-[#FFF6DE] border-amber-400 text-amber-950',
                badge: isReadyToGenerate ? 'bg-emerald-600 text-white' : 'bg-amber-600 text-white',
              },
            ].map((st) => (
              <div
                key={st.num}
                className={`px-2 py-1 rounded-lg border flex items-center gap-1.5 min-w-0 ${st.bg}`}
              >
                <span
                  className={`w-4 h-4 rounded-md text-[10px] font-black flex items-center justify-center shrink-0 tabular-nums ${st.badge}`}
                >
                  {st.num}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-[9px] sm:text-[10px] font-bold opacity-75 truncate leading-tight">
                    {st.title}
                  </div>
                  <div className="text-[10px] sm:text-[11px] font-extrabold truncate leading-tight tabular-nums">
                    {st.val}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </header>

        {/* Main Content */}
        <main className={`${isDesktopMode ? 'p-4 sm:p-6 lg:px-7' : 'p-3 sm:p-5'} flex-1`}>
          <div className={isDesktopMode ? 'grid grid-cols-1 lg:grid-cols-12 gap-6 items-start' : 'space-y-4'}>
            {isDesktopMode && (
              <aside className="hidden lg:flex flex-col lg:col-span-3 lg:sticky lg:top-28 space-y-3">
                <div className="rounded-3xl bg-white/95 border border-indigo-200/90 p-3.5 shadow-sm space-y-2.5">
                  <div className="px-2 py-1 flex items-center justify-between">
                    <span className="text-[11px] font-black uppercase tracking-wider text-indigo-950">
                      Studio Navigation
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-indigo-100 text-indigo-800 text-[10px] font-extrabold">
                      4 Steps
                    </span>
                  </div>

                  <nav className="space-y-1.5" aria-label="Mock test generator steps">
                    {[
                      {
                        id: 'mtg-blueprints',
                        label: 'Instant Blueprints',
                        sub: '1-tap paper presets',
                        badge: 'Quick',
                        activeClass: 'bg-gradient-to-r from-amber-500 to-orange-600 text-white border-amber-500 shadow-sm',
                        idleClass: 'bg-[#FFF9EC] text-amber-950 border-amber-200 hover:border-amber-400',
                      },
                      {
                        id: 'mtg-stage',
                        label: '1. Exam Stage',
                        sub: examStage === 'both' ? 'Full (Prelims + Mains)' : examStage === 'prelims' ? 'Prelims Syllabus' : 'Mains Syllabus',
                        badge: `${stageSyllabus.length} Sub`,
                        activeClass: 'bg-gradient-to-r from-sky-600 to-indigo-600 text-white border-sky-600 shadow-sm',
                        idleClass: 'bg-[#F0F7FF] text-sky-950 border-sky-200 hover:border-sky-400',
                      },
                      {
                        id: 'mtg-settings',
                        label: '2. Size & Marks',
                        sub: `${totalQuestions} Qs · ${durationMinutes}m · ${totalMarks}M`,
                        badge: difficulty,
                        activeClass: 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white border-indigo-600 shadow-sm',
                        idleClass: 'bg-[#F3F2FF] text-indigo-950 border-indigo-200 hover:border-indigo-400',
                      },
                      {
                        id: 'mtg-format',
                        label: '3. Paper Format',
                        sub: useCustomSections ? `${customSections.length} Custom Sections` : 'Single Combined Paper',
                        badge: useCustomSections ? 'Sections' : 'Unified',
                        activeClass: 'bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white border-violet-600 shadow-sm',
                        idleClass: 'bg-[#F8F0FF] text-violet-950 border-violet-200 hover:border-violet-400',
                      },
                      ...(!useCustomSections
                        ? [
                            {
                              id: 'mtg-sources',
                              label: '4. Pick Topics & CA',
                              sub: `${totalUniqueAvailable} matching Qs`,
                              badge: 'Pool',
                              activeClass: 'bg-gradient-to-r from-teal-600 to-emerald-600 text-white border-teal-600 shadow-sm',
                              idleClass: 'bg-[#EBFCF6] text-teal-950 border-teal-200 hover:border-teal-400',
                            },
                          ]
                        : []),
                      {
                        id: 'mtg-launch',
                        label: 'Review & Launch',
                        sub: isReadyToGenerate ? 'Ready to start exam' : 'Adjust pool counts',
                        badge: isReadyToGenerate ? 'Ready' : 'Check',
                        activeClass: 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white border-emerald-600 shadow-sm',
                        idleClass: 'bg-[#EDFDF3] text-emerald-950 border-emerald-200 hover:border-emerald-400',
                      },
                    ].map((navItem) => {
                      const isActive = activeNavSection === navItem.id;
                      return (
                        <button
                          key={navItem.id}
                          type="button"
                          onClick={() => scrollToGeneratorSection(navItem.id)}
                          className={`w-full text-left px-3 py-2.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-2 ${
                            isActive ? navItem.activeClass : navItem.idleClass
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-black truncate">{navItem.label}</div>
                            <div className={`text-[10.5px] font-semibold truncate ${isActive ? 'text-white/90' : 'opacity-75'}`}>
                              {navItem.sub}
                            </div>
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded-lg text-[10px] font-extrabold capitalize shrink-0 tabular-nums ${
                              isActive ? 'bg-white/20 text-white' : 'bg-white/90 text-slate-800 border border-slate-200/80'
                            }`}
                          >
                            {navItem.badge}
                          </span>
                        </button>
                      );
                    })}
                  </nav>
                </div>

                {/* Live Paper Summary & Quick Launch */}
                <div className="rounded-3xl bg-gradient-to-br from-[#FFF1DF] via-[#FFE6D4] to-[#F3E8FF] border border-orange-300/90 p-4 space-y-3 shadow-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-black uppercase tracking-wider text-orange-950">
                      Live Paper Blueprint
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-lg text-[10px] font-extrabold tabular-nums ${
                        totalUniqueAvailable >= totalQuestions
                          ? 'bg-emerald-600 text-white'
                          : 'bg-rose-600 text-white'
                      }`}
                    >
                      {totalUniqueAvailable} Qs Pool
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs tabular-nums">
                    <div className="rounded-xl bg-white/90 border border-orange-200 px-2.5 py-2">
                      <div className="text-[10px] font-bold text-slate-500">Questions</div>
                      <div className="text-sm font-black text-slate-900">{totalQuestions} Qs</div>
                    </div>
                    <div className="rounded-xl bg-white/90 border border-orange-200 px-2.5 py-2">
                      <div className="text-[10px] font-bold text-slate-500">Timer</div>
                      <div className="text-sm font-black text-slate-900">{durationMinutes} Mins</div>
                    </div>
                    <div className="rounded-xl bg-white/90 border border-orange-200 px-2.5 py-2">
                      <div className="text-[10px] font-bold text-slate-500">Total Marks</div>
                      <div className="text-sm font-black text-slate-900">{totalMarks} M</div>
                    </div>
                    <div className="rounded-xl bg-white/90 border border-orange-200 px-2.5 py-2">
                      <div className="text-[10px] font-bold text-slate-500">Marking</div>
                      <div className="text-sm font-black text-slate-900">+{positiveMarks} / -{negativeMarks}</div>
                    </div>
                  </div>

                  <div className="space-y-2 pt-1">
                    <button
                      type="button"
                      onClick={() => handleGenerate(true)}
                      disabled={isGenerating}
                      className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-emerald-600 via-teal-600 to-indigo-600 hover:brightness-105 text-white font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 shadow-sm whitespace-nowrap"
                    >
                      <Play className="w-3.5 h-3.5 fill-current shrink-0" />
                      <span>{isGenerating ? 'Preparing...' : 'Generate & Start Now'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleGenerate(false)}
                      disabled={isGenerating}
                      className="w-full py-2 px-4 rounded-xl bg-white hover:bg-indigo-50 border border-indigo-300 text-indigo-950 font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap"
                    >
                      <FileText className="w-3.5 h-3.5 text-indigo-700 shrink-0" />
                      <span>Save to Mock Tests</span>
                    </button>
                  </div>
                </div>
              </aside>
            )}

            <div className={isDesktopMode ? 'lg:col-span-9 min-w-0 space-y-5' : 'space-y-4'}>
          {/* Error Banner */}
          {genError && (
            <div
              role="alert"
              className="p-3.5 rounded-2xl bg-gradient-to-r from-[#FFE2E6] via-[#FFECF0] to-[#FFE4E8] border-2 border-rose-400 text-rose-950 text-xs font-bold flex items-start gap-2.5 shadow-sm"
            >
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span className="flex-1 leading-relaxed">{genError}</span>
            </div>
          )}

          {/* ============================================================== */}
          {/* QUICK 1-TAP READY TEMPLATES (2x2 GRID)                         */}
          {/* ============================================================== */}
          <section id="mtg-blueprints" className="scroll-mt-28 rounded-2xl bg-gradient-to-br from-[#FFF4D6] via-[#FFF9E8] to-[#FFE8D6] border border-amber-300/95 p-3.5 sm:p-4 space-y-3 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white flex items-center justify-center shrink-0 shadow-2xs">
                  <Zap className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-xs sm:text-sm font-black text-amber-950">
                    Instant 1-Tap Mock Test Blueprints
                  </h2>
                  <p className="text-[11px] font-semibold text-amber-900/80">
                    Tap any preset card below to auto-fill questions, time, and negative marking—or customize every detail below.
                  </p>
                </div>
              </div>
              <span className="text-[11px] font-extrabold text-amber-950 bg-white/85 px-2.5 py-1 rounded-lg border border-amber-300">
                Fastest Way to Start
              </span>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-2.5">
              {QUICK_TEST_TEMPLATES.map((tpl) => {
                const isSelected =
                  !useCustomSections &&
                  selectedTemplateId === tpl.id &&
                  totalQuestions ===
                    (totalUniqueAvailable > 0
                      ? Math.min(tpl.questions, Math.max(5, totalUniqueAvailable))
                      : tpl.questions);
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => handleApplyTemplate(tpl)}
                    className={`p-2.5 sm:p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-2 shadow-2xs ${
                      tpl.cardBg
                    } ${isSelected ? tpl.activeRing : ''}`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-1.5">
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold tracking-tight ${tpl.badgeBg}`}
                        >
                          {tpl.badge}
                        </span>
                        {isSelected && (
                          <CheckCircle2 className="w-4 h-4 text-slate-900 shrink-0" />
                        )}
                      </div>
                      <div className="text-xs sm:text-sm font-black text-slate-900 leading-snug">
                        {tpl.title}
                      </div>
                      <p className="text-[10px] sm:text-[11px] font-semibold text-slate-700 leading-snug">
                        {tpl.desc}
                      </p>
                    </div>

                    <div className="pt-1.5 border-t border-slate-900/10 flex items-center justify-between text-[10px] font-extrabold text-slate-900 tabular-nums">
                      <span>{tpl.questions} Questions</span>
                      <span>{tpl.duration} Mins</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* ============================================================== */}
          {/* STEP 1: SELECT SYLLABUS CATEGORY                               */}
          {/* ============================================================== */}
          <section id="mtg-stage" className="scroll-mt-28 rounded-2xl bg-gradient-to-br from-[#DDF0FF] via-[#EBF6FF] to-[#E0EAFF] border border-sky-300/95 p-3.5 sm:p-4 space-y-3 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-xl bg-gradient-to-br from-sky-600 to-indigo-600 text-white text-xs font-black flex items-center justify-center tabular-nums shrink-0 shadow-2xs">
                  1
                </span>
                <div>
                  <h2 className="text-sm sm:text-base font-black text-sky-950">
                    Step 1: Choose Examination Stage
                  </h2>
                  <p className="text-[11px] sm:text-xs font-semibold text-sky-900/80">
                    Pick whether your mock test should pull from Prelims, Mains, or the Complete Combined Syllabus.
                  </p>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-xl bg-white/90 border border-sky-300 text-xs font-extrabold text-sky-950 tabular-nums shadow-2xs">
                {stageSyllabus.length} Subjects · {countMaps.totalForStage} Qs Ready
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {(
                [
                  {
                    id: 'prelims',
                    label: 'Prelims Syllabus',
                    desc: 'Screening & objective foundation papers',
                    activeBg:
                      'bg-gradient-to-br from-[#C8F9DF] via-[#DCVCEB] to-[#C2F5DC] border-emerald-600 ring-2 ring-emerald-500/30 shadow-sm',
                    idleBg:
                      'bg-gradient-to-br from-[#E6FCF0] via-[#F0FEF7] to-[#E2F9EC] border-emerald-300/90 hover:border-emerald-500',
                    checkBg: 'bg-emerald-600',
                    pillBg: 'bg-emerald-700 text-white',
                    stats: stageOverview.prelims,
                  },
                  {
                    id: 'mains',
                    label: 'Mains Syllabus',
                    desc: 'Core merit papers & advanced syllabus',
                    activeBg:
                      'bg-gradient-to-br from-[#D6E2FF] via-[#E4ECFF] to-[#DCE0FF] border-indigo-600 ring-2 ring-indigo-500/30 shadow-sm',
                    idleBg:
                      'bg-gradient-to-br from-[#ECF0FF] via-[#F3F6FF] to-[#E8ECFF] border-indigo-300/90 hover:border-indigo-500',
                    checkBg: 'bg-indigo-600',
                    pillBg: 'bg-indigo-700 text-white',
                    stats: stageOverview.mains,
                  },
                  {
                    id: 'both',
                    label: 'Full Syllabus (Both)',
                    desc: 'Combined Prelims + Mains question bank',
                    activeBg:
                      'bg-gradient-to-br from-[#FFE5B4] via-[#FFF0CE] to-[#FFDFB0] border-amber-600 ring-2 ring-amber-500/30 shadow-sm',
                    idleBg:
                      'bg-gradient-to-br from-[#FFF4DA] via-[#FFF9EB] to-[#FFEFD0] border-amber-300/90 hover:border-amber-500',
                    checkBg: 'bg-amber-600',
                    pillBg: 'bg-amber-700 text-white',
                    stats: stageOverview.both,
                  },
                ] as const
              ).map((cat) => {
                const isSelected = examStage === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => handleSelectStage(cat.id)}
                    className={`p-3 sm:p-3.5 rounded-xl border text-left transition-all cursor-pointer flex items-start justify-between gap-2.5 ${
                      isSelected ? cat.activeBg : cat.idleBg
                    }`}
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="text-xs sm:text-sm font-black text-slate-900 truncate">
                        {cat.label}
                      </div>
                      <div className="text-[11px] font-medium text-slate-700 truncate">
                        {cat.desc}
                      </div>
                      <div className="pt-1 flex items-center gap-1.5">
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold tabular-nums ${cat.pillBg}`}
                        >
                          {cat.stats.subjects} Subjects · {cat.stats.questions} Qs
                        </span>
                      </div>
                    </div>
                    <div
                      className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 mt-0.5 border ${
                        isSelected
                          ? `${cat.checkBg} border-transparent text-white shadow-2xs`
                          : 'bg-white/80 border-slate-300 text-transparent'
                      }`}
                    >
                      <Check className="w-3 h-3 stroke-[3]" />
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* ============================================================== */}
          {/* STEP 2: BASIC TEST SETTINGS (2x2 PREMIUM PARAMETER CARDS)      */}
          {/* ============================================================== */}
          <section id="mtg-settings" className="scroll-mt-28 rounded-2xl bg-gradient-to-br from-[#E6EAFF] via-[#EFF2FF] to-[#E8E2FF] border border-indigo-300/95 p-3.5 sm:p-4 space-y-3.5 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white text-xs font-black flex items-center justify-center tabular-nums shrink-0 shadow-2xs">
                  2
                </span>
                <div>
                  <h2 className="text-sm sm:text-base font-black text-indigo-950">
                    Step 2: Paper Name, Questions, Time & Marking
                  </h2>
                  <p className="text-[11px] sm:text-xs font-semibold text-indigo-900/80">
                    Set your paper title, difficulty level, number of questions, timer, and marking rules.
                  </p>
                </div>
              </div>
              <div className="px-2.5 py-1 rounded-xl bg-white/90 border border-indigo-300 text-xs font-extrabold text-indigo-950 tabular-nums shadow-2xs">
                Total {totalMarks} Marks · +{positiveMarks} / -{negativeMarks}
              </div>
            </div>

            {/* Title & Difficulty Row in distinct tinted sub-cards */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
              <div className="md:col-span-7 p-3 rounded-xl bg-gradient-to-r from-[#F2F5FF] to-[#F7F9FF] border border-indigo-200/90 space-y-1.5">
                <label
                  htmlFor="mock-test-title"
                  className="text-xs font-extrabold text-indigo-950 flex items-center justify-between"
                >
                  <span>Mock Test Title</span>
                  <span className="text-[10px] font-bold text-indigo-700">Editable</span>
                </label>
                <input
                  id="mock-test-title"
                  type="text"
                  value={testTitle}
                  onChange={(e) => setTestTitle(e.target.value)}
                  placeholder="Enter custom mock test title..."
                  className="w-full px-3 py-2 rounded-xl bg-white border border-indigo-300 focus:border-indigo-600 text-xs sm:text-sm font-extrabold text-slate-900 focus:outline-none shadow-2xs"
                />
              </div>

              <div className="md:col-span-5 p-3 rounded-xl bg-gradient-to-r from-[#F3EEFF] to-[#F8F5FF] border border-violet-200/90 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-violet-950 flex items-center gap-1.5">
                    <Sliders className="w-3.5 h-3.5 text-violet-700" />
                    <span>Difficulty Level</span>
                  </span>
                  <span className="text-[10px] font-bold text-violet-700 capitalize">
                    {difficulty}
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-1 bg-violet-100/80 p-1 rounded-xl border border-violet-200">
                  {(['mixed', 'easy', 'medium', 'hard'] as const).map((diff) => (
                    <button
                      key={diff}
                      type="button"
                      onClick={() => setDifficulty(diff)}
                      className={`py-1.5 rounded-lg text-xs font-extrabold capitalize transition-all cursor-pointer whitespace-nowrap ${
                        difficulty === diff
                          ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-2xs'
                          : 'text-violet-950 hover:bg-white/80'
                      }`}
                    >
                      {diff}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* 2x2 / 4-Column Rich Tinted Parameter Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
              {/* Card 1: Total Questions */}
              <div className="p-3 rounded-xl bg-gradient-to-br from-[#D8EEFF] via-[#E8F5FF] to-[#DCEBFF] border border-sky-300/95 space-y-2 shadow-2xs">
                <label className="text-xs font-extrabold text-sky-950 flex items-center justify-between gap-1">
                  <span className="flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5 text-sky-700 shrink-0" />
                    <span>Total Questions</span>
                  </span>
                </label>
                <input
                  type="number"
                  min={1}
                  max={200}
                  value={totalQuestions}
                  readOnly={useCustomSections && customSections.length > 0}
                  onChange={(e) => {
                    if (useCustomSections && customSections.length > 0) return;
                    setTotalQuestions(Math.max(1, Math.min(200, Number(e.target.value) || 1)));
                  }}
                  className={`w-full border border-sky-400 rounded-lg px-2.5 py-1.5 text-sm font-black tabular-nums text-slate-900 focus:outline-none focus:border-sky-700 ${
                    useCustomSections && customSections.length > 0
                      ? 'bg-sky-100/80 cursor-not-allowed'
                      : 'bg-white'
                  }`}
                />
                {useCustomSections && customSections.length > 0 ? (
                  <p className="text-[10px] font-extrabold text-sky-900 bg-white/75 px-2 py-1 rounded-md border border-sky-200">
                    Auto-summed from {customSections.length}{' '}
                    {customSections.length === 1 ? 'section' : 'sections'}
                  </p>
                ) : (
                  <div className="grid grid-cols-5 gap-1">
                    {[15, 30, 50, 100, 150].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => {
                          setTotalQuestions(preset);
                          setDurationMinutes(preset);
                        }}
                        className={`py-1 rounded-md text-[10px] font-extrabold tabular-nums cursor-pointer transition-colors ${
                          totalQuestions === preset
                            ? 'bg-sky-700 text-white shadow-2xs'
                            : 'bg-white/90 text-sky-950 border border-sky-300 hover:bg-sky-100'
                        }`}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Card 2: Duration */}
              <div className="p-3 rounded-xl bg-gradient-to-br from-[#FFEBC2] via-[#FFF4DA] to-[#FFE4B8] border border-amber-300/95 space-y-2 shadow-2xs">
                <label className="text-xs font-extrabold text-amber-950 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                  <span>Duration (Mins)</span>
                </label>
                <input
                  type="number"
                  min={1}
                  max={300}
                  value={durationMinutes}
                  onChange={(e) =>
                    setDurationMinutes(Math.max(1, Math.min(300, Number(e.target.value) || 1)))
                  }
                  className="w-full bg-white border border-amber-400 rounded-lg px-2.5 py-1.5 text-sm font-black tabular-nums text-slate-900 focus:outline-none focus:border-amber-700"
                />
                <div className="grid grid-cols-5 gap-1">
                  {[15, 30, 60, 120, 150].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setDurationMinutes(preset)}
                      className={`py-1 rounded-md text-[10px] font-extrabold tabular-nums cursor-pointer transition-colors ${
                        durationMinutes === preset
                          ? 'bg-amber-700 text-white shadow-2xs'
                          : 'bg-white/90 text-amber-950 border border-amber-300 hover:bg-amber-100'
                      }`}
                    >
                      {preset}m
                    </button>
                  ))}
                </div>
              </div>

              {/* Card 3: Positive Marks */}
              <div className="p-3 rounded-xl bg-gradient-to-br from-[#D2FAE4] via-[#E4FCF0] to-[#CCF6E0] border border-emerald-300/95 space-y-2 shadow-2xs">
                <label className="text-xs font-extrabold text-emerald-950 flex items-center gap-1.5">
                  <Award className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                  <span>Correct Answer (+)</span>
                </label>
                <input
                  type="number"
                  step="0.25"
                  min={0.25}
                  value={positiveMarks}
                  onChange={(e) => setPositiveMarks(Math.max(0.25, Number(e.target.value) || 1))}
                  className="w-full bg-white border border-emerald-400 rounded-lg px-2.5 py-1.5 text-sm font-black tabular-nums text-emerald-950 focus:outline-none focus:border-emerald-700"
                />
                <div className="grid grid-cols-3 gap-1">
                  {[1, 1.5, 2].map((pm) => (
                    <button
                      key={pm}
                      type="button"
                      onClick={() => setPositiveMarks(pm)}
                      className={`py-1 rounded-md text-[10px] font-extrabold tabular-nums cursor-pointer transition-colors ${
                        positiveMarks === pm
                          ? 'bg-emerald-700 text-white shadow-2xs'
                          : 'bg-white/90 text-emerald-950 border border-emerald-300 hover:bg-emerald-100'
                      }`}
                    >
                      +{pm}
                    </button>
                  ))}
                </div>
              </div>

              {/* Card 4: Negative Marks */}
              <div className="p-3 rounded-xl bg-gradient-to-br from-[#FFDCE4] via-[#FFEBF0] to-[#FFD4E0] border border-rose-300/95 space-y-2 shadow-2xs">
                <label className="text-xs font-extrabold text-rose-950 flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5 text-rose-700 shrink-0" />
                  <span>Wrong Penalty (-)</span>
                </label>
                <input
                  type="number"
                  step="0.05"
                  min={0}
                  value={negativeMarks}
                  onChange={(e) => setNegativeMarks(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full bg-white border border-rose-400 rounded-lg px-2.5 py-1.5 text-sm font-black tabular-nums text-rose-950 focus:outline-none focus:border-rose-700"
                />
                <div className="grid grid-cols-4 gap-1">
                  {[0, 0.25, 0.33, 0.5].map((nm) => (
                    <button
                      key={nm}
                      type="button"
                      onClick={() => setNegativeMarks(nm)}
                      className={`py-1 rounded-md text-[10px] font-extrabold tabular-nums cursor-pointer transition-colors ${
                        negativeMarks === nm
                          ? 'bg-rose-700 text-white shadow-2xs'
                          : 'bg-white/90 text-rose-950 border border-rose-300 hover:bg-rose-100'
                      }`}
                    >
                      {nm === 0 ? 'No -ve' : `-${nm}`}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* ============================================================== */}
          {/* STEP 3: CHOOSE PAPER STRUCTURE (EASY 2-CARD VISUAL SELECTOR)   */}
          {/* ============================================================== */}
          <section id="mtg-format" className="scroll-mt-28 rounded-2xl bg-gradient-to-br from-[#EDE2FF] via-[#F4EEFF] to-[#E6D8FF] border border-violet-300/95 p-3.5 sm:p-4 space-y-3.5 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-7 h-7 rounded-xl bg-gradient-to-br from-violet-600 to-purple-600 text-white text-xs font-black flex items-center justify-center tabular-nums shrink-0 shadow-2xs">
                  3
                </span>
                <div className="min-w-0">
                  <h2 className="text-sm sm:text-base font-black text-violet-950">
                    Step 3: Choose Exam Paper Structure
                  </h2>
                  <p className="text-[11px] sm:text-xs font-semibold text-violet-900/80">
                    Pick <strong className="text-violet-950">Single Combined Paper</strong> for a quick test, or{' '}
                    <strong className="text-violet-950">Multi-Section Exam Paper</strong> to split into named sections (Part A, Part B, etc.).
                  </p>
                </div>
              </div>

              {hasSavedLayout && (
                <button
                  type="button"
                  onClick={handleLoadSavedLayout}
                  className="px-2.5 py-1.5 rounded-xl bg-white hover:bg-violet-50 border border-violet-300 text-xs font-extrabold text-violet-900 flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0 shadow-2xs"
                >
                  <History className="w-3.5 h-3.5 text-violet-700 shrink-0" />
                  <span>Restore Saved Sections</span>
                </button>
              )}
            </div>

            {/* 2 Clear Choice Cards: Single Combined Paper vs Multi-Section Paper */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => handleToggleCustomSections(false)}
                className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer flex items-start justify-between gap-3 ${
                  !useCustomSections
                    ? 'bg-gradient-to-br from-[#D4FAE5] via-[#E6FDF0] to-[#CCF5E0] border-emerald-600 ring-2 ring-emerald-500/30 shadow-sm'
                    : 'bg-white/85 border-violet-200 hover:border-violet-400'
                }`}
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="px-2 py-0.5 rounded-md bg-emerald-700 text-white text-[10px] font-extrabold uppercase tracking-wider">
                      Recommended · Easiest
                    </span>
                  </div>
                  <div className="text-xs sm:text-sm font-black text-slate-900">
                    Single Combined Paper
                  </div>
                  <p className="text-[11px] font-medium text-slate-700 leading-snug">
                    One unified question paper ({totalQuestions} Qs). Pick all syllabus or specific subjects in Step 4 below.
                  </p>
                </div>
                <div
                  className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 mt-0.5 border ${
                    !useCustomSections
                      ? 'bg-emerald-600 border-transparent text-white'
                      : 'bg-slate-50 border-slate-300 text-transparent'
                  }`}
                >
                  <Check className="w-3 h-3 stroke-[3]" />
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleToggleCustomSections(true)}
                className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer flex items-start justify-between gap-3 ${
                  useCustomSections
                    ? 'bg-gradient-to-br from-[#DDD0FF] via-[#EAE2FF] to-[#E2D4FF] border-violet-600 ring-2 ring-violet-500/30 shadow-sm'
                    : 'bg-white/85 border-violet-200 hover:border-violet-400'
                }`}
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="px-2 py-0.5 rounded-md bg-violet-700 text-white text-[10px] font-extrabold uppercase tracking-wider">
                      Advanced · Section-Wise
                    </span>
                  </div>
                  <div className="text-xs sm:text-sm font-black text-slate-900">
                    Multi-Section Exam Paper
                  </div>
                  <p className="text-[11px] font-medium text-slate-700 leading-snug">
                    Divide paper into named tabs (e.g., Arithmetic, General Studies, Current Affairs) with separate question counts.
                  </p>
                </div>
                <div
                  className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 mt-0.5 border ${
                    useCustomSections
                      ? 'bg-violet-600 border-transparent text-white'
                      : 'bg-slate-50 border-slate-300 text-transparent'
                  }`}
                >
                  <Check className="w-3 h-3 stroke-[3]" />
                </div>
              </button>
            </div>

            {/* Quick Section Presets + Add Section Controls */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-[11px] font-extrabold text-violet-950">
                Quick Add Section:
              </span>
              <button
                type="button"
                onClick={() => handleAddSection()}
                className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-purple-600 hover:brightness-105 text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition-all whitespace-nowrap shrink-0 shadow-2xs"
              >
                <Plus className="w-3.5 h-3.5 shrink-0" />
                <span>+ Custom Section</span>
              </button>

              {QUICK_SECTION_PRESETS.map((preset) => (
                <button
                  key={preset.name}
                  type="button"
                  onClick={() => handleAddSection(preset)}
                  className="px-2.5 py-1.5 rounded-xl bg-white/95 hover:bg-violet-100 border border-violet-300 text-xs font-extrabold text-violet-950 flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap shrink-0 shadow-2xs"
                >
                  <Plus className="w-3 h-3 text-violet-600 shrink-0" />
                  <span>{preset.name}</span>
                </button>
              ))}
            </div>

            {/* Configured Custom Section Cards */}
            {useCustomSections && (
              <div className="space-y-3 pt-1">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-violet-950 bg-white/90 rounded-xl border border-violet-300 px-3.5 py-2.5 shadow-2xs">
                  <span className="flex items-center gap-1.5">
                    <LayoutGrid className="w-4 h-4 text-violet-600 shrink-0" />
                    <span>
                      Each section below has its own title, question count, and syllabus/current affairs sources.
                    </span>
                  </span>
                  <span className="px-2.5 py-0.5 rounded-lg bg-violet-100 border border-violet-300 font-black tabular-nums whitespace-nowrap">
                    {customSections.length} {customSections.length === 1 ? 'Section' : 'Sections'} ·{' '}
                    {totalQuestions} Qs Total
                  </span>
                </div>

                {customSections.map((sec, idx) => {
                  const palette = SECTION_CARD_PALETTE[idx % SECTION_CARD_PALETTE.length];
                  const secPoolInfo = sectionsAvailability?.perSection.find(
                    (p) => p.sectionId === sec.id
                  );
                  const secShortfall = sectionsAvailability?.simulatedShortfalls[sec.id];
                  const sourceSummary = summarizeSourceSelection(sec.sources, fullSyllabus);

                  return (
                    <div
                      key={sec.id}
                      className={`rounded-2xl border-2 ${palette.bg} ${palette.border} overflow-hidden shadow-xs`}
                    >
                      {/* Section Header Bar */}
                      <div className="p-3 sm:p-3.5 space-y-2.5">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span
                            className={`w-7 h-7 rounded-xl text-xs font-black flex items-center justify-center tabular-nums shrink-0 shadow-2xs ${palette.numBg}`}
                          >
                            {String(idx + 1).padStart(2, '0')}
                          </span>

                          {/* Editable Section Name */}
                          <input
                            type="text"
                            value={sec.sectionName}
                            onChange={(e) =>
                              handleUpdateSection(sec.id, (prev) => ({
                                ...prev,
                                sectionName: e.target.value,
                              }))
                            }
                            placeholder="Section name (e.g., Arithmetic, Reasoning)"
                            aria-label={`Section ${idx + 1} name`}
                            className="flex-1 min-w-[160px] px-3 py-1.5 rounded-xl bg-white border border-slate-300 focus:border-indigo-600 text-xs sm:text-sm font-extrabold text-slate-900 focus:outline-none shadow-2xs"
                          />

                          {/* Section Question Count */}
                          <div className="flex items-center gap-1.5 bg-white px-2.5 py-1 rounded-xl border border-slate-300 shrink-0 shadow-2xs">
                            <label className="text-[11px] font-extrabold text-slate-700 whitespace-nowrap">
                              Questions:
                            </label>
                            <input
                              type="number"
                              min={1}
                              max={200}
                              value={sec.questionCount}
                              onChange={(e) =>
                                handleUpdateSection(sec.id, (prev) => ({
                                  ...prev,
                                  questionCount: Math.max(1, Math.min(200, Number(e.target.value) || 1)),
                                }))
                              }
                              aria-label={`${sec.sectionName} question count`}
                              className="w-14 px-1.5 py-0.5 text-center text-xs font-black tabular-nums bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-indigo-600"
                            />
                          </div>

                          {/* Reorder & Remove Actions */}
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => handleMoveSection(idx, -1)}
                              title="Move section up"
                              className="p-1.5 rounded-lg bg-white border border-slate-300 text-slate-700 hover:text-slate-900 disabled:opacity-35 cursor-pointer"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === customSections.length - 1}
                              onClick={() => handleMoveSection(idx, 1)}
                              title="Move section down"
                              className="p-1.5 rounded-lg bg-white border border-slate-300 text-slate-700 hover:text-slate-900 disabled:opacity-35 cursor-pointer"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveSection(sec.id)}
                              title="Remove section"
                              className="p-1.5 rounded-lg bg-white hover:bg-rose-50 border border-rose-200 hover:border-rose-400 text-rose-600 cursor-pointer transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Section Source Summary & Expand Toggle */}
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div className="flex flex-wrap items-center gap-1.5 text-slate-800 min-w-0">
                            <span className="font-extrabold text-slate-950">Picked Sources:</span>
                            <span className="truncate max-w-md font-semibold">{sourceSummary}</span>
                            <span aria-hidden="true">·</span>
                            <span
                              className={`px-2 py-0.5 rounded-md border text-[11px] font-extrabold tabular-nums ${
                                secShortfall
                                  ? 'bg-rose-100 border-rose-300 text-rose-900'
                                  : 'bg-emerald-100 border-emerald-300 text-emerald-900'
                              }`}
                            >
                              Pool: {secPoolInfo?.totalAvailable ?? 0} Qs
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateSection(sec.id, (prev) => ({
                                ...prev,
                                expanded: !prev.expanded,
                              }))
                            }
                            className="px-3 py-1 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-xs font-extrabold text-slate-900 flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 shadow-2xs"
                          >
                            <span>{sec.expanded ? 'Hide Section Topics' : 'Pick Section Topics'}</span>
                            {sec.expanded ? (
                              <ChevronUp className="w-3.5 h-3.5" />
                            ) : (
                              <ChevronDown className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>

                        {/* Inline Shortfall Alert for this Section */}
                        {secShortfall && (
                          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-gradient-to-r from-[#FFE4E8] to-[#FFF0F2] border border-rose-400 text-xs text-rose-950">
                            <span className="flex items-center gap-1.5 font-bold">
                              <AlertTriangle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                              <span>
                                Requests {secShortfall.requested} Qs, but only{' '}
                                <strong className="tabular-nums font-black">{secShortfall.assignable}</strong>{' '}
                                unique Qs available for this section.
                              </span>
                            </span>
                            {secShortfall.assignable > 0 && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleUpdateSection(sec.id, (prev) => ({
                                    ...prev,
                                    questionCount: secShortfall.assignable,
                                  }))
                                }
                                className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-extrabold cursor-pointer whitespace-nowrap shrink-0"
                              >
                                Auto-Set to {secShortfall.assignable} Qs
                              </button>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Independent Question Source Selector Body */}
                      <AnimatePresence initial={false}>
                        {sec.expanded && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ duration: 0.16 }}
                            className="border-t border-slate-300/70 bg-white/90 p-3 sm:p-3.5"
                          >
                            <MockTestQuestionSourcePicker
                              syllabus={stageSyllabus}
                              countMaps={countMaps}
                              currentAffairs={currentAffairs}
                              appId={appId}
                              selection={sec.sources}
                              targetQuestionCount={sec.questionCount}
                              defaultTab={sec.defaultTab}
                              compact
                              onChange={(nextSources) =>
                                handleUpdateSection(sec.id, (prev) => ({
                                  ...prev,
                                  sources: nextSources,
                                }))
                              }
                            />
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* ============================================================== */}
          {/* STEP 4: CONDITIONAL MAIN-SCREEN QUESTION SOURCES & CA          */}
          {/* Hidden automatically when Custom Examination Sections are ON   */}
          {/* ============================================================== */}
          {!useCustomSections && (
            <section id="mtg-sources" className="scroll-mt-28 rounded-2xl bg-gradient-to-br from-[#D6FAF0] via-[#E8FDF7] to-[#DCF5FF] border border-teal-300/95 p-3.5 sm:p-4 space-y-3 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="w-7 h-7 rounded-xl bg-gradient-to-br from-teal-600 to-emerald-600 text-white text-xs font-black flex items-center justify-center tabular-nums shrink-0 shadow-2xs">
                    4
                  </span>
                  <div>
                    <h2 className="text-sm sm:text-base font-black text-teal-950">
                      Step 4: Pick Subjects, Units, Topics & Current Affairs
                    </h2>
                    <p className="text-[11px] sm:text-xs font-semibold text-teal-900/80">
                      Tap specific subjects or Current Affairs below—or leave unchecked to generate a full-syllabus mixed mock test automatically.
                    </p>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-xl bg-white/90 border border-teal-300 text-xs font-extrabold text-teal-950 tabular-nums shadow-2xs">
                  Matched Pool: {totalUniqueAvailable} Qs
                </span>
              </div>

              <div className="rounded-2xl bg-white/90 border border-teal-200/90 p-3 sm:p-3.5 shadow-2xs">
                <MockTestQuestionSourcePicker
                  syllabus={stageSyllabus}
                  countMaps={countMaps}
                  currentAffairs={currentAffairs}
                  appId={appId}
                  selection={mainSources}
                  targetQuestionCount={totalQuestions}
                  onChange={setMainSources}
                />
              </div>
            </section>
          )}

          {/* ============================================================== */}
          {/* LIVE VALIDATION & READY-TO-LAUNCH FOOTER                       */}
          {/* ============================================================== */}
          <section id="mtg-launch" className="scroll-mt-28 rounded-2xl bg-gradient-to-br from-[#E2ECFF] via-[#EEF4FF] to-[#E4FAF2] border-2 border-indigo-300/95 p-4 space-y-3.5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div
                  className={`w-7 h-7 rounded-xl flex items-center justify-center text-white shrink-0 shadow-2xs ${
                    isReadyToGenerate
                      ? 'bg-gradient-to-br from-emerald-600 to-teal-600'
                      : 'bg-gradient-to-br from-amber-500 to-orange-600'
                  }`}
                >
                  {isReadyToGenerate ? (
                    <CheckCircle2 className="w-4 h-4" />
                  ) : (
                    <AlertTriangle className="w-4 h-4" />
                  )}
                </div>
                <div>
                  <h3 className="text-xs sm:text-sm font-black text-slate-900">
                    {isReadyToGenerate
                      ? 'Mock Test Blueprint Ready to Launch'
                      : 'Review Question Pool Before Launching'}
                  </h3>
                  <p className="text-[11px] font-semibold text-slate-700">
                    {summarizeSourceSelection(mainSources, fullSyllabus)}
                  </p>
                </div>
              </div>

              {canFitAvailable && (
                <button
                  type="button"
                  onClick={handleFitCountsToAvailable}
                  className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-600 to-orange-600 hover:brightness-105 text-white text-xs font-extrabold cursor-pointer whitespace-nowrap shrink-0 shadow-2xs"
                >
                  Auto-Fit to Available Pool ({totalUniqueAvailable} Qs)
                </button>
              )}
            </div>

            {/* Validation Messages */}
            {(!configValidation.isValid || poolShortfallIssues.length > 0) && (
              <div className="p-3 rounded-xl bg-gradient-to-r from-[#FFF0C8] to-[#FFF6DE] border border-amber-400 text-xs text-amber-950 space-y-1.5">
                <div className="font-extrabold text-amber-950 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
                  <span>Quick Adjustment Needed:</span>
                </div>
                <ul className="list-disc pl-5 space-y-0.5 font-semibold">
                  {configValidation.errors.map((err, i) => (
                    <li key={`cfg-${i}`}>{err}</li>
                  ))}
                  {poolShortfallIssues.map((msg, i) => (
                    <li key={`pool-${i}`}>{msg}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Compact 4-Column Summary Strip (2x2 on Mobile) */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div className="p-2.5 sm:p-3 rounded-xl bg-gradient-to-br from-[#D6ECFF] to-[#E8F4FF] border border-sky-300">
                <p className="text-[10px] sm:text-[11px] font-extrabold text-sky-900">
                  Available Question Pool
                </p>
                <p className="text-base sm:text-lg font-black text-sky-950 tabular-nums">
                  {totalUniqueAvailable} Qs
                </p>
              </div>

              <div className="p-2.5 sm:p-3 rounded-xl bg-gradient-to-br from-[#E6DCFF] to-[#F2ECFF] border border-violet-300">
                <p className="text-[10px] sm:text-[11px] font-extrabold text-violet-900">
                  Paper Format
                </p>
                <p className="text-base sm:text-lg font-black text-violet-950 truncate tabular-nums">
                  {useCustomSections
                    ? `${customSections.length} ${customSections.length === 1 ? 'Section' : 'Sections'}`
                    : mainSources.subjectIds.length > 0
                    ? `${mainSources.subjectIds.length} ${mainSources.subjectIds.length === 1 ? 'Subject' : 'Subjects'}`
                    : 'Full Syllabus'}
                </p>
              </div>

              <div className="p-2.5 sm:p-3 rounded-xl bg-gradient-to-br from-[#D2FAE5] to-[#E6FDF0] border border-emerald-300">
                <p className="text-[10px] sm:text-[11px] font-extrabold text-emerald-900">
                  Questions & Time
                </p>
                <p className="text-base sm:text-lg font-black text-emerald-950 tabular-nums">
                  {totalQuestions} Qs · {durationMinutes}m
                </p>
              </div>

              <div className="p-2.5 sm:p-3 rounded-xl bg-gradient-to-br from-[#FFE8BE] to-[#FFF4DC] border border-amber-300">
                <p className="text-[10px] sm:text-[11px] font-extrabold text-amber-900">
                  Marking Scheme
                </p>
                <p className="text-base sm:text-lg font-black text-amber-950 tabular-nums">
                  +{positiveMarks} / -{negativeMarks} ({totalMarks}M)
                </p>
              </div>
            </div>

            {/* Primary Actions */}
            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={() => handleGenerate(false)}
                disabled={isGenerating}
                className="flex-1 py-3 px-5 rounded-xl bg-gradient-to-r from-[#EEF2FF] to-[#F5F3FF] hover:from-indigo-100 hover:to-violet-100 text-indigo-950 border-2 border-indigo-500 font-black text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 transition-all whitespace-nowrap shadow-2xs"
              >
                <FileText className="w-4 h-4 text-indigo-700 shrink-0" />
                <span>{isGenerating ? 'Saving Test...' : 'Save to My Mock Tests'}</span>
              </button>

              <button
                type="button"
                onClick={() => handleGenerate(true)}
                disabled={isGenerating}
                className="flex-[1.5] py-3.5 px-6 rounded-xl bg-gradient-to-r from-emerald-600 via-teal-600 to-indigo-600 hover:brightness-105 text-white font-black text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 transition-all whitespace-nowrap shadow-md"
              >
                <Play className="w-4 h-4 fill-current shrink-0" />
                <span>{isGenerating ? 'Preparing Exam Hall...' : 'Generate & Start Mock Test Now'}</span>
              </button>
            </div>
          </section>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
