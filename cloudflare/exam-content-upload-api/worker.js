/**
 * Cloudflare Worker: exam-content-upload-api
 *
 * Bridges Firebase Auth (project: web-apps-5d2a1) with Cloudflare R2 buckets:
 *  - ASSETS_BUCKET -> exam-public-assets (Images & posters)
 *  - MCQ_BUCKET    -> exam-mcq-content   (Versioned MCQ JSON bundles)
 *  - PDF_BUCKET    -> exam-private-documents (Authenticated student PDFs)
 *
 * Required Worker Bindings:
 *  - ASSETS_BUCKET (R2)
 *  - MCQ_BUCKET    (R2)
 *  - PDF_BUCKET    (R2)
 *
 * Worker Environment Variables:
 *  - ADMIN_EMAIL         (e.g. "sobhadhanaraju1@gmail.com")
 *  - FIREBASE_PROJECT_ID (optional, defaults to "web-apps-5d2a1")
 *  - ASSETS_CDN_URL      (optional custom CDN base URL for exam-public-assets)
 *  - MCQ_CDN_URL         (optional custom CDN base URL for exam-mcq-content)
 *  - ALLOWED_ORIGINS     (optional comma-separated extra allowed origins)
 */

const DEFAULT_FIREBASE_PROJECT_ID = 'web-apps-5d2a1';
const GOOGLE_JWKS_URL =
  'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';

const MAX_SIZES = {
  assets: 10 * 1024 * 1024, // 10 MB
  mcq: 25 * 1024 * 1024, // 25 MB
  pdf: 50 * 1024 * 1024, // 50 MB
};

const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/avif',
]);

// In-memory JWKS cache per Worker isolate
let cachedJwks = null;
let cachedJwksExpiry = 0;

function isAllowedOrigin(origin, env) {
  if (!origin || typeof origin !== 'string') return false;
  let parsed;
  try {
    parsed = new URL(origin);
  } catch {
    return false;
  }

  const host = parsed.hostname.toLowerCase();
  const protocol = parsed.protocol;

  if (
    protocol === 'http:' &&
    (host === 'localhost' || host === '127.0.0.1')
  ) {
    return true;
  }

  if (protocol !== 'https:') return false;

  if (
    host === 'web-apps-5d2a1.web.app' ||
    host === 'web-apps-5d2a1.firebaseapp.com' ||
    host.endsWith('.run.app') ||
    host.endsWith('.aistudio.google.com') ||
    host.endsWith('.pages.dev') ||
    host.endsWith('.vercel.app')
  ) {
    return true;
  }

  if (env.ALLOWED_ORIGINS) {
    const extras = String(env.ALLOWED_ORIGINS)
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
    if (extras.includes(origin.toLowerCase()) || extras.includes(host)) {
      return true;
    }
  }

  return false;
}

function buildCorsHeaders(request, env, isPublicRead = false) {
  const origin = request.headers.get('Origin') || '';
  const headers = new Headers();

  if (isAllowedOrigin(origin, env)) {
    headers.set('Access-Control-Allow-Origin', origin);
    headers.set('Vary', 'Origin');
  } else if (isPublicRead && !origin) {
    headers.set('Access-Control-Allow-Origin', '*');
  } else if (isPublicRead && origin) {
    headers.set('Access-Control-Allow-Origin', origin);
    headers.set('Vary', 'Origin');
  }

  headers.set('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
  headers.set('Access-Control-Allow-Headers', 'Authorization, Content-Type, X-Entitlement-Token');
  headers.set('Access-Control-Max-Age', '86400');
  return headers;
}

function jsonResponse(body, status, request, env, isPublicRead = false) {
  const headers = buildCorsHeaders(request, env, isPublicRead);
  headers.set('Content-Type', 'application/json; charset=utf-8');
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Cache-Control', 'no-store');
  return new Response(JSON.stringify(body), { status, headers });
}

function sanitizeObjectKey(rawKey) {
  if (typeof rawKey !== 'string') return null;
  const key = rawKey.trim().replace(/^\/+/, '');
  if (!key || key.length > 256) return null;
  if (key.includes('..') || key.includes('//') || key.includes('\\')) return null;
  if (!/^[a-zA-Z0-9][a-zA-Z0-9/_\-.]{0,255}$/.test(key)) return null;
  return key;
}

function base64UrlToUint8Array(str) {
  const pad = '='.repeat((4 - (str.length % 4)) % 4);
  const base64 = (str + pad).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(base64);
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) {
    bytes[i] = raw.charCodeAt(i);
  }
  return bytes;
}

