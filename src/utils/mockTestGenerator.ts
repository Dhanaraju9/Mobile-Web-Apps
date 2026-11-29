import {
  Question,
  CurrentAffairsItem,
  MockTestConfig,
  MockTestSubjectConfig,
  MockTestCaConfig,
  MockTestSectionConfig,
} from '../types';

export interface QuestionPoolResult {
  availableQuestions: Question[];
  totalAvailable: number;
  totalCaAvailable: number;
  breakdown: Record<string, number>;
}

export interface SectionPoolInfo {
  sectionId: string;
  sectionName: string;
  requested: number;
  mcqAvailable: number;
  caAvailable: number;
  totalAvailable: number;
  mcqIds: Set<string>;
  caIds: Set<string>;
}

export interface SectionGenerationBreakdown {
  sectionId: string;
  sectionName: string;
  requested: number;
  selected: number;
  available: number;
}

/**
 * Normalize legacy single-source section fields into subjects[] so older configs continue to work seamlessly.
 */
export function normalizeSectionSubjects(section: MockTestSectionConfig): MockTestSubjectConfig[] {
  if (section.subjects && section.subjects.length > 0) {
    return section.subjects;
  }
  if (section.subjectId) {
    return [
      {
        subjectId: section.subjectId,
        unitIds: section.unitId ? [section.unitId] : [],
        topicIds: section.topicId ? [section.topicId] : [],
        questionCount: section.questionCount || 10,
      },
    ];
  }
  return [];
}

/**
 * Filter questions based on app and language criteria
 */
export function getFilteredQuestionBank(
  allQuestions: Question[],
  appId: string,
  selectedLanguage?: string
): Question[] {
  return (allQuestions || []).filter((q) => {
    if (!q || !q.id || !q.questionText) return false;
    // App isolation check
    if (q.appId && appId && q.appId !== appId && q.appId !== 'all') return false;
    // Language check (if question language specified)
    if (selectedLanguage && q.language && q.language !== selectedLanguage && selectedLanguage !== 'en') {
      if (q.language && q.language !== 'en' && q.language !== selectedLanguage) return false;
    }
    return true;
  });
}

/**
 * Check if a question matches stage and difficulty constraints
 */
function matchesStageAndDifficulty(
  q: Question,
  stage?: 'prelims' | 'mains' | 'both',
  difficulty?: 'easy' | 'medium' | 'hard' | 'mixed'
): boolean {
  if (stage && stage !== 'both' && q.category) {
    if (q.category !== 'both' && q.category !== stage) {
      return false;
    }
  }
  if (difficulty && difficulty !== 'mixed' && (q as any).difficulty) {
    if ((q as any).difficulty !== difficulty) {
      return false;
    }
  }
  return true;
}

/**
 * Filter questions matching a specific MockTestSubjectConfig
 */
function filterQuestionsForSubjectConfig(
  bank: Question[],
  subjConfig: MockTestSubjectConfig,
  stage?: 'prelims' | 'mains' | 'both',
  difficulty?: 'easy' | 'medium' | 'hard' | 'mixed',
  excludeIds?: Set<string>
): Question[] {
  const sId = subjConfig.subjectId;
  const uIds = new Set((subjConfig.unitIds || []).filter(Boolean));
  const tIds = new Set((subjConfig.topicIds || []).filter(Boolean));

  return bank.filter((q) => {
    if (excludeIds && excludeIds.has(q.id)) return false;
    if (q.subjectId !== sId) return false;
    if (uIds.size > 0 && (!q.unitId || !uIds.has(q.unitId))) return false;
    if (tIds.size > 0 && (!q.topicId || !tIds.has(q.topicId))) return false;
    return matchesStageAndDifficulty(q, stage, difficulty);
  });
}

/**
 * Check whether a Current Affairs config has any active selection (months or categories)
 */
export function hasCaSelection(caConfig?: MockTestCaConfig): boolean {
  if (!caConfig) return false;
  const hasMonths = Array.isArray(caConfig.months) && caConfig.months.length > 0;
  const hasCategories = Array.isArray(caConfig.categories) && caConfig.categories.length > 0;
  return hasMonths || hasCategories;
}

/**
 * Filter active Current Affairs items for an app + optional month/category filters
 */
