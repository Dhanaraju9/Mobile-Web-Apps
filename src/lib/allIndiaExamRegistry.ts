import {
  AppConfig,
  AppState,
  Question,
  Subject,
  Topic,
  TopicTheoryTable,
  Unit,
} from '../types';
import { RAW_APPS_CONFIG, RawAppRecord } from './appsConfigData';
import {
  getExamLanguageInfo,
  inferRegionalLanguageForExamId,
  normalizeBilingualQuestion,
} from './examLanguages';

export const DEFAULT_CONSOLIDATED_APP_ID = 'andhra-pradesh-appsc-group-2';

export const SAMPLE_THEORY_TABLE_CONSTITUTION: TopicTheoryTable = {
  title: 'Key Constitutional Articles & Schedules for Competitive Exams',
  headers: ['Article / Schedule', 'Constitutional Subject Matter', 'Key Examination Relevance'],
  rows: [
    ['Article 14 - 18', 'Right to Equality', 'Prohibition of discrimination (Art 15), Equality in public employment (Art 16), Abolition of Untouchability (Art 17)'],
    ['Article 19 - 22', 'Right to Freedom', 'Six fundamental freedoms (Art 19), Protection in respect of conviction (Art 20), Protection of Life & Personal Liberty (Art 21)'],
    ['Article 32', 'Right to Constitutional Remedies', 'Heart & Soul of Constitution (Dr. Ambedkar) - 5 Writs: Habeas Corpus, Mandamus, Prohibition, Certiorari, Quo-Warranto'],
    ['Article 40', 'Organisation of Village Panchayats', 'Directive Principles of State Policy - foundation for 73rd Constitutional Amendment Act 1992'],
    ['Article 324', 'Election Commission of India', 'Superintendence, direction & control of elections to Parliament, State Legislatures, President & Vice-President'],
    ['Schedule 7', 'Division of Powers', 'Union List (100 subjects), State List (61 subjects), Concurrent List (52 subjects)'],
    ['Schedule 11 & 12', 'Local Self Government', '73rd Amendment (29 functional items for Panchayats) & 74th Amendment (18 items for Municipalities)'],
  ],
};

export const SAMPLE_THEORY_TABLE_AP_REORGANISATION: TopicTheoryTable = {
  title: 'AP Reorganisation Act 2014 - Statutory Analysis & Institutions',
  headers: ['Section / Schedule', 'Key Statutory Provision', 'Implementation & Current Status'],
  rows: [
    ['Section 5 & 8', 'Common Capital Hyderabad for max 10 years', 'Governor vested with special responsibility for law & order in common capital area'],
    ['Section 46', 'Tax incentives & Financial measures', 'Special package in lieu of Special Category Status; backward districts developmental grant'],
    ['Section 90', 'Polavaram National Irrigation Project', 'Declared as a Project of National Importance; executed by AP Government on behalf of Centre'],
    ['Schedule 13', 'Establishment of Premier Educational Institutions', 'IIT Tirupati, IIM Visakhapatnam, NIT Tadepalligudem, AIIMS Mangalagiri, Central University Anantapur'],
    ['Section 93 & 94', 'Infrastructure development & Ports', 'Vizag-Chennai Industrial Corridor (VCIC), Ramayapatnam/Dugarajapatnam port, new railway zone at Visakhapatnam'],
  ],
};

export const SAMPLE_THEORY_TABLE_FIVE_YEAR_PLANS: TopicTheoryTable = {
  title: 'Evolution of Indian Planning: Five Year Plans vs NITI Aayog',
  headers: ['Planning Model', 'Time Period & Architecture', 'Primary Objectives & Impact'],
  rows: [
    ['1st Five Year Plan (Harrod-Domar)', '1951 - 1956', 'Agricultural development, irrigation projects (Bhakra Nangal, Hirakud dams)'],
    ['2nd Five Year Plan (Mahalanobis)', '1956 - 1961', 'Rapid industrialization, heavy capital goods industries (Bhilai, Durgapur, Rourkela steel plants)'],
    ['12th Five Year Plan', '2012 - 2017', 'Faster, Sustainable and More Inclusive Growth (Last Five Year Plan of Planning Commission)'],
    ['NITI Aayog (Think Tank)', '1st Jan 2015 - Present', 'Cooperative Federalism, bottom-up approach, SDG India Index, Aspirational Districts Programme'],
  ],
};