function decodeJwtPart(part) {
  const bytes = base64UrlToUint8Array(part);
  return JSON.parse(new TextDecoder().decode(bytes));
}

async function fetchGoogleJwks() {
  const now = Date.now();
  if (cachedJwks && now < cachedJwksExpiry) {
    return cachedJwks;
  }

  const res = await fetch(GOOGLE_JWKS_URL, {
    cf: { cacheTtl: 3600, cacheEverything: true },
  });
  if (!res.ok) {
    throw new Error('Failed to fetch Firebase signing keys');
  }

  const data = await res.json();
  const cacheControl = res.headers.get('Cache-Control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/);
  const ttlMs = maxAgeMatch ? Number(maxAgeMatch[1]) * 1000 : 3600 * 1000;

  cachedJwks = Array.isArray(data.keys) ? data.keys : [];
  cachedJwksExpiry = now + Math.min(ttlMs, 6 * 3600 * 1000);
  return cachedJwks;
}

async function verifyFirebaseIdToken(token, projectId) {
  if (!token || typeof token !== 'string') {
    throw new Error('Missing Firebase ID token');
  }

  const parts = token.split('.');
  if (parts.length !== 3) {
    throw new Error('Malformed token');
  }

  const [headerB64, payloadB64, signatureB64] = parts;
  let header;
  let payload;
  try {
    header = decodeJwtPart(headerB64);
    payload = decodeJwtPart(payloadB64);
  } catch {
    throw new Error('Invalid token encoding');
  }

  if (header.alg !== 'RS256' || !header.kid) {
    throw new Error('Unsupported token algorithm');
  }

  const nowSec = Math.floor(Date.now() / 1000);
  const expectedIssuer = `https://securetoken.google.com/${projectId}`;

  if (payload.iss !== expectedIssuer) {
    throw new Error('Invalid token issuer');
  }
  if (payload.aud !== projectId) {
    throw new Error('Invalid token audience');
  }
  if (typeof payload.sub !== 'string' || !payload.sub || payload.sub.length > 128) {
    throw new Error('Invalid token subject');
  }
  if (typeof payload.exp !== 'number' || payload.exp <= nowSec) {
    throw new Error('Token expired');
  }
  if (typeof payload.iat !== 'number' || payload.iat > nowSec + 300) {
    throw new Error('Token issued in the future');
  }
  if (typeof payload.auth_time === 'number' && payload.auth_time > nowSec + 300) {
    throw new Error('Invalid auth_time');
  }

  const keys = await fetchGoogleJwks();
  const jwk = keys.find((k) => k.kid === header.kid);
  if (!jwk) {
    // Force refresh once in case Google rotated keys
    cachedJwks = null;
    cachedJwksExpiry = 0;
    const refreshedKeys = await fetchGoogleJwks();
    const refreshedJwk = refreshedKeys.find((k) => k.kid === header.kid);
    if (!refreshedJwk) {
      throw new Error('Unknown signing key');
    }
    return verifySignatureWithJwk(refreshedJwk, headerB64, payloadB64, signatureB64, payload);
  }

  return verifySignatureWithJwk(jwk, headerB64, payloadB64, signatureB64, payload);
}

async function verifySignatureWithJwk(jwk, headerB64, payloadB64, signatureB64, payload) {
  const cryptoKey = await crypto.subtle.importKey(
    'jwk',
    jwk,
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['verify']
  );

  const signingInput = new TextEncoder().encode(`${headerB64}.${payloadB64}`);
  const signature = base64UrlToUint8Array(signatureB64);

  const isValid = await crypto.subtle.verify(
    'RSASSA-PKCS1-v1_5',
    cryptoKey,
    signature,
    signingInput
  );

  if (!isValid) {
    throw new Error('Invalid token signature');
  }

  return payload;
}

async function requireAuthenticatedUser(request, env) {
  const authHeader = request.headers.get('Authorization') || '';
  if (!authHeader.startsWith('Bearer ')) {
    throw new Error('Missing Authorization Bearer token');
  }
  const token = authHeader.slice(7).trim();
  const projectId = (env.FIREBASE_PROJECT_ID || DEFAULT_FIREBASE_PROJECT_ID).trim();
  return verifyFirebaseIdToken(token, projectId);
}

async function verifyEntitlementToken(token, env, expectedUid, expectedAppId) {
  const secret = String(env.ENTITLEMENT_SECRET || '').trim();
  if (!secret) {
    // Backward compatible when ENTITLEMENT_SECRET is not configured yet
    return { skipped: true };
  }
  if (!token || typeof token !== 'string') {
    throw new Error('Subscription entitlement token required for protected exam content');
  }
  const parts = token.trim().split('.');
  if (parts.length !== 3 || parts[0] !== 'v1') {
    throw new Error('Malformed entitlement token');
  }
  const [, payloadB64, sigB64] = parts;
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['verify']
  );
  const sigBytes = base64UrlToUint8Array(sigB64);
  const valid = await crypto.subtle.verify(
    'HMAC',
    key,
    sigBytes,
    new TextEncoder().encode(`v1.${payloadB64}`)
  );
  if (!valid) {
    throw new Error('Invalid entitlement signature');
  }
  const payload = decodeJwtPart(payloadB64);
  const nowSec = Math.floor(Date.now() / 1000);
  if (typeof payload.exp !== 'number' || payload.exp <= nowSec) {
    throw new Error('Entitlement token expired');
  }
  if (expectedUid && payload.sub !== expectedUid) {
    throw new Error('Entitlement token user mismatch');
  }
  if (expectedAppId && payload.appId !== expectedAppId && payload.appId !== '*') {
    throw new Error('Subscription is not valid for this examination app');
  }
  return payload;
}