export function filterCurrentAffairsItems(
  allCa: CurrentAffairsItem[],
  appId: string,
  caConfig?: Partial<MockTestCaConfig>,
  excludeCaIds?: Set<string>
): CurrentAffairsItem[] {
  const months = (caConfig?.months || []).filter(Boolean);
  const categories = (caConfig?.categories || []).filter(Boolean).map((c) => c.toLowerCase());

  return (allCa || []).filter((item) => {
    if (!item || !item.id || !item.title || !item.content) return false;
    if (excludeCaIds && excludeCaIds.has(item.id)) return false;
    if (item.status === 'disabled' || item.status === 'draft') return false;

    const appMatch = !appId || !item.appIds || item.appIds.length === 0 || item.appIds.includes(appId) || item.appIds.includes('all');
    if (!appMatch) return false;

    if (months.length > 0) {
      const monthMatch = months.includes(item.month) || months.some((m) => item.publishedDate?.includes(m));
      if (!monthMatch) return false;
    }

    if (categories.length > 0) {
      const itemCat = (item.category || 'general').toLowerCase();
      if (!categories.includes(itemCat)) return false;
    }

    return true;
  });
}

/**
 * Extract unique available Current Affairs categories for an app
 */
export function getAvailableCaCategories(allCa: CurrentAffairsItem[], appId: string): string[] {
  const set = new Set<string>();
  (allCa || []).forEach((item) => {
    if (!item || item.status === 'disabled' || item.status === 'draft') return;
    const appMatch = !appId || !item.appIds || item.appIds.length === 0 || item.appIds.includes(appId) || item.appIds.includes('all');
    if (appMatch && item.category) {
      set.add(item.category);
    }
  });
  return Array.from(set);
}

/**
 * Extract unique available Current Affairs months for an app
 */
export function getAvailableCaMonths(allCa: CurrentAffairsItem[], appId: string): string[] {
  const set = new Set<string>();
  (allCa || []).forEach((item) => {
    if (!item || item.status === 'disabled' || item.status === 'draft') return;
    const appMatch = !appId || !item.appIds || item.appIds.length === 0 || item.appIds.includes(appId) || item.appIds.includes('all');
    if (appMatch && item.month) {
      set.add(item.month);
    }
  });
  return Array.from(set);
}

/**
 * Calculate available question pool for a single Custom Examination Section
 */
export function calculateSectionQuestionPool(
  allQuestions: Question[],
  allCa: CurrentAffairsItem[],
  appId: string,
  section: MockTestSectionConfig,
  stage?: 'prelims' | 'mains' | 'both',
  difficulty?: 'easy' | 'medium' | 'hard' | 'mixed',
  selectedLanguage?: string
): SectionPoolInfo {
  const bank = getFilteredQuestionBank(allQuestions, appId, selectedLanguage);
  const subjects = normalizeSectionSubjects(section);
  const caActive = hasCaSelection(section.caConfig);

  const mcqIds = new Set<string>();
  const caIds = new Set<string>();

  if (subjects.length > 0) {
    subjects.forEach((subjConfig) => {
      const matched = filterQuestionsForSubjectConfig(bank, subjConfig, stage, difficulty);
      matched.forEach((q) => mcqIds.add(q.id));
    });
  } else if (!caActive) {
    // Neither subjects nor CA selected => entire stage-filtered question bank is eligible
    bank.forEach((q) => {
      if (matchesStageAndDifficulty(q, stage, difficulty)) {
        mcqIds.add(q.id);
      }
    });
  }

  if (caActive && section.caConfig) {
    const matchedCa = filterCurrentAffairsItems(allCa, appId, section.caConfig);
    matchedCa.forEach((c) => caIds.add(c.id));
  }

  return {
    sectionId: section.id,
    sectionName: section.sectionName,
    requested: section.questionCount || 0,
    mcqAvailable: mcqIds.size,
    caAvailable: caIds.size,
    totalAvailable: mcqIds.size + caIds.size,
    mcqIds,
    caIds,
  };
}

/**
 * Calculate per-section pool info AND combined unique non-overlapping pool across all sections
 */