export const DEFAULT_APPSC_GROUP2_SYLLABUS: Subject[] = [
  {
    id: 'g2-sub-history',
    name: 'Indian History',
    icon: 'BookOpen',
    category: 'prelims',
    units: [
      {
        id: 'g2-u1-ancient',
        name: 'Ancient Period',
        topics: [
          {
            id: 'g2-t1-indus',
            name: 'Indus Valley Civilization & Vedic Age',
            subtopics: ['Indus Valley Urban Planning', 'Vedic Literature & Society', 'Buddhism and Jainism Rise'],
            hasTheory: true,
            hasPractice: true,
          },
        ],
      },
      {
        id: 'g2-u2-medieval',
        name: 'Medieval Period',
        topics: [
          {
            id: 'g2-t2-delhi',
            name: 'Delhi Sultanate & Mughal Empire',
            subtopics: ['Sultanate Administration', 'Mughal Art and Architecture', 'Bhakti and Sufi Movements'],
            hasTheory: true,
            hasPractice: true,
          },
        ],
      },
      {
        id: 'g2-u3-modern',
        name: 'Modern Period',
        topics: [
          {
            id: 'g2-t3-freedom',
            name: 'Indian National Movement (1857-1947)',
            subtopics: ['Revolt of 1857', 'Gandhian Era Movements', 'Partition and Independence'],
            hasTheory: true,
            hasPractice: true,
          },
        ],
      },
    ],
  },
  {
    id: 'g2-sub-geography',
    name: 'Geography',
    icon: 'Globe',
    category: 'prelims',
    units: [
      {
        id: 'g2-u-geo1',
        name: 'General and Physical Geography',
        topics: [
          {
            id: 'g2-t-geo1',
            name: 'Solar System, Climate & Physical Features of India',
            subtopics: ['Earth Structure & Monsoons', 'Himalayas & Peninsular Plateau', 'Rivers of India & AP'],
            hasTheory: true,
            hasPractice: true,
          },
        ],
      },
    ],
  },
  {
    id: 'g2-sub-polity',
    name: 'Indian Constitution & Polity',
    icon: 'Shield',
    category: 'mains',
    units: [
      {
        id: 'g2-u-polity1',
        name: 'Constitutional Framework',
        topics: [
          {
            id: 'g2-t-polity1',
            name: 'Preamble, Fundamental Rights & DPSP',
            subtopics: ['Preamble & Citizenship', 'Fundamental Rights (Art 12-35)', 'Directive Principles & Duties'],
            hasTheory: true,
            hasPractice: true,
            theoryTables: [SAMPLE_THEORY_TABLE_CONSTITUTION],
          },
        ],
      },
    ],
  },
  {
    id: 'g2-sub-ap-history',
    name: 'Social and Cultural History of Andhra Pradesh',
    icon: 'Landmark',
    category: 'mains',
    units: [
      {
        id: 'g2-u-aphist1',
        name: 'Ancient & Medieval Andhra Dynasties',
        topics: [
          {
            id: 'g2-t-aphist1',
            name: 'Satavahanas, Ikshvakus & Vijayanagara Empire',
            subtopics: ['Satavahana Society & Trade', 'Kakatiya Irrigation & Architecture', 'Vijayanagara Golden Age'],
            hasTheory: true,
            hasPractice: true,
          },
        ],
      },
    ],
  },
  {
    id: 'g2-sub-economy',
    name: 'Indian and AP Economy',
    icon: 'TrendingUp',
    category: 'mains',
    units: [
      {
        id: 'g2-u-econ1',
        name: 'Indian Economy & AP Reorganisation',
        topics: [
          {
            id: 'g2-t-econ1',
            name: 'AP Reorganisation Act 2014 & Economic Challenges',
            subtopics: ['AP Bifurcation Deficit', 'Polavaram Project', 'VCIC & Capital Development'],
            hasTheory: true,
            hasPractice: true,
            theoryTables: [SAMPLE_THEORY_TABLE_AP_REORGANISATION, SAMPLE_THEORY_TABLE_FIVE_YEAR_PLANS],
          },
        ],
      },
    ],
  },
];