async function requireAdmin(request, env) {
  const payload = await requireAuthenticatedUser(request, env);
  const adminEmail = (env.ADMIN_EMAIL || '').trim().toLowerCase();
  if (!adminEmail) {
    throw new Error('Server misconfiguration: ADMIN_EMAIL is not set');
  }

  const tokenEmail = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '';
  if (!payload.email_verified || tokenEmail !== adminEmail) {
    const err = new Error('Forbidden: Verified admin access required');
    err.status = 403;
    throw err;
  }

  return payload;
}

function resolveBucketBinding(bucketName, env) {
  if (bucketName === 'assets') return env.ASSETS_BUCKET;
  if (bucketName === 'mcq') return env.MCQ_BUCKET;
  if (bucketName === 'pdf') return env.PDF_BUCKET;
  return null;
}

function buildPublicUrl(bucketName, key, requestUrl, env) {
  const origin = new URL(requestUrl).origin;
  if (bucketName === 'assets' && env.ASSETS_CDN_URL) {
    return `${String(env.ASSETS_CDN_URL).replace(/\/+$/, '')}/${key}`;
  }
  if (bucketName === 'mcq' && env.MCQ_CDN_URL) {
    return `${String(env.MCQ_CDN_URL).replace(/\/+$/, '')}/${key}`;
  }
  return `${origin}/${bucketName}/${key}`;
}

function hasPdfMagicBytes(bytes) {
  if (!bytes || bytes.byteLength < 5) return false;
  return (
    bytes[0] === 0x25 && // %
    bytes[1] === 0x50 && // P
    bytes[2] === 0x44 && // D
    bytes[3] === 0x46 && // F
    bytes[4] === 0x2d // -
  );
}