export function calculateAllSectionsAvailability(
  allQuestions: Question[],
  allCa: CurrentAffairsItem[],
  appId: string,
  sections: MockTestSectionConfig[],
  stage?: 'prelims' | 'mains' | 'both',
  difficulty?: 'easy' | 'medium' | 'hard' | 'mixed',
  selectedLanguage?: string
): {
  perSection: SectionPoolInfo[];
  combinedUniqueMcqCount: number;
  combinedUniqueCaCount: number;
  combinedUniqueTotal: number;
  totalRequested: number;
  simulatedShortfalls: Record<string, { requested: number; assignable: number }>;
} {
  const perSection = sections.map((sec) =>
    calculateSectionQuestionPool(allQuestions, allCa, appId, sec, stage, difficulty, selectedLanguage)
  );

  const unionMcq = new Set<string>();
  const unionCa = new Set<string>();
  const usedMcq = new Set<string>();
  const usedCa = new Set<string>();
  const simulatedShortfalls: Record<string, { requested: number; assignable: number }> = {};

  let totalRequested = 0;

  perSection.forEach((info, idx) => {
    totalRequested += info.requested;
    info.mcqIds.forEach((id) => unionMcq.add(id));
    info.caIds.forEach((id) => unionCa.add(id));

    const sec = sections[idx];
    const subjects = normalizeSectionSubjects(sec);
    const caActive = hasCaSelection(sec.caConfig);

    let assignable = 0;
    const requested = Math.max(0, sec.questionCount || 0);

    // Reserve CA first if configured
    if (caActive && sec.caConfig) {
      const caTarget = subjects.length === 0 ? requested : Math.min(requested, sec.caConfig.totalCaQuestions || 0);
      let takenCa = 0;
      for (const caId of info.caIds) {
        if (takenCa >= caTarget) break;
        if (!usedCa.has(caId)) {
          usedCa.add(caId);
          takenCa++;
        }
      }
      assignable += takenCa;
    }

    // Reserve MCQs for remaining count
    const remainingMcqTarget = Math.max(0, requested - assignable);
    if (remainingMcqTarget > 0) {
      let takenMcq = 0;
      for (const qId of info.mcqIds) {
        if (takenMcq >= remainingMcqTarget) break;
        if (!usedMcq.has(qId)) {
          usedMcq.add(qId);
          takenMcq++;
        }
      }
      assignable += takenMcq;
    }

    if (assignable < requested) {
      simulatedShortfalls[sec.id] = { requested, assignable };
    }
  });

  return {
    perSection,
    combinedUniqueMcqCount: unionMcq.size,
    combinedUniqueCaCount: unionCa.size,
    combinedUniqueTotal: unionMcq.size + unionCa.size,
    totalRequested,
    simulatedShortfalls,
  };
}

/**
 * Calculate available question counts for subjects, units, topics, current affairs, and custom sections
 */
export function calculateAvailableQuestionPool(
  allQuestions: Question[],
  allCa: CurrentAffairsItem[],
  appId: string,
  config: Partial<MockTestConfig>,
  selectedLanguage?: string
): QuestionPoolResult {
  const bank = getFilteredQuestionBank(allQuestions, appId, selectedLanguage);
  const breakdown: Record<string, number> = {};
  const matchingQuestionIds = new Set<string>();
  let totalCaAvailable = 0;

  // Custom Examination Sections Mode
  if (config.useCustomSections && config.sections && config.sections.length > 0) {
    const sectionsAvail = calculateAllSectionsAvailability(
      allQuestions,
      allCa,
      appId,
      config.sections,
      config.stage,
      config.difficulty,
      selectedLanguage
    );

    sectionsAvail.perSection.forEach((secInfo) => {
      breakdown[`section-${secInfo.sectionId}`] = secInfo.totalAvailable;
      secInfo.mcqIds.forEach((id) => matchingQuestionIds.add(id));
    });

    const matchingQuestions = bank.filter((q) => matchingQuestionIds.has(q.id));
    return {
      availableQuestions: matchingQuestions,
      totalAvailable: matchingQuestions.length,
      totalCaAvailable: sectionsAvail.combinedUniqueCaCount,
      breakdown,
    };
  }

  // Standard Mode: Check Subject/Unit/Topic selections
  const caActive = hasCaSelection(config.caConfig);

  if (config.subjects && config.subjects.length > 0) {
    config.subjects.forEach((subjConfig) => {
      const matched = filterQuestionsForSubjectConfig(
        bank,
        subjConfig,
        config.stage,
        config.difficulty
      );
      breakdown[subjConfig.subjectId] = matched.length;
      matched.forEach((q) => matchingQuestionIds.add(q.id));
    });
  } else if (!caActive) {
    bank.forEach((q) => {
      if (matchesStageAndDifficulty(q, config.stage, config.difficulty)) {
        matchingQuestionIds.add(q.id);
      }
    });
    breakdown['all'] = matchingQuestionIds.size;
  }

  // Check Current Affairs (Months and/or Categories)
  if (caActive && config.caConfig) {
    const matchedCa = filterCurrentAffairsItems(allCa, appId, config.caConfig);
    totalCaAvailable = matchedCa.length;
    breakdown['ca-total'] = matchedCa.length;

    (config.caConfig.months || []).forEach((m) => {
      const mCount = matchedCa.filter((c) => c.month === m || c.publishedDate?.includes(m)).length;
      breakdown[`ca-${m}`] = mCount;
    });

    (config.caConfig.categories || []).forEach((cat) => {
      const cCount = matchedCa.filter((c) => (c.category || '').toLowerCase() === cat.toLowerCase()).length;
      breakdown[`ca-cat-${cat}`] = cCount;
    });
  }

  const matchingQuestions = bank.filter((q) => matchingQuestionIds.has(q.id));

  return {
    availableQuestions: matchingQuestions,
    totalAvailable: matchingQuestions.length,
    totalCaAvailable,
    breakdown,
  };
}