const LANGUAGE_SUFFIX_REGEX = /-(en|te|hi|kn|ta|ml|mr|gu|or|bn|pa|as|mni|kok|ur)$/i;
const PACKAGE_LANG_SUFFIX_REGEX = /\.(en|te|hi|kn|ta|ml|mr|gu|or|bn|pa|as|mni|kok|ur)$/i;
const NAME_LANG_PARENS_REGEX =
  /\s*\((English|Telugu|Hindi|Kannada|Tamil|Malayalam|Marathi|Gujarati|Odia|Oriya|Bengali|Punjabi|Assamese|Manipuri|Konkani|Urdu)\)\s*$/i;

function getCanonicalBaseId(raw: RawAppRecord): string {
  const code = (raw.languageCode || '').toLowerCase();
  if (code && raw.id.toLowerCase().endsWith(`-${code}`)) {
    return raw.id.slice(0, -(code.length + 1));
  }
  return raw.id.replace(LANGUAGE_SUFFIX_REGEX, '');
}

function getCanonicalPackage(raw: RawAppRecord): string {
  const code = (raw.languageCode || '').toLowerCase();
  if (code && raw.package.toLowerCase().endsWith(`.${code}`)) {
    return raw.package.slice(0, -(code.length + 1));
  }
  return raw.package.replace(PACKAGE_LANG_SUFFIX_REGEX, '');
}

function getCanonicalName(baseId: string, records: RawAppRecord[]): string {
  if (baseId === DEFAULT_CONSOLIDATED_APP_ID) {
    return 'APPSC GROUP-2';
  }
  const enRec = records.find((r) => (r.languageCode || '').toLowerCase() === 'en') || records[0];
  const cleaned = (enRec?.name || baseId).replace(NAME_LANG_PARENS_REGEX, '').trim();
  return cleaned || baseId;
}

function inferExamCategory(baseId: string): string {
  if (baseId.includes('police') || baseId.includes('constable') || baseId.includes('-si')) return 'Police';
  if (baseId.includes('rrb') || baseId.includes('railway') || baseId.includes('rpf') || baseId.includes('alp')) return 'Railways';
  if (baseId.includes('ssc')) return 'SSC';
  if (
    baseId.includes('tet') ||
    baseId.includes('trb') ||
    baseId.includes('dsc') ||
    baseId.includes('teaching') ||
    baseId.includes('ctet') ||
    baseId.includes('kvs') ||
    baseId.includes('nvs')
  ) {
    return 'Teaching';
  }
  if (baseId.includes('forest')) return 'Forest';
  if (baseId.includes('upsc')) return 'UPSC';
  if (
    baseId.includes('banking') ||
    baseId.includes('ibps') ||
    baseId.includes('sbi') ||
    baseId.includes('rbi') ||
    baseId.includes('nabard') ||
    baseId.includes('sebi')
  ) {
    return 'Banking';
  }
  if (
    baseId.includes('defence') ||
    baseId.includes('agniveer') ||
    baseId.includes('afcat') ||
    baseId.includes('nda') ||
    baseId.includes('cds')
  ) {
    return 'Defence';
  }
  if (baseId.startsWith('central-')) return 'Central';
  return 'State PSC';
}

