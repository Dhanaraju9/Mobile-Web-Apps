import { AppState, SubscriptionRecord } from '../types';
import { DEFAULT_CONSOLIDATED_APP_ID, resolveConsolidatedAppId } from './allIndiaExamRegistry';
import { getFreshFirebaseIdToken } from './supabase';

export interface PerAppSubscriptionEntitlement {
  id: string;
  userId: string;
  userEmail?: string;
  appId: string;
  examId: string;
  subscriptionId: string;
  planId: string;
  planName: string;
  subscriptionStatus: 'active' | 'expired' | 'cancelled';
  subscriptionExpiry: string;
  startDate?: string;
  source?: string;
  amount?: number;
  currency?: string;
  currencySymbol?: string;
  contentAccessPermissions: {
    mcqs: boolean;
    mockTests: boolean;
    pdfs: boolean;
    theory: boolean;
  };
  updatedAt?: string;
}

export const SUBSCRIPTIONS_BY_APP_KEY = 'aspirant_subscriptions_by_app_v1';
export const RECENT_APPS_STORAGE_KEY = 'aspirant_recent_apps_v1';
export const FAVORITE_APPS_STORAGE_KEY = 'aspirant_favorite_apps_v1';
export const ENTITLEMENTS_UPDATED_EVENT = 'aspirant_entitlements_updated';
export const SUBSCRIPTION_ENTITLEMENTS_UPDATED_EVENT = ENTITLEMENTS_UPDATED_EVENT;

const WORKER_TOKEN_CACHE = new Map<string, { token: string; expiresAt: number }>();

function safeJsonParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function normalizeSubscriptionAppId(rawAppId?: string | null): string {
  const trimmed = String(rawAppId || '').trim();
  if (!trimmed) return DEFAULT_CONSOLIDATED_APP_ID;
  return resolveConsolidatedAppId(trimmed);
}

function isFutureIso(iso?: string | null): boolean {
  if (!iso) return false;
  const ms = Date.parse(iso);
  return !Number.isNaN(ms) && ms > Date.now();
}

function makeDefaultPermissions() {
  return {
    mcqs: true,
    mockTests: true,
    pdfs: true,
    theory: true,
  };
}

function getStorageKeyForUser(userId?: string): string {
  const uid = String(userId || localStorage.getItem('aspirant_user_uid') || 'guest').trim() || 'guest';
  return `${SUBSCRIPTIONS_BY_APP_KEY}::${uid}`;
}

export function readStoredPerAppEntitlements(userId?: string): Record<string, PerAppSubscriptionEntitlement> {
  if (typeof window === 'undefined') return {};
  const map: Record<string, PerAppSubscriptionEntitlement> = {};

  const primary = safeJsonParse<Record<string, PerAppSubscriptionEntitlement>>(
    localStorage.getItem(getStorageKeyForUser(userId)),
    {}
  );
  Object.entries(primary || {}).forEach(([k, v]) => {
    if (v && v.appId) {
      map[normalizeSubscriptionAppId(k)] = {
        ...v,
        appId: normalizeSubscriptionAppId(v.appId),
        examId: normalizeSubscriptionAppId(v.examId || v.appId),
      };
    }
  });

  // Migrate/read legacy global map if keyed per appId and owned by this user
  const legacyMap = safeJsonParse<Record<string, PerAppSubscriptionEntitlement>>(
    localStorage.getItem(SUBSCRIPTIONS_BY_APP_KEY),
    {}
  );
  const resolvedUid = userId || localStorage.getItem('aspirant_user_uid') || '';
  const resolvedEmail = (localStorage.getItem('aspirant_user_email') || '').trim().toLowerCase();

  Object.entries(legacyMap || {}).forEach(([k, v]) => {
    if (!v || !v.appId) return;
    const ownerMatches =
      (!resolvedUid && !resolvedEmail) ||
      (resolvedUid && v.userId === resolvedUid) ||
      (resolvedEmail && v.userEmail && v.userEmail.toLowerCase() === resolvedEmail);
    if (!ownerMatches) return;
    const normAppId = normalizeSubscriptionAppId(v.appId || k);
    if (!map[normAppId]) {
      map[normAppId] = {
        ...v,
        appId: normAppId,
        examId: normalizeSubscriptionAppId(v.examId || normAppId),
      };
    }
  });

  return map;
}