/**
 * Fisher-Yates array shuffle helper
 */
export function shuffleArray<T>(array: T[]): T[] {
  const result = [...array];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/**
 * Convert Current Affairs items into high-yield mock test questions
 */
export function convertCaToQuestions(
  caItems: CurrentAffairsItem[],
  appId: string,
  targetCount: number,
  selectedMonths: string[] = [],
  selectedCategories: string[] = [],
  excludeCaIds?: Set<string>
): { questions: Question[]; usedSourceCaIds: string[] } {
  const generated: Question[] = [];
  const usedSourceCaIds: string[] = [];

  const filteredCa = filterCurrentAffairsItems(
    caItems,
    appId,
    { months: selectedMonths, categories: selectedCategories },
    excludeCaIds
  );

  const shuffledCa = shuffleArray(filteredCa);

  for (let i = 0; i < shuffledCa.length && generated.length < targetCount; i++) {
    const item = shuffledCa[i];
    if (!item.title || !item.content) continue;

    const categoryLabel = item.category ? ` · ${item.category}` : '';
    const qText = `[Current Affairs - ${item.month || 'Recent'}${categoryLabel}] Which of the following statements regarding "${item.title}" is correct?`;

    const optionA = `It pertains to ${item.summary?.substring(0, 120) || item.title}.`;
    const optionB = `It was officially announced for international diplomacy only.`;
    const optionC = `It replaces all prior statutory guidelines without parliamentary enactment.`;
    const optionD = `None of the above statements are accurate.`;

    usedSourceCaIds.push(item.id);
    generated.push(
      shuffleQuestionOptions({
        id: `ca-q-${item.id}-${i}-${Date.now()}`,
        appId: appId || 'all',
        subjectId: 'current-affairs',
        unitId: item.month || 'ca-unit-1',
        topicId: item.category || 'ca-topic-1',
        subtopic: item.category || 'National & State Current Affairs',
        questionText: qText,
        options: {
          A: optionA,
          B: optionB,
          C: optionC,
          D: optionD,
        },
        correctOption: 'A',
        explanation: `**Exam Context (${item.publishedDate || item.month}):**\n${item.content}\n\nKey Takeaway: ${item.summary || item.title}`,
        category: 'prelims',
        language: item.language || 'en',
      })
    );
  }

  return { questions: generated, usedSourceCaIds };
}

/**
 * Option shuffling helper
 */
export function shuffleQuestionOptions(question: Question): Question {
  if (!question.options || !question.correctOption) return question;

  const currentCorrectText = question.options[question.correctOption];
  const optionEntries = [
    question.options.A,
    question.options.B,
    question.options.C,
    question.options.D,
  ].filter(Boolean);

  if (optionEntries.length < 4) return question;

  const shuffledTexts = shuffleArray(optionEntries);
  const keys: ('A' | 'B' | 'C' | 'D')[] = ['A', 'B', 'C', 'D'];

  let newCorrectOption: 'A' | 'B' | 'C' | 'D' = 'A';
  const newOptionsObj: { A: string; B: string; C: string; D: string } = {
    A: '',
    B: '',
    C: '',
    D: '',
  };

  keys.forEach((key, idx) => {
    newOptionsObj[key] = shuffledTexts[idx];
    if (shuffledTexts[idx] === currentCorrectText) {
      newCorrectOption = key;
    }
  });

  return {
    ...question,
    options: newOptionsObj,
    correctOption: newCorrectOption,
  };
}

/**
 * Pick MCQs for a list of subject configs while respecting per-subject targets and avoiding duplicates
 */
function pickQuestionsFromSubjects(
  bank: Question[],
  subjectConfigs: MockTestSubjectConfig[],
  targetTotal: number,
  stage: 'prelims' | 'mains' | 'both' | undefined,
  difficulty: 'easy' | 'medium' | 'hard' | 'mixed' | undefined,
  usedQuestionIds: Set<string>
): Question[] {
  const pickedForScope: Question[] = [];
  if (targetTotal <= 0 || subjectConfigs.length === 0) return pickedForScope;

  const eligiblePerSubject: Array<{ config: MockTestSubjectConfig; pool: Question[] }> = subjectConfigs.map(
    (subjConfig) => ({
      config: subjConfig,
      pool: shuffleArray(
        filterQuestionsForSubjectConfig(bank, subjConfig, stage, difficulty, usedQuestionIds)
      ),
    })
  );

  // First pass: respect each subject's requested target count (or fair share)
  const fairShare = Math.max(1, Math.ceil(targetTotal / subjectConfigs.length));

  eligiblePerSubject.forEach(({ config: subjConfig, pool }) => {
    if (pickedForScope.length >= targetTotal) return;
    const requested = subjConfig.questionCount && subjConfig.questionCount > 0 ? subjConfig.questionCount : fairShare;
    const allowed = Math.min(requested, targetTotal - pickedForScope.length);

    let taken = 0;
    for (const q of pool) {
      if (taken >= allowed) break;
      if (!usedQuestionIds.has(q.id)) {
        usedQuestionIds.add(q.id);
        pickedForScope.push(shuffleQuestionOptions(q));
        taken++;
      }
    }
  });

  // Second pass: if any subject fell short, top up ONLY from remaining unused questions within the SAME selected subjects
  if (pickedForScope.length < targetTotal) {
    const remainingPool: Question[] = [];
    eligiblePerSubject.forEach(({ pool }) => {
      pool.forEach((q) => {
        if (!usedQuestionIds.has(q.id)) {
          remainingPool.push(q);
        }
      });
    });

    const shuffledRemaining = shuffleArray(remainingPool);
    for (const q of shuffledRemaining) {
      if (pickedForScope.length >= targetTotal) break;
      if (!usedQuestionIds.has(q.id)) {
        usedQuestionIds.add(q.id);
        pickedForScope.push(shuffleQuestionOptions(q));
      }
    }
  }

  return pickedForScope;
}

/**
 * Intelligent Question Selection Core Algorithm (supports both Standard Mode and Custom Examination Sections Mode)
 */
export function generateMockTestQuestions(
  allQuestions: Question[],
  allCa: CurrentAffairsItem[],
  appId: string,
  config: MockTestConfig,
  selectedLanguage?: string
): {
  questions: Question[];
  actualCount: number;
  error?: string;
  sectionBreakdown?: SectionGenerationBreakdown[];
} {
  const bank = getFilteredQuestionBank(allQuestions, appId, selectedLanguage);
  const usedQuestionIds = new Set<string>();
  const usedCaIds = new Set<string>();

  // -------------------------------------------------------------------------
  // MODE A: CUSTOM EXAMINATION SECTIONS (Independent per-section question sources)
  // -------------------------------------------------------------------------
  if (config.useCustomSections && config.sections && config.sections.length > 0) {
    const finalQuestions: Question[] = [];
    const sectionBreakdown: SectionGenerationBreakdown[] = [];
    const shortfallMessages: string[] = [];

    for (const section of config.sections) {
      const sectionTarget = Math.max(0, section.questionCount || 0);
      const sectionSubjects = normalizeSectionSubjects(section);
      const sectionCaActive = hasCaSelection(section.caConfig);
      const sectionQuestions: Question[] = [];

      const poolInfo = calculateSectionQuestionPool(
        allQuestions,
        allCa,
        appId,
        section,
        config.stage,
        config.difficulty,
        selectedLanguage
      );

      // 1. Current Affairs for this section (if configured)
      if (sectionCaActive && section.caConfig && sectionTarget > 0) {
        const caTarget =
          sectionSubjects.length === 0
            ? sectionTarget
            : Math.min(sectionTarget, Math.max(0, section.caConfig.totalCaQuestions || 0));

        if (caTarget > 0) {
          const { questions: caQs, usedSourceCaIds } = convertCaToQuestions(
            allCa,
            appId,
            caTarget,
            section.caConfig.months || [],
            section.caConfig.categories || [],
            usedCaIds
          );
          usedSourceCaIds.forEach((id) => usedCaIds.add(id));
          caQs.forEach((q) => {
            if (!usedQuestionIds.has(q.id)) {
              usedQuestionIds.add(q.id);
              sectionQuestions.push(q);
            }
          });
        }
      }

      // 2. Syllabus Subjects / Units / Topics for this section
      const remainingForSection = sectionTarget - sectionQuestions.length;
      if (remainingForSection > 0) {
        if (sectionSubjects.length > 0) {
          const picked = pickQuestionsFromSubjects(
            bank,
            sectionSubjects,
            remainingForSection,
            config.stage,
            config.difficulty,
            usedQuestionIds
          );
          sectionQuestions.push(...picked);
        } else if (!sectionCaActive) {
          // Section has no explicit source filter -> draw from full stage-filtered bank
          const eligible = shuffleArray(
            bank.filter(
              (q) =>
                !usedQuestionIds.has(q.id) &&
                matchesStageAndDifficulty(q, config.stage, config.difficulty)
            )
          );
          const picked = eligible.slice(0, remainingForSection);
          picked.forEach((q) => {
            usedQuestionIds.add(q.id);
            sectionQuestions.push(shuffleQuestionOptions(q));
          });
        }
      }

      // Shuffle questions within this section and tag them with section metadata
      const taggedSectionQuestions = shuffleArray(sectionQuestions).map((q) => ({
        ...q,
        sectionId: section.id,
        sectionName: section.sectionName,
      }));

      finalQuestions.push(...taggedSectionQuestions);
      sectionBreakdown.push({
        sectionId: section.id,
        sectionName: section.sectionName,
        requested: sectionTarget,
        selected: taggedSectionQuestions.length,
        available: poolInfo.totalAvailable,
      });

      if (taggedSectionQuestions.length < sectionTarget) {
        shortfallMessages.push(
          `"${section.sectionName}" found ${taggedSectionQuestions.length} of ${sectionTarget} unique questions`
        );
      }
    }

    if (finalQuestions.length === 0) {
      return {
        questions: [],
        actualCount: 0,
        sectionBreakdown,
        error:
          'No matching questions were found for your configured custom sections. Please verify the selected subjects, units, topics, or Current Affairs sources.',
      };
    }

    if (shortfallMessages.length > 0) {
      return {
        questions: finalQuestions,
        actualCount: finalQuestions.length,
        sectionBreakdown,
        error: `Insufficient unique questions: ${shortfallMessages.join('; ')}. Adjust section question counts or broaden selected sources.`,
      };
    }

    return {
      questions: finalQuestions,
      actualCount: finalQuestions.length,
      sectionBreakdown,
    };
  }

  // -------------------------------------------------------------------------
  // MODE B: STANDARD GENERATOR MODE (Main-screen Subjects + Current Affairs)
  // -------------------------------------------------------------------------
  const finalQuestions: Question[] = [];
  const hasExplicitSubjects = Boolean(config.subjects && config.subjects.length > 0);
  const caActive = hasCaSelection(config.caConfig);

  // 1. Current Affairs portion
  if (caActive && config.caConfig) {
    const targetCaCount = !hasExplicitSubjects
      ? config.questionCount
      : Math.min(config.questionCount, Math.max(0, config.caConfig.totalCaQuestions || 0));

    if (targetCaCount > 0) {
      const { questions: caQs, usedSourceCaIds } = convertCaToQuestions(
        allCa,
        appId,
        targetCaCount,
        config.caConfig.months || [],
        config.caConfig.categories || [],
        usedCaIds
      );
      usedSourceCaIds.forEach((id) => usedCaIds.add(id));
      caQs.forEach((q) => {
        if (!usedQuestionIds.has(q.id)) {
          usedQuestionIds.add(q.id);
          finalQuestions.push(q);
        }
      });
    }
  }

  // 2. Subject/Unit/Topic selections
  const remainingNeeded = config.questionCount - finalQuestions.length;
  if (remainingNeeded > 0) {
    if (hasExplicitSubjects && config.subjects) {
      const picked = pickQuestionsFromSubjects(
        bank,
        config.subjects,
        remainingNeeded,
        config.stage,
        config.difficulty,
        usedQuestionIds
      );
      finalQuestions.push(...picked);
    } else if (!caActive) {
      // Full syllabus mode: draw from entire stage-filtered question bank
      const eligible = shuffleArray(
        bank.filter(
          (q) =>
            !usedQuestionIds.has(q.id) &&
            matchesStageAndDifficulty(q, config.stage, config.difficulty)
        )
      );
      const picked = eligible.slice(0, remainingNeeded);
      picked.forEach((q) => {
        usedQuestionIds.add(q.id);
        finalQuestions.push(shuffleQuestionOptions(q));
      });
    }
  }

  if (finalQuestions.length < config.questionCount) {
    return {
      questions: shuffleArray(finalQuestions),
      actualCount: finalQuestions.length,
      error: `Only ${finalQuestions.length} matching questions were found in the question bank for this configuration (requested: ${config.questionCount}). Please reduce the question count or select more subjects/units/topics/Current Affairs.`,
    };
  }

  return {
    questions: shuffleArray(finalQuestions).slice(0, config.questionCount),
    actualCount: config.questionCount,
  };
}

/**
 * Validate configuration numbers, custom sections, total marks, and duration
 */
export function validateTestConfiguration(config: Partial<MockTestConfig>): {
  isValid: boolean;
  errors: string[];
  suggestedTotalMarks?: number;
} {
  const errors: string[] = [];
  const qCount = config.questionCount || 0;
  const pMarks = config.positiveMarks || 0;
  const nMarks = config.negativeMarks || 0;
  const tMarks = config.totalMarks || 0;
  const duration = config.durationMinutes || 0;

  if (qCount <= 0) {
    errors.push('Total questions must be greater than 0.');
  }

  if (duration <= 0) {
    errors.push('Exam duration must be at least 1 minute.');
  }

  if (pMarks <= 0) {
    errors.push('Positive marks per question must be greater than 0.');
  }

  if (nMarks < 0) {
    errors.push('Negative marks cannot be a negative value.');
  }

  // Custom sections validation
  if (config.useCustomSections) {
    const sections = config.sections || [];
    if (sections.length === 0) {
      errors.push('Add at least one custom examination section or switch off Custom Sections.');
    } else {
      let sectionSum = 0;
      sections.forEach((sec, idx) => {
        const label = sec.sectionName?.trim();
        if (!label) {
          errors.push(`Section ${idx + 1} must have a section name.`);
        }
        const count = Number(sec.questionCount || 0);
        if (count <= 0) {
          errors.push(`Section "${label || `#${idx + 1}`}" must have at least 1 question.`);
        }
        sectionSum += Math.max(0, count);
      });

      if (sectionSum !== qCount) {
        errors.push(
          `Section question counts total ${sectionSum}, which does not match Total Questions (${qCount}).`
        );
      }
    }
  }

  const expectedMarks = Number((qCount * pMarks).toFixed(2));
  if (tMarks > 0 && Math.abs(expectedMarks - tMarks) > 0.01) {
    errors.push(
      `Total marks mismatch: ${qCount} questions × ${pMarks} marks/question = ${expectedMarks} total marks, but total marks is set to ${tMarks}.`
    );
  }

  return {
    isValid: errors.length === 0,
    errors,
    suggestedTotalMarks: expectedMarks,
  };
}