function inferJurisdiction(baseId: string): string {
  const parts = baseId.split('-');
  if (parts[0] === 'central') return 'Central';
  const twoWordFirsts = new Set(['andhra', 'tamil', 'west', 'madhya', 'himachal', 'arunachal', 'uttar']);
  if (parts.length > 1 && twoWordFirsts.has(parts[0])) {
    return `${parts[0].charAt(0).toUpperCase() + parts[0].slice(1)} ${parts[1].charAt(0).toUpperCase() + parts[1].slice(1)}`;
  }
  return parts[0].charAt(0).toUpperCase() + parts[0].slice(1);
}

function buildConsolidatedRegistry(): {
  apps: AppConfig[];
  legacyToConsolidated: Record<string, string>;
  legacyLanguageMap: Record<string, string>;
} {
  const grouped = new Map<string, RawAppRecord[]>();
  const legacyToConsolidated: Record<string, string> = {
    'india-psc': DEFAULT_CONSOLIDATED_APP_ID,
  };
  const legacyLanguageMap: Record<string, string> = {};

  for (const raw of RAW_APPS_CONFIG) {
    const baseId = getCanonicalBaseId(raw);
    const list = grouped.get(baseId) || [];
    list.push(raw);
    grouped.set(baseId, list);
    legacyToConsolidated[raw.id] = baseId;
    if (raw.languageCode) {
      legacyLanguageMap[raw.id] = raw.languageCode.toLowerCase();
    }
  }

  const apps: AppConfig[] = [];

  for (const [baseId, records] of grouped.entries()) {
    const isTarget = baseId === DEFAULT_CONSOLIDATED_APP_ID;
    const examCategory = inferExamCategory(baseId);
    const jurisdiction = inferJurisdiction(baseId);

    let themeColor = 'indigo';
    let accentColor = '#4f46e5';
    if (examCategory === 'Police') { themeColor = 'blue'; accentColor = '#2563eb'; }
    else if (examCategory === 'Railways') { themeColor = 'rose'; accentColor = '#e11d48'; }
    else if (examCategory === 'SSC') { themeColor = 'emerald'; accentColor = '#059669'; }
    else if (examCategory === 'Teaching') { themeColor = 'amber'; accentColor = '#d97706'; }
    else if (examCategory === 'Forest') { themeColor = 'green'; accentColor = '#16a34a'; }
    else if (examCategory === 'UPSC') { themeColor = 'purple'; accentColor = '#7c3aed'; }
    else if (examCategory === 'Banking') { themeColor = 'cyan'; accentColor = '#0891b2'; }
    else if (examCategory === 'Defence') { themeColor = 'slate'; accentColor = '#475569'; }

    const regionalRec = records.find((r) => (r.languageCode || '').toLowerCase() !== 'en');
    const regionalLanguage = inferRegionalLanguageForExamId(baseId, regionalRec?.languageCode?.toLowerCase());
    const supportedLanguages = regionalLanguage && regionalLanguage !== 'en' ? ['en', regionalLanguage] : ['en', 'hi'];
    const regionalInfo = getExamLanguageInfo(regionalLanguage);
    const canonicalPkg = getCanonicalPackage(records[0]);

    apps.push({
      id: baseId,
      name: getCanonicalName(baseId, records),
      examCategory,
      mediums: Array.from(new Set(['EM', regionalInfo.mediumCode])),
      packageId: canonicalPkg,
      packageName: canonicalPkg,
      isActive: true,
      jurisdiction,
      locale: 'en',
      defaultLanguage: 'en',
      regionalLanguage,
      supportedLanguages,
      legacyAppIds: records.map((r) => r.id),
      themeColor,
      accentColor,
      currency: 'INR',
      currencySymbol: '₹',
      bannerImage: 'https://images.unsplash.com/photo-1541829070764-84a7d30dd3f3?auto=format&fit=crop&w=1200&q=80',
      syllabus: isTarget ? DEFAULT_APPSC_GROUP2_SYLLABUS : [],
    });
  }

  return { apps, legacyToConsolidated, legacyLanguageMap };
}

const BUILT_REGISTRY = buildConsolidatedRegistry();

