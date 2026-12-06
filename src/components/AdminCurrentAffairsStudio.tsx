import React, { useState } from 'react';
import {
  AppState,
  CurrentAffairsItem,
  CurrentAffairsFact,
  CurrentAffairsMcqPack,
  CurrentAffairsMcqQuestion,
  CurrentAffairsMagazinePdf,
  LocalizedMcqContent,
} from '../types';
import {
  Newspaper,
  Lightbulb,
  Target,
  FileText,
  Upload,
  Link2,
  Plus,
  Trash2,
  Edit2,
  Star,
  Eye,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Download,
  FileJson,
  Search,
  ExternalLink,
  X,
  Save,
  Sparkles,
  Languages,
} from 'lucide-react';
import InAppPdfViewer from './InAppPdfViewer';
import {
  EXAM_LANGUAGES_MAP,
  formatSupportedLanguagesLabel,
  getAvailableMcqLanguages,
  getExamLanguageInfo,
  getSupportedLanguagesForApp,
  normalizeBilingualQuestion,
} from '../lib/examLanguages';

interface AdminCurrentAffairsStudioProps {
  state: AppState;
  onSaveState: (newState: AppState) => Promise<void>;
}

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const YEARS = ['2027', '2026', '2025', '2024'];
const CATEGORIES = [
  'National',
  'Science & Technology',
  'Polity',
  'Economy',
  'International',
  'State',
  'Environment',
  'Awards & Sports',
];

const SUPPORTED_LANG_CODES = Object.keys(EXAM_LANGUAGES_MAP);

const SAMPLE_CA_MCQS_JSON = JSON.stringify(
  [
    {
      questionText: "Which mission by ISRO recently demonstrated autonomous orbital docking technology for India's upcoming Bharatiya Antariksh Station?",
      options: {
        A: 'Gaganyaan-1',
        B: 'SpaDeX (Space Docking Experiment)',
        C: 'Aditya-L2',
        D: 'Shukrayaan-1',
      },
      correctOption: 'B',
      explanation: 'SpaDeX (Space Docking Experiment) validated precision orbital rendezvous and docking capabilities essential for modular space stations and lunar sample return missions.',
      category: 'Science & Technology',
      translations: {
        en: {
          questionText: "Which mission by ISRO recently demonstrated autonomous orbital docking technology for India's upcoming Bharatiya Antariksh Station?",
          options: {
            A: 'Gaganyaan-1',
            B: 'SpaDeX (Space Docking Experiment)',
            C: 'Aditya-L2',
            D: 'Shukrayaan-1',
          },
          explanation: 'SpaDeX (Space Docking Experiment) validated precision orbital rendezvous and docking capabilities essential for modular space stations and lunar sample return missions.',
        },
        te: {
          questionText: 'భారతదేశ రాబోయే భారతీయ అంతరిక్ష స్టేషన్ కోసం ఇస్రో ఇటీవల స్వయంప్రతిపత్త కక్ష్య డాకింగ్ సాంకేతికతను ఏ మిషన్ ద్వారా ప్రదర్శించింది?',
          options: {
            A: 'గగన్‌యాన్-1',
            B: 'స్పేడెక్స్ (SpaDeX - స్పేస్ డాకింగ్ ఎక్స్‌పెరిమెంట్)',
            C: 'ఆదిత్య-ఎల్2',
            D: 'శుక్రయాన్-1',
          },
          explanation: 'స్పేడెక్స్ (SpaDeX) మాడ్యులర్ అంతరిక్ష కేంద్రాలు మరియు చంద్ర నమూనా మిషన్లకు అవసరమైన ఖచ్చితమైన కక్ష్య డాకింగ్ సామర్థ్యాన్ని నిరూపించింది.',
        },
        hi: {
          questionText: 'भारत के आगामी भारतीय अंतरिक्ष स्टेशन के लिए इसरो (ISRO) के किस मिशन ने हाल ही में स्वायत्त कक्षीय डॉकिंग तकनीक का प्रदर्शन किया?',
          options: {
            A: 'गगनयान-1',
            B: 'स्पैडेक्स (SpaDeX - स्पेस डॉकिंग एक्सपेरिमेंट)',
            C: 'आदित्य-एल2',
            D: 'शुक्रयान-1',
          },
          explanation: 'स्पैडेक्स (SpaDeX) ने मॉड्यूलर अंतरिक्ष स्टेशन और चंद्र नमूना वापसी मिशनों के लिए आवश्यक सटीक कक्षीय डॉकिंग क्षमता को प्रमाणित किया।',
        },
      },
    },
    {
      questionText: "Under the Viksit Bharat 2047 roadmap, what is the primary institutional body coordinating India's long-term vision across States and Union Ministries?",
      options: {
        A: 'Finance Commission',
        B: 'NITI Aayog',
        C: 'Election Commission',
        D: 'Inter-State Council',
      },
      correctOption: 'B',
      explanation: 'NITI Aayog serves as the apex public policy think tank coordinating the Viksit Bharat @2047 vision document in partnership with state governments.',
      category: 'National',
      translations: {
        en: {
          questionText: "Under the Viksit Bharat 2047 roadmap, what is the primary institutional body coordinating India's long-term vision across States and Union Ministries?",
          options: {
            A: 'Finance Commission',
            B: 'NITI Aayog',
            C: 'Election Commission',
            D: 'Inter-State Council',
          },
          explanation: 'NITI Aayog serves as the apex public policy think tank coordinating the Viksit Bharat @2047 vision document in partnership with state governments.',
        },
        te: {
          questionText: 'వికసిత్ భారత్ 2047 రోడ్‌మ్యాప్ కింద, రాష్ట్రాలు మరియు కేంద్ర మంత్రిత్వ శాఖల మధ్య భారతదేశ దీర్ఘకాలిక దార్శనికతను సమన్వయం చేసే ప్రధాన సంస్థ ఏది?',
          options: {
            A: 'ఆర్థిక సంఘం',
            B: 'నీతి ఆయోగ్ (NITI Aayog)',
            C: 'ఎన్నికల సంఘం',
            D: 'అంతర్రాష్ట్ర మండలి',
          },
          explanation: 'రాష్ట్ర ప్రభుత్వాల భాగస్వామ్యంతో వికసిత్ భారత్ @2047 విజన్ డాక్యుమెంట్‌ను సమన్వయం చేసే అత్యున్నత ప్రజా విధాన థింక్ ట్యాంక్ నీతి ఆయోగ్.',
        },
        hi: {
          questionText: 'विकसित भारत 2047 रोडमैप के तहत राज्यों और केंद्रीय मंत्रालयों के बीच भारत के दीर्घकालिक दृष्टिकोण का समन्वय करने वाली प्रमुख संस्था कौन सी है?',
          options: {
            A: 'वित्त आयोग',
            B: 'नीति आयोग (NITI Aayog)',
            C: 'निर्वाचन आयोग',
            D: 'अंतर-राज्य परिषद',
          },
          explanation: 'नीति आयोग राज्य सरकारों के साथ साझेदारी में विकसित भारत @2047 विज़न दस्तावेज़ का समन्वय करने वाला शीर्ष सार्वजनिक नीति थिंक टैंक है।',
        },
      },
    },
  ],
  null,
  2
);