async function handleUpload(request, env) {
  let adminPayload;
  try {
    adminPayload = await requireAdmin(request, env);
  } catch (err) {
    return jsonResponse({ error: err.message || 'Unauthorized' }, err.status || 401, request, env);
  }

  const contentTypeHeader = (request.headers.get('Content-Type') || '').toLowerCase();
  let bucketName = '';
  let rawKey = '';
  let bodyBytes;
  let fileMimeType = '';

  if (contentTypeHeader.includes('multipart/form-data')) {
    const formData = await request.formData();
    bucketName = String(formData.get('bucket') || '').trim().toLowerCase();
    rawKey = String(formData.get('key') || '').trim();
    const file = formData.get('file');
    if (!file || typeof file === 'string') {
      return jsonResponse({ error: 'Missing file in multipart form-data' }, 400, request, env);
    }
    const maxSize = MAX_SIZES[bucketName];
    if (!maxSize) {
      return jsonResponse({ error: 'Invalid bucket. Use assets, mcq, or pdf.' }, 400, request, env);
    }
    if (file.size > maxSize) {
      return jsonResponse({ error: `File exceeds max allowed size (${maxSize} bytes)` }, 413, request, env);
    }
    fileMimeType = (file.type || '').toLowerCase().split(';')[0].trim();
    bodyBytes = new Uint8Array(await file.arrayBuffer());
  } else if (contentTypeHeader.includes('application/json')) {
    let body;
    try {
      body = await request.json();
    } catch {
      return jsonResponse({ error: 'Invalid JSON request body' }, 400, request, env);
    }
    bucketName = String(body.bucket || 'mcq').trim().toLowerCase();
    rawKey = String(body.key || '').trim();
    if (bucketName !== 'mcq') {
      return jsonResponse(
        { error: 'JSON body upload is only supported for the mcq bucket. Use multipart/form-data for assets/pdf.' },
        400,
        request,
        env
      );
    }
    if (body.data === undefined) {
      return jsonResponse({ error: 'Missing data field for MCQ JSON upload' }, 400, request, env);
    }
    const serialized = JSON.stringify(body.data);
    bodyBytes = new TextEncoder().encode(serialized);
    if (bodyBytes.byteLength > MAX_SIZES.mcq) {
      return jsonResponse({ error: 'MCQ JSON payload exceeds 25 MB limit' }, 413, request, env);
    }
    fileMimeType = 'application/json';
  } else {
    return jsonResponse(
      { error: 'Unsupported Content-Type. Use multipart/form-data or application/json.' },
      415,
      request,
      env
    );
  }

  const bucketBinding = resolveBucketBinding(bucketName, env);
  if (!bucketBinding) {
    return jsonResponse(
      { error: `R2 binding for "${bucketName}" is not configured on this Worker.` },
      500,
      request,
      env
    );
  }

  const safeKey = sanitizeObjectKey(rawKey);
  if (!safeKey) {
    return jsonResponse(
      { error: 'Invalid object key. Use alphanumeric characters, /, _, -, and . without ".."' },
      400,
      request,
      env
    );
  }

  // Bucket-specific content validation
  let finalContentType = fileMimeType;
  let cacheControl = 'public, max-age=31536000, immutable';

  if (bucketName === 'assets') {
    if (!ALLOWED_IMAGE_TYPES.has(fileMimeType)) {
      return jsonResponse(
        { error: 'Assets bucket only accepts JPEG, PNG, WebP, GIF, or AVIF images.' },
        400,
        request,
        env
      );
    }
  } else if (bucketName === 'mcq') {
    if (fileMimeType && fileMimeType !== 'application/json' && fileMimeType !== 'text/plain') {
      return jsonResponse({ error: 'MCQ bucket only accepts JSON files.' }, 400, request, env);
    }
    try {
      JSON.parse(new TextDecoder().decode(bodyBytes));
    } catch {
      return jsonResponse({ error: 'Uploaded MCQ file is not valid JSON.' }, 400, request, env);
    }
    finalContentType = 'application/json; charset=utf-8';
  } else if (bucketName === 'pdf') {
    if (fileMimeType !== 'application/pdf' || !hasPdfMagicBytes(bodyBytes)) {
      return jsonResponse({ error: 'PDF bucket only accepts valid PDF documents.' }, 400, request, env);
    }
    finalContentType = 'application/pdf';
    cacheControl = 'private, no-store';
  }

  await bucketBinding.put(safeKey, bodyBytes, {
    httpMetadata: {
      contentType: finalContentType,
      cacheControl,
    },
    customMetadata: {
      uploadedBy: String(adminPayload.email || adminPayload.sub),
      uploadedAt: new Date().toISOString(),
    },
  });

  const url = buildPublicUrl(bucketName, safeKey, request.url, env);
  return jsonResponse(
    {
      ok: true,
      bucket: bucketName,
      key: safeKey,
      size: bodyBytes.byteLength,
      contentType: finalContentType,
      url,
    },
    200,
    request,
    env
  );
}

async function handleDelete(request, env) {
  try {
    await requireAdmin(request, env);
  } catch (err) {
    return jsonResponse({ error: err.message || 'Unauthorized' }, err.status || 401, request, env);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: 'Invalid JSON request body' }, 400, request, env);
  }

  const bucketName = String(body.bucket || '').trim().toLowerCase();
  const safeKey = sanitizeObjectKey(body.key);
  const bucketBinding = resolveBucketBinding(bucketName, env);

  if (!bucketBinding || !safeKey) {
    return jsonResponse({ error: 'Valid bucket (assets|mcq|pdf) and key are required.' }, 400, request, env);
  }

  await bucketBinding.delete(safeKey);
  return jsonResponse({ ok: true, deleted: true, bucket: bucketName, key: safeKey }, 200, request, env);
}