export function saveAppEntitlement(entitlement: PerAppSubscriptionEntitlement): void {
  if (typeof window === 'undefined') return;
  const normAppId = normalizeSubscriptionAppId(entitlement.appId);
  const normalized: PerAppSubscriptionEntitlement = {
    ...entitlement,
    appId: normAppId,
    examId: normalizeSubscriptionAppId(entitlement.examId || normAppId),
    contentAccessPermissions: entitlement.contentAccessPermissions || makeDefaultPermissions(),
    updatedAt: new Date().toISOString(),
  };

  try {
    const key = getStorageKeyForUser(normalized.userId);
    const current = safeJsonParse<Record<string, PerAppSubscriptionEntitlement>>(localStorage.getItem(key), {});
    current[normAppId] = normalized;
    localStorage.setItem(key, JSON.stringify(current));

    // Also maintain backwards-compatible active snapshot ONLY tagged with appId
    localStorage.setItem(
      `aspirant_active_subscription_${normAppId}`,
      JSON.stringify({
        ...normalized,
        isActive: normalized.subscriptionStatus === 'active' && isFutureIso(normalized.subscriptionExpiry),
      })
    );
    window.dispatchEvent(new CustomEvent(ENTITLEMENTS_UPDATED_EVENT, { detail: { appId: normAppId, entitlement: normalized } }));
  } catch (err) {
    console.warn('Failed to persist app entitlement:', err);
  }
}

