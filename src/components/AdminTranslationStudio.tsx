import React, { useState, useEffect } from 'react';
import { TranslationRecord, TranslationGlossaryItem, Question, Subject } from '../types';
import {
  fetchAdminTranslations,
  saveAdminTranslation,
  bulkGenerateTranslations,
  generateTranslationForQuestion,
  saveTranslationGlossaryItem,
  fetchTranslationMetrics,
  SUPPORTED_LANGUAGES
} from '../services/translationService';
import { Languages, CheckCircle2, AlertCircle, RefreshCw, Layers, Edit3, Globe, Sparkles, BookOpen, ShieldCheck, FileText, Check, X, AlertTriangle, ShieldAlert } from 'lucide-react';

interface AdminTranslationStudioProps {
  questions: Question[];
  subjects: Subject[];
}

export function AdminTranslationStudio({ questions, subjects }: AdminTranslationStudioProps) {
  const [translations, setTranslations] = useState<TranslationRecord[]>([]);
  const [glossary, setGlossary] = useState<TranslationGlossaryItem[]>([]);
  const [metrics, setMetrics] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'manage' | 'bulk' | 'glossary' | 'quality'>('overview');
  const [selectedTargetLang, setSelectedTargetLang] = useState<string>('te');
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('');
  const [selectedUnitId, setSelectedUnitId] = useState<string>('');
  const [selectedTopicId, setSelectedTopicId] = useState<string>('');
  const [bulkLoading, setBulkLoading] = useState<boolean>(false);
  const [bulkResult, setBulkResult] = useState<string | null>(null);

  // Dynamic Language Registry state
  const [customLanguages, setCustomLanguages] = useState<Array<{ code: string; name: string; nativeName: string; dir: string }>>(() => {
    try {
      const saved = localStorage.getItem('aspirant_custom_languages');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [newLangCode, setNewLangCode] = useState('');
  const [newLangName, setNewLangName] = useState('');
  const [newLangNative, setNewLangNative] = useState('');
  const [newLangDir, setNewLangDir] = useState<'ltr' | 'rtl'>('ltr');

  // Edit modal state
  const [editingRecord, setEditingRecord] = useState<TranslationRecord | null>(null);
  const [editQuestionText, setEditQuestionText] = useState<string>('');
  const [editOptionA, setEditOptionA] = useState<string>('');
  const [editOptionB, setEditOptionB] = useState<string>('');
  const [editOptionC, setEditOptionC] = useState<string>('');
  const [editOptionD, setEditOptionD] = useState<string>('');
  const [editExplanation, setEditExplanation] = useState<string>('');
  const [editStatus, setEditStatus] = useState<any>('Verified');
  const [editPublication, setEditPublication] = useState<any>('published');

  // Glossary form state
  const [newTermEn, setNewTermEn] = useState<string>('');
  const [newTermTranslations, setNewTermTranslations] = useState<Record<string, string>>({});

  const allAvailableLanguages = [...SUPPORTED_LANGUAGES, ...customLanguages];

  const loadData = async () => {
    setLoading(true);
    const data = await fetchAdminTranslations();
    setTranslations(data.translations);
    setGlossary(data.glossary);
    const m = await fetchTranslationMetrics();
    setMetrics(m);
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAddCustomLanguage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLangCode || !newLangName) return;
    const cleanCode = newLangCode.trim().toLowerCase();
    if (allAvailableLanguages.some(l => l.code === cleanCode)) return;

    const updated = [...customLanguages, { code: cleanCode, name: newLangName.trim(), nativeName: newLangNative.trim() || newLangName.trim(), dir: newLangDir }];
    setCustomLanguages(updated);
    try {
      localStorage.setItem('aspirant_custom_languages', JSON.stringify(updated));
    } catch {}
    setNewLangCode('');
    setNewLangName('');
    setNewLangNative('');
  };

  const handleBulkGenerate = async () => {
    setBulkLoading(true);
    setBulkResult(null);
    const res = await bulkGenerateTranslations({
      subjectId: selectedSubjectId || undefined,
      unitId: selectedUnitId || undefined,
      topicId: selectedTopicId || undefined,
      targetLanguage: selectedTargetLang
    });
    setBulkLoading(false);
    if (res.success) {
      setBulkResult(`Successfully generated / verified ${res.generatedCount} of ${res.totalTargeted} questions for ${selectedTargetLang.toUpperCase()}.`);
      loadData();
    } else {
      setBulkResult('Bulk translation failed. Please check server logs and API key.');
    }
  };

  const openEditModal = (rec: TranslationRecord) => {
    setEditingRecord(rec);
    setEditQuestionText(rec.translationContent.questionText || '');
    setEditOptionA(rec.translationContent.options.A || '');
    setEditOptionB(rec.translationContent.options.B || '');
    setEditOptionC(rec.translationContent.options.C || '');
    setEditOptionD(rec.translationContent.options.D || '');
    setEditExplanation(rec.translationContent.explanation || '');
    setEditStatus(rec.status || 'Verified');
    setEditPublication(rec.publicationStatus || 'published');
  };

  const handleSaveTranslationEdit = async () => {
    if (!editingRecord) return;
    const updated = await saveAdminTranslation({
      ...editingRecord,
      translationContent: {
        questionText: editQuestionText,
        options: {
          A: editOptionA,
          B: editOptionB,
          C: editOptionC,
          D: editOptionD
        },
        explanation: editExplanation
      },
      status: editStatus,
      publicationStatus: editPublication
    });

    if (updated) {
      setEditingRecord(null);
      loadData();
    }
  };

  const handleSaveGlossary = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTermEn) return;
    const updated = await saveTranslationGlossaryItem({
      termEn: newTermEn,
      translations: newTermTranslations,
      subjectId: selectedSubjectId || 'general'
    });
    setGlossary(updated);
    setNewTermEn('');
    setNewTermTranslations({});
  };

  // Translation Quality Checker computations
  const qualityIssues = React.useMemo(() => {
    const issues: Array<{ questionId: string; lang: string; issue: string; severity: 'error' | 'warning' }> = [];
    const translationMap = new Map(translations.map(t => [`${t.contentId}_${t.targetLanguage}`, t]));

    for (const q of questions) {
      for (const langObj of allAvailableLanguages.filter(l => l.code !== 'en')) {
        const key = `${q.id}_${langObj.code}`;
        const rec = translationMap.get(key);
        if (!rec) {
          issues.push({ questionId: q.id, lang: langObj.code, issue: 'Missing translation record', severity: 'warning' });
        } else {
          if (!rec.translationContent?.questionText) {
            issues.push({ questionId: q.id, lang: langObj.code, issue: 'Empty translated question text', severity: 'error' });
          }
          if (!rec.translationContent?.options?.A || !rec.translationContent?.options?.B) {
            issues.push({ questionId: q.id, lang: langObj.code, issue: 'Missing options A or B', severity: 'error' });
          }
          if (rec.publicationStatus !== 'published') {
            issues.push({ questionId: q.id, lang: langObj.code, issue: 'Translation not yet published', severity: 'warning' });
          }
        }
      }
    }
    return issues;
  }, [questions, translations, allAvailableLanguages]);

  const activeSubject = subjects.find(s => s.id === selectedSubjectId);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-indigo-900 via-slate-900 to-indigo-950 text-white p-6 rounded-2xl shadow-xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2 text-indigo-400 text-xs font-bold uppercase tracking-wider mb-1">
            <Languages className="w-4 h-4" />
            Advanced Multilingual Architecture
          </div>
          <h2 className="text-2xl font-black">Translation Management Studio</h2>
          <p className="text-slate-300 text-sm mt-1">
            Quality auditor, dynamic language registry, glossary, AI bulk translation, and verification workflows.
          </p>
        </div>
        <button
          onClick={loadData}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 rounded-xl font-medium text-sm transition shadow-lg"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh Data
        </button>
      </div>

      {/* Navigation Tabs */}
      <div className="flex border-b border-slate-200 dark:border-slate-800 gap-2 overflow-x-auto no-scrollbar">
        <button
          onClick={() => setActiveTab('overview')}
          className={`pb-3 px-4 font-semibold text-sm border-b-2 transition flex items-center gap-2 whitespace-nowrap ${
            activeTab === 'overview'
              ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400'
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          Metrics & Overview
        </button>
        <button
          onClick={() => setActiveTab('manage')}
          className={`pb-3 px-4 font-semibold text-sm border-b-2 transition flex items-center gap-2 whitespace-nowrap ${
            activeTab === 'manage'
              ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400'
          }`}
        >
          <FileText className="w-4 h-4" />
          Translation Records ({translations.length})
        </button>
        <button
          onClick={() => setActiveTab('bulk')}
          className={`pb-3 px-4 font-semibold text-sm border-b-2 transition flex items-center gap-2 whitespace-nowrap ${
            activeTab === 'bulk'
              ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          Bulk Generation & Registry
        </button>
        <button
          onClick={() => setActiveTab('glossary')}
          className={`pb-3 px-4 font-semibold text-sm border-b-2 transition flex items-center gap-2 whitespace-nowrap ${
            activeTab === 'glossary'
              ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          Subject Glossary ({glossary.length})
        </button>
        <button
          onClick={() => setActiveTab('quality')}
          className={`pb-3 px-4 font-semibold text-sm border-b-2 transition flex items-center gap-2 whitespace-nowrap ${
            activeTab === 'quality'
              ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400'
          }`}
        >
          <ShieldAlert className="w-4 h-4" />
          Quality Checker ({qualityIssues.length})
        </button>
      </div>

      {/* Tab 1: Overview */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
              <div className="text-slate-500 text-xs font-semibold uppercase">Total Original Questions</div>
              <div className="text-3xl font-black mt-2 text-slate-900 dark:text-white">{metrics?.totalQuestions || questions.length}</div>
              <div className="text-xs text-emerald-600 mt-1 font-medium">Single Source of Truth</div>
            </div>
            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
              <div className="text-slate-500 text-xs font-semibold uppercase">Total Translations</div>
              <div className="text-3xl font-black mt-2 text-indigo-600 dark:text-indigo-400">{metrics?.totalTranslations || translations.length}</div>
              <div className="text-xs text-slate-500 mt-1">Across all registered languages</div>
            </div>
            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
              <div className="text-slate-500 text-xs font-semibold uppercase">Verified & Published</div>
              <div className="text-3xl font-black mt-2 text-emerald-600">{metrics?.published || 0}</div>
              <div className="text-xs text-slate-500 mt-1">Ready for examination</div>
            </div>
            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
              <div className="text-slate-500 text-xs font-semibold uppercase">Active Languages</div>
              <div className="text-3xl font-black mt-2 text-purple-600">{allAvailableLanguages.length}</div>
              <div className="text-xs text-slate-500 mt-1">Dynamic Registry</div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Manage Translation Records */}
      {activeTab === 'manage' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap gap-4 items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">Filter Language:</span>
              <select
                value={selectedTargetLang}
                onChange={(e) => setSelectedTargetLang(e.target.value)}
                className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-sm font-medium"
              >
                {allAvailableLanguages.filter(l => l.code !== 'en').map(l => (
                  <option key={l.code} value={l.code}>{l.name} ({l.nativeName})</option>
                ))}
              </select>
            </div>
            <div className="text-xs text-slate-500">
              Showing translations for <span className="font-bold uppercase">{selectedTargetLang}</span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/80 text-slate-500 text-xs uppercase tracking-wider border-b border-slate-200 dark:border-slate-800">
                  <th className="p-4">MCQ ID & Preview</th>
                  <th className="p-4">Target Lang</th>
                  <th className="p-4">Workflow Status</th>
                  <th className="p-4">Publication</th>
                  <th className="p-4">Version</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {translations.filter(t => t.targetLanguage === selectedTargetLang).length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-slate-500">
                      No translation records found for {selectedTargetLang.toUpperCase()}. Go to Bulk Generation to create translations.
                    </td>
                  </tr>
                ) : (
                  translations
                    .filter(t => t.targetLanguage === selectedTargetLang)
                    .map(t => {
                      const orig = questions.find(q => q.id === t.contentId);
                      return (
                        <tr key={t.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition">
                          <td className="p-4 max-w-md">
                            <div className="font-mono text-xs text-indigo-600 dark:text-indigo-400 font-bold">{t.contentId}</div>
                            <div className="text-xs text-slate-700 dark:text-slate-300 truncate mt-1">
                              {t.translationContent?.questionText || orig?.questionText}
                            </div>
                          </td>
                          <td className="p-4 font-bold uppercase">{t.targetLanguage}</td>
                          <td className="p-4">
                            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300">
                              {t.status || 'Verified'}
                            </span>
                          </td>
                          <td className="p-4">
                            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-600">
                              {t.publicationStatus || 'published'}
                            </span>
                          </td>
                          <td className="p-4 font-mono text-xs">v{t.translationVersion || 1}</td>
                          <td className="p-4 text-right">
                            <button
                              onClick={() => openEditModal(t)}
                              className="px-3 py-1.5 bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 rounded-xl font-medium text-xs transition"
                            >
                              Edit & Verify
                            </button>
                          </td>
                        </tr>
                      );
                    })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 3: Bulk Generation & Dynamic Language Registry */}
      {activeTab === 'bulk' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">Bulk Translation Engine</h3>
              <p className="text-sm text-slate-500 mt-1">
                Select target language and optional hierarchy filters to generate high-quality AI translations.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Target Language</label>
                <select
                  value={selectedTargetLang}
                  onChange={(e) => setSelectedTargetLang(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-sm font-medium"
                >
                  {allAvailableLanguages.filter(l => l.code !== 'en').map(l => (
                    <option key={l.code} value={l.code}>{l.name} ({l.nativeName})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Subject Scope</label>
                <select
                  value={selectedSubjectId}
                  onChange={(e) => {
                    setSelectedSubjectId(e.target.value);
                    setSelectedUnitId('');
                    setSelectedTopicId('');
                  }}
                  className="w-full px-3 py-2 bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-sm font-medium"
                >
                  <option value="">All Subjects</option>
                  {subjects.map(s => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Unit Scope</label>
                <select
                  value={selectedUnitId}
                  onChange={(e) => {
                    setSelectedUnitId(e.target.value);
                    setSelectedTopicId('');
                  }}
                  disabled={!selectedSubjectId}
                  className="w-full px-3 py-2 bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-sm font-medium disabled:opacity-50"
                >
                  <option value="">All Units</option>
                  {activeSubject?.units.map(u => (
                    <option key={u.id} value={u.id}>{u.name}</option>
                  ))}
                </select>
              </div>

              <div className="flex items-end">
                <button
                  onClick={handleBulkGenerate}
                  disabled={bulkLoading}
                  className="w-full py-2 px-4 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl text-sm transition shadow-md flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {bulkLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                  Run Bulk Translation
                </button>
              </div>
            </div>

            {bulkResult && (
              <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-sm font-medium flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
                {bulkResult}
              </div>
            )}
          </div>

          {/* Dynamic Language Registry Card */}
          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">Dynamic Language Registry</h3>
              <p className="text-sm text-slate-500 mt-1">
                Register new Indian or international languages dynamically with custom script codes and direction.
              </p>
            </div>

            <form onSubmit={handleAddCustomLanguage} className="grid grid-cols-1 md:grid-cols-5 gap-4 items-end">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Language Code</label>
                <input
                  type="text"
                  value={newLangCode}
                  onChange={(e) => setNewLangCode(e.target.value)}
                  placeholder="e.g. bn, ur, mr"
                  className="w-full px-3 py-2 bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-sm font-mono"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Language Name</label>
                <input
                  type="text"
                  value={newLangName}
                  onChange={(e) => setNewLangName(e.target.value)}
                  placeholder="e.g. Bengali"
                  className="w-full px-3 py-2 bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Native Name</label>
                <input
                  type="text"
                  value={newLangNative}
                  onChange={(e) => setNewLangNative(e.target.value)}
                  placeholder="e.g. বাংলা"
                  className="w-full px-3 py-2 bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Direction</label>
                <select
                  value={newLangDir}
                  onChange={(e: any) => setNewLangDir(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-sm font-medium"
                >
                  <option value="ltr">LTR (Left-to-Right)</option>
                  <option value="rtl">RTL (Right-to-Left)</option>
                </select>
              </div>
              <div>
                <button
                  type="submit"
                  className="w-full py-2 px-4 bg-purple-600 hover:bg-purple-500 text-white font-bold rounded-xl text-sm transition shadow-md"
                >
                  Add Language
                </button>
              </div>
            </form>

            <div className="flex flex-wrap gap-2 pt-2">
              {allAvailableLanguages.map(l => (
                <span key={l.code} className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold">
                  <span className="uppercase font-mono text-indigo-600 dark:text-indigo-400">{l.code}</span>
                  <span>{l.name} ({l.nativeName})</span>
                  {l.dir === 'rtl' && <span className="px-1.5 py-0.5 bg-rose-100 text-rose-800 text-[10px] rounded">RTL</span>}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: Glossary Management */}
      {activeTab === 'glossary' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Add Glossary Term</h3>
            <form onSubmit={handleSaveGlossary} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">English Term</label>
                <input
                  type="text"
                  value={newTermEn}
                  onChange={(e) => setNewTermEn(e.target.value)}
                  placeholder="e.g. Fundamental Rights"
                  className="w-full px-3 py-2 bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-sm"
                  required
                />
              </div>
              {allAvailableLanguages.filter(l => l.code !== 'en').map(l => (
                <div key={l.code}>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">{l.name} ({l.code})</label>
                  <input
                    type="text"
                    value={newTermTranslations[l.code] || ''}
                    onChange={(e) => setNewTermTranslations({ ...newTermTranslations, [l.code]: e.target.value })}
                    placeholder={`Translated term in ${l.name}`}
                    className="w-full px-3 py-2 bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-sm"
                  />
                </div>
              ))}
              <button
                type="submit"
                className="w-full py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl text-sm transition shadow-md"
              >
                Save Glossary Term
              </button>
            </form>
          </div>

          <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 font-bold text-slate-900 dark:text-white">
              Subject-Specific Terminology Glossary ({glossary.length})
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {glossary.length === 0 ? (
                <div className="p-8 text-center text-slate-500">No glossary terms added yet.</div>
              ) : (
                glossary.map(item => (
                  <div key={item.id} className="p-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                    <div>
                      <div className="font-bold text-slate-900 dark:text-white">{item.termEn}</div>
                      <div className="flex flex-wrap gap-2 mt-2 text-xs">
                        {Object.entries(item.translations).map(([lang, trans]) => (
                          <span key={lang} className="px-2 py-1 rounded bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-medium">
                            <strong className="uppercase">{lang}</strong>: {String(trans)}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Tab 5: Translation Quality Checker */}
      {activeTab === 'quality' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center">
            <div>
              <h3 className="font-bold text-slate-900 dark:text-white">Translation Quality Auditor</h3>
              <p className="text-xs text-slate-500 mt-0.5">Automated scan detecting missing translations, empty options, and unpublished records.</p>
            </div>
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
              {qualityIssues.length} issues detected
            </span>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[600px] overflow-y-auto">
            {qualityIssues.length === 0 ? (
              <div className="p-12 text-center text-emerald-600 font-bold flex flex-col items-center gap-2">
                <CheckCircle2 className="w-10 h-10" />
                All translations pass quality checks with zero errors!
              </div>
            ) : (
              qualityIssues.map((qi, idx) => (
                <div key={idx} className="p-4 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/40 transition">
                  <div className="flex items-center gap-3">
                    <AlertTriangle className={`w-5 h-5 ${qi.severity === 'error' ? 'text-rose-500' : 'text-amber-500'}`} />
                    <div>
                      <div className="font-mono text-xs font-bold text-indigo-600 dark:text-indigo-400">{qi.questionId} <span className="uppercase px-1.5 py-0.5 bg-slate-100 dark:bg-slate-800 rounded ml-1">{qi.lang}</span></div>
                      <div className="text-xs text-slate-700 dark:text-slate-300 mt-0.5">{qi.issue}</div>
                    </div>
                  </div>
                  <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded ${qi.severity === 'error' ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800'}`}>
                    {qi.severity}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Edit & Verify Modal */}
      {editingRecord && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 w-full max-w-3xl rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 max-h-[90vh] flex flex-col overflow-hidden">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center bg-slate-50 dark:bg-slate-800">
              <div>
                <h3 className="font-bold text-slate-900 dark:text-white">Edit & Verify Translation</h3>
                <div className="text-xs font-mono text-indigo-600 dark:text-indigo-400">ID: {editingRecord.contentId} • Lang: {editingRecord.targetLanguage.toUpperCase()}</div>
              </div>
              <button onClick={() => setEditingRecord(null)} className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 overflow-y-auto flex-1">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Translated Question Text</label>
                <textarea
                  value={editQuestionText}
                  onChange={(e) => setEditQuestionText(e.target.value)}
                  rows={3}
                  className="w-full px-3 py-2 bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-sm"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {['A', 'B', 'C', 'D'].map((opt) => (
                  <div key={opt}>
                    <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Option {opt}</label>
                    <input
                      type="text"
                      value={opt === 'A' ? editOptionA : opt === 'B' ? editOptionB : opt === 'C' ? editOptionC : editOptionD}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (opt === 'A') setEditOptionA(val);
                        if (opt === 'B') setEditOptionB(val);
                        if (opt === 'C') setEditOptionC(val);
                        if (opt === 'D') setEditOptionD(val);
                      }}
                      className="w-full px-3 py-2 bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-sm"
                    />
                  </div>
                ))}
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Translated Explanation</label>
                <textarea
                  value={editExplanation}
                  onChange={(e) => setEditExplanation(e.target.value)}
                  rows={3}
                  className="w-full px-3 py-2 bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-sm"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Workflow Status</label>
                  <select
                    value={editStatus}
                    onChange={(e: any) => setEditStatus(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-sm font-medium"
                  >
                    <option value="Draft">Draft</option>
                    <option value="Under Review">Under Review</option>
                    <option value="Verified">Verified</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Publication Status</label>
                  <select
                    value={editPublication}
                    onChange={(e: any) => setEditPublication(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-sm font-medium"
                  >
                    <option value="published">Published</option>
                    <option value="unpublished">Unpublished</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-3 bg-slate-50 dark:bg-slate-800">
              <button
                onClick={() => setEditingRecord(null)}
                className="px-4 py-2 border border-slate-300 dark:border-slate-700 rounded-xl font-medium text-sm"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveTranslationEdit}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl text-sm shadow-md"
              >
                Save & Verify
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