async function handleReadObject(request, env, bucketName, rawKey, requireAuth) {
  const url = new URL(request.url);
  const requestedAppId = (url.searchParams.get('appId') || '').trim();
  const requireEntitlement = Boolean(env.ENTITLEMENT_SECRET) && (requireAuth || url.searchParams.get('protected') === '1');

  if (requireAuth || requireEntitlement) {
    let authUser;
    try {
      authUser = await requireAuthenticatedUser(request, env);
    } catch (err) {
      return jsonResponse({ error: err.message || 'Unauthorized' }, 401, request, env);
    }

    if (requireEntitlement) {
      const entToken = request.headers.get('X-Entitlement-Token') || url.searchParams.get('et') || '';
      const adminEmail = (env.ADMIN_EMAIL || '').trim().toLowerCase();
      const isAdminCaller = Boolean(
        adminEmail &&
          authUser.email_verified &&
          String(authUser.email || '').trim().toLowerCase() === adminEmail
      );
      if (!isAdminCaller) {
        try {
          await verifyEntitlementToken(entToken, env, authUser.sub, requestedAppId || undefined);
        } catch (err) {
          return jsonResponse({ error: err.message || 'Subscription required' }, 403, request, env);
        }
      }
    }
  }

  const safeKey = sanitizeObjectKey(rawKey);
  const bucketBinding = resolveBucketBinding(bucketName, env);
  if (!safeKey || !bucketBinding) {
    return jsonResponse({ error: 'Not found' }, 404, request, env, !requireAuth);
  }

  const object = await bucketBinding.get(safeKey);
  if (!object) {
    return jsonResponse({ error: 'Object not found' }, 404, request, env, !requireAuth);
  }

  const headers = buildCorsHeaders(request, env, !requireAuth);
  object.writeHttpMetadata(headers);
  headers.set('ETag', object.httpEtag);
  headers.set('X-Content-Type-Options', 'nosniff');

  if (requireAuth) {
    headers.set('Cache-Control', 'private, no-store');
    headers.set('Content-Disposition', `inline; filename="${safeKey.split('/').pop() || 'document.pdf'}"`);
  } else if (!headers.get('Cache-Control')) {
    headers.set('Cache-Control', 'public, max-age=3600');
  }

  return new Response(object.body, { status: 200, headers });
}

function safeDecodeKey(encoded) {
  try {
    return decodeURIComponent(encoded);
  } catch {
    return null;
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const pathname = url.pathname;

    if (request.method === 'OPTIONS') {
      const isPublic = pathname.startsWith('/assets/') || pathname.startsWith('/mcq/');
      return new Response(null, {
        status: 204,
        headers: buildCorsHeaders(request, env, isPublic),
      });
    }

    if (request.method === 'GET' && pathname === '/health') {
      return jsonResponse(
        {
          ok: true,
          service: 'exam-content-upload-api',
          firebaseProject: env.FIREBASE_PROJECT_ID || DEFAULT_FIREBASE_PROJECT_ID,
          bucketsConfigured: {
            assets: Boolean(env.ASSETS_BUCKET),
            mcq: Boolean(env.MCQ_BUCKET),
            pdf: Boolean(env.PDF_BUCKET),
          },
        },
        200,
        request,
        env,
        true
      );
    }

    if (request.method === 'POST' && pathname === '/upload') {
      return handleUpload(request, env);
    }

    if (request.method === 'DELETE' && pathname === '/delete') {
      return handleDelete(request, env);
    }

    if (request.method === 'GET' && pathname.startsWith('/assets/')) {
      const key = safeDecodeKey(pathname.slice('/assets/'.length));
      if (!key) return jsonResponse({ error: 'Malformed key encoding' }, 400, request, env, true);
      return handleReadObject(request, env, 'assets', key, false);
    }

    if (request.method === 'GET' && pathname.startsWith('/mcq/')) {
      const key = safeDecodeKey(pathname.slice('/mcq/'.length));
      if (!key) return jsonResponse({ error: 'Malformed key encoding' }, 400, request, env, true);
      return handleReadObject(request, env, 'mcq', key, false);
    }

    if (request.method === 'GET' && pathname.startsWith('/pdf/')) {
      const key = safeDecodeKey(pathname.slice('/pdf/'.length));
      if (!key) return jsonResponse({ error: 'Malformed key encoding' }, 400, request, env);
      return handleReadObject(request, env, 'pdf', key, true);
    }

    return jsonResponse({ error: 'Route not found' }, 404, request, env);
  },
};