export function getActiveAppSubscription(
  appId: string,
  optsOrUserId?: string | { userId?: string; userEmail?: string; dbState?: Partial<AppState> },
  legacyEmailOrState?: string | Partial<AppState>,
  legacyState?: Partial<AppState>
): PerAppSubscriptionEntitlement | null {
  const opts =
    typeof optsOrUserId === 'object' && optsOrUserId !== null
      ? optsOrUserId
      : {
          userId: typeof optsOrUserId === 'string' ? optsOrUserId : undefined,
          userEmail: typeof legacyEmailOrState === 'string' ? legacyEmailOrState : undefined,
          dbState:
            typeof legacyEmailOrState === 'object' && legacyEmailOrState !== null
              ? legacyEmailOrState
              : typeof legacyState === 'object' && legacyState !== null
              ? legacyState
              : undefined,
        };

  if (typeof window === 'undefined' && !opts?.dbState) return null;
  const targetAppId = normalizeSubscriptionAppId(appId);
  const uid = String(opts?.userId || (typeof window !== 'undefined' ? localStorage.getItem('aspirant_user_uid') : '') || '').trim();
  const email = String(opts?.userEmail || (typeof window !== 'undefined' ? localStorage.getItem('aspirant_user_email') : '') || '')
    .trim()
    .toLowerCase();

  // 1. Check per-app entitlement store
  const storedMap = typeof window !== 'undefined' ? readStoredPerAppEntitlements(uid) : {};
  const stored = storedMap[targetAppId];
  if (stored && stored.subscriptionStatus === 'active' && isFutureIso(stored.subscriptionExpiry)) {
    const matchesUser =
      (!uid && !email) ||
      (uid && stored.userId === uid) ||
      (email && stored.userEmail?.toLowerCase() === email);
    if (matchesUser) return stored;
  }

  // 2. Check server-synced dbState.subscriptionsRecords strictly matching targetAppId
  const dbSubs: SubscriptionRecord[] = opts?.dbState?.subscriptionsRecords || [];
  for (const s of dbSubs as any[]) {
    const sAppId = s.appId ? normalizeSubscriptionAppId(s.appId) : '';
    if (sAppId !== targetAppId) continue;
    if (s.status !== 'active' || !isFutureIso(s.expiryDate)) continue;
    const matchesIdentity =
      (uid && s.userId === uid) ||
      (email && s.userEmail && String(s.userEmail).toLowerCase() === email);
    if (matchesIdentity) {
      return {
        id: s.id,
        userId: s.userId,
        userEmail: s.userEmail,
        appId: targetAppId,
        examId: targetAppId,
        subscriptionId: s.subscriptionId || s.id,
        planId: s.planId,
        planName: s.planName,
        subscriptionStatus: 'active',
        subscriptionExpiry: s.expiryDate,
        startDate: s.startDate,
        source: s.source,
        amount: s.amount,
        currency: s.currency,
        currencySymbol: s.currencySymbol,
        contentAccessPermissions: makeDefaultPermissions(),
      };
    }
  }

  // 3. Check dbState.purchases / local aspirant_purchases strictly matching targetAppId + user identity
  const allPurchases: any[] = [
    ...((opts?.dbState?.purchases as any[]) || []),
    ...(typeof window !== 'undefined' ? safeJsonParse<any[]>(localStorage.getItem('aspirant_purchases'), []) : []),
  ];
  for (const p of allPurchases) {
    if (!p) continue;
    const pAppId = p.appId ? normalizeSubscriptionAppId(p.appId) : '';
    if (pAppId !== targetAppId) continue;
    const pStatus = String(p.planStatus || p.status || '').toLowerCase();
    const pPayStatus = String(p.paymentStatus || '').toLowerCase();
    if (pStatus !== 'active' && pPayStatus !== 'success') continue;
    if (!isFutureIso(p.expiryDate)) continue;
    const matchesIdentity =
      (uid && p.userId === uid) ||
      (email && p.email && String(p.email).toLowerCase() === email);
    if (matchesIdentity) {
      return {
        id: p.id || `ent_${targetAppId}`,
        userId: p.userId || uid || email,
        userEmail: p.email || email,
        appId: targetAppId,
        examId: targetAppId,
        subscriptionId: p.orderId || p.id,
        planId: p.planId || 'custom',
        planName: p.packageName || p.planName || 'Premium Access',
        subscriptionStatus: 'active',
        subscriptionExpiry: p.expiryDate,
        source: p.method || 'purchase',
        amount: p.amount,
        currency: p.currency,
        currencySymbol: p.currencySymbol,
        contentAccessPermissions: makeDefaultPermissions(),
      };
    }
  }

  // 4. Legacy fallback: check aspirant_active_subscription / user_subscriptions ONLY if appId matches strictly!
  if (typeof window !== 'undefined') {
    const legacyCandidates = [
      safeJsonParse<any>(localStorage.getItem(`aspirant_active_subscription_${targetAppId}`), null),
      safeJsonParse<any>(localStorage.getItem('aspirant_active_subscription'), null),
    ].filter(Boolean);

    for (const c of legacyCandidates) {
      if (!c.appId) continue; // refuse ambiguous unscoped legacy blob
      if (normalizeSubscriptionAppId(c.appId) !== targetAppId) continue;
      if (c.isActive === false) continue;
      if (!isFutureIso(c.expiryDate || c.subscriptionExpiry)) continue;
      const matchesIdentity =
        (!c.userId && !c.userEmail) ||
        (uid && c.userId === uid) ||
        (email && c.userEmail && String(c.userEmail).toLowerCase() === email);
      if (matchesIdentity) {
        return {
          id: c.id || `ent_${targetAppId}`,
          userId: c.userId || uid,
          userEmail: c.userEmail || email,
          appId: targetAppId,
          examId: targetAppId,
          subscriptionId: c.subscriptionId || c.orderId || c.id || `sub_${targetAppId}`,
          planId: c.planId || 'premium',
          planName: c.planName || 'Premium Access',
          subscriptionStatus: 'active',
          subscriptionExpiry: c.expiryDate || c.subscriptionExpiry,
          contentAccessPermissions: makeDefaultPermissions(),
        };
      }
    }

    const legacyUserSubs = safeJsonParse<any[]>(localStorage.getItem('user_subscriptions'), []);
    for (const s of legacyUserSubs) {
      if (!s || !s.appId) continue;
      if (normalizeSubscriptionAppId(s.appId) !== targetAppId) continue;
      if (s.status !== 'active' || !isFutureIso(s.expiryDate || s.endDate)) continue;
      const matchesIdentity =
        (uid && s.userId === uid) ||
        (email && s.userEmail && String(s.userEmail).toLowerCase() === email);
      if (matchesIdentity) {
        return {
          id: s.id || `ent_${targetAppId}`,
          userId: s.userId || uid,
          userEmail: s.userEmail || email,
          appId: targetAppId,
          examId: targetAppId,
          subscriptionId: s.id || `sub_${targetAppId}`,
          planId: s.planId || 'premium',
          planName: s.planName || 'Premium Access',
          subscriptionStatus: 'active',
          subscriptionExpiry: s.expiryDate || s.endDate,
          contentAccessPermissions: makeDefaultPermissions(),
        };
      }
    }
  }

  return null;
}

