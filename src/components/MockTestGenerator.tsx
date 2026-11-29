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
  { bg: 'bg-[#EFF6FF]', border: 'border-sky-300', numBg: 'bg-sky-600 text-white', accent: 'text-sky-900' },
  { bg: 'bg-[#ECFDF5]', border: 'border-emerald-300', numBg: 'bg-emerald-600 text-white', accent: 'text-emerald-900' },
  { bg: 'bg-[#FFFBEB]', border: 'border-amber-300', numBg: 'bg-amber-600 text-white', accent: 'text-amber-900' },
  { bg: 'bg-[#FDF2F8]', border: 'border-pink-300', numBg: 'bg-pink-600 text-white', accent: 'text-pink-900' },
  { bg: 'bg-[#ECFEFF]', border: 'border-cyan-300', numBg: 'bg-cyan-600 text-white', accent: 'text-cyan-900' },
  { bg: 'bg-[#F5F3FF]', border: 'border-violet-300', numBg: 'bg-violet-600 text-white', accent: 'text-violet-900' },
];

const QUICK_SECTION_PRESETS = [
  { name: 'Arithmetic', keywords: ['mental ability', 'arithmetic', 'math', 'quant', 'numerical'], isCa: false },
  { name: 'Reasoning', keywords: ['mental ability', 'reasoning', 'logic', 'analytical'], isCa: false },
  { name: 'General Studies', keywords: ['history', 'geography', 'society', 'constitution', 'economy', 'science'], isCa: false },
  { name: 'Current Affairs', keywords: ['current'], isCa: true },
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
}: MockTestGeneratorProps) {
  const appId = activeApp?.id || '';
  const layoutStorageKey = `mock_test_section_layout_${appId || 'default'}`;

  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [genError, setGenError] = useState<string | null>(null);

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

  // Step 3: Custom Examination Sections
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
  }, [useCustomSections, customSections]);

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
      setGenError('Please enter a Mock Test Title in Basic Test Settings.');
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
        `${poolShortfallIssues[0]} Click "Fit Counts to Available" or adjust your selected sources before generating.`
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

  return (
    <div className="fixed inset-0 z-50 bg-[#F8FAFC] overflow-y-auto text-slate-900 font-sans">
      <div className="max-w-5xl mx-auto min-h-screen flex flex-col pb-10">
        {/* Compact Sticky Header */}
        <header className="sticky top-0 z-20 bg-white border-b border-slate-200 px-4 py-3 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 transition-colors cursor-pointer shrink-0"
              aria-label="Back to Mock Tests"
            >
              <ArrowLeft className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-extrabold tracking-tight text-slate-900 truncate">
                Custom Mock Test Generator
              </h1>
              <p className="text-xs text-slate-600 truncate">
                {activeApp?.name || 'Exam Portal'} ·{' '}
                {useCustomSections
                  ? `${customSections.length} Custom Examination Sections`
                  : 'Standard Syllabus & Current Affairs Mode'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#EEF2FF] border border-indigo-200 text-xs font-bold text-indigo-900 tabular-nums">
              <Layers className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
              <span>Available Pool: {totalUniqueAvailable} Qs</span>
            </div>

            {(useCustomSections ||
              mainSources.subjectIds.length > 0 ||
              mainSources.caCategories.length > 0 ||
              mainSources.caMonths.length > 0) && (
              <button
                type="button"
                onClick={handleResetAll}
                className="px-2.5 py-1.5 rounded-xl bg-white hover:bg-rose-50 border border-slate-200 hover:border-rose-300 text-xs font-bold text-slate-700 hover:text-rose-700 flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">Reset</span>
              </button>
            )}
          </div>
        </header>

        {/* Main Content */}
        <main className="p-3 sm:p-5 space-y-4 flex-1">
          {/* Error Banner */}
          {genError && (
            <div
              role="alert"
              className="p-3.5 rounded-xl bg-[#FFF1F2] border border-rose-300 text-rose-900 text-xs font-semibold flex items-start gap-2.5"
            >
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span className="flex-1 leading-relaxed">{genError}</span>
            </div>
          )}

          {/* ============================================================== */}
          {/* STEP 1: SELECT SYLLABUS CATEGORY                               */}
          {/* ============================================================== */}
          <section className="rounded-2xl bg-[#EFF6FF] border border-sky-200 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="w-6 h-6 rounded-lg bg-sky-600 text-white text-xs font-extrabold flex items-center justify-center tabular-nums shrink-0">
                  1
                </span>
                <div>
                  <h2 className="text-sm sm:text-base font-extrabold text-slate-900">
                    Select Syllabus Category
                  </h2>
                  <p className="text-xs text-slate-600">
                    Choose the examination stage to scope available subjects and question bank.
                  </p>
                </div>
              </div>
              <span className="text-xs font-bold text-sky-900 tabular-nums">
                {stageSyllabus.length} Subjects · {countMaps.totalForStage} Qs Ready
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {(
                [
                  {
                    id: 'prelims',
                    label: 'Prelims Syllabus',
                    desc: 'Screening & objective foundation',
                    activeBg: 'bg-[#ECFDF5] border-emerald-500 ring-2 ring-emerald-500/20',
                    checkBg: 'bg-emerald-600',
                    stats: stageOverview.prelims,
                  },
                  {
                    id: 'mains',
                    label: 'Mains Syllabus',
                    desc: 'Core papers & advanced syllabus',
                    activeBg: 'bg-[#EEF2FF] border-indigo-500 ring-2 ring-indigo-500/20',
                    checkBg: 'bg-indigo-600',
                    stats: stageOverview.mains,
                  },
                  {
                    id: 'both',
                    label: 'Full Syllabus (Both)',
                    desc: 'Combined Prelims + Mains pool',
                    activeBg: 'bg-[#FFFBEB] border-amber-500 ring-2 ring-amber-500/20',
                    checkBg: 'bg-amber-600',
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
                    className={`p-3 rounded-xl border text-left transition-colors cursor-pointer flex items-start justify-between gap-2 ${
                      isSelected
                        ? cat.activeBg
                        : 'bg-white border-sky-200 hover:border-sky-400'
                    }`}
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="text-xs sm:text-sm font-extrabold text-slate-900 truncate">
                        {cat.label}
                      </div>
                      <div className="text-[11px] text-slate-600 truncate">{cat.desc}</div>
                      <div className="text-[11px] font-bold text-slate-700 pt-1 tabular-nums">
                        {cat.stats.subjects} Subjects · {cat.stats.questions} Qs
                      </div>
                    </div>
                    <div
                      className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 mt-0.5 border ${
                        isSelected
                          ? `${cat.checkBg} border-transparent text-white`
                          : 'bg-slate-50 border-slate-300 text-transparent'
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
          {/* STEP 2: BASIC TEST SETTINGS                                    */}
          {/* ============================================================== */}
          <section className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="w-6 h-6 rounded-lg bg-indigo-600 text-white text-xs font-extrabold flex items-center justify-center tabular-nums shrink-0">
                  2
                </span>
                <div>
                  <h2 className="text-sm sm:text-base font-extrabold text-slate-900">
                    Basic Test Settings
                  </h2>
                  <p className="text-xs text-slate-600">
                    Configure mock test title, question volume, duration, difficulty, and marking rules.
                  </p>
                </div>
              </div>
              <div className="text-xs font-bold text-indigo-800 tabular-nums">
                Max {totalMarks} Marks · +{positiveMarks} / -{negativeMarks}
              </div>
            </div>

            {/* Title & Difficulty Row */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
              <div className="md:col-span-7 space-y-1">
                <label
                  htmlFor="mock-test-title"
                  className="text-xs font-bold text-slate-700 block"
                >
                  Mock Test Title
                </label>
                <input
                  id="mock-test-title"
                  type="text"
                  value={testTitle}
                  onChange={(e) => setTestTitle(e.target.value)}
                  placeholder="Enter custom test title..."
                  className="w-full px-3 py-2 rounded-xl bg-[#F8FAFC] border border-slate-300 focus:border-indigo-600 text-xs sm:text-sm font-bold text-slate-900 focus:outline-none"
                />
              </div>

              <div className="md:col-span-5 space-y-1">
                <span className="text-xs font-bold text-slate-700 block">Difficulty Level</span>
                <div className="grid grid-cols-4 gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
                  {(['mixed', 'easy', 'medium', 'hard'] as const).map((diff) => (
                    <button
                      key={diff}
                      type="button"
                      onClick={() => setDifficulty(diff)}
                      className={`py-1.5 rounded-lg text-xs font-bold capitalize transition-colors cursor-pointer whitespace-nowrap ${
                        difficulty === diff
                          ? 'bg-indigo-600 text-white'
                          : 'text-slate-700 hover:bg-white'
                      }`}
                    >
                      {diff}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* 4 Plain-Color Parameter Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
              {/* Total Questions */}
              <div className="p-3 rounded-xl bg-[#EFF6FF] border border-sky-200 space-y-1.5">
                <label className="text-xs font-bold text-sky-900 flex items-center justify-between gap-1">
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
                  className={`w-full border border-sky-300 rounded-lg px-2.5 py-1.5 text-sm font-extrabold tabular-nums text-slate-900 focus:outline-none focus:border-sky-600 ${
                    useCustomSections && customSections.length > 0
                      ? 'bg-sky-100/70 cursor-not-allowed'
                      : 'bg-white'
                  }`}
                />
                {useCustomSections && customSections.length > 0 ? (
                  <p className="text-[11px] font-semibold text-sky-800">
                    Auto-summed from {customSections.length}{' '}
                    {customSections.length === 1 ? 'section' : 'sections'}
                  </p>
                ) : (
                  <div className="flex gap-1">
                    {[15, 30, 50, 100].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => {
                          setTotalQuestions(preset);
                          setDurationMinutes(preset);
                        }}
                        className={`flex-1 py-0.5 rounded-md text-[11px] font-bold tabular-nums cursor-pointer transition-colors ${
                          totalQuestions === preset
                            ? 'bg-sky-600 text-white'
                            : 'bg-white text-sky-900 border border-sky-200 hover:bg-sky-100'
                        }`}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Duration */}
              <div className="p-3 rounded-xl bg-[#FFFBEB] border border-amber-200 space-y-1.5">
                <label className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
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
                  className="w-full bg-white border border-amber-300 rounded-lg px-2.5 py-1.5 text-sm font-extrabold tabular-nums text-slate-900 focus:outline-none focus:border-amber-600"
                />
                <div className="flex gap-1">
                  {[15, 30, 60, 120].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setDurationMinutes(preset)}
                      className={`flex-1 py-0.5 rounded-md text-[11px] font-bold tabular-nums cursor-pointer transition-colors ${
                        durationMinutes === preset
                          ? 'bg-amber-600 text-white'
                          : 'bg-white text-amber-900 border border-amber-200 hover:bg-amber-100'
                      }`}
                    >
                      {preset}m
                    </button>
                  ))}
                </div>
              </div>

              {/* Positive Marks */}
              <div className="p-3 rounded-xl bg-[#ECFDF5] border border-emerald-200 space-y-1.5">
                <label className="text-xs font-bold text-emerald-900 flex items-center gap-1.5">
                  <Award className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                  <span>Positive Marks</span>
                </label>
                <input
                  type="number"
                  step="0.25"
                  min={0.25}
                  value={positiveMarks}
                  onChange={(e) => setPositiveMarks(Math.max(0.25, Number(e.target.value) || 1))}
                  className="w-full bg-white border border-emerald-300 rounded-lg px-2.5 py-1.5 text-sm font-extrabold tabular-nums text-emerald-950 focus:outline-none focus:border-emerald-600"
                />
                <div className="flex gap-1">
                  {[1, 2].map((pm) => (
                    <button
                      key={pm}
                      type="button"
                      onClick={() => setPositiveMarks(pm)}
                      className={`flex-1 py-0.5 rounded-md text-[11px] font-bold tabular-nums cursor-pointer transition-colors ${
                        positiveMarks === pm
                          ? 'bg-emerald-600 text-white'
                          : 'bg-white text-emerald-900 border border-emerald-200 hover:bg-emerald-100'
                      }`}
                    >
                      +{pm}
                    </button>
                  ))}
                </div>
              </div>

              {/* Negative Marks */}
              <div className="p-3 rounded-xl bg-[#FFF1F2] border border-rose-200 space-y-1.5">
                <label className="text-xs font-bold text-rose-900 flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5 text-rose-700 shrink-0" />
                  <span>Negative Marks</span>
                </label>
                <input
                  type="number"
                  step="0.05"
                  min={0}
                  value={negativeMarks}
                  onChange={(e) => setNegativeMarks(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full bg-white border border-rose-300 rounded-lg px-2.5 py-1.5 text-sm font-extrabold tabular-nums text-rose-950 focus:outline-none focus:border-rose-600"
                />
                <div className="flex gap-1">
                  {[0, 0.25, 0.33, 0.5].map((nm) => (
                    <button
                      key={nm}
                      type="button"
                      onClick={() => setNegativeMarks(nm)}
                      className={`flex-1 py-0.5 rounded-md text-[11px] font-bold tabular-nums cursor-pointer transition-colors ${
                        negativeMarks === nm
                          ? 'bg-rose-600 text-white'
                          : 'bg-white text-rose-900 border border-rose-200 hover:bg-rose-100'
                      }`}
                    >
                      {nm === 0 ? 'None' : `-${nm}`}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* ============================================================== */}
          {/* STEP 3: CUSTOM EXAMINATION SECTIONS                            */}
          {/* ============================================================== */}
          <section className="rounded-2xl bg-[#F5F3FF] border border-violet-200 p-4 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-6 h-6 rounded-lg bg-violet-600 text-white text-xs font-extrabold flex items-center justify-center tabular-nums shrink-0">
                  3
                </span>
                <div className="min-w-0">
                  <h2 className="text-sm sm:text-base font-extrabold text-slate-900">
                    Custom Examination Sections
                  </h2>
                  <p className="text-xs text-slate-600">
                    Divide your paper into named sections (e.g., Arithmetic, Reasoning, General Studies, Current Affairs) with independent question sources per section.
                  </p>
                </div>
              </div>

              {/* Mode Switch */}
              <div className="flex items-center gap-2.5 shrink-0">
                <span className="text-xs font-bold text-violet-950 whitespace-nowrap">
                  {useCustomSections ? 'Custom Sections Active' : 'Enable Custom Sections'}
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={useCustomSections}
                  onClick={() => handleToggleCustomSections(!useCustomSections)}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer shrink-0 ${
                    useCustomSections ? 'bg-violet-600' : 'bg-slate-300'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      useCustomSections ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            </div>

            {/* Quick Section Presets + Add Section Controls */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleAddSection()}
                className="px-3 py-1.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5 shrink-0" />
                <span>Add Section</span>
              </button>

              {QUICK_SECTION_PRESETS.map((preset) => (
                <button
                  key={preset.name}
                  type="button"
                  onClick={() => handleAddSection(preset)}
                  className="px-2.5 py-1.5 rounded-xl bg-white hover:bg-violet-100 border border-violet-200 text-xs font-bold text-violet-900 flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3 h-3 text-violet-600 shrink-0" />
                  <span>{preset.name}</span>
                </button>
              ))}

              {hasSavedLayout && (
                <button
                  type="button"
                  onClick={handleLoadSavedLayout}
                  className="px-2.5 py-1.5 rounded-xl bg-white hover:bg-indigo-50 border border-indigo-200 text-xs font-bold text-indigo-800 flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0 ml-auto"
                >
                  <History className="w-3.5 h-3.5 shrink-0" />
                  <span>Load Last Layout</span>
                </button>
              )}
            </div>

            {/* Configured Custom Section Cards */}
            {useCustomSections && (
              <div className="space-y-3 pt-1">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-violet-900 bg-white rounded-xl border border-violet-200 px-3.5 py-2">
                  <span className="flex items-center gap-1.5">
                    <LayoutGrid className="w-3.5 h-3.5 text-violet-600 shrink-0" />
                    <span>
                      Each section selects its own Subjects, Units, Topics, and Current Affairs independently. Main-screen source controls are hidden to avoid duplication.
                    </span>
                  </span>
                  <span className="font-extrabold tabular-nums whitespace-nowrap">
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
                      className={`rounded-2xl border ${palette.bg} ${palette.border} overflow-hidden`}
                    >
                      {/* Section Header Bar */}
                      <div className="p-3 sm:p-3.5 space-y-2.5">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span
                            className={`w-6 h-6 rounded-lg text-[11px] font-extrabold flex items-center justify-center tabular-nums shrink-0 ${palette.numBg}`}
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
                            className="flex-1 min-w-[160px] px-3 py-1.5 rounded-lg bg-white border border-slate-300 focus:border-indigo-600 text-xs sm:text-sm font-extrabold text-slate-900 focus:outline-none"
                          />

                          {/* Section Question Count */}
                          <div className="flex items-center gap-1.5 bg-white px-2.5 py-1 rounded-lg border border-slate-300 shrink-0">
                            <label className="text-[11px] font-bold text-slate-600 whitespace-nowrap">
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
                              className="w-14 px-1.5 py-0.5 text-center text-xs font-extrabold tabular-nums bg-slate-50 border border-slate-200 rounded text-slate-900 focus:outline-none focus:border-indigo-600"
                            />
                          </div>

                          {/* Reorder & Remove Actions */}
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => handleMoveSection(idx, -1)}
                              title="Move section up"
                              className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-slate-900 disabled:opacity-35 cursor-pointer"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === customSections.length - 1}
                              onClick={() => handleMoveSection(idx, 1)}
                              title="Move section down"
                              className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-slate-900 disabled:opacity-35 cursor-pointer"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveSection(sec.id)}
                              title="Remove section"
                              className="p-1.5 rounded-lg bg-white hover:bg-rose-50 border border-slate-200 hover:border-rose-300 text-rose-600 cursor-pointer transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Section Source Summary & Expand Toggle */}
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div className="flex flex-wrap items-center gap-1.5 text-slate-700 min-w-0">
                            <span className="font-bold text-slate-900">Sources:</span>
                            <span className="truncate max-w-md">{sourceSummary}</span>
                            <span aria-hidden="true">·</span>
                            <span
                              className={`font-extrabold tabular-nums ${
                                secShortfall ? 'text-rose-700' : 'text-emerald-800'
                              }`}
                            >
                              Available: {secPoolInfo?.totalAvailable ?? 0} Qs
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
                            className="px-2.5 py-1 rounded-lg bg-white hover:bg-slate-50 border border-slate-300 text-xs font-bold text-slate-800 flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                          >
                            <span>{sec.expanded ? 'Hide Sources' : 'Configure Sources'}</span>
                            {sec.expanded ? (
                              <ChevronUp className="w-3.5 h-3.5" />
                            ) : (
                              <ChevronDown className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>

                        {/* Inline Shortfall Alert for this Section */}
                        {secShortfall && (
                          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#FFF1F2] border border-rose-300 text-xs text-rose-900">
                            <span className="flex items-center gap-1.5 font-semibold">
                              <AlertTriangle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                              <span>
                                Needs {secShortfall.requested} Qs, but only{' '}
                                <strong className="tabular-nums">{secShortfall.assignable}</strong>{' '}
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
                                className="px-2.5 py-1 rounded-md bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold cursor-pointer whitespace-nowrap shrink-0"
                              >
                                Set to {secShortfall.assignable} Qs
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
                            className="border-t border-slate-200/80 bg-white/95 p-3 sm:p-3.5"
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
            <section className="rounded-2xl bg-[#F0FDFA] border border-teal-200 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="w-6 h-6 rounded-lg bg-teal-600 text-white text-xs font-extrabold flex items-center justify-center tabular-nums shrink-0">
                    4
                  </span>
                  <div>
                    <h2 className="text-sm sm:text-base font-extrabold text-slate-900">
                      Select Question Sources & Current Affairs
                    </h2>
                    <p className="text-xs text-slate-600">
                      Pick Subjects, Units, Topics, and Current Affairs directly, or enable Custom Sections above for section-wise control.
                    </p>
                  </div>
                </div>
                <span className="text-xs font-bold text-teal-900 tabular-nums">
                  Matched Pool: {totalUniqueAvailable} Qs
                </span>
              </div>

              <div className="rounded-xl bg-white border border-teal-200 p-3 sm:p-3.5">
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
          {/* LIVE VALIDATION & ACTION FOOTER                                */}
          {/* ============================================================== */}
          <section className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3.5">
            {/* Validation Messages */}
            {(!configValidation.isValid || poolShortfallIssues.length > 0) && (
              <div className="p-3 rounded-xl bg-[#FFFBEB] border border-amber-300 text-xs text-amber-950 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 font-extrabold text-amber-900">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>Check Configuration Before Generating</span>
                  </div>
                  {canFitAvailable && (
                    <button
                      type="button"
                      onClick={handleFitCountsToAvailable}
                      className="px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-bold cursor-pointer whitespace-nowrap shrink-0"
                    >
                      Fit Counts to Available Pool
                    </button>
                  )}
                </div>
                <ul className="list-disc pl-5 space-y-0.5 font-medium">
                  {configValidation.errors.map((err, i) => (
                    <li key={`cfg-${i}`}>{err}</li>
                  ))}
                  {poolShortfallIssues.map((msg, i) => (
                    <li key={`pool-${i}`}>{msg}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Compact 4-Column Summary Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div className="p-2.5 rounded-xl bg-[#EFF6FF] border border-sky-200">
                <p className="text-[11px] font-bold text-slate-600">Available Pool</p>
                <p className="text-base font-extrabold text-sky-900 tabular-nums">
                  {totalUniqueAvailable} Qs
                </p>
              </div>

              <div className="p-2.5 rounded-xl bg-[#F5F3FF] border border-violet-200">
                <p className="text-[11px] font-bold text-slate-600">Paper Structure</p>
                <p className="text-base font-extrabold text-violet-900 truncate tabular-nums">
                  {useCustomSections
                    ? `${customSections.length} ${customSections.length === 1 ? 'Section' : 'Sections'}`
                    : mainSources.subjectIds.length > 0
                    ? `${mainSources.subjectIds.length} ${mainSources.subjectIds.length === 1 ? 'Subject' : 'Subjects'}`
                    : 'Full Syllabus'}
                </p>
              </div>

              <div className="p-2.5 rounded-xl bg-[#ECFDF5] border border-emerald-200">
                <p className="text-[11px] font-bold text-slate-600">Test Length</p>
                <p className="text-base font-extrabold text-emerald-900 tabular-nums">
                  {totalQuestions} Qs · {durationMinutes}m
                </p>
              </div>

              <div className="p-2.5 rounded-xl bg-[#FFFBEB] border border-amber-200">
                <p className="text-[11px] font-bold text-slate-600">Marking Scheme</p>
                <p className="text-base font-extrabold text-amber-900 tabular-nums">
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
                className="flex-1 py-3 px-5 rounded-xl bg-white hover:bg-slate-50 text-slate-900 border-2 border-indigo-600 font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 transition-colors whitespace-nowrap"
              >
                <FileText className="w-4 h-4 text-indigo-600 shrink-0" />
                <span>{isGenerating ? 'Generating...' : 'Save to My Tests'}</span>
              </button>

              <button
                type="button"
                onClick={() => handleGenerate(true)}
                disabled={isGenerating}
                className="flex-[1.5] py-3 px-6 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 transition-colors whitespace-nowrap"
              >
                <Play className="w-4 h-4 fill-current shrink-0" />
                <span>{isGenerating ? 'Preparing Exam Hall...' : 'Generate & Start Test'}</span>
              </button>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
