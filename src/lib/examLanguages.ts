import type { AppConfig, CurrentAffairsMcqQuestion, LocalizedMcqContent, Question } from '../types';

export interface ExamLanguageInfo {
  code: string;
  name: string;
  nativeName: string;
  shortLabel: string;
  mediumCode: string;
  label?: string;
  nativeLabel?: string;
}

export const EXAM_LANGUAGES_MAP: Record<string, ExamLanguageInfo> = {
  en: { code: 'en', name: 'English', nativeName: 'English', shortLabel: 'EN', mediumCode: 'EM' },
  te: { code: 'te', name: 'Telugu', nativeName: 'తెలుగు', shortLabel: 'తె', mediumCode: 'TM' },
  hi: { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', shortLabel: 'हिं', mediumCode: 'HM' },
  kn: { code: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ', shortLabel: 'ಕ', mediumCode: 'KM' },
  ta: { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்', shortLabel: 'த', mediumCode: 'TAM' },
  ml: { code: 'ml', name: 'Malayalam', nativeName: 'മലയാളം', shortLabel: 'മ', mediumCode: 'MM' },
  mr: { code: 'mr', name: 'Marathi', nativeName: 'मराठी', shortLabel: 'म', mediumCode: 'MR' },
  gu: { code: 'gu', name: 'Gujarati', nativeName: 'ગુજરાતી', shortLabel: 'ગુ', mediumCode: 'GM' },
  or: { code: 'or', name: 'Odia', nativeName: 'ଓଡ଼ିଆ', shortLabel: 'ଓ', mediumCode: 'OM' },
  bn: { code: 'bn', name: 'Bengali', nativeName: 'বাংলা', shortLabel: 'বা', mediumCode: 'BM' },
  pa: { code: 'pa', name: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ', shortLabel: 'ਪੰ', mediumCode: 'PM' },
  as: { code: 'as', name: 'Assamese', nativeName: 'অসমীয়া', shortLabel: 'অ', mediumCode: 'AM' },
  mni: { code: 'mni', name: 'Manipuri', nativeName: 'মৈতৈলোন্', shortLabel: 'MNI', mediumCode: 'MNI' },
  kok: { code: 'kok', name: 'Konkani', nativeName: 'कोंकणी', shortLabel: 'KOK', mediumCode: 'KOK' },
  ur: { code: 'ur', name: 'Urdu', nativeName: 'اردو', shortLabel: 'UR', mediumCode: 'UM' },
};

/**
 * Deterministic regional mother-language mapping per state/jurisdiction:
 * 1. Andhra Pradesh Exams -> Telugu (te) + English (en)
 * 2. Central Government Exams -> Hindi (hi) + English (en)
 * 3. Other State Exams -> Respective State's Mother Language + English (en)
 */
const STATE_REGIONAL_LANGUAGE_CODE: Record<string, string> = {
  'andhra-pradesh': 'te',
  andhrapradesh: 'te',
  telangana: 'te',
  central: 'hi',
  karnataka: 'kn',
  'tamil-nadu': 'ta',
  tamilnadu: 'ta',
  kerala: 'ml',
  maharashtra: 'mr',
  goa: 'mr',
  gujarat: 'gu',
  odisha: 'or',
  'west-bengal': 'bn',
  westbengal: 'bn',
  tripura: 'bn',
  punjab: 'pa',
  assam: 'as',
  manipur: 'mni',
  bihar: 'hi',
  'uttar-pradesh': 'hi',
  uttarpradesh: 'hi',
  'madhya-pradesh': 'hi',
  madhyapradesh: 'hi',
  rajasthan: 'hi',
  haryana: 'hi',
  'himachal-pradesh': 'hi',
  himachalpradesh: 'hi',
  jharkhand: 'hi',
  chhattisgarh: 'hi',
  uttarakhand: 'hi',
  'arunachal-pradesh': 'hi',
  arunachalpradesh: 'hi',
  meghalaya: 'hi',
  mizoram: 'hi',
  nagaland: 'hi',
  sikkim: 'hi',
};

export function getExamLanguageInfo(code?: string): ExamLanguageInfo {
  const normalized = (code || 'en').toLowerCase().trim();
  const base =
    EXAM_LANGUAGES_MAP[normalized] || {
      code: normalized,
      name: normalized.toUpperCase(),
      nativeName: normalized.toUpperCase(),
      shortLabel: normalized.toUpperCase().slice(0, 3),
      mediumCode: normalized.toUpperCase().slice(0, 2),
    };
  return {
    ...base,
    label: base.name,
    nativeLabel: base.nativeName,
  };
}

export function inferRegionalLanguageForExamId(examId: string, fallbackCode?: string): string {
  const lower = (examId || '').toLowerCase();
  if (lower.startsWith('central-')) return 'hi';

  for (const [prefix, langCode] of Object.entries(STATE_REGIONAL_LANGUAGE_CODE)) {
    if (lower.startsWith(`${prefix}-`) || lower === prefix) {
      return langCode;
    }
  }

  if (fallbackCode && fallbackCode !== 'en' && EXAM_LANGUAGES_MAP[fallbackCode]) {
    return fallbackCode;
  }
  return 'hi';
}

export function getSupportedLanguagesForApp(app?: AppConfig | null): ExamLanguageInfo[] {
  if (!app) {
    return [EXAM_LANGUAGES_MAP.en, EXAM_LANGUAGES_MAP.te];
  }

  if (Array.isArray(app.supportedLanguages) && app.supportedLanguages.length > 0) {
    const uniqueCodes = Array.from(new Set(app.supportedLanguages.map((c) => c.toLowerCase())));
    if (!uniqueCodes.includes('en')) uniqueCodes.unshift('en');
    return uniqueCodes.map(getExamLanguageInfo);
  }

  const regional =
    app.regionalLanguage ||
    inferRegionalLanguageForExamId(app.id, app.locale !== 'en' ? app.locale : undefined);

  const codes = regional && regional !== 'en' ? ['en', regional] : ['en', 'hi'];
  return codes.map(getExamLanguageInfo);
}

export function formatSupportedLanguagesLabel(app?: AppConfig | null): string {
  const langs = getSupportedLanguagesForApp(app);
  return langs.map((l) => (l.code === 'en' ? l.name : `${l.name} (${l.nativeName})`)).join(' + ');
}

export interface ResolvedLocalizedMcq {
  questionText: string;
  options: { A: string; B: string; C: string; D: string };
  explanation: string;
  resolvedLanguage: string;
  requestedLanguage: string;
  isFallback: boolean;
  availableLanguages: string[];
}

export function getAvailableMcqLanguages(
  q: Pick<Question | CurrentAffairsMcqQuestion, 'questionText' | 'options' | 'translations'> & { language?: string }
): string[] {
  const langs = new Set<string>();
  const primaryLang = (q.language || 'en').toLowerCase();
  if (q.questionText && q.questionText.trim()) {
    langs.add(primaryLang);
  }
  if (q.translations) {
    for (const [code, tr] of Object.entries(q.translations)) {
      if (tr && tr.questionText && tr.questionText.trim()) {
        langs.add(code.toLowerCase());
      }
    }
  }
  return Array.from(langs);
}

export function getLocalizedMcq(
  q: (Pick<Question | CurrentAffairsMcqQuestion, 'questionText' | 'options' | 'explanation' | 'translations'> & {
    language?: string;
  }) | null | undefined,
  requestedLanguage: string
): ResolvedLocalizedMcq {
  const reqLang = (requestedLanguage || 'en').toLowerCase();
  if (!q) {
    return {
      questionText: '',
      options: { A: '', B: '', C: '', D: '' },
      explanation: '',
      resolvedLanguage: reqLang,
      requestedLanguage: reqLang,
      isFallback: false,
      availableLanguages: [],
    };
  }

  const primaryLang = (q.language || 'en').toLowerCase();
  const availableLanguages = getAvailableMcqLanguages(q);

  // 1. Direct match in translations map
  const directTranslation = q.translations?.[reqLang];
  if (directTranslation && directTranslation.questionText && directTranslation.questionText.trim()) {
    return {
      questionText: directTranslation.questionText,
      options: {
        A: directTranslation.options?.A || q.options?.A || '',
        B: directTranslation.options?.B || q.options?.B || '',
        C: directTranslation.options?.C || q.options?.C || '',
        D: directTranslation.options?.D || q.options?.D || '',
      },
      explanation: (directTranslation.explanation ?? q.explanation ?? '').trim(),
      resolvedLanguage: reqLang,
      requestedLanguage: reqLang,
      isFallback: false,
      availableLanguages,
    };
  }

  // 2. Top-level fields match requested language
  if (primaryLang === reqLang && q.questionText && q.questionText.trim()) {
    return {
      questionText: q.questionText,
      options: {
        A: q.options?.A || '',
        B: q.options?.B || '',
        C: q.options?.C || '',
        D: q.options?.D || '',
      },
      explanation: (q.explanation || '').trim(),
      resolvedLanguage: reqLang,
      requestedLanguage: reqLang,
      isFallback: false,
      availableLanguages,
    };
  }

  // 3. Fallback to English translation if present, otherwise top-level primary fields
  const enTr = q.translations?.en;
  if (enTr && enTr.questionText && enTr.questionText.trim()) {
    return {
      questionText: enTr.questionText,
      options: {
        A: enTr.options?.A || q.options?.A || '',
        B: enTr.options?.B || q.options?.B || '',
        C: enTr.options?.C || q.options?.C || '',
        D: enTr.options?.D || q.options?.D || '',
      },
      explanation: (enTr.explanation ?? q.explanation ?? '').trim(),
      resolvedLanguage: 'en',
      requestedLanguage: reqLang,
      isFallback: reqLang !== 'en',
      availableLanguages,
    };
  }

  return {
    questionText: q.questionText || '',
    options: {
      A: q.options?.A || '',
      B: q.options?.B || '',
      C: q.options?.C || '',
      D: q.options?.D || '',
    },
    explanation: (q.explanation || '').trim(),
    resolvedLanguage: primaryLang,
    requestedLanguage: reqLang,
    isFallback: primaryLang !== reqLang,
    availableLanguages,
  };
}

/**
 * Normalizes a Question so its `translations` record and top-level `questionText/options/explanation`
 * stay cleanly synchronized (preferring English as top-level canonical text if available).
 */
export function normalizeBilingualQuestion<
  T extends Pick<Question | CurrentAffairsMcqQuestion, 'questionText' | 'options' | 'explanation' | 'translations'> & {
    language?: string;
  }
>(q: T): T {
  const baseLang = (q.language || 'en').toLowerCase();
  const nextTranslations: Record<string, LocalizedMcqContent> = {};

  if (q.translations && typeof q.translations === 'object') {
    for (const [code, tr] of Object.entries(q.translations)) {
      if (!tr || !tr.questionText?.trim()) continue;
      nextTranslations[code.toLowerCase()] = {
        questionText: tr.questionText.trim(),
        options: {
          A: String(tr.options?.A || '').trim(),
          B: String(tr.options?.B || '').trim(),
          C: String(tr.options?.C || '').trim(),
          D: String(tr.options?.D || '').trim(),
        },
        explanation: String(tr.explanation || '').trim(),
      };
    }
  }

  if (q.questionText && q.questionText.trim() && !nextTranslations[baseLang]) {
    nextTranslations[baseLang] = {
      questionText: q.questionText.trim(),
      options: {
        A: String(q.options?.A || '').trim(),
        B: String(q.options?.B || '').trim(),
        C: String(q.options?.C || '').trim(),
        D: String(q.options?.D || '').trim(),
      },
      explanation: String(q.explanation || '').trim(),
    };
  }

  const canonical =
    nextTranslations.en ||
    nextTranslations[baseLang] ||
    Object.values(nextTranslations)[0];

  if (!canonical) {
    return { ...q, language: baseLang };
  }

  const canonicalLang = nextTranslations.en
    ? 'en'
    : nextTranslations[baseLang]
    ? baseLang
    : Object.keys(nextTranslations)[0] || baseLang;

  return {
    ...q,
    language: canonicalLang,
    questionText: canonical.questionText,
    options: { ...canonical.options },
    explanation: canonical.explanation || '',
    translations: nextTranslations,
  };
}