export function hasActiveAppSubscription(
  appId: string,
  optsOrUserId?: string | { userId?: string; userEmail?: string; dbState?: Partial<AppState> },
  legacyEmailOrState?: string | Partial<AppState>,
  legacyState?: Partial<AppState>
): boolean {
  return Boolean(getActiveAppSubscription(appId, optsOrUserId, legacyEmailOrState, legacyState));
}

export function getAllActiveSubscribedAppIds(
  optsOrUserId?: string | { userId?: string; userEmail?: string; dbState?: Partial<AppState> },
  legacyEmailOrState?: string | Partial<AppState>,
  legacyState?: Partial<AppState>
): string[] {
  const opts =
    typeof optsOrUserId === 'object' && optsOrUserId !== null
      ? optsOrUserId
      : {
          userId: typeof optsOrUserId === 'string' ? optsOrUserId : undefined,
          userEmail: typeof legacyEmailOrState === 'string' ? legacyEmailOrState : undefined,
          dbState:
            typeof legacyEmailOrState === 'object' && legacyEmailOrState !== null
              ? legacyEmailOrState
              : typeof legacyState === 'object' && legacyState !== null
              ? legacyState
              : undefined,
        };

  const activeSet = new Set<string>();
  const uid = String(opts?.userId || (typeof window !== 'undefined' ? localStorage.getItem('aspirant_user_uid') : '') || '').trim();
  const email = String(opts?.userEmail || (typeof window !== 'undefined' ? localStorage.getItem('aspirant_user_email') : '') || '')
    .trim()
    .toLowerCase();

  if (typeof window !== 'undefined') {
    const storedMap = readStoredPerAppEntitlements(uid);
    Object.values(storedMap).forEach((ent) => {
      if (ent.subscriptionStatus === 'active' && isFutureIso(ent.subscriptionExpiry)) {
        activeSet.add(normalizeSubscriptionAppId(ent.appId));
      }
    });
  }

  const dbSubs: any[] = opts?.dbState?.subscriptionsRecords || [];
  dbSubs.forEach((s) => {
    if (!s?.appId || s.status !== 'active' || !isFutureIso(s.expiryDate)) return;
    const matchesIdentity =
      (uid && s.userId === uid) ||
      (email && s.userEmail && String(s.userEmail).toLowerCase() === email);
    if (matchesIdentity) {
      activeSet.add(normalizeSubscriptionAppId(s.appId));
    }
  });

  return Array.from(activeSet);
}