function parseFlexibleMcqJson(rawText: string): { questions: CurrentAffairsMcqQuestion[]; error?: string } {
  try {
    const parsed = JSON.parse(rawText);
    const list = Array.isArray(parsed)
      ? parsed
      : Array.isArray(parsed?.questions)
      ? parsed.questions
      : Array.isArray(parsed?.mcqs)
      ? parsed.mcqs
      : Array.isArray(parsed?.data)
      ? parsed.data
      : null;

    if (!list || list.length === 0) {
      return { questions: [], error: 'JSON must be a non-empty array of MCQ objects (or { "questions": [...] }).' };
    }

    const extractOptions = (source: any, suffix = ''): { A: string; B: string; C: string; D: string } => {
      const optsObj = suffix ? source?.[`options_${suffix}`] : source?.options;
      if (optsObj && typeof optsObj === 'object' && !Array.isArray(optsObj)) {
        return {
          A: String(optsObj.A ?? optsObj.a ?? '').trim(),
          B: String(optsObj.B ?? optsObj.b ?? '').trim(),
          C: String(optsObj.C ?? optsObj.c ?? '').trim(),
          D: String(optsObj.D ?? optsObj.d ?? '').trim(),
        };
      }
      if (Array.isArray(optsObj) && optsObj.length >= 4) {
        return {
          A: String(optsObj[0] ?? '').trim(),
          B: String(optsObj[1] ?? '').trim(),
          C: String(optsObj[2] ?? '').trim(),
          D: String(optsObj[3] ?? '').trim(),
        };
      }
      if (suffix) {
        return {
          A: String(source?.[`optionA_${suffix}`] ?? source?.[`option_a_${suffix}`] ?? source?.[`a_${suffix}`] ?? '').trim(),
          B: String(source?.[`optionB_${suffix}`] ?? source?.[`option_b_${suffix}`] ?? source?.[`b_${suffix}`] ?? '').trim(),
          C: String(source?.[`optionC_${suffix}`] ?? source?.[`option_c_${suffix}`] ?? source?.[`c_${suffix}`] ?? '').trim(),
          D: String(source?.[`optionD_${suffix}`] ?? source?.[`option_d_${suffix}`] ?? source?.[`d_${suffix}`] ?? '').trim(),
        };
      }
      return {
        A: String(source?.optionA ?? source?.a ?? source?.A ?? '').trim(),
        B: String(source?.optionB ?? source?.b ?? source?.B ?? '').trim(),
        C: String(source?.optionC ?? source?.c ?? source?.C ?? '').trim(),
        D: String(source?.optionD ?? source?.d ?? source?.D ?? '').trim(),
      };
    };

    const normalized: CurrentAffairsMcqQuestion[] = [];
    for (let i = 0; i < list.length; i++) {
      const item = list[i];
      if (!item || typeof item !== 'object') continue;

      const translations: Record<string, LocalizedMcqContent> = {};

      // 1) Nested translations object
      if (item.translations && typeof item.translations === 'object') {
        for (const [langCode, tVal] of Object.entries<any>(item.translations)) {
          if (!tVal || typeof tVal !== 'object') continue;
          const tText = String(tVal.questionText || tVal.question || tVal.q || tVal.text || '').trim();
          const tOpts = extractOptions(tVal);
          if (tText && tOpts.A && tOpts.B && tOpts.C && tOpts.D) {
            translations[langCode.toLowerCase()] = {
              questionText: tText,
              options: tOpts,
              explanation: String(tVal.explanation || tVal.solution || tVal.note || '').trim(),
            };
          }
        }
      }

      // 2) Suffixed bilingual keys (e.g., questionText_te, optionA_te, options_hi, explanation_te)
      for (const code of SUPPORTED_LANG_CODES) {
        const sText = String(
          item[`questionText_${code}`] ||
            item[`question_${code}`] ||
            item[`q_${code}`] ||
            ''
        ).trim();
        const sOpts = extractOptions(item, code);
        if (sText && sOpts.A && sOpts.B && sOpts.C && sOpts.D) {
          translations[code] = {
            questionText: sText,
            options: sOpts,
            explanation: String(
              item[`explanation_${code}`] || item[`solution_${code}`] || item[`note_${code}`] || ''
            ).trim(),
          };
        }
      }

      let qText = String(item.questionText || item.question || item.q || item.text || '').trim();
      let baseOpts = extractOptions(item);
      let baseExp = String(item.explanation || item.solution || item.note || '').trim();

      // Fallback to first available translation if top-level fields omitted
      if ((!qText || !baseOpts.A || !baseOpts.B || !baseOpts.C || !baseOpts.D) && Object.keys(translations).length > 0) {
        const primary = translations.en || Object.values(translations)[0];
        if (primary) {
          qText = qText || primary.questionText;
          baseOpts = baseOpts.A && baseOpts.B && baseOpts.C && baseOpts.D ? baseOpts : primary.options;
          baseExp = baseExp || primary.explanation || '';
        }
      }

      if (!qText || !baseOpts.A || !baseOpts.B || !baseOpts.C || !baseOpts.D) continue;

      const rawAns = String(item.correctOption ?? item.answer ?? item.correct ?? item.ans ?? 'A')
        .trim()
        .toUpperCase();
      let correctOption: 'A' | 'B' | 'C' | 'D' = 'A';
      if (rawAns === 'A' || rawAns === 'B' || rawAns === 'C' || rawAns === 'D') {
        correctOption = rawAns;
      } else if (rawAns === '1') {
        correctOption = 'A';
      } else if (rawAns === '2') {
        correctOption = 'B';
      } else if (rawAns === '3') {
        correctOption = 'C';
      } else if (rawAns === '4') {
        correctOption = 'D';
      } else if (rawAns.startsWith('OPTION ')) {
        const letter = rawAns.replace('OPTION ', '').trim();
        if (letter === 'A' || letter === 'B' || letter === 'C' || letter === 'D') {
          correctOption = letter;
        }
      }

      const rawQ: CurrentAffairsMcqQuestion = {
        id: item.id ? String(item.id) : `camcq_${Date.now()}_${i}`,
        questionText: qText,
        options: baseOpts,
        correctOption,
        explanation: baseExp,
        category: String(item.category || item.topic || 'Current Affairs').trim(),
        language: item.language ? String(item.language).toLowerCase() : 'en',
        translations: Object.keys(translations).length > 0 ? translations : undefined,
      };

      normalized.push(normalizeBilingualQuestion(rawQ));
    }

    if (normalized.length === 0) {
      return {
        questions: [],
        error: 'No valid MCQs found. Each item needs questionText (or question) and 4 options (A, B, C, D).',
      };
    }

    return { questions: normalized };
  } catch (err: any) {
    return { questions: [], error: `Invalid JSON syntax: ${err?.message || 'Parse failed'}` };
  }
}