export const ALL_INDIA_EXAMS_REGISTRY: AppConfig[] = BUILT_REGISTRY.apps;
export const CONSOLIDATED_APP_IDS: Set<string> = new Set(ALL_INDIA_EXAMS_REGISTRY.map((a) => a.id));
export const LEGACY_TO_CONSOLIDATED_APP_ID: Record<string, string> = BUILT_REGISTRY.legacyToConsolidated;
export const LEGACY_APP_ID_LANGUAGE: Record<string, string> = BUILT_REGISTRY.legacyLanguageMap;
// Backwards-compatible alias
export const ALLOWED_542_APP_IDS: Set<string> = CONSOLIDATED_APP_IDS;

export function resolveConsolidatedAppId(appId?: string | null): string {
  if (!appId) return DEFAULT_CONSOLIDATED_APP_ID;
  const trimmed = String(appId).trim();
  if (!trimmed) return DEFAULT_CONSOLIDATED_APP_ID;
  if (trimmed === 'all') return 'all';
  if (CONSOLIDATED_APP_IDS.has(trimmed)) return trimmed;
  if (LEGACY_TO_CONSOLIDATED_APP_ID[trimmed]) return LEGACY_TO_CONSOLIDATED_APP_ID[trimmed];
  const stripped = trimmed.replace(LANGUAGE_SUFFIX_REGEX, '');
  if (CONSOLIDATED_APP_IDS.has(stripped)) return stripped;
  return trimmed;
}

export function inferLanguageFromLegacyAppId(appId?: string | null): string | null {
  if (!appId) return null;
  const trimmed = String(appId).trim();
  if (LEGACY_APP_ID_LANGUAGE[trimmed]) return LEGACY_APP_ID_LANGUAGE[trimmed];
  const m = trimmed.match(LANGUAGE_SUFFIX_REGEX);
  return m ? m[1].toLowerCase() : null;
}

function mergeTopics(baseTopics: Topic[], incomingTopics: Topic[]): Topic[] {
  const result: Topic[] = [...baseTopics];
  const byId = new Map<string, number>();
  const byName = new Map<string, number>();
  result.forEach((t, idx) => {
    byId.set(t.id, idx);
    byName.set(t.name.trim().toLowerCase(), idx);
  });

  for (const inc of incomingTopics) {
    const existingIdx = byId.get(inc.id) ?? byName.get(inc.name.trim().toLowerCase());
    if (existingIdx === undefined) {
      byId.set(inc.id, result.length);
      byName.set(inc.name.trim().toLowerCase(), result.length);
      result.push({ ...inc });
    } else {
      const cur = result[existingIdx];
      const mergedSubtopics = Array.from(new Set([...(cur.subtopics || []), ...(inc.subtopics || [])]));
      result[existingIdx] = {
        ...inc,
        ...cur,
        subtopics: mergedSubtopics,
        theoryTables: (cur.theoryTables && cur.theoryTables.length > 0) ? cur.theoryTables : inc.theoryTables,
        imageUrl: cur.imageUrl || inc.imageUrl,
        hasTheory: Boolean(cur.hasTheory || inc.hasTheory),
        hasPractice: Boolean(cur.hasPractice || inc.hasPractice),
      };
    }
  }
  return result;
}

function mergeUnits(baseUnits: Unit[], incomingUnits: Unit[]): Unit[] {
  const result: Unit[] = [...baseUnits];
  const byId = new Map<string, number>();
  const byName = new Map<string, number>();
  result.forEach((u, idx) => {
    byId.set(u.id, idx);
    byName.set(u.name.trim().toLowerCase(), idx);
  });

  for (const inc of incomingUnits) {
    const existingIdx = byId.get(inc.id) ?? byName.get(inc.name.trim().toLowerCase());
    if (existingIdx === undefined) {
      byId.set(inc.id, result.length);
      byName.set(inc.name.trim().toLowerCase(), result.length);
      result.push({ ...inc, topics: [...(inc.topics || [])] });
    } else {
      const cur = result[existingIdx];
      result[existingIdx] = {
        ...cur,
        imageUrl: cur.imageUrl || inc.imageUrl,
        topics: mergeTopics(cur.topics || [], inc.topics || []),
      };
    }
  }
  return result;
}