export async function syncAppEntitlementsFromServer(idToken?: string): Promise<PerAppSubscriptionEntitlement[]> {
  let token = idToken && idToken.includes('.') ? idToken : '';
  if (!token) {
    token = (await getFreshFirebaseIdToken(false)) || '';
  }
  if (!token) return [];
  try {
    const res = await fetch('/api/subscriptions/my-entitlements', {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    if (!res.ok) return [];
    const data = await res.json();
    const list: PerAppSubscriptionEntitlement[] = Array.isArray(data?.entitlements) ? data.entitlements : [];
    list.forEach((ent) => {
      if (ent?.appId) saveAppEntitlement(ent);
    });
    return list;
  } catch (err) {
    console.warn('Could not sync per-app entitlements:', err);
    return [];
  }
}

export function clearLocalSubscriptionCacheOnLogout(): void {
  WORKER_TOKEN_CACHE.clear();
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem('aspirant_active_subscription');
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k) continue;
      if (k.startsWith('aspirant_active_subscription_')) {
        keysToRemove.push(k);
      }
    }
    keysToRemove.forEach((k) => localStorage.removeItem(k));
    window.dispatchEvent(new CustomEvent(ENTITLEMENTS_UPDATED_EVENT, { detail: { cleared: true } }));
  } catch {
    // ignore
  }
}

export async function requestWorkerAccessToken(appId: string, idToken: string): Promise<string | null> {
  if (!idToken || !appId) return null;
  const normAppId = normalizeSubscriptionAppId(appId);
  const cached = WORKER_TOKEN_CACHE.get(normAppId);
  if (cached && cached.expiresAt > Date.now() + 15000) {
    return cached.token;
  }
  try {
    const res = await fetch(`/api/apps/${encodeURIComponent(normAppId)}/worker-access-token`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({ appId: normAppId }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (data?.token) {
      WORKER_TOKEN_CACHE.set(normAppId, {
        token: data.token,
        expiresAt: Number(data.expiresAt) || Date.now() + 4 * 60 * 1000,
      });
      return data.token;
    }
  } catch {
    // ignore
  }
  return null;
}

// =========================================================================
// RECENTLY ACCESSED & FAVORITE EXAMS (DESKTOP 271-APP SWITCHER)
// =========================================================================
export function getRecentAppIds(): string[] {
  if (typeof window === 'undefined') return [];
  const raw = safeJsonParse<Array<{ appId: string; accessedAt: string }>>(
    localStorage.getItem(RECENT_APPS_STORAGE_KEY),
    []
  );
  return raw
    .map((item) => normalizeSubscriptionAppId(item.appId))
    .filter(Boolean);
}

export function recordRecentAppAccess(appId: string): void {
  if (typeof window === 'undefined' || !appId) return;
  const norm = normalizeSubscriptionAppId(appId);
  const raw = safeJsonParse<Array<{ appId: string; accessedAt: string }>>(
    localStorage.getItem(RECENT_APPS_STORAGE_KEY),
    []
  );
  const filtered = raw.filter((r) => normalizeSubscriptionAppId(r.appId) !== norm);
  filtered.unshift({ appId: norm, accessedAt: new Date().toISOString() });
  try {
    localStorage.setItem(RECENT_APPS_STORAGE_KEY, JSON.stringify(filtered.slice(0, 12)));
  } catch {
    // ignore quota errors
  }
}

export function getFavoriteAppIds(): string[] {
  if (typeof window === 'undefined') return [];
  return safeJsonParse<string[]>(localStorage.getItem(FAVORITE_APPS_STORAGE_KEY), []).map((id) =>
    normalizeSubscriptionAppId(id)
  );
}

export function toggleFavoriteAppId(appId: string): string[] {
  if (typeof window === 'undefined' || !appId) return [];
  const norm = normalizeSubscriptionAppId(appId);
  const current = new Set(getFavoriteAppIds());
  if (current.has(norm)) {
    current.delete(norm);
  } else {
    current.add(norm);
  }
  const updated = Array.from(current);
  try {
    localStorage.setItem(FAVORITE_APPS_STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // ignore
  }
  return updated;
}
