import { auth } from '../lib/firebase';
import {
  ContentVersionRecord,
  fetchContentVersionFromFirestore,
  saveContentVersionToFirestore,
} from './firestoreService';

export type CloudflareBucketType = 'assets' | 'mcq' | 'pdf';

export interface CloudflareUploadResult {
  ok: boolean;
  bucket: CloudflareBucketType;
  key: string;
  size: number;
  contentType: string;
  url: string;
}

export interface CloudflareWorkerHealth {
  ok: boolean;
  service: string;
  firebaseProject: string;
  bucketsConfigured: {
    assets: boolean;
    mcq: boolean;
    pdf: boolean;
  };
}

const DEFAULT_WORKER_URL = 'https://exam-content-upload-api.sobhadhanaraju2.workers.dev';
const LOCAL_MCQ_CACHE_PREFIX = 'aspirant_cf_mcq_cache_v1_';

export function getCloudflareWorkerUrl(): string {
  const configured = import.meta.env.VITE_CLOUDFLARE_WORKER_URL;
  return (configured && String(configured).trim() ? String(configured).trim() : DEFAULT_WORKER_URL).replace(
    /\/+$/,
    ''
  );
}

function getAssetsCdnBaseUrl(): string {
  const configured = import.meta.env.VITE_ASSETS_CDN_URL;
  return configured && String(configured).trim()
    ? String(configured).trim().replace(/\/+$/, '')
    : `${getCloudflareWorkerUrl()}/assets`;
}

function getMcqCdnBaseUrl(): string {
  const configured = import.meta.env.VITE_MCQ_CDN_URL;
  return configured && String(configured).trim()
    ? String(configured).trim().replace(/\/+$/, '')
    : `${getCloudflareWorkerUrl()}/mcq`;
}

function sanitizeKeySegment(raw: string): string {
  return String(raw || 'item')
    .trim()
    .replace(/[^a-zA-Z0-9._-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 120) || 'item';
}

async function getFirebaseIdToken(forceRefresh = false): Promise<string> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Please sign in with Firebase Auth before accessing Cloudflare R2.');
  }
  return user.getIdToken(forceRefresh);
}

export function buildPublicAssetUrl(key: string): string {
  const cleanKey = key.replace(/^\/+/, '');
  return `${getAssetsCdnBaseUrl()}/${cleanKey}`;
}

export function buildPublicMcqUrl(key: string): string {
  const cleanKey = key.replace(/^\/+/, '');
  return `${getMcqCdnBaseUrl()}/${cleanKey}`;
}

export async function checkCloudflareWorkerHealth(): Promise<CloudflareWorkerHealth> {
  const response = await fetch(`${getCloudflareWorkerUrl()}/health`, {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });
  if (!response.ok) {
    throw new Error(`Cloudflare Worker health check failed (${response.status})`);
  }
  return response.json();
}

/**
 * Uploads an image/poster (`assets`), MCQ JSON (`mcq`), or private document (`pdf`)
 * to Cloudflare R2 via the authenticated Admin Worker endpoint.
 */
export async function uploadFileToCloudflareR2(params: {
  bucket: CloudflareBucketType;
  file: File | Blob;
  key: string;
  fileName?: string;
}): Promise<CloudflareUploadResult> {
  const token = await getFirebaseIdToken();
  const formData = new FormData();
  formData.append('bucket', params.bucket);
  formData.append('key', params.key.replace(/^\/+/, ''));
  formData.append('file', params.file, params.fileName || (params.file instanceof File ? params.file.name : 'upload.bin'));

  const response = await fetch(`${getCloudflareWorkerUrl()}/upload`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: formData,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || `Cloudflare upload failed (${response.status})`);
  }

  return data as CloudflareUploadResult;
}

/**
 * Convenience helper for uploading poster/banner images to `exam-public-assets`.
 */
export async function uploadImageAssetToCloudflare(
  file: File,
  folder = 'posters'
): Promise<CloudflareUploadResult> {
  const safeFolder = sanitizeKeySegment(folder);
  const safeName = sanitizeKeySegment(file.name || 'image.png');
  const key = `${safeFolder}/${Date.now()}_${safeName}`;
  return uploadFileToCloudflareR2({ bucket: 'assets', file, key });
}

/**
 * Convenience helper for uploading private study PDFs to `exam-private-documents`.
 */
export async function uploadPrivatePdfToCloudflare(
  file: File,
  appId: string
): Promise<CloudflareUploadResult> {
  const safeApp = sanitizeKeySegment(appId || 'general');
  const safeName = sanitizeKeySegment(file.name || 'document.pdf');
  const key = `${safeApp}/${Date.now()}_${safeName}`;
  return uploadFileToCloudflareR2({ bucket: 'pdf', file, key });
}

/**
 * Publishes an app's MCQ JSON bundle to Cloudflare R2 (`exam-mcq-content`)
 * and increments the live content version pointer in Firestore (`content_versions/{appId}`).
 */