function mergeSyllabi(baseSyllabus: Subject[], incomingSyllabus: Subject[]): Subject[] {
  if (!incomingSyllabus || incomingSyllabus.length === 0) return baseSyllabus;
  if (!baseSyllabus || baseSyllabus.length === 0) return [...incomingSyllabus];

  const result: Subject[] = [...baseSyllabus];
  const byId = new Map<string, number>();
  const byName = new Map<string, number>();
  result.forEach((s, idx) => {
    byId.set(s.id, idx);
    byName.set(s.name.trim().toLowerCase(), idx);
  });

  for (const inc of incomingSyllabus) {
    const existingIdx = byId.get(inc.id) ?? byName.get(inc.name.trim().toLowerCase());
    if (existingIdx === undefined) {
      byId.set(inc.id, result.length);
      byName.set(inc.name.trim().toLowerCase(), result.length);
      result.push({ ...inc, units: [...(inc.units || [])] });
    } else {
      const cur = result[existingIdx];
      result[existingIdx] = {
        ...cur,
        imageUrl: cur.imageUrl || inc.imageUrl,
        units: mergeUnits(cur.units || [], inc.units || []),
      };
    }
  }
  return result;
}

/**
 * Consolidates existing DB apps into strictly ONE app per examination (271 total),
 * merging legacy language-specific variants (-en, -te, -hi, etc.) without losing syllabus or settings.
 */
export function mergeExamNetworkWithExistingDb(existingApps: AppConfig[]): AppConfig[] {
  const mergedMap = new Map<string, AppConfig>();
  const hasCustomSyllabus = new Set<string>();

  for (const regApp of ALL_INDIA_EXAMS_REGISTRY) {
    mergedMap.set(regApp.id, { ...regApp });
  }

  if (!existingApps || !Array.isArray(existingApps)) {
    return Array.from(mergedMap.values());
  }

  for (const exApp of existingApps) {
    if (!exApp || !exApp.id) continue;
    const targetId = resolveConsolidatedAppId(exApp.id);
    if (!CONSOLIDATED_APP_IDS.has(targetId)) {
      continue;
    }

    const cur = mergedMap.get(targetId);
    if (!cur) continue;

    const incomingSyllabus = Array.isArray(exApp.syllabus) ? exApp.syllabus : [];
    let nextSyllabus = cur.syllabus;
    if (incomingSyllabus.length > 0) {
      if (!hasCustomSyllabus.has(targetId)) {
        nextSyllabus = [...incomingSyllabus];
        hasCustomSyllabus.add(targetId);
      } else {
        nextSyllabus = mergeSyllabi(cur.syllabus, incomingSyllabus);
      }
    }

    mergedMap.set(targetId, {
      ...cur,
      isActive: typeof exApp.isActive === 'boolean' ? exApp.isActive : cur.isActive,
      bannerImage: exApp.bannerImage || cur.bannerImage,
      themeColor: exApp.themeColor || cur.themeColor,
      accentColor: exApp.accentColor || cur.accentColor,
      currency: exApp.currency || cur.currency,
      currencySymbol: exApp.currencySymbol || cur.currencySymbol,
      syllabus: nextSyllabus,
      // Always enforce consolidated canonical metadata
      id: cur.id,
      name: cur.name,
      packageId: cur.packageId,
      packageName: cur.packageName,
      locale: cur.locale,
      defaultLanguage: cur.defaultLanguage,
      regionalLanguage: cur.regionalLanguage,
      supportedLanguages: cur.supportedLanguages,
      mediums: cur.mediums,
      legacyAppIds: cur.legacyAppIds,
    });
  }

  return Array.from(mergedMap.values());
}

