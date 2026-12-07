import { TranslationRecord, TranslationGlossaryItem, LocalizedMcqContent } from '../types';

const TRANSLATION_CACHE_KEY_PREFIX = 'aspirant_translation_cache_v1_';

export const SUPPORTED_LANGUAGES = [
  { code: 'en', name: 'English', nativeName: 'English', dir: 'ltr' },
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు', dir: 'ltr' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', dir: 'ltr' },
  { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்', dir: 'ltr' },
  { code: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ', dir: 'ltr' },
  { code: 'ml', name: 'Malayalam', nativeName: 'മലയാളം', dir: 'ltr' },
];

export async function fetchTranslations(targetLanguage: string, contentId?: string): Promise<TranslationRecord[]> {
  try {
    const params = new URLSearchParams();
    if (targetLanguage) params.set('targetLanguage', targetLanguage);
    if (contentId) params.set('contentId', contentId);

    const res = await fetch(`/api/translations?${params.toString()}`);
    const data = await res.json();
    if (data.success && Array.isArray(data.translations)) {
      // Cache locally
      try {
        localStorage.setItem(`${TRANSLATION_CACHE_KEY_PREFIX}_${targetLanguage}`, JSON.stringify(data.translations));
      } catch {}
      return data.translations;
    }
  } catch (err) {
    console.warn('Network translation fetch failed, checking local cache:', err);
  }

  // Fallback to local cache
  try {
    const cached = localStorage.getItem(`${TRANSLATION_CACHE_KEY_PREFIX}_${targetLanguage}`);
    if (cached) {
      const parsed = JSON.parse(cached);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {}

  return [];
}

export async function generateTranslationForQuestion(contentId: string, targetLanguage: string): Promise<TranslationRecord | null> {
  try {
    const res = await fetch('/api/translations/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contentId, targetLanguage })
    });
    const data = await res.json();
    if (data.success && data.translation) {
      return data.translation;
    }
  } catch (err) {
    console.error('Failed to generate translation:', err);
  }
  return null;
}

export async function fetchAdminTranslations(): Promise<{ translations: TranslationRecord[]; glossary: TranslationGlossaryItem[] }> {
  try {
    const res = await fetch('/api/admin/translations');
    const data = await res.json();
    if (data.success) {
      return { translations: data.translations || [], glossary: data.glossary || [] };
    }
  } catch (err) {
    console.error('Failed to fetch admin translations:', err);
  }
  return { translations: [], glossary: [] };
}

export async function saveAdminTranslation(record: Partial<TranslationRecord>): Promise<TranslationRecord | null> {
  try {
    const res = await fetch('/api/admin/translations/save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(record)
    });
    const data = await res.json();
    if (data.success) return data.translation;
  } catch (err) {
    console.error('Failed to save translation record:', err);
  }
  return null;
}

export async function bulkGenerateTranslations(payload: { subjectId?: string; unitId?: string; topicId?: string; targetLanguage: string }): Promise<{ success: boolean; generatedCount: number; totalTargeted: number }> {
  try {
    const res = await fetch('/api/admin/translations/bulk-generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (data.success) return data;
  } catch (err) {
    console.error('Bulk generation failed:', err);
  }
  return { success: false, generatedCount: 0, totalTargeted: 0 };
}

export async function fetchTranslationGlossary(): Promise<TranslationGlossaryItem[]> {
  try {
    const res = await fetch('/api/admin/translation-glossary');
    const data = await res.json();
    if (data.success) return data.glossary || [];
  } catch (err) {}
  return [];
}

export async function saveTranslationGlossaryItem(item: Partial<TranslationGlossaryItem>): Promise<TranslationGlossaryItem[]> {
  try {
    const res = await fetch('/api/admin/translation-glossary', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(item)
    });
    const data = await res.json();
    if (data.success) return data.glossary || [];
  } catch (err) {}
  return [];
}

export async function fetchTranslationMetrics(): Promise<any> {
  try {
    const res = await fetch('/api/admin/translation-metrics');
    const data = await res.json();
    if (data.success) return data.metrics;
  } catch (err) {}
  return null;
}