export async function publishMcqBundleToCloudflare(params: {
  appId: string;
  questions: unknown[];
  notes?: string;
}): Promise<{ upload: CloudflareUploadResult; versionRecord: ContentVersionRecord | null }> {
  const token = await getFirebaseIdToken();
  const safeAppId = sanitizeKeySegment(params.appId || 'default');

  const currentVersionDoc = await fetchContentVersionFromFirestore(safeAppId);
  const nextVersion = (currentVersionDoc?.version || 0) + 1;
  const key = `apps/${safeAppId}/mcqs_v${nextVersion}.json`;

  const response = await fetch(`${getCloudflareWorkerUrl()}/upload`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      bucket: 'mcq',
      key,
      data: {
        appId: safeAppId,
        version: nextVersion,
        publishedAt: new Date().toISOString(),
        questionCount: params.questions.length,
        questions: params.questions,
      },
    }),
  });

  const upload = (await response.json().catch(() => ({}))) as CloudflareUploadResult & {
    error?: string;
  };
  if (!response.ok) {
    throw new Error(upload.error || `Failed to publish MCQ bundle (${response.status})`);
  }

  const versionRecord = await saveContentVersionToFirestore({
    appId: safeAppId,
    version: nextVersion,
    mcqJsonKey: upload.key,
    mcqJsonUrl: upload.url,
    questionCount: params.questions.length,
    notes: params.notes,
    isActive: true,
  });

  return { upload, versionRecord };
}

/**
 * Checks Firestore's `content_versions/{appId}` for the live version.
 * Returns cached MCQs if the device already has the latest version; otherwise
 * downloads the fresh JSON bundle from Cloudflare R2/CDN and caches it locally.
 */
export async function fetchMcqBundleWithVersionCheck<T = unknown>(
  appId: string
): Promise<{ version: number; questions: T[]; source: 'cache' | 'cloudflare' } | null> {
  const safeAppId = sanitizeKeySegment(appId || 'default');
  const liveVersion = await fetchContentVersionFromFirestore(safeAppId);
  if (!liveVersion || !liveVersion.isActive || !liveVersion.mcqJsonUrl) {
    return null;
  }

  const cacheKey = `${LOCAL_MCQ_CACHE_PREFIX}${safeAppId}`;
  try {
    const rawCached = localStorage.getItem(cacheKey);
    if (rawCached) {
      const parsed = JSON.parse(rawCached) as { version: number; questions: T[] };
      if (parsed.version === liveVersion.version && Array.isArray(parsed.questions)) {
        return { version: parsed.version, questions: parsed.questions, source: 'cache' };
      }
    }
  } catch {
    // Ignore cache read issues and fetch fresh
  }

  const targetUrl =
    liveVersion.mcqJsonUrl.startsWith('https://') || liveVersion.mcqJsonUrl.startsWith('http://')
      ? liveVersion.mcqJsonUrl
      : buildPublicMcqUrl(liveVersion.mcqJsonKey);

  const response = await fetch(targetUrl, { method: 'GET' });
  if (!response.ok) {
    throw new Error(`Failed to download MCQ bundle from Cloudflare (${response.status})`);
  }

  const payload = await response.json();
  const questions: T[] = Array.isArray(payload)
    ? payload
    : Array.isArray(payload?.questions)
      ? payload.questions
      : [];

  try {
    localStorage.setItem(
      cacheKey,
      JSON.stringify({ version: liveVersion.version, questions })
    );
  } catch {
    // Ignore localStorage quota exceeded
  }

  return { version: liveVersion.version, questions, source: 'cloudflare' };
}

/**
 * Fetches a private PDF from `exam-private-documents` using the logged-in
 * student's Firebase Auth ID token and returns a local Blob URL for viewing.
 * Remember to call `revoke()` when unmounting the viewer.
 */
export async function fetchPrivatePdfBlobUrl(
  pdfKey: string
): Promise<{ blobUrl: string; revoke: () => void }> {
  const token = await getFirebaseIdToken();
  const cleanKey = pdfKey.replace(/^\/+/, '');
  const response = await fetch(`${getCloudflareWorkerUrl()}/pdf/${encodeURI(cleanKey)}`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    const errBody = await response.json().catch(() => ({}));
    throw new Error(errBody.error || `Unable to load private PDF (${response.status})`);
  }

  const blob = await response.blob();
  const blobUrl = URL.createObjectURL(blob);
  return {
    blobUrl,
    revoke: () => URL.revokeObjectURL(blobUrl),
  };
}

/**
 * Deletes an object from a Cloudflare R2 bucket (Admin only).
 */
export async function deleteFromCloudflareR2(
  bucket: CloudflareBucketType,
  key: string
): Promise<boolean> {
  const token = await getFirebaseIdToken();
  const response = await fetch(`${getCloudflareWorkerUrl()}/delete`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ bucket, key: key.replace(/^\/+/, '') }),
  });

  if (!response.ok) {
    const errBody = await response.json().catch(() => ({}));
    throw new Error(errBody.error || `Failed to delete R2 object (${response.status})`);
  }
  return true;
}