function remapAppIdArray(appIds: unknown): { next: string[]; changed: boolean } {
  if (!Array.isArray(appIds)) return { next: ['all'], changed: false };
  let changed = false;
  const deduped: string[] = [];
  for (const rawId of appIds) {
    if (typeof rawId !== 'string' || !rawId.trim()) continue;
    const resolved = resolveConsolidatedAppId(rawId);
    if (resolved !== rawId) changed = true;
    if (!deduped.includes(resolved)) {
      deduped.push(resolved);
    } else {
      changed = true;
    }
  }
  return { next: deduped.length > 0 ? deduped : ['all'], changed };
}

function normalizeQuestionKeyText(text: string): string {
  return String(text || '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Full-state consolidation migration:
 * - Merges all 542 medium-specific apps into 271 single bilingual apps.
 * - Remaps all questions, current affairs, posters, subscriptions, coupons, notifications,
 *   purchases, orders, payments, mock tests, bookmarks, audit logs, and gateway overrides.
 * - Normalizes bilingual MCQ translations and eliminates exact duplicates while preserving every unique record.
 */
export function migrateAppStateToConsolidatedApps<T extends Partial<AppState> & Record<string, any>>(
  rawState: T
): { state: T; migrated: boolean } {
  if (!rawState || typeof rawState !== 'object') {
    return { state: rawState, migrated: false };
  }

  let migrated = false;
  const nextState: any = { ...rawState };

  // 1. Consolidate Apps (542 -> 271)
  const prevApps = Array.isArray(rawState.apps) ? rawState.apps : [];
  const consolidatedApps = mergeExamNetworkWithExistingDb(prevApps);
  if (
    prevApps.length !== consolidatedApps.length ||
    prevApps.some((a: any, idx: number) => !a || a.id !== consolidatedApps[idx]?.id || !Array.isArray(a.supportedLanguages))
  ) {
    migrated = true;
  }
  nextState.apps = consolidatedApps;

  // 2. Migrate & Deduplicate Questions while preserving bilingual translations
  if (Array.isArray(rawState.questions)) {
    const byId = new Map<string, Question>();
    const dedupSignatureToId = new Map<string, string>();
    const orderedIds: string[] = [];

    for (const rawQ of rawState.questions) {
      if (!rawQ || typeof rawQ !== 'object') continue;
      const oldAppId = rawQ.appId;
      const resolvedAppId = resolveConsolidatedAppId(oldAppId);
      const inferredLegacyLang = inferLanguageFromLegacyAppId(oldAppId);
      const resolvedLang = (rawQ.language || inferredLegacyLang || 'en').toLowerCase();

      if (resolvedAppId !== oldAppId || !rawQ.translations || rawQ.language !== resolvedLang) {
        migrated = true;
      }

      const normalized = normalizeBilingualQuestion({
        ...rawQ,
        appId: resolvedAppId,
        language: resolvedLang,
        subjectId: rawQ.subjectId || '',
        unitId: rawQ.unitId || '',
        topicId: rawQ.topicId || '',
        subtopic: rawQ.subtopic || 'General Practice',
      } as Question);

      // Merge if same question ID appears twice (e.g., from legacy -en and -te import)
      if (normalized.id && byId.has(normalized.id)) {
        const existing = byId.get(normalized.id)!;
        byId.set(
          normalized.id,
          normalizeBilingualQuestion({
            ...existing,
            translations: {
              ...(existing.translations || {}),
              ...(normalized.translations || {}),
            },
          })
        );
        migrated = true;
        continue;
      }

      // Deduplicate identical MCQs in the same app + hierarchy + language + question text
      const sig = [
        normalized.appId,
        normalized.subjectId,
        normalized.unitId,
        normalized.topicId,
        normalized.language || 'en',
        normalizeQuestionKeyText(normalized.questionText),
      ].join('|');

      const existingSigId = dedupSignatureToId.get(sig);
      if (existingSigId && byId.has(existingSigId)) {
        const existing = byId.get(existingSigId)!;
        byId.set(
          existingSigId,
          normalizeBilingualQuestion({
            ...existing,
            translations: {
              ...(existing.translations || {}),
              ...(normalized.translations || {}),
            },
          })
        );
        migrated = true;
        continue;
      }

      const finalId = normalized.id || `q_${Date.now()}_${orderedIds.length}`;
      const finalQ = { ...normalized, id: finalId };
      byId.set(finalId, finalQ);
      dedupSignatureToId.set(sig, finalId);
      orderedIds.push(finalId);
    }

    nextState.questions = orderedIds.map((id) => byId.get(id)!);
  }

  // 3. Migrate Current Affairs MCQ Packs (normalize bilingual pack questions & remap appIds)
  if (Array.isArray(rawState.caMcqPacks)) {
    nextState.caMcqPacks = rawState.caMcqPacks.map((pack: any) => {
      if (!pack || typeof pack !== 'object') return pack;
      let packChanged = false;
      let nextAppIds = pack.appIds;
      if (Array.isArray(pack.appIds)) {
        const res = remapAppIdArray(pack.appIds);
        nextAppIds = res.next;
        if (res.changed) packChanged = true;
      }
      let nextAppId = pack.appId;
      if (typeof pack.appId === 'string' && pack.appId) {
        const resolved = resolveConsolidatedAppId(pack.appId);
        if (resolved !== pack.appId) {
          nextAppId = resolved;
          packChanged = true;
        }
      }
      const nextQuestions = Array.isArray(pack.questions)
        ? pack.questions.map((q: any) => {
            if (!q || typeof q !== 'object') return q;
            if (!q.translations) packChanged = true;
            return normalizeBilingualQuestion(q);
          })
        : [];
      if (packChanged) migrated = true;
      return {
        ...pack,
        ...(nextAppId !== undefined ? { appId: nextAppId } : {}),
        ...(nextAppIds !== undefined ? { appIds: nextAppIds } : {}),
        questions: nextQuestions,
      };
    });
  }

  // 4. Remap appId / appIds across all other domain collections without losing any records
  const arrayCollectionsWithAppIds = [
    'currentAffairs',
    'caFacts',
    'caMagazines',
    'posters',
    'subscriptions',
    'coupons',
    'notifications',
    'purchases',
    'importBatches',
    'mockTests',
    'mockTestAttempts',
    'bookmarks',
    'orders',
    'payments',
    'subscriptionsRecords',
    'trials',
    'paymentEvents',
    'auditLogs',
    'subscriptionHistory',
    'paymentHistory',
  ];

  for (const key of arrayCollectionsWithAppIds) {
    const arr = rawState[key];
    if (!Array.isArray(arr)) continue;
    nextState[key] = arr.map((item: any) => {
      if (!item || typeof item !== 'object') return item;
      let updated = item;
      if (typeof item.appId === 'string' && item.appId) {
        const resolved = resolveConsolidatedAppId(item.appId);
        if (resolved !== item.appId) {
          updated = { ...updated, appId: resolved };
          migrated = true;
        }
      }
      if (Array.isArray(item.appIds)) {
        const { next, changed } = remapAppIdArray(item.appIds);
        if (changed) {
          updated = { ...updated, appIds: next };
          migrated = true;
        }
      }
      return updated;
    });
  }

  // 5. Remap paymentGatewayConfig.appOverrides keys if present
  if (rawState.paymentGatewayConfig?.appOverrides && typeof rawState.paymentGatewayConfig.appOverrides === 'object') {
    const nextOverrides: Record<string, any> = {};
    let overridesChanged = false;
    for (const [k, v] of Object.entries(rawState.paymentGatewayConfig.appOverrides)) {
      const resolved = resolveConsolidatedAppId(k);
      if (resolved !== k) overridesChanged = true;
      nextOverrides[resolved] = { ...(nextOverrides[resolved] || {}), ...(v as any) };
    }
    if (overridesChanged) {
      migrated = true;
      nextState.paymentGatewayConfig = {
        ...rawState.paymentGatewayConfig,
        appOverrides: nextOverrides,
      };
    }
  }

  return { state: nextState as T, migrated };
}