export default function AdminCurrentAffairsStudio({
  state,
  onSaveState,
}: AdminCurrentAffairsStudioProps) {
  const [subTab, setSubTab] = useState<'articles' | 'facts' | 'mcqs' | 'pdfs'>('articles');
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [saving, setSaving] = useState(false);

  const showToast = (type: 'success' | 'error', text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 3500);
  };

  // Shared app targeting selector helper (defaults to ['all'])
  const [targetAppId, setTargetAppId] = useState<string>('all');

  // ==================== 1. ARTICLES STATE ====================
  const [editingArticleId, setEditingArticleId] = useState<string | null>(null);
  const [artTitle, setArtTitle] = useState('');
  const [artCategory, setArtCategory] = useState('National');
  const [artMonth, setArtMonth] = useState('November');
  const [artYear, setArtYear] = useState('2026');
  const [artDate, setArtDate] = useState(() =>
    new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
  );
  const [artSourceUrl, setArtSourceUrl] = useState('');
  const [artSourceName, setArtSourceName] = useState('');
  const [artImageUrl, setArtImageUrl] = useState('');
  const [artSummary, setArtSummary] = useState('');
  const [artContent, setArtContent] = useState('');
  const [artKeyFacts, setArtKeyFacts] = useState('');
  const [artStatus, setArtStatus] = useState<'published' | 'draft'>('published');
  const [fetchingUrl, setFetchingUrl] = useState(false);

  // ==================== 2. IMPORTANT FACTS STATE ====================
  const [editingFactId, setEditingFactId] = useState<string | null>(null);
  const [factTitle, setFactTitle] = useState('');
  const [factCategory, setFactCategory] = useState('National');
  const [factMonth, setFactMonth] = useState('November');
  const [factYear, setFactYear] = useState('2026');
  const [factPointsText, setFactPointsText] = useState('');
  const [factSourceUrl, setFactSourceUrl] = useState('');
  const [factSourceName, setFactSourceName] = useState('');
  const [factExamFocus, setFactExamFocus] = useState('High Yield • Prelims & Mains');
  const [factStatus, setFactStatus] = useState<'published' | 'draft'>('published');

  // ==================== 3. MONTHLY BILINGUAL MCQs STATE ====================
  const [mcqTitle, setMcqTitle] = useState('');
  const [mcqMonth, setMcqMonth] = useState('November');
  const [mcqYear, setMcqYear] = useState('2026');
  const [mcqCategory, setMcqCategory] = useState('All Topics');
  const [mcqDescription, setMcqDescription] = useState('');
  const [mcqEntryMode, setMcqEntryMode] = useState<'json' | 'manual'>('json');
  const [mcqJsonText, setMcqJsonText] = useState('');
  const [mcqValidation, setMcqValidation] = useState<{ count: number; bilingualCount?: number; error?: string }>({ count: 0 });
  const [stagedManualMcqs, setStagedManualMcqs] = useState<CurrentAffairsMcqQuestion[]>([]);
  const [manualRegionalLang, setManualRegionalLang] = useState<string>('te');
  const [manualQEn, setManualQEn] = useState('');
  const [manualOptsEn, setManualOptsEn] = useState<{ A: string; B: string; C: string; D: string }>({ A: '', B: '', C: '', D: '' });
  const [manualExpEn, setManualExpEn] = useState('');
  const [manualQReg, setManualQReg] = useState('');
  const [manualOptsReg, setManualOptsReg] = useState<{ A: string; B: string; C: string; D: string }>({ A: '', B: '', C: '', D: '' });
  const [manualExpReg, setManualExpReg] = useState('');
  const [manualCorrectOpt, setManualCorrectOpt] = useState<'A' | 'B' | 'C' | 'D'>('A');
  const [manualCategory, setManualCategory] = useState('National');

  const selectedTargetApp = (state.apps || []).find((a) => a.id === targetAppId) || null;
  const effectiveRegionalLangCode =
    selectedTargetApp?.regionalLanguage ||
    (selectedTargetApp
      ? getSupportedLanguagesForApp(selectedTargetApp).find((l) => l.code !== 'en')?.code
      : null) ||
    manualRegionalLang;
  const effectiveRegionalLangInfo = getExamLanguageInfo(effectiveRegionalLangCode);

  // ==================== 4. MONTHLY MAGAZINE PDFs & POSTER STATE ====================
  const [editingPdfId, setEditingPdfId] = useState<string | null>(null);
  const [pdfTitle, setPdfTitle] = useState('November 2026');
  const [pdfSubtitle, setPdfSubtitle] = useState('Complete Current Affairs for Your Exam Preparation');
  const [pdfBadge, setPdfBadge] = useState('MONTHLY EDITION');
  const [pdfMonth, setPdfMonth] = useState('November');
  const [pdfYear, setPdfYear] = useState('2026');
  const [pdfUrl, setPdfUrl] = useState('');
  const [pdfFileName, setPdfFileName] = useState('');
  const [pdfFileSize, setPdfFileSize] = useState<number>(0);
  const [pdfCoverUrl, setPdfCoverUrl] = useState('');
  const [pdfIsFeatured, setPdfIsFeatured] = useState<boolean>(true);
  const [uploadingPdf, setUploadingPdf] = useState<boolean>(false);
  const [previewPdf, setPreviewPdf] = useState<CurrentAffairsMagazinePdf | null>(null);

  const articles = state.currentAffairs || [];
  const facts = state.caFacts || [];
  const mcqPacks = state.caMcqPacks || [];
  const magazines = state.caMagazines || [];

  // Helper: fetch external link metadata for Article or Fact
  const handleFetchExternalLink = async (url: string, target: 'article' | 'fact') => {
    const trimmed = url.trim();
    if (!trimmed) {
      showToast('error', 'Please paste an external article URL first.');
      return;
    }
    setFetchingUrl(true);
    try {
      const resp = await fetch(`/api/fetch-article-preview?url=${encodeURIComponent(trimmed)}`);
      const data = await resp.json();
      if (!resp.ok || !data.success) {
        throw new Error(data.error || 'Could not fetch article details.');
      }
      if (target === 'article') {
        if (data.title && !artTitle.trim()) setArtTitle(data.title);
        if (data.summary && !artSummary.trim()) setArtSummary(data.summary);
        if (data.content && !artContent.trim()) setArtContent(data.content);
        if (data.imageUrl && !artImageUrl.trim()) setArtImageUrl(data.imageUrl);
        if (data.siteName) setArtSourceName(data.siteName);
      } else {
        if (data.title && !factTitle.trim()) setFactTitle(data.title);
        if (data.siteName) setFactSourceName(data.siteName);
        if (Array.isArray(data.paragraphs) && data.paragraphs.length > 0 && !factPointsText.trim()) {
          setFactPointsText(data.paragraphs.slice(0, 6).join('\n'));
        }
      }
      showToast('success', 'Fetched title & readable content from external link!');
    } catch (err: any) {
      showToast('error', err?.message || 'Site blocked preview fetch — you can still save the external link directly.');
    } finally {
      setFetchingUrl(false);
    }
  };

  // ==================== SAVE / DELETE ARTICLE ====================
  const resetArticleForm = () => {
    setEditingArticleId(null);
    setArtTitle('');
    setArtSourceUrl('');
    setArtSourceName('');
    setArtImageUrl('');
    setArtSummary('');
    setArtContent('');
    setArtKeyFacts('');
    setArtStatus('published');
  };

  const handleSaveArticle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!artTitle.trim()) {
      showToast('error', 'Article headline is required.');
      return;
    }
    if (!artContent.trim() && !artSourceUrl.trim()) {
      showToast('error', 'Enter article content OR paste an external article link.');
      return;
    }

    setSaving(true);
    try {
      const nowIso = new Date().toISOString();
      const monthLabel = `${artMonth} ${artYear}`;
      const keyFactsArr = artKeyFacts
        .split('\n')
        .map((l) => l.replace(/^[-•*]\s*/, '').trim())
        .filter(Boolean);

      const payload: CurrentAffairsItem = {
        id: editingArticleId || `ca_art_${Date.now()}`,
        appIds: targetAppId === 'all' ? ['all'] : [targetAppId],
        language: 'en',
        category: artCategory,
        month: monthLabel,
        title: artTitle.trim(),
        summary: artSummary.trim() || artContent.trim().slice(0, 160) || `External article from ${artSourceName || 'Official Source'}`,
        content: artContent.trim() || artSummary.trim() || 'Tap "Read External Article" below to open the full linked update directly inside the app.',
        imageUrl: artImageUrl.trim() || undefined,
        sourceUrl: artSourceUrl.trim() || undefined,
        sourceName: artSourceName.trim() || undefined,
        keyFacts: keyFactsArr.length > 0 ? keyFactsArr : undefined,
        publishedDate: artDate.trim() || new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
        startDate: nowIso,
        status: artStatus,
        createdAt: nowIso,
      };

      const nextArticles = editingArticleId
        ? articles.map((a) => (a.id === editingArticleId ? payload : a))
        : [payload, ...articles];

      await onSaveState({ ...state, currentAffairs: nextArticles });
      showToast('success', editingArticleId ? 'Article updated!' : 'Article published to Current Affairs!');
      resetArticleForm();
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteArticle = async (id: string) => {
    setSaving(true);
    try {
      await onSaveState({
        ...state,
        currentAffairs: articles.filter((a) => a.id !== id),
      });
      showToast('success', 'Article deleted.');
    } finally {
      setSaving(false);
    }
  };

  // ==================== SAVE / DELETE IMPORTANT FACT ====================
  const resetFactForm = () => {
    setEditingFactId(null);
    setFactTitle('');
    setFactPointsText('');
    setFactSourceUrl('');
    setFactSourceName('');
    setFactExamFocus('High Yield • Prelims & Mains');
    setFactStatus('published');
  };

  const handleSaveFact = async (e: React.FormEvent) => {
    e.preventDefault();
    const pts = factPointsText
      .split('\n')
      .map((l) => l.replace(/^[-•*]\s*/, '').trim())
      .filter(Boolean);

    if (!factTitle.trim()) {
      showToast('error', 'Fact headline is required.');
      return;
    }
    if (pts.length === 0 && !factSourceUrl.trim()) {
      showToast('error', 'Add at least one revision point OR paste an external reference link.');
      return;
    }

    setSaving(true);
    try {
      const nowIso = new Date().toISOString();
      const payload: CurrentAffairsFact = {
        id: editingFactId || `ca_fact_${Date.now()}`,
        appIds: targetAppId === 'all' ? ['all'] : [targetAppId],
        title: factTitle.trim(),
        points: pts.length > 0 ? pts : ['Open attached external reference inside the app to read key facts.'],
        category: factCategory,
        month: `${factMonth} ${factYear}`,
        publishedDate: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
        sourceUrl: factSourceUrl.trim() || undefined,
        sourceName: factSourceName.trim() || undefined,
        examFocus: factExamFocus.trim() || undefined,
        status: factStatus,
        createdAt: nowIso,
      };

      const nextFacts = editingFactId
        ? facts.map((f) => (f.id === editingFactId ? payload : f))
        : [payload, ...facts];

      await onSaveState({ ...state, caFacts: nextFacts });
      showToast('success', editingFactId ? 'Important Fact updated!' : 'Important Fact published!');
      resetFactForm();
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteFact = async (id: string) => {
    setSaving(true);
    try {
      await onSaveState({ ...state, caFacts: facts.filter((f) => f.id !== id) });
      showToast('success', 'Important Fact removed.');
    } finally {
      setSaving(false);
    }
  };

  // ==================== MONTHLY BILINGUAL MCQs UPLOAD & BUILDER ====================
  const handleJsonChange = (val: string) => {
    setMcqJsonText(val);
    if (!val.trim()) {
      setMcqValidation({ count: 0, bilingualCount: 0 });
      return;
    }
    const res = parseFlexibleMcqJson(val);
    const bilingualCount = res.questions.filter((q) => getAvailableMcqLanguages(q).length >= 2).length;
    setMcqValidation({ count: res.questions.length, bilingualCount, error: res.error });
  };

  const handleJsonFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!mcqTitle.trim()) {
      setMcqTitle(file.name.replace(/\.json$/i, '').replace(/[_-]+/g, ' '));
    }
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result || '');
      handleJsonChange(content);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleAddManualBilingualMcq = () => {
    const hasEn =
      manualQEn.trim() &&
      manualOptsEn.A.trim() &&
      manualOptsEn.B.trim() &&
      manualOptsEn.C.trim() &&
      manualOptsEn.D.trim();
    const hasReg =
      manualQReg.trim() &&
      manualOptsReg.A.trim() &&
      manualOptsReg.B.trim() &&
      manualOptsReg.C.trim() &&
      manualOptsReg.D.trim();

    if (!hasEn && !hasReg) {
      showToast('error', `Fill English or ${effectiveRegionalLangInfo.name} question with all 4 options (A–D).`);
      return;
    }

    const translations: Record<string, LocalizedMcqContent> = {};
    if (hasEn) {
      translations.en = {
        questionText: manualQEn.trim(),
        options: {
          A: manualOptsEn.A.trim(),
          B: manualOptsEn.B.trim(),
          C: manualOptsEn.C.trim(),
          D: manualOptsEn.D.trim(),
        },
        explanation: manualExpEn.trim(),
      };
    }
    if (hasReg) {
      translations[effectiveRegionalLangCode] = {
        questionText: manualQReg.trim(),
        options: {
          A: manualOptsReg.A.trim(),
          B: manualOptsReg.B.trim(),
          C: manualOptsReg.C.trim(),
          D: manualOptsReg.D.trim(),
        },
        explanation: manualExpReg.trim(),
      };
    }

    const primary = translations.en || translations[effectiveRegionalLangCode];
    const nextMcq = normalizeBilingualQuestion<CurrentAffairsMcqQuestion>({
      id: `camcq_manual_${Date.now()}_${stagedManualMcqs.length}`,
      questionText: primary.questionText,
      options: primary.options,
      correctOption: manualCorrectOpt,
      explanation: primary.explanation || '',
      category: manualCategory,
      language: translations.en ? 'en' : effectiveRegionalLangCode,
      translations,
    });

    setStagedManualMcqs((prev) => [...prev, nextMcq]);
    setManualQEn('');
    setManualOptsEn({ A: '', B: '', C: '', D: '' });
    setManualExpEn('');
    setManualQReg('');
    setManualOptsReg({ A: '', B: '', C: '', D: '' });
    setManualExpReg('');
    setManualCorrectOpt('A');
    showToast(
      'success',
      hasEn && hasReg
        ? `Added bilingual CA MCQ (English + ${effectiveRegionalLangInfo.name})!`
        : 'Added CA MCQ to pack queue!'
    );
  };

  const handlePublishMcqPack = async (e: React.FormEvent) => {
    e.preventDefault();
    const jsonRes = mcqJsonText.trim() ? parseFlexibleMcqJson(mcqJsonText) : { questions: [] };
    if (mcqEntryMode === 'json' && jsonRes.error) {
      showToast('error', jsonRes.error);
      return;
    }

    const combinedQuestions = [
      ...stagedManualMcqs,
      ...(jsonRes.error ? [] : jsonRes.questions),
    ];

    if (combinedQuestions.length === 0) {
      showToast('error', 'Add at least one bilingual CA MCQ (via JSON or Manual Builder) before publishing.');
      return;
    }

    const langSet = new Set<string>();
    combinedQuestions.forEach((q) => getAvailableMcqLanguages(q).forEach((l) => langSet.add(l)));
    if (langSet.size === 0) langSet.add('en');

    setSaving(true);
    try {
      const nowIso = new Date().toISOString();
      const monthLabel = `${mcqMonth} ${mcqYear}`;
      const newPack: CurrentAffairsMcqPack = {
        id: `ca_mcqpack_${Date.now()}`,
        appIds: targetAppId === 'all' ? ['all'] : [targetAppId],
        title: mcqTitle.trim() || `${monthLabel} Current Affairs MCQs`,
        month: monthLabel,
        year: mcqYear,
        category: mcqCategory,
        description:
          mcqDescription.trim() ||
          `${combinedQuestions.length} bilingual exam-oriented MCQs for ${monthLabel}.`,
        questions: combinedQuestions,
        supportedLanguages: Array.from(langSet),
        publishedDate: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
        status: 'published',
        createdAt: nowIso,
      };

      await onSaveState({ ...state, caMcqPacks: [newPack, ...mcqPacks] });
      showToast(
        'success',
        `Published "${newPack.title}" (${combinedQuestions.length} MCQs • ${Array.from(langSet)
          .map((c) => getExamLanguageInfo(c).name)
          .join(' + ')})!`
      );
      setMcqTitle('');
      setMcqDescription('');
      setMcqJsonText('');
      setStagedManualMcqs([]);
      setMcqValidation({ count: 0, bilingualCount: 0 });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteMcqPack = async (id: string) => {
    setSaving(true);
    try {
      await onSaveState({ ...state, caMcqPacks: mcqPacks.filter((p) => p.id !== id) });
      showToast('success', 'Monthly MCQ pack deleted.');
    } finally {
      setSaving(false);
    }
  };

  // ==================== MONTHLY MAGAZINE PDF UPLOAD ====================
  const handlePdfFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
      showToast('error', 'Please select a valid .pdf file.');
      return;
    }
    if (file.size > 40 * 1024 * 1024) {
      showToast('error', 'PDF must be 40 MB or smaller.');
      return;
    }

    setUploadingPdf(true);
    try {
      const base64Data = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Failed to read PDF file.'));
        reader.readAsDataURL(file);
      });

      const resp = await fetch('/api/upload-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileName: file.name, base64Data }),
      });
      const data = await resp.json();
      if (!resp.ok || !data.success) {
        throw new Error(data.error || 'PDF upload failed.');
      }

      setPdfUrl(data.pdfUrl);
      setPdfFileName(file.name);
      setPdfFileSize(data.fileSizeBytes || file.size);
      showToast('success', `PDF uploaded (${(file.size / (1024 * 1024)).toFixed(2)} MB)! Click Save to publish.`);
    } catch (err: any) {
      showToast('error', err?.message || 'PDF upload failed.');
    } finally {
      setUploadingPdf(false);
      e.target.value = '';
    }
  };

  const handleImageFileUpload = (e: React.ChangeEvent<HTMLInputElement>, setter: (url: string) => void) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) {
      showToast('error', 'Image should be under 3 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setter(String(reader.result || ''));
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const resetPdfForm = () => {
    setEditingPdfId(null);
    setPdfTitle(`${pdfMonth} ${pdfYear}`);
    setPdfSubtitle('Complete Current Affairs for Your Exam Preparation');
    setPdfBadge('MONTHLY EDITION');
    setPdfUrl('');
    setPdfFileName('');
    setPdfFileSize(0);
    setPdfCoverUrl('');
    setPdfIsFeatured(true);
  };

  const handleSaveMagazinePdf = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pdfUrl.trim()) {
      showToast('error', 'Please upload a PDF file or enter a direct PDF URL.');
      return;
    }
    setSaving(true);
    try {
      const nowIso = new Date().toISOString();
      const monthLabel = `${pdfMonth} ${pdfYear}`;
      const newPdf: CurrentAffairsMagazinePdf = {
        id: editingPdfId || `ca_pdf_${Date.now()}`,
        appIds: targetAppId === 'all' ? ['all'] : [targetAppId],
        title: pdfTitle.trim() || monthLabel,
        subtitle: pdfSubtitle.trim() || 'Complete Current Affairs for Your Exam Preparation',
        editionBadge: pdfBadge.trim() || 'MONTHLY EDITION',
        month: monthLabel,
        year: pdfYear,
        pdfUrl: pdfUrl.trim(),
        fileName: pdfFileName || `${monthLabel.replace(/\s+/g, '_')}.pdf`,
        fileSizeBytes: pdfFileSize || undefined,
        coverImageUrl: pdfCoverUrl.trim() || undefined,
        isFeaturedPoster: pdfIsFeatured,
        publishedDate: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
        status: 'published',
        createdAt: nowIso,
      };

      const baseList = pdfIsFeatured
        ? magazines.map((m) => ({ ...m, isFeaturedPoster: false }))
        : magazines;

      const nextMagazines = editingPdfId
        ? baseList.map((m) => (m.id === editingPdfId ? newPdf : m))
        : [newPdf, ...baseList];

      await onSaveState({ ...state, caMagazines: nextMagazines });
      showToast(
        'success',
        pdfIsFeatured
          ? `Published "${newPdf.title}" PDF and set as Top Hero Poster Magazine!`
          : `Published "${newPdf.title}" PDF to Monthly PDFs!`
      );
      resetPdfForm();
    } finally {
      setSaving(false);
    }
  };

  const handleSetFeaturedPdf = async (id: string) => {
    setSaving(true);
    try {
      const updated = magazines.map((m) => ({ ...m, isFeaturedPoster: m.id === id }));
      await onSaveState({ ...state, caMagazines: updated });
      showToast('success', 'Updated Top Hero Poster Magazine PDF!');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteMagazinePdf = async (id: string) => {
    setSaving(true);
    try {
      await onSaveState({ ...state, caMagazines: magazines.filter((m) => m.id !== id) });
      showToast('success', 'Monthly PDF removed.');
    } finally {
      setSaving(false);
    }
  };

  const filteredArticles = articles.filter(
    (a) =>
      !searchTerm ||
      a.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      a.category?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      a.month?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredFacts = facts.filter(
    (f) =>
      !searchTerm ||
      f.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      f.category?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-[10070] px-4 py-3 rounded-2xl shadow-xl border flex items-center gap-2 text-xs font-bold ${
            toast.type === 'success'
              ? 'bg-emerald-950 text-emerald-100 border-emerald-700'
              : 'bg-rose-950 text-rose-100 border-rose-700'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          )}
          <span>{toast.text}</span>
        </div>
      )}

      {/* Studio Header & 4-Pillar Sub-Navigation */}
      <div className="bg-gradient-to-br from-[#F4F6FF] via-[#F7F2FF] to-[#FFF6EA] text-indigo-950 p-5 sm:p-6 rounded-3xl border border-amber-200/85 shadow-sm space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-amber-200/80 pb-4">
          <div className="space-y-1">
            <h3 className="text-lg font-black text-indigo-950">
              Current Affairs Admin Studio
            </h3>
            <p className="text-xs text-indigo-900/75 font-medium">
              Publish Articles & External Links, Important Facts, Monthly JSON Practice MCQs, and Monthly Magazine PDFs (including the Top Hero Poster).
            </p>
          </div>

          {/* Target Exam Selector */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 shrink-0">
            <div className="flex items-center gap-2">
              <label className="text-[11px] font-bold text-indigo-900/80">Target:</label>
              <select
                value={targetAppId}
                onChange={(e) => {
                  const nextId = e.target.value;
                  setTargetAppId(nextId);
                  const appObj = (state.apps || []).find((a) => a.id === nextId);
                  if (appObj?.regionalLanguage) {
                    setManualRegionalLang(appObj.regionalLanguage);
                  }
                }}
                className="px-3 py-2 bg-[#F4F6FF] border border-indigo-200/90 rounded-xl text-xs font-bold text-indigo-950 outline-none focus:border-indigo-500 cursor-pointer max-w-[240px]"
              >
                <option value="all">All Consolidated Exam Apps ({(state.apps || []).length})</option>
                {(state.apps || []).map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} ({formatSupportedLanguagesLabel(a)})
                  </option>
                ))}
              </select>
            </div>
            {selectedTargetApp && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-indigo-100 text-indigo-900 border border-indigo-200 text-[10px] font-black">
                <Languages className="w-3.5 h-3.5 text-indigo-600" />
                {formatSupportedLanguagesLabel(selectedTargetApp)}
              </span>
            )}
          </div>
        </div>

        {/* 4 Admin Feature Tabs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
          <button
            type="button"
            onClick={() => setSubTab('articles')}
            className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex items-center gap-3 ${
              subTab === 'articles'
                ? 'bg-gradient-to-r from-amber-500 to-indigo-600 border-amber-500 text-white shadow-sm'
                : 'bg-[#ECEBFF] hover:bg-[#E1DFFF] border-indigo-200/80 text-indigo-950'
            }`}
          >
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${subTab === 'articles' ? 'bg-white/20 text-white' : 'bg-emerald-600 text-white'}`}>
              <Newspaper className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-black truncate">Articles & Links</div>
              <div className="text-[10px] font-bold opacity-85 tabular-nums">{articles.length} published</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('facts')}
            className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex items-center gap-3 ${
              subTab === 'facts'
                ? 'bg-gradient-to-r from-amber-500 to-indigo-600 border-amber-500 text-white shadow-sm'
                : 'bg-[#ECEBFF] hover:bg-[#E1DFFF] border-indigo-200/80 text-indigo-950'
            }`}
          >
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${subTab === 'facts' ? 'bg-white/20 text-white' : 'bg-amber-500 text-white'}`}>
              <Lightbulb className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-black truncate">Important Facts</div>
              <div className="text-[10px] font-bold opacity-85 tabular-nums">{facts.length} cards</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('mcqs')}
            className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex items-center gap-3 ${
              subTab === 'mcqs'
                ? 'bg-gradient-to-r from-amber-500 to-indigo-600 border-amber-500 text-white shadow-sm'
                : 'bg-[#ECEBFF] hover:bg-[#E1DFFF] border-indigo-200/80 text-indigo-950'
            }`}
          >
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${subTab === 'mcqs' ? 'bg-white/20 text-white' : 'bg-indigo-600 text-white'}`}>
              <Target className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-black truncate">Practice MCQs (JSON)</div>
              <div className="text-[10px] font-bold opacity-85 tabular-nums">{mcqPacks.length} monthly packs</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('pdfs')}
            className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex items-center gap-3 ${
              subTab === 'pdfs'
                ? 'bg-gradient-to-r from-amber-500 to-indigo-600 border-amber-500 text-white shadow-sm'
                : 'bg-[#ECEBFF] hover:bg-[#E1DFFF] border-indigo-200/80 text-indigo-950'
            }`}
          >
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${subTab === 'pdfs' ? 'bg-white/20 text-white' : 'bg-rose-600 text-white'}`}>
              <FileText className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-black truncate">Monthly PDF & Poster</div>
              <div className="text-[10px] font-bold opacity-85 tabular-nums">{magazines.length} magazines</div>
            </div>
          </button>
        </div>

        {/* ==================== SUB-TAB 1: ARTICLES & EXTERNAL LINKS ==================== */}
        {subTab === 'articles' && (
          <form onSubmit={handleSaveArticle} className="space-y-5 pt-2">
            <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-2.5">
              <label className="block text-xs font-black text-emerald-900">
                External Article Link (Optional — opens directly inside the user app)
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1">
                  <Link2 className="w-4 h-4 text-emerald-700 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="url"
                    value={artSourceUrl}
                    onChange={(e) => setArtSourceUrl(e.target.value)}
                    placeholder="https://pib.gov.in/... or https://www.thehindu.com/..."
                    className="w-full pl-9 pr-3 py-2.5 bg-[#F4F6FF] border border-indigo-200/90 rounded-xl text-xs font-bold text-indigo-950 outline-none focus:border-indigo-500"
                  />
                </div>
                <button
                  type="button"
                  disabled={fetchingUrl || !artSourceUrl.trim()}
                  onClick={() => handleFetchExternalLink(artSourceUrl, 'article')}
                  className="px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
                >
                  {fetchingUrl ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                  <span>Auto-Fetch from Link</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-indigo-900 mb-1">Article Headline *</label>
                <input
                  type="text"
                  value={artTitle}
                  onChange={(e) => setArtTitle(e.target.value)}
                  placeholder="e.g. India's Next-Gen Reforms for Viksit Bharat 2047"
                  className="w-full p-3 bg-[#F4F6FF] border border-indigo-200/90 rounded-xl text-xs font-bold text-indigo-950 placeholder:text-indigo-400 outline-none focus:border-indigo-500"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-indigo-900 mb-1">Category</label>
                <select
                  value={artCategory}
                  onChange={(e) => setArtCategory(e.target.value)}
                  className="w-full p-3 bg-[#F4F6FF] border border-indigo-200/90 rounded-xl text-xs font-bold text-indigo-950 outline-none cursor-pointer focus:border-indigo-500"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-xs font-bold text-indigo-900 mb-1">Month</label>
                  <select
                    value={artMonth}
                    onChange={(e) => setArtMonth(e.target.value)}
                    className="w-full p-3 bg-[#F4F6FF] border border-indigo-200/90 rounded-xl text-xs font-bold text-indigo-950 outline-none cursor-pointer focus:border-indigo-500"
                  >
                    {MONTHS.map((m) => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-indigo-900 mb-1">Year</label>
                  <select
                    value={artYear}
                    onChange={(e) => setArtYear(e.target.value)}
                    className="w-full p-3 bg-[#F4F6FF] border border-indigo-200/90 rounded-xl text-xs font-bold text-indigo-950 outline-none cursor-pointer focus:border-indigo-500"
                  >
                    {YEARS.map((y) => (
                      <option key={y} value={y}>{y}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-indigo-900 mb-1">Display Date</label>
                  <input
                    type="text"
                    value={artDate}
                    onChange={(e) => setArtDate(e.target.value)}
                    placeholder="15 Nov 2026"
                    className="w-full p-3 bg-[#F4F6FF] border border-indigo-200/90 rounded-xl text-xs font-bold text-indigo-950 placeholder:text-indigo-400 outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-indigo-900 mb-1">Cover Thumbnail URL or Upload</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={artImageUrl}
                    onChange={(e) => setArtImageUrl(e.target.value)}
                    placeholder="https://... (optional)"
                    className="flex-1 p-3 bg-[#F4F6FF] border border-indigo-200/90 rounded-xl text-xs font-bold text-indigo-950 placeholder:text-indigo-400 outline-none focus:border-indigo-500"
                  />
                  <label className="px-3 py-2.5 bg-[#ECEBFF] hover:bg-[#E1DFFF] border border-indigo-200/80 rounded-xl text-xs font-bold text-indigo-950 flex items-center gap-1 cursor-pointer shrink-0">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Image</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleImageFileUpload(e, setArtImageUrl)}
                    />
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-indigo-900 mb-1">Source Name (Optional)</label>
                <input
                  type="text"
                  value={artSourceName}
                  onChange={(e) => setArtSourceName(e.target.value)}
                  placeholder="e.g. PIB India, ISRO, The Hindu"
                  className="w-full p-3 bg-[#F4F6FF] border border-indigo-200/90 rounded-xl text-xs font-bold text-indigo-950 placeholder:text-indigo-400 outline-none focus:border-indigo-500"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-indigo-900 mb-1">Detailed Article Content (or Summary for External Link)</label>
                <textarea
                  rows={5}
                  value={artContent}
                  onChange={(e) => setArtContent(e.target.value)}
                  placeholder="Write exam-oriented article notes, or leave brief summary when attaching an external article link..."
                  className="w-full p-3 bg-[#F4F6FF] border border-indigo-200/90 rounded-xl text-xs font-semibold text-indigo-950 placeholder:text-indigo-400 outline-none leading-relaxed focus:border-indigo-500"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-indigo-900 mb-1">Quick Key Points (Optional, one per line)</label>
                <textarea
                  rows={3}
                  value={artKeyFacts}
                  onChange={(e) => setArtKeyFacts(e.target.value)}
                  placeholder="Key point 1&#10;Key point 2"
                  className="w-full p-3 bg-[#F4F6FF] border border-indigo-200/90 rounded-xl text-xs font-semibold text-indigo-950 placeholder:text-indigo-400 outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              {editingArticleId && (
                <button
                  type="button"
                  onClick={resetArticleForm}
                  className="px-4 py-2.5 rounded-xl bg-[#ECEBFF] hover:bg-[#E1DFFF] border border-indigo-200/80 text-indigo-950 text-xs font-black flex items-center gap-1 cursor-pointer"
                >
                  <X className="w-4 h-4" /> Cancel
                </button>
              )}
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-indigo-600 hover:brightness-105 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-sm"
              >
                <Save className="w-4 h-4" />
                <span>{editingArticleId ? 'Update Article' : 'Publish Article'}</span>
              </button>
            </div>
          </form>
        )}

        {/* ==================== SUB-TAB 2: IMPORTANT FACTS ==================== */}
        {subTab === 'facts' && (
          <form onSubmit={handleSaveFact} className="space-y-5 pt-2">
            <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200 space-y-2.5">
              <label className="block text-xs font-black text-amber-950">
                External Fact / Reference Link (Optional — opens inside the app)
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1">
                  <Link2 className="w-4 h-4 text-amber-700 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="url"
                    value={factSourceUrl}
                    onChange={(e) => setFactSourceUrl(e.target.value)}
                    placeholder="https://... (PIB press release, Govt scheme link, article URL)"
                    className="w-full pl-9 pr-3 py-2.5 bg-[#F4F6FF] border border-indigo-200/90 rounded-xl text-xs font-bold text-indigo-950 outline-none focus:border-indigo-500"
                  />
                </div>
                <button
                  type="button"
                  disabled={fetchingUrl || !factSourceUrl.trim()}
                  onClick={() => handleFetchExternalLink(factSourceUrl, 'fact')}
                  className="px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
                >
                  {fetchingUrl ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                  <span>Auto-Extract Facts</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-indigo-900 mb-1">Important Fact Headline *</label>
                <input
                  type="text"
                  value={factTitle}
                  onChange={(e) => setFactTitle(e.target.value)}
                  placeholder="e.g. Key Constitutional Amendments & Committee Recommendations"
                  className="w-full p-3 bg-[#F4F6FF] border border-indigo-200/90 rounded-xl text-xs font-bold text-indigo-950 placeholder:text-indigo-400 outline-none focus:border-indigo-500"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-indigo-900 mb-1">Category</label>
                <select
                  value={factCategory}
                  onChange={(e) => setFactCategory(e.target.value)}
                  className="w-full p-3 bg-[#F4F6FF] border border-indigo-200/90 rounded-xl text-xs font-bold text-indigo-950 outline-none cursor-pointer focus:border-indigo-500"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold text-indigo-900 mb-1">Month</label>
                  <select
                    value={factMonth}
                    onChange={(e) => setFactMonth(e.target.value)}
                    className="w-full p-3 bg-[#F4F6FF] border border-indigo-200/90 rounded-xl text-xs font-bold text-indigo-950 outline-none cursor-pointer focus:border-indigo-500"
                  >
                    {MONTHS.map((m) => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-indigo-900 mb-1">Year</label>
                  <select
                    value={factYear}
                    onChange={(e) => setFactYear(e.target.value)}
                    className="w-full p-3 bg-[#F4F6FF] border border-indigo-200/90 rounded-xl text-xs font-bold text-indigo-950 outline-none cursor-pointer focus:border-indigo-500"
                  >
                    {YEARS.map((y) => (
                      <option key={y} value={y}>{y}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-indigo-900 mb-1">
                  Quick Revision Points (One fact per line)
                </label>
                <textarea
                  rows={5}
                  value={factPointsText}
                  onChange={(e) => setFactPointsText(e.target.value)}
                  placeholder="India ranked ...&#10;Launched by Ministry of ...&#10;Target year: 2047 ..."
                  className="w-full p-3 bg-[#F4F6FF] border border-indigo-200/90 rounded-xl text-xs font-semibold text-indigo-950 placeholder:text-indigo-400 outline-none leading-relaxed focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-indigo-900 mb-1">Exam Focus Tag</label>
                <input
                  type="text"
                  value={factExamFocus}
                  onChange={(e) => setFactExamFocus(e.target.value)}
                  placeholder="High Yield • Prelims & Mains"
                  className="w-full p-3 bg-[#F4F6FF] border border-indigo-200/90 rounded-xl text-xs font-bold text-indigo-950 placeholder:text-indigo-400 outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-indigo-900 mb-1">Source Label (Optional)</label>
                <input
                  type="text"
                  value={factSourceName}
                  onChange={(e) => setFactSourceName(e.target.value)}
                  placeholder="e.g. Economic Survey, PIB"
                  className="w-full p-3 bg-[#F4F6FF] border border-indigo-200/90 rounded-xl text-xs font-bold text-indigo-950 placeholder:text-indigo-400 outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              {editingFactId && (
                <button
                  type="button"
                  onClick={resetFactForm}
                  className="px-4 py-2.5 rounded-xl bg-[#ECEBFF] hover:bg-[#E1DFFF] border border-indigo-200/80 text-indigo-950 text-xs font-black flex items-center gap-1 cursor-pointer"
                >
                  <X className="w-4 h-4" /> Cancel
                </button>
              )}
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-indigo-600 hover:brightness-105 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-sm"
              >
                <Save className="w-4 h-4" />
                <span>{editingFactId ? 'Update Fact' : 'Publish Important Fact'}</span>
              </button>
            </div>
          </form>
        )}

        {/* ==================== SUB-TAB 3: MONTHLY BILINGUAL PRACTICE MCQs ==================== */}
        {subTab === 'mcqs' && (
          <form onSubmit={handlePublishMcqPack} className="space-y-5 pt-2">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-indigo-900 mb-1">MCQ Pack Title *</label>
                <input
                  type="text"
                  value={mcqTitle}
                  onChange={(e) => setMcqTitle(e.target.value)}
                  placeholder={`e.g. ${mcqMonth} ${mcqYear} Bilingual Current Affairs MCQs`}
                  className="w-full p-3 bg-[#F4F6FF] border border-indigo-200/90 rounded-xl text-xs font-bold text-indigo-950 placeholder:text-indigo-400 outline-none focus:border-indigo-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold text-indigo-900 mb-1">Month</label>
                  <select
                    value={mcqMonth}
                    onChange={(e) => setMcqMonth(e.target.value)}
                    className="w-full p-3 bg-[#F4F6FF] border border-indigo-200/90 rounded-xl text-xs font-bold text-indigo-950 outline-none cursor-pointer focus:border-indigo-500"
                  >
                    {MONTHS.map((m) => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-indigo-900 mb-1">Year</label>
                  <select
                    value={mcqYear}
                    onChange={(e) => setMcqYear(e.target.value)}
                    className="w-full p-3 bg-[#F4F6FF] border border-indigo-200/90 rounded-xl text-xs font-bold text-indigo-950 outline-none cursor-pointer focus:border-indigo-500"
                  >
                    {YEARS.map((y) => (
                      <option key={y} value={y}>{y}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-indigo-900 mb-1">Category</label>
                <select
                  value={mcqCategory}
                  onChange={(e) => setMcqCategory(e.target.value)}
                  className="w-full p-3 bg-[#F4F6FF] border border-indigo-200/90 rounded-xl text-xs font-bold text-indigo-950 outline-none cursor-pointer focus:border-indigo-500"
                >
                  <option value="All Topics">All Topics</option>
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Mode Switcher: Bilingual JSON Upload vs Manual Bilingual Builder */}
            <div className="flex flex-wrap items-center justify-between gap-3 bg-[#ECEBFF]/80 border border-indigo-200/80 p-2 rounded-2xl">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setMcqEntryMode('json')}
                  className={`px-3.5 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer ${
                    mcqEntryMode === 'json'
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'text-indigo-900 hover:bg-white/70'
                  }`}
                >
                  <FileJson className="w-3.5 h-3.5" />
                  Bilingual JSON Upload ({mcqValidation.count})
                </button>
                <button
                  type="button"
                  onClick={() => setMcqEntryMode('manual')}
                  className={`px-3.5 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer ${
                    mcqEntryMode === 'manual'
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'text-indigo-900 hover:bg-white/70'
                  }`}
                >
                  <Languages className="w-3.5 h-3.5" />
                  Manual Bilingual Builder ({stagedManualMcqs.length})
                </button>
              </div>
              <div className="flex items-center gap-2 px-2">
                <span className="text-[11px] font-bold text-indigo-900/75">
                  Total Ready: <strong className="text-indigo-950">{stagedManualMcqs.length + mcqValidation.count} MCQs</strong>
                </span>
              </div>
            </div>

            {mcqEntryMode === 'json' ? (
              <div className="p-4 rounded-2xl bg-[#EEF2FF]/90 border border-indigo-200/90 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="text-xs font-black text-indigo-950">Upload Bilingual Current Affairs JSON File</h4>
                    <p className="text-[11px] text-indigo-900/75">
                      Supports nested <code className="px-1 bg-white/80 rounded">translations.en / te / hi / ...</code> OR suffixed keys (<code className="px-1 bg-white/80 rounded">questionText_te</code>, <code className="px-1 bg-white/80 rounded">optionA_te</code>, <code className="px-1 bg-white/80 rounded">explanation_te</code>).
                    </p>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={() => handleJsonChange(SAMPLE_CA_MCQS_JSON)}
                      className="px-3 py-1.5 rounded-xl bg-[#F4F6FF] hover:bg-[#E7ECFF] border border-indigo-300 text-indigo-950 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <FileJson className="w-3.5 h-3.5" /> Load Bilingual Sample
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const blob = new Blob([SAMPLE_CA_MCQS_JSON], { type: 'application/json' });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = 'sample_bilingual_current_affairs_mcqs.json';
                        a.click();
                        URL.revokeObjectURL(url);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-[#F4F6FF] hover:bg-[#E7ECFF] border border-indigo-300 text-indigo-950 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" /> Sample File
                    </button>
                    <label className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-indigo-600 hover:brightness-105 text-white text-[11px] font-black flex items-center gap-1.5 cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload .JSON</span>
                      <input
                        type="file"
                        accept=".json,application/json"
                        className="hidden"
                        onChange={handleJsonFileUpload}
                      />
                    </label>
                  </div>
                </div>

                <textarea
                  rows={7}
                  value={mcqJsonText}
                  onChange={(e) => handleJsonChange(e.target.value)}
                  placeholder='[ { "questionText": "...", "options": { "A": "...", "B": "...", "C": "...", "D": "..." }, "correctOption": "A", "explanation": "...", "translations": { "te": { "questionText": "...", "options": { "A": "...", "B": "...", "C": "...", "D": "..." }, "explanation": "..." } } } ]'
                  className="w-full p-3 bg-[#F4F6FF] border border-indigo-200/90 rounded-xl text-xs font-mono text-indigo-950 placeholder:text-indigo-400 outline-none focus:border-indigo-500"
                />

                {mcqValidation.error ? (
                  <div className="flex items-center gap-1.5 text-xs font-bold text-rose-700">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{mcqValidation.error}</span>
                  </div>
                ) : mcqValidation.count > 0 ? (
                  <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-emerald-700">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>
                      Validated {mcqValidation.count} MCQs
                      {typeof mcqValidation.bilingualCount === 'number' && mcqValidation.bilingualCount > 0
                        ? ` (${mcqValidation.bilingualCount} with multi-language translations)`
                        : ''}
                      !
                    </span>
                  </div>
                ) : null}
              </div>
            ) : (
              <div className="p-4 rounded-2xl bg-[#EEF2FF]/90 border border-indigo-200/90 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h4 className="text-xs font-black text-indigo-950">Add Bilingual Current Affairs MCQ</h4>
                    <p className="text-[11px] text-indigo-900/75">
                      Questions, options, correct key, and explanations stay 100% synchronized when students toggle language mid-practice.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="text-[11px] font-bold text-indigo-900">Regional Language:</label>
                    <select
                      value={effectiveRegionalLangCode}
                      disabled={Boolean(selectedTargetApp)}
                      onChange={(e) => setManualRegionalLang(e.target.value)}
                      className="px-2.5 py-1.5 bg-white border border-indigo-200 rounded-xl text-xs font-bold text-indigo-950 outline-none disabled:opacity-75"
                    >
                      {Object.values(EXAM_LANGUAGES_MAP)
                        .filter((l) => l.code !== 'en')
                        .map((lang) => (
                          <option key={lang.code} value={lang.code}>
                            {lang.name} ({lang.nativeName})
                          </option>
                        ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {/* English Column */}
                  <div className="p-3.5 rounded-2xl bg-white/85 border border-indigo-200/80 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-black uppercase tracking-wider text-indigo-700">
                        English (EN)
                      </span>
                      <span className="text-[10px] font-bold text-indigo-500">Primary</span>
                    </div>
                    <textarea
                      rows={2}
                      value={manualQEn}
                      onChange={(e) => setManualQEn(e.target.value)}
                      placeholder="Enter Current Affairs question in English..."
                      className="w-full p-2.5 bg-[#F4F6FF] border border-indigo-200 rounded-xl text-xs font-semibold text-indigo-950 outline-none focus:border-indigo-500"
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {(['A', 'B', 'C', 'D'] as const).map((k) => (
                        <input
                          key={k}
                          type="text"
                          value={manualOptsEn[k]}
                          onChange={(e) => setManualOptsEn((prev) => ({ ...prev, [k]: e.target.value }))}
                          placeholder={`Option ${k} (English)`}
                          className="w-full p-2 bg-[#F4F6FF] border border-indigo-200 rounded-lg text-xs font-semibold text-indigo-950 outline-none focus:border-indigo-500"
                        />
                      ))}
                    </div>
                    <textarea
                      rows={2}
                      value={manualExpEn}
                      onChange={(e) => setManualExpEn(e.target.value)}
                      placeholder="Explanation in English (optional)..."
                      className="w-full p-2 bg-[#F4F6FF] border border-indigo-200 rounded-xl text-xs text-indigo-950 outline-none focus:border-indigo-500"
                    />
                  </div>

                  {/* Regional Column */}
                  <div className="p-3.5 rounded-2xl bg-amber-50/75 border border-amber-200/90 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-black uppercase tracking-wider text-amber-800">
                        {effectiveRegionalLangInfo.name} ({effectiveRegionalLangInfo.nativeName})
                      </span>
                      <span className="text-[10px] font-bold text-amber-700">Regional Translation</span>
                    </div>
                    <textarea
                      rows={2}
                      value={manualQReg}
                      onChange={(e) => setManualQReg(e.target.value)}
                      placeholder={`Enter question in ${effectiveRegionalLangInfo.name} (${effectiveRegionalLangInfo.nativeName})...`}
                      className="w-full p-2.5 bg-white border border-amber-200 rounded-xl text-xs font-semibold text-indigo-950 outline-none focus:border-amber-500"
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {(['A', 'B', 'C', 'D'] as const).map((k) => (
                        <input
                          key={k}
                          type="text"
                          value={manualOptsReg[k]}
                          onChange={(e) => setManualOptsReg((prev) => ({ ...prev, [k]: e.target.value }))}
                          placeholder={`Option ${k} (${effectiveRegionalLangInfo.nativeName})`}
                          className="w-full p-2 bg-white border border-amber-200 rounded-lg text-xs font-semibold text-indigo-950 outline-none focus:border-amber-500"
                        />
                      ))}
                    </div>
                    <textarea
                      rows={2}
                      value={manualExpReg}
                      onChange={(e) => setManualExpReg(e.target.value)}
                      placeholder={`Explanation in ${effectiveRegionalLangInfo.name} (optional)...`}
                      className="w-full p-2 bg-white border border-amber-200 rounded-xl text-xs text-indigo-950 outline-none focus:border-amber-500"
                    />
                  </div>
                </div>

                {/* Synchronized Correct Key & Category + Add Button */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] font-black text-indigo-900">Correct Key:</span>
                      {(['A', 'B', 'C', 'D'] as const).map((k) => (
                        <button
                          key={k}
                          type="button"
                          onClick={() => setManualCorrectOpt(k)}
                          className={`w-8 h-8 rounded-lg text-xs font-black transition-all cursor-pointer ${
                            manualCorrectOpt === k
                              ? 'bg-emerald-600 text-white shadow-xs'
                              : 'bg-white border border-indigo-200 text-indigo-900 hover:bg-indigo-50'
                          }`}
                        >
                          {k}
                        </button>
                      ))}
                    </div>
                    <select
                      value={manualCategory}
                      onChange={(e) => setManualCategory(e.target.value)}
                      className="px-2.5 py-1.5 bg-white border border-indigo-200 rounded-xl text-xs font-bold text-indigo-950 outline-none"
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>

                  <button
                    type="button"
                    onClick={handleAddManualBilingualMcq}
                    className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-xs"
                  >
                    <Plus className="w-4 h-4" /> Add Bilingual Question to Pack
                  </button>
                </div>

                {/* Staged Questions Queue */}
                {stagedManualMcqs.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-indigo-200/80">
                    <div className="text-[11px] font-black text-indigo-900 uppercase tracking-wider">
                      Staged Questions ({stagedManualMcqs.length})
                    </div>
                    <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                      {stagedManualMcqs.map((q, idx) => {
                        const langs = getAvailableMcqLanguages(q);
                        return (
                          <div
                            key={q.id}
                            className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-white border border-indigo-200/80"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5 flex-wrap mb-0.5">
                                <span className="text-[10px] font-black text-indigo-600">Q{idx + 1}</span>
                                <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-black">
                                  Ans: {q.correctOption}
                                </span>
                                {langs.map((lc) => (
                                  <span
                                    key={lc}
                                    className="px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-800 text-[10px] font-black"
                                  >
                                    {getExamLanguageInfo(lc).shortLabel}
                                  </span>
                                ))}
                              </div>
                              <p className="text-xs font-semibold text-indigo-950 truncate">{q.questionText}</p>
                            </div>
                            <button
                              type="button"
                              onClick={() => setStagedManualMcqs((prev) => prev.filter((item) => item.id !== q.id))}
                              className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 cursor-pointer shrink-0"
                              title="Remove Question"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={saving || stagedManualMcqs.length + mcqValidation.count === 0}
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-indigo-600 hover:brightness-105 disabled:opacity-50 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-sm"
              >
                <Plus className="w-4 h-4" />
                <span>
                  Publish Monthly Bilingual MCQ Pack ({stagedManualMcqs.length + mcqValidation.count})
                </span>
              </button>
            </div>
          </form>
        )}

        {/* ==================== SUB-TAB 4: MONTHLY MAGAZINE PDF & HERO POSTER ==================== */}
        {subTab === 'pdfs' && (
          <form onSubmit={handleSaveMagazinePdf} className="space-y-5 pt-2">
            <div className="p-4 rounded-2xl bg-rose-50/70 border border-rose-200 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h4 className="text-xs font-black text-rose-950">Upload Monthly Current Affairs Magazine PDF</h4>
                  <p className="text-[11px] text-rose-800/80">
                    Uploaded PDFs open directly inside the app with Zoom, Page Jump, Thumbnails, Rotate, Light/Sepia/Night themes, and Download.
                  </p>
                </div>
                <label className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap shadow-xs">
                  {uploadingPdf ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                  <span>{uploadingPdf ? 'Uploading PDF...' : 'Upload PDF File'}</span>
                  <input
                    type="file"
                    accept=".pdf,application/pdf"
                    className="hidden"
                    disabled={uploadingPdf}
                    onChange={handlePdfFileSelect}
                  />
                </label>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-rose-900 mb-1">
                  Uploaded PDF Path or External PDF URL *
                </label>
                <input
                  type="text"
                  value={pdfUrl}
                  onChange={(e) => setPdfUrl(e.target.value)}
                  placeholder="/uploads/pdfs/... or https://example.com/november-2026-magazine.pdf"
                  className="w-full p-2.5 bg-[#F4F6FF] border border-indigo-200/90 rounded-xl text-xs font-bold text-indigo-950 outline-none focus:border-indigo-500"
                  required
                />
                {pdfFileName && (
                  <p className="mt-1 text-[11px] font-bold text-emerald-700 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Attached: {pdfFileName} {pdfFileSize > 0 ? `(${(pdfFileSize / (1024 * 1024)).toFixed(2)} MB)` : ''}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-indigo-900 mb-1">Edition Display Title *</label>
                <input
                  type="text"
                  value={pdfTitle}
                  onChange={(e) => setPdfTitle(e.target.value)}
                  placeholder="e.g. November 2026"
                  className="w-full p-3 bg-[#F4F6FF] border border-indigo-200/90 rounded-xl text-xs font-bold text-indigo-950 placeholder:text-indigo-400 outline-none focus:border-indigo-500"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold text-indigo-900 mb-1">Month</label>
                  <select
                    value={pdfMonth}
                    onChange={(e) => {
                      setPdfMonth(e.target.value);
                      if (!editingPdfId) setPdfTitle(`${e.target.value} ${pdfYear}`);
                    }}
                    className="w-full p-3 bg-[#F4F6FF] border border-indigo-200/90 rounded-xl text-xs font-bold text-indigo-950 outline-none cursor-pointer focus:border-indigo-500"
                  >
                    {MONTHS.map((m) => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-indigo-900 mb-1">Year</label>
                  <select
                    value={pdfYear}
                    onChange={(e) => {
                      setPdfYear(e.target.value);
                      if (!editingPdfId) setPdfTitle(`${pdfMonth} ${e.target.value}`);
                    }}
                    className="w-full p-3 bg-[#F4F6FF] border border-indigo-200/90 rounded-xl text-xs font-bold text-indigo-950 outline-none cursor-pointer focus:border-indigo-500"
                  >
                    {YEARS.map((y) => (
                      <option key={y} value={y}>{y}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-indigo-900 mb-1">Poster Subtitle</label>
                <input
                  type="text"
                  value={pdfSubtitle}
                  onChange={(e) => setPdfSubtitle(e.target.value)}
                  placeholder="Complete Current Affairs for Your Exam Preparation"
                  className="w-full p-3 bg-[#F4F6FF] border border-indigo-200/90 rounded-xl text-xs font-bold text-indigo-950 placeholder:text-indigo-400 outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-indigo-900 mb-1">Custom Poster Background Image (Optional)</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={pdfCoverUrl}
                    onChange={(e) => setPdfCoverUrl(e.target.value)}
                    placeholder="Leave blank for default Parliament Magazine poster"
                    className="flex-1 p-3 bg-[#F4F6FF] border border-indigo-200/90 rounded-xl text-xs font-bold text-indigo-950 placeholder:text-indigo-400 outline-none focus:border-indigo-500"
                  />
                  <label className="px-3 py-2.5 bg-[#ECEBFF] hover:bg-[#E1DFFF] border border-indigo-200/80 rounded-xl text-xs font-bold text-indigo-950 flex items-center gap-1 cursor-pointer shrink-0">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Cover</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleImageFileUpload(e, setPdfCoverUrl)}
                    />
                  </label>
                </div>
              </div>
            </div>

            <label className="flex items-center gap-2.5 p-3.5 rounded-xl bg-[#FFF3D8]/90 border border-amber-300/80 cursor-pointer">
              <input
                type="checkbox"
                checked={pdfIsFeatured}
                onChange={(e) => setPdfIsFeatured(e.target.checked)}
                className="w-4 h-4 accent-amber-600 rounded"
              />
              <div>
                <span className="text-xs font-black text-indigo-950 block">
                  Feature this Magazine PDF on the Top Hero Poster ("Read This Edition →")
                </span>
                <span className="text-[11px] text-amber-900/85">
                  When checked, users clicking the top poster on the Current Affairs screen will immediately open this PDF in-app.
                </span>
              </div>
            </label>

            <div className="flex items-center justify-end gap-2">
              {editingPdfId && (
                <button
                  type="button"
                  onClick={resetPdfForm}
                  className="px-4 py-2.5 rounded-xl bg-[#ECEBFF] hover:bg-[#E1DFFF] border border-indigo-200/80 text-indigo-950 text-xs font-black cursor-pointer"
                >
                  Cancel
                </button>
              )}
              <button
                type="submit"
                disabled={saving || uploadingPdf}
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-indigo-600 hover:brightness-105 disabled:opacity-50 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-sm"
              >
                <Save className="w-4 h-4" />
                <span>{editingPdfId ? 'Update Magazine PDF' : 'Publish Magazine PDF'}</span>
              </button>
            </div>
          </form>
        )}
      </div>

      {/* ==================== PUBLISHED ITEMS MANAGEMENT LIST ==================== */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h4 className="text-xs font-black text-indigo-950 uppercase tracking-widest">
            {subTab === 'articles'
              ? `Published Articles (${filteredArticles.length})`
              : subTab === 'facts'
              ? `Published Important Facts (${filteredFacts.length})`
              : subTab === 'mcqs'
              ? `Uploaded Monthly MCQ Packs (${mcqPacks.length})`
              : `Uploaded Monthly Magazine PDFs (${magazines.length})`}
          </h4>

          {(subTab === 'articles' || subTab === 'facts') && (
            <div className="relative max-w-xs w-full">
              <Search className="w-3.5 h-3.5 text-indigo-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search..."
                className="w-full pl-9 pr-3 py-2 bg-[#F4F6FF] border border-indigo-200/90 rounded-xl text-xs font-bold text-indigo-950 placeholder:text-indigo-400 outline-none focus:border-indigo-500"
              />
            </div>
          )}
        </div>

        {/* Articles List */}
        {subTab === 'articles' && (
          <div className="grid grid-cols-1 gap-3">
            {filteredArticles.map((item) => (
              <div
                key={item.id}
                className="bg-[#F5F4FF]/95 border border-amber-200/85 p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-200 text-[10px] font-black uppercase">
                      {item.category}
                    </span>
                    <span className="text-[11px] font-bold text-indigo-900/70">{item.publishedDate || item.month}</span>
                    {item.sourceUrl && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-sky-100 text-sky-800 border border-sky-200 text-[10px] font-bold">
                        <ExternalLink className="w-3 h-3" /> External Link Attached
                      </span>
                    )}
                  </div>
                  <h5 className="text-sm font-bold text-indigo-950 truncate">{item.title}</h5>
                  <p className="text-xs text-indigo-900/75 line-clamp-1">{item.summary || item.content}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingArticleId(item.id);
                      setArtTitle(item.title);
                      setArtCategory(item.category || 'National');
                      const parts = (item.month || 'November 2026').split(' ');
                      if (MONTHS.includes(parts[0])) setArtMonth(parts[0]);
                      if (parts[1]) setArtYear(parts[1]);
                      setArtDate(item.publishedDate || '');
                      setArtSourceUrl(item.sourceUrl || '');
                      setArtSourceName(item.sourceName || '');
                      setArtImageUrl(item.imageUrl || '');
                      setArtSummary(item.summary || '');
                      setArtContent(item.content || '');
                      setArtKeyFacts((item.keyFacts || []).join('\n'));
                      setArtStatus(item.status === 'draft' ? 'draft' : 'published');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="p-2 bg-[#ECEBFF] hover:bg-[#E1DFFF] border border-indigo-200/80 text-indigo-950 rounded-xl cursor-pointer"
                    title="Edit Article"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteArticle(item.id)}
                    className="p-2 bg-rose-100 hover:bg-rose-200 text-rose-700 rounded-xl cursor-pointer"
                    title="Delete Article"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
            {filteredArticles.length === 0 && (
              <div className="p-8 text-center text-xs text-indigo-900/70 bg-[#EEF2FF]/75 rounded-2xl border border-dashed border-indigo-300/80">
                No articles added yet. Publish an article or paste an external article link above.
              </div>
            )}
          </div>
        )}

        {/* Important Facts List */}
        {subTab === 'facts' && (
          <div className="grid grid-cols-1 gap-3">
            {filteredFacts.map((fact) => (
              <div
                key={fact.id}
                className="bg-[#F5F4FF]/95 border border-amber-200/85 p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2 py-0.5 rounded bg-[#FFF3D8] text-amber-800 border border-amber-300/80 text-[10px] font-black uppercase">
                      {fact.category}
                    </span>
                    <span className="text-[11px] font-bold text-indigo-900/70">
                      {fact.month} · {fact.points.length} points
                    </span>
                    {fact.sourceUrl && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-sky-100 text-sky-800 border border-sky-200 text-[10px] font-bold">
                        <ExternalLink className="w-3 h-3" /> Link Attached
                      </span>
                    )}
                  </div>
                  <h5 className="text-sm font-bold text-indigo-950 truncate">{fact.title}</h5>
                  <p className="text-xs text-indigo-900/75 line-clamp-1">{fact.points[0]}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingFactId(fact.id);
                      setFactTitle(fact.title);
                      setFactCategory(fact.category || 'National');
                      const parts = (fact.month || 'November 2026').split(' ');
                      if (MONTHS.includes(parts[0])) setFactMonth(parts[0]);
                      if (parts[1]) setFactYear(parts[1]);
                      setFactPointsText((fact.points || []).join('\n'));
                      setFactSourceUrl(fact.sourceUrl || '');
                      setFactSourceName(fact.sourceName || '');
                      setFactExamFocus(fact.examFocus || '');
                      setFactStatus(fact.status);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="p-2 bg-[#ECEBFF] hover:bg-[#E1DFFF] border border-indigo-200/80 text-indigo-950 rounded-xl cursor-pointer"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteFact(fact.id)}
                    className="p-2 bg-rose-100 hover:bg-rose-200 text-rose-700 rounded-xl cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
            {filteredFacts.length === 0 && (
              <div className="p-8 text-center text-xs text-indigo-900/70 bg-[#EEF2FF]/75 rounded-2xl border border-dashed border-indigo-300/80">
                No Important Facts added yet. Add key revision facts or external links above.
              </div>
            )}
          </div>
        )}

        {/* Monthly MCQ Packs List */}
        {subTab === 'mcqs' && (
          <div className="grid grid-cols-1 gap-3">
            {mcqPacks.map((pack) => {
              const packLangSet = new Set<string>(pack.supportedLanguages || []);
              (pack.questions || []).forEach((q) =>
                getAvailableMcqLanguages(q).forEach((lc) => packLangSet.add(lc))
              );
              const packLangs = Array.from(packLangSet);
              return (
                <div
                  key={pack.id}
                  className="bg-[#F5F4FF]/95 border border-amber-200/85 p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="px-2 py-0.5 rounded bg-[#ECEBFF] text-indigo-800 border border-indigo-200 text-[10px] font-black uppercase">
                        {pack.month}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-200 text-[10px] font-black tabular-nums">
                        {pack.questions.length} MCQs
                      </span>
                      {packLangs.map((lc) => (
                        <span
                          key={lc}
                          className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300/80 text-[10px] font-black"
                        >
                          {getExamLanguageInfo(lc).name}
                        </span>
                      ))}
                      {pack.category && (
                        <span className="text-[11px] font-bold text-indigo-900/70">{pack.category}</span>
                      )}
                    </div>
                    <h5 className="text-sm font-bold text-indigo-950 truncate">{pack.title}</h5>
                    <p className="text-xs text-indigo-900/75 line-clamp-1">{pack.description}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteMcqPack(pack.id)}
                    className="p-2 bg-rose-100 hover:bg-rose-200 text-rose-700 rounded-xl cursor-pointer shrink-0 self-end sm:self-center"
                    title="Delete Pack"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
            {mcqPacks.length === 0 && (
              <div className="p-8 text-center text-xs text-indigo-900/70 bg-[#EEF2FF]/75 rounded-2xl border border-dashed border-indigo-300/80">
                No Monthly Bilingual MCQ packs uploaded yet. Upload a bilingual .json file or add questions using the Manual Bilingual Builder above.
              </div>
            )}
          </div>
        )}

        {/* Monthly Magazine PDFs List */}
        {subTab === 'pdfs' && (
          <div className="grid grid-cols-1 gap-3">
            {magazines.map((mag) => (
              <div
                key={mag.id}
                className={`bg-[#F5F4FF]/95 border p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs ${
                  mag.isFeaturedPoster ? 'border-amber-400 ring-1 ring-amber-400/40' : 'border-amber-200/85'
                }`}
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    {mag.isFeaturedPoster && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#FFF3D8] text-amber-800 border border-amber-300 text-[10px] font-black uppercase">
                        <Star className="w-3 h-3 fill-amber-500 text-amber-500" /> Top Hero Poster
                      </span>
                    )}
                    <span className="px-2 py-0.5 rounded bg-rose-100 text-rose-800 border border-rose-200 text-[10px] font-black uppercase">
                      {mag.month}
                    </span>
                    {mag.fileSizeBytes && (
                      <span className="text-[11px] font-bold text-indigo-900/70 tabular-nums">
                        {(mag.fileSizeBytes / (1024 * 1024)).toFixed(2)} MB
                      </span>
                    )}
                  </div>
                  <h5 className="text-sm font-bold text-indigo-950 truncate">{mag.title}</h5>
                  <p className="text-xs text-indigo-900/75 truncate">{mag.subtitle || mag.pdfUrl}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0 flex-wrap">
                  {!mag.isFeaturedPoster && (
                    <button
                      type="button"
                      onClick={() => handleSetFeaturedPdf(mag.id)}
                      className="px-3 py-2 bg-[#FFF3D8] hover:bg-amber-200/80 border border-amber-300 text-amber-900 rounded-xl text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Star className="w-3.5 h-3.5" /> Set Poster
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setPreviewPdf(mag)}
                    className="px-3 py-2 bg-[#ECEBFF] hover:bg-[#E1DFFF] border border-indigo-200/80 text-indigo-950 rounded-xl text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" /> Preview
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteMagazinePdf(mag.id)}
                    className="p-2 bg-rose-100 hover:bg-rose-200 text-rose-700 rounded-xl cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
            {magazines.length === 0 && (
              <div className="p-8 text-center text-xs text-indigo-900/70 bg-[#EEF2FF]/75 rounded-2xl border border-dashed border-indigo-300/80">
                No Monthly Magazine PDFs uploaded yet. Upload a PDF above to feature it on the Top Hero Poster & Monthly PDF section.
              </div>
            )}
          </div>
        )}
      </div>

      {/* Admin Live Preview in InAppPdfViewer */}
      {previewPdf && (
        <InAppPdfViewer
          isOpen={!!previewPdf}
          onClose={() => setPreviewPdf(null)}
          title={previewPdf.title}
          subtitle={previewPdf.subtitle}
          pdfUrl={previewPdf.pdfUrl}
          fileName={previewPdf.fileName}
        />
      )}
    </div>
  );
}
