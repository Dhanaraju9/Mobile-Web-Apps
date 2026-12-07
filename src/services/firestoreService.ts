import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import { db, auth, OperationType, handleFirestoreError } from '../lib/firebase';
import {
  LoginCarouselConfig,
  DEFAULT_CAROUSEL_CONFIG,
  resolveCarouselConfig,
} from '../lib/carouselTransitions';

const AUTHORIZED_ADMIN_EMAIL = 'sobhadhanaraju1@gmail.com';
const CAROUSEL_CONFIGS_STORAGE_KEY = 'aspirant_carousel_configs';

function sanitizeId(raw: string | undefined | null, fallbackPrefix = 'id'): string {
  const base = String(raw || `${fallbackPrefix}_${Date.now()}`)
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 128);
  return base || `${fallbackPrefix}_${Date.now()}`;
}

function clampStr(val: unknown, maxLen: number, fallback = ''): string {
  const s = val === undefined || val === null ? fallback : String(val);
  return s.slice(0, maxLen);
}

function isCurrentUserVerifiedAdmin(): boolean {
  const u = auth.currentUser;
  return Boolean(
    u &&
      u.email &&
      u.email.toLowerCase() === AUTHORIZED_ADMIN_EMAIL.toLowerCase() &&
      u.emailVerified === true
  );
}

// ---------------------------------------------------------------------------
// 1. User Profiles & Role Synchronization
// ---------------------------------------------------------------------------
export async function syncUserProfileToFirestore(
  user: any,
  additionalData: Record<string, any> = {}
) {
  const fbUser = auth.currentUser;
  if (!fbUser || !fbUser.uid) return null;

  const userId = sanitizeId(fbUser.uid, 'user');
  const path = `users/${userId}`;
  const docRef = doc(db, 'users', userId);

  const email = clampStr(fbUser.email || user?.email || additionalData.email || 'user@example.com', 254);
  const displayName = clampStr(
    fbUser.displayName || user?.displayName || additionalData.displayName || email.split('@')[0] || 'Aspirant',
    120
  );
  const phoneNumber = clampStr(
    fbUser.phoneNumber || user?.phoneNumber || additionalData.phoneNumber || '',
    32
  );

  try {
    const existingSnap = await getDoc(docRef);
    if (existingSnap.exists()) {
      await updateDoc(docRef, {
        displayName,
        phoneNumber,
        updatedAt: serverTimestamp(),
      });
      const updatedSnap = await getDoc(docRef);
      return { id: userId, ...updatedSnap.data() };
    } else {
      const payload = {
        uid: userId,
        email,
        displayName,
        phoneNumber,
        role: 'student',
        isPremium: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(docRef, payload);
      return { id: userId, ...payload };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function getUserProfileFromFirestore(userId: string) {
  if (!auth.currentUser) return null;
  const cleanId = sanitizeId(userId, 'user');
  const path = `users/${cleanId}`;
  try {
    const snap = await getDoc(doc(db, 'users', cleanId));
    if (!snap.exists()) return null;
    return { id: snap.id, ...snap.data() };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

// ---------------------------------------------------------------------------
// 2. Questions / MCQs Cloud Persistence
// ---------------------------------------------------------------------------
export async function fetchQuestionsFromFirestore(filter?: {
  appId?: string;
  subjectId?: string;
  unitId?: string;
  topicId?: string;
  subtopic?: string;
}) {
  if (!auth.currentUser) return [];
  const path = 'questions';
  try {
    const constraints: any[] = [where('status', '==', 'active')];
    if (filter?.appId) constraints.push(where('appId', '==', sanitizeId(filter.appId)));
    if (filter?.subjectId) constraints.push(where('subjectId', '==', clampStr(filter.subjectId, 128)));
    if (filter?.unitId) constraints.push(where('unitId', '==', clampStr(filter.unitId, 128)));
    if (filter?.topicId) constraints.push(where('topicId', '==', clampStr(filter.topicId, 128)));

    const q = query(collection(db, path), ...constraints, limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}


export async function fetchAllQuestionsPubliclyFromFirestore() {
  const path = 'questions';
  try {
    const snap = await getDocs(collection(db, path));
    if (!snap.empty) {
      return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    }
  } catch (error) {
    // silent fallback
  }
  return [];
}

export async function bulkUploadQuestionsToFirestore(questions: any[]) {
  if (!auth.currentUser || !isCurrentUserVerifiedAdmin() || !questions.length) return true;
  const path = 'questions';
  try {
    const batch = writeBatch(db);
    questions.slice(0, 400).forEach((q) => {
      const qId = sanitizeId(q.id || `q_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`, 'q');
      const ref = doc(db, path, qId);
      batch.set(ref, {
        id: qId,
        appId: sanitizeId(q.appId || 'all', 'all'),
        subjectId: clampStr(q.subjectId || '', 128),
        unitId: clampStr(q.unitId || '', 128),
        topicId: clampStr(q.topicId || '', 128),
        subtopic: clampStr(q.subtopic || 'General Practice', 240),
        questionText: clampStr(q.questionText || q.question || 'Question', 4000),
        options:
          q.options && typeof q.options === 'object' && !Array.isArray(q.options)
            ? {
                A: clampStr(q.options.A || '', 800),
                B: clampStr(q.options.B || '', 800),
                C: clampStr(q.options.C || '', 800),
                D: clampStr(q.options.D || '', 800),
              }
            : { A: '', B: '', C: '', D: '' },
        correctOption: ['A', 'B', 'C', 'D'].includes(String(q.correctOption))
          ? String(q.correctOption)
          : 'A',
        explanation: clampStr(q.explanation || '', 8000),
        category: ['prelims', 'mains', 'both'].includes(String(q.category)) ? String(q.category) : 'both',
        language: clampStr(q.language || 'en', 16),
        status: 'active',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
    await batch.commit();
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ---------------------------------------------------------------------------
// 3. Current Affairs Compendiums
// ---------------------------------------------------------------------------
export async function fetchCurrentAffairsFromFirestore(appId?: string) {
  if (!auth.currentUser) return [];
  const path = 'current_affairs';
  try {
    const q = query(collection(db, path), where('status', '==', 'published'), limit(150));
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => ({ id: d.id, ...d.data() })) as any[];
    if (!appId) return items;
    return items.filter(
      (item) => !Array.isArray(item.appIds) || item.appIds.includes('all') || item.appIds.includes(appId)
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveCurrentAffairToFirestore(item: {
  id?: string;
  appId: string;
  month: string;
  title: string;
  summary?: string;
  content: string;
  category?: string;
  language?: string;
  publishedDate: string;
}) {
  const docId = sanitizeId(item.id || `ca_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`, 'ca');
  if (!auth.currentUser || !isCurrentUserVerifiedAdmin()) return docId;

  const path = `current_affairs/${docId}`;
  try {
    await setDoc(doc(db, 'current_affairs', docId), {
      id: docId,
      appIds: [sanitizeId(item.appId || 'all', 'all')],
      month: clampStr(item.month || 'General', 64),
      title: clampStr(item.title || 'Current Affair', 300),
      summary: clampStr(item.summary || item.content || '', 1500),
      content: clampStr(item.content || item.title || '', 15000),
      category: clampStr(item.category || 'national', 64),
      language: clampStr(item.language || 'en', 16),
      publishedDate: clampStr(item.publishedDate || new Date().toISOString(), 64),
      status: 'published',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// ---------------------------------------------------------------------------
// 4. Mock Tests & Test Attempts
// ---------------------------------------------------------------------------
export async function fetchMockTestsFromFirestore(appId?: string, userId?: string) {
  const fbUid = auth.currentUser?.uid;
  if (!fbUid) return [];

  const path = 'mock_tests';
  try {
    const officialQuery = query(collection(db, path), where('isOfficial', '==', true), limit(100));
    const userQuery = query(collection(db, path), where('creatorUserId', '==', sanitizeId(fbUid)), limit(100));

    const [officialSnap, userSnap] = await Promise.all([getDocs(officialQuery), getDocs(userQuery)]);

    const combined = new Map<string, any>();
    officialSnap.docs.forEach((d) => combined.set(d.id, { id: d.id, ...d.data() }));
    userSnap.docs.forEach((d) => combined.set(d.id, { id: d.id, ...d.data() }));

    return Array.from(combined.values()).filter((t) => {
      if (appId && t.appId && t.appId !== appId && t.appId !== 'all') return false;
      if (userId && !t.isOfficial && t.creatorUserId !== fbUid && t.creatorUserId !== userId) return false;
      return true;
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveMockTestToFirestore(mockTest: any) {
  const fbUid = auth.currentUser?.uid;
  const docId = sanitizeId(mockTest.id || `mt_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`, 'mt');
  if (!fbUid) return mockTest;

  const isAdmin = isCurrentUserVerifiedAdmin();
  const isOfficial = isAdmin ? Boolean(mockTest.isOfficial) : false;
  const creatorType = isAdmin && (mockTest.creatorType === 'admin' || mockTest.creatorType === 'system')
    ? mockTest.creatorType
    : 'user';

  const sanitizedQuestions = Array.isArray(mockTest.questions)
    ? mockTest.questions.slice(0, 200).map((q: any) => ({
        id: sanitizeId(q.id, 'q'),
        appId: sanitizeId(q.appId || mockTest.appId || 'all', 'all'),
        subjectId: clampStr(q.subjectId || '', 128),
        unitId: clampStr(q.unitId || '', 128),
        topicId: clampStr(q.topicId || '', 128),
        subtopic: clampStr(q.subtopic || '', 240),
        questionText: clampStr(q.questionText || '', 4000),
        options: {
          A: clampStr(q.options?.A || '', 800),
          B: clampStr(q.options?.B || '', 800),
          C: clampStr(q.options?.C || '', 800),
          D: clampStr(q.options?.D || '', 800),
        },
        correctOption: ['A', 'B', 'C', 'D'].includes(String(q.correctOption)) ? String(q.correctOption) : 'A',
        explanation: clampStr(q.explanation || '', 4000),
        ...(q.sectionId ? { sectionId: clampStr(q.sectionId, 128) } : {}),
        ...(q.sectionName ? { sectionName: clampStr(q.sectionName, 160) } : {}),
      }))
    : [];

  const sanitizeSubjectConfigs = (list: any) =>
    Array.isArray(list)
      ? list.slice(0, 50).map((s: any) => ({
          subjectId: clampStr(s?.subjectId || '', 128),
          subjectName: clampStr(s?.subjectName || '', 160),
          unitIds: Array.isArray(s?.unitIds) ? s.unitIds.slice(0, 100).map((id: any) => clampStr(id, 128)) : [],
          topicIds: Array.isArray(s?.topicIds) ? s.topicIds.slice(0, 200).map((id: any) => clampStr(id, 128)) : [],
          questionCount: Math.max(1, Number(s?.questionCount || 1)),
        }))
      : [];

  const sanitizeCaConfig = (ca: any) =>
    ca && typeof ca === 'object'
      ? {
          months: Array.isArray(ca.months) ? ca.months.slice(0, 36).map((m: any) => clampStr(m, 64)) : [],
          categories: Array.isArray(ca.categories) ? ca.categories.slice(0, 36).map((c: any) => clampStr(c, 64)) : [],
          totalCaQuestions: Math.max(0, Number(ca.totalCaQuestions || 0)),
        }
      : { months: [], categories: [], totalCaQuestions: 0 };

  const sanitizeSections = (list: any) =>
    Array.isArray(list)
      ? list.slice(0, 25).map((sec: any, idx: number) => ({
          id: clampStr(sec?.id || `sec_${idx + 1}`, 128),
          sectionName: clampStr(sec?.sectionName || `Section ${idx + 1}`, 160),
          questionCount: Math.max(1, Number(sec?.questionCount || 1)),
          subjects: sanitizeSubjectConfigs(sec?.subjects),
          caConfig: sanitizeCaConfig(sec?.caConfig),
        }))
      : [];

  const qIds = Array.isArray(mockTest.questionIds)
    ? mockTest.questionIds.slice(0, 200).map((id: any) => sanitizeId(String(id), 'q'))
    : sanitizedQuestions.map((q: any) => q.id);

  const path = `mock_tests/${docId}`;
  const ref = doc(db, 'mock_tests', docId);

  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        title: clampStr(mockTest.title || 'Custom Mock Test', 200),
        description: clampStr(mockTest.description || '', 600),
        status: ['draft', 'published', 'unpublished', 'archived', 'disabled'].includes(String(mockTest.status))
          ? String(mockTest.status)
          : 'published',
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id: docId,
        appId: sanitizeId(mockTest.appId || 'all', 'all'),
        title: clampStr(mockTest.title || 'Custom Mock Test', 200),
        description: clampStr(mockTest.description || '', 600),
        creatorType,
        creatorUserId: sanitizeId(fbUid),
        isOfficial,
        status: ['draft', 'published', 'unpublished', 'archived', 'disabled'].includes(String(mockTest.status))
          ? String(mockTest.status)
          : 'published',
        durationMinutes: Math.max(1, Math.min(600, Number(mockTest.durationMinutes || 30))),
        questionsCount: Math.max(0, Math.min(200, Number(mockTest.questionsCount || qIds.length || 0))),
        totalMarks: Math.max(0, Number(mockTest.totalMarks || 0)),
        positiveMarks: Math.max(0, Number(mockTest.positiveMarks || 1)),
        negativeMarks: Math.max(0, Number(mockTest.negativeMarks || 0)),
        config: mockTest.config && typeof mockTest.config === 'object' ? {
          testType: clampStr(mockTest.config.testType || 'custom_mixed', 64),
          stage: ['prelims', 'mains', 'both'].includes(String(mockTest.config.stage)) ? mockTest.config.stage : 'prelims',
          useCustomSections: Boolean(mockTest.config.useCustomSections),
          difficulty: ['easy', 'medium', 'hard', 'mixed'].includes(String(mockTest.config.difficulty)) ? mockTest.config.difficulty : 'mixed',
          questionCount: Math.max(1, Number(mockTest.config.questionCount || qIds.length || 1)),
          durationMinutes: Math.max(1, Number(mockTest.config.durationMinutes || 30)),
          totalMarks: Math.max(0, Number(mockTest.config.totalMarks || 0)),
          positiveMarks: Math.max(0, Number(mockTest.config.positiveMarks || 1)),
          negativeMarks: Math.max(0, Number(mockTest.config.negativeMarks || 0)),
          subjects: sanitizeSubjectConfigs(mockTest.config.subjects),
          caConfig: sanitizeCaConfig(mockTest.config.caConfig),
          sections: sanitizeSections(mockTest.config.sections),
        } : {},
        questionIds: qIds,
        questions: sanitizedQuestions,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return mockTest;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteMockTestFromFirestore(testId: string) {
  if (!auth.currentUser) return true;
  const cleanId = sanitizeId(testId);
  const path = `mock_tests/${cleanId}`;
  try {
    await deleteDoc(doc(db, 'mock_tests', cleanId));
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveMockTestAttemptToFirestore(attempt: any) {
  const fbUid = auth.currentUser?.uid;
  const docId = sanitizeId(attempt.id || `mta_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`, 'mta');
  if (!fbUid) return attempt;

  const path = `mock_test_attempts/${docId}`;
  const ref = doc(db, 'mock_test_attempts', docId);
  const status = ['in_progress', 'completed', 'submitted', 'abandoned'].includes(String(attempt.status))
    ? String(attempt.status)
    : 'completed';

  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        answers: attempt.answers && typeof attempt.answers === 'object' ? attempt.answers : {},
        timeSpentSeconds: Math.max(0, Number(attempt.timeSpentSeconds || 0)),
        attemptedCount: Math.max(0, Number(attempt.attemptedCount || 0)),
        correctCount: Math.max(0, Number(attempt.correctCount || 0)),
        incorrectCount: Math.max(0, Number(attempt.incorrectCount || 0)),
        unattemptedCount: Math.max(0, Number(attempt.unattemptedCount || 0)),
        score: Number(attempt.score || 0),
        accuracyPercentage: Number(attempt.accuracyPercentage || 0),
        percentage: Number(attempt.percentage || 0),
        positiveMarksAwarded: Number(attempt.positiveMarksAwarded || 0),
        negativeMarksDeducted: Number(attempt.negativeMarksDeducted || 0),
        status,
        completedAt: clampStr(attempt.completedAt || new Date().toISOString(), 64),
        passed: Boolean(attempt.passed),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id: docId,
        mockTestId: sanitizeId(attempt.mockTestId || attempt.testId || 'mt_custom', 'mt'),
        mockTestTitle: clampStr(attempt.mockTestTitle || 'Mock Test', 200),
        appId: sanitizeId(attempt.appId || 'all', 'all'),
        userId: sanitizeId(fbUid),
        status,
        answers: attempt.answers && typeof attempt.answers === 'object' ? attempt.answers : {},
        timeSpentSeconds: Math.max(0, Number(attempt.timeSpentSeconds || 0)),
        totalQuestions: Math.max(0, Number(attempt.totalQuestions || 0)),
        attemptedCount: Math.max(0, Number(attempt.attemptedCount || 0)),
        correctCount: Math.max(0, Number(attempt.correctCount || 0)),
        incorrectCount: Math.max(0, Number(attempt.incorrectCount || 0)),
        unattemptedCount: Math.max(0, Number(attempt.unattemptedCount || 0)),
        score: Number(attempt.score || 0),
        accuracyPercentage: Number(attempt.accuracyPercentage || attempt.accuracy || 0),
        maxMarks: Number(attempt.maxMarks || attempt.totalMarks || 100),
        percentage: Number(attempt.percentage || 0),
        positiveMarksAwarded: Number(attempt.positiveMarksAwarded || 0),
        negativeMarksDeducted: Number(attempt.negativeMarksDeducted || 0),
        passed: Boolean(attempt.passed),
        startedAt: clampStr(attempt.startedAt || new Date().toISOString(), 64),
        completedAt: clampStr(attempt.completedAt || new Date().toISOString(), 64),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return attempt;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchMockTestAttemptsFromFirestore(_userId?: string, appId?: string) {
  const fbUid = auth.currentUser?.uid;
  if (!fbUid) return [];

  const path = 'mock_test_attempts';
  try {
    const q = query(collection(db, path), where('userId', '==', sanitizeId(fbUid)), limit(100));
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => ({ id: d.id, ...d.data() })) as any[];
    if (!appId) return items;
    return items.filter((a) => !a.appId || a.appId === appId || a.appId === 'all');
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

// ---------------------------------------------------------------------------
// 5. Bookmarks & Saved Drills
// ---------------------------------------------------------------------------
export async function fetchBookmarksFromFirestore(_userId: string, appId?: string) {
  const fbUid = auth.currentUser?.uid;
  if (!fbUid) return [];

  const path = 'bookmarks';
  try {
    const q = query(collection(db, path), where('userId', '==', sanitizeId(fbUid)), limit(250));
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => ({ id: d.id, ...d.data() })) as any[];
    const mapped = items.map((row) => {
      const { content, ...rest } = row;
      const unpacked = content && typeof content === 'object' ? content : {};
      return {
        ...unpacked,
        ...rest,
        id: row.id,
        userId: row.userId,
        appId: row.appId,
        itemType: row.itemType,
        itemId: row.itemId,
        notes: typeof row.notes === 'string' ? row.notes : (typeof unpacked.notes === 'string' ? unpacked.notes : ''),
        collections: Array.isArray(unpacked.collections) ? unpacked.collections : [],
        createdAt:
          typeof row.createdAt === 'string'
            ? row.createdAt
            : row.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
        updatedAt:
          typeof row.updatedAt === 'string'
            ? row.updatedAt
            : row.updatedAt?.toDate?.()?.toISOString?.() || undefined,
      };
    });

    if (!appId) return mapped;
    return mapped.filter((b) => !b.appId || b.appId === appId || b.appId === 'all');
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveBookmarkToFirestore(bookmark: any) {
  const fbUid = auth.currentUser?.uid;
  if (!fbUid) return bookmark;

  const docId = sanitizeId(
    bookmark.id || `${fbUid}_${bookmark.itemType}_${bookmark.itemId}`,
    'bm'
  );
  const path = `bookmarks/${docId}`;
  const ref = doc(db, 'bookmarks', docId);
  const itemType = bookmark.itemType === 'current_affairs' ? 'current_affairs' : 'mcq';

  try {
    const existing = await getDoc(ref);
    const cleanCollections = Array.isArray(bookmark.collections)
      ? bookmark.collections.filter((c: any) => typeof c === 'string' && c.trim().length > 0).slice(0, 30)
      : [];

    const contentPayload: Record<string, any> = {
      question: bookmark.question || null,
      currentAffairs: bookmark.currentAffairs || null,
      examName: clampStr(bookmark.examName || '', 120),
      subjectId: clampStr(bookmark.subjectId || '', 120),
      subjectName: clampStr(bookmark.subjectName || '', 160),
      unitId: clampStr(bookmark.unitId || '', 120),
      unitName: clampStr(bookmark.unitName || '', 160),
      topicId: clampStr(bookmark.topicId || '', 120),
      topicName: clampStr(bookmark.topicName || '', 160),
      month: clampStr(bookmark.month || '', 60),
      category: clampStr(bookmark.category || '', 80),
      difficulty: bookmark.difficulty || '',
      collections: cleanCollections,
      revisionStatus: bookmark.revisionStatus || 'none',
      attemptStatus: bookmark.attemptStatus || 'unattempted',
      lastUserAnswer: bookmark.lastUserAnswer || '',
      attemptCount: Number(bookmark.attemptCount || 0),
      correctCount: Number(bookmark.correctCount || 0),
      wrongCount: Number(bookmark.wrongCount || 0),
      revisionCount: Number(bookmark.revisionCount || 0),
      lastRevisedAt: clampStr(bookmark.lastRevisedAt || '', 64),
    };

    const title = clampStr(
      bookmark.title ||
        bookmark.question?.questionText ||
        bookmark.currentAffairs?.title ||
        'Saved Bookmark',
      300
    );

    if (existing.exists()) {
      await updateDoc(ref, {
        title,
        notes: clampStr(bookmark.notes || '', 2000),
        content: contentPayload,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id: docId,
        userId: sanitizeId(fbUid),
        appId: sanitizeId(bookmark.appId || 'all', 'all'),
        itemType,
        itemId: sanitizeId(bookmark.itemId, 'item'),
        title,
        notes: clampStr(bookmark.notes || '', 2000),
        content: contentPayload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return bookmark;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteBookmarkFromFirestore(id: string) {
  if (!auth.currentUser) return true;
  const cleanId = sanitizeId(id, 'bm');
  const path = `bookmarks/${cleanId}`;
  try {
    await deleteDoc(doc(db, 'bookmarks', cleanId));
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------------------------------------------------------------------------
// 6. Purchases & Subscription Validation
// ---------------------------------------------------------------------------
export async function recordPurchaseInFirestore(purchase: Record<string, any>) {
  const purchaseId = sanitizeId(purchase.orderId || purchase.id || `pur_${Date.now()}`, 'pur');
  const fbUid = auth.currentUser?.uid;
  if (!fbUid) return purchaseId;

  const path = `purchases/${purchaseId}`;
  const validStatus = ['pending', 'completed', 'failed', 'refunded'].includes(String(purchase.status || purchase.paymentStatus))
    ? String(purchase.status || purchase.paymentStatus)
    : 'completed';

  try {
    await setDoc(doc(db, 'purchases', purchaseId), {
      id: purchaseId,
      userId: sanitizeId(fbUid),
      appId: sanitizeId(purchase.appId || 'all', 'all'),
      orderId: sanitizeId(purchase.orderId || purchase.razorpay_order_id || purchaseId, 'ord'),
      paymentId: clampStr(purchase.paymentId || purchase.transactionId || purchase.razorpay_payment_id || '', 128),
      planId: sanitizeId(purchase.planId || 'sub-1', 'plan'),
      planName: clampStr(purchase.planName || purchase.packageName || '1 Month Starter', 120),
      amount: Math.max(0, Number(purchase.amount || 0)),
      currency: clampStr(purchase.currency || 'INR', 8),
      status: validStatus === 'success' ? 'completed' : validStatus,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return purchaseId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchUserPurchasesFromFirestore(_userId: string) {
  const fbUid = auth.currentUser?.uid;
  if (!fbUid) return [];

  const path = 'purchases';
  try {
    const q = query(collection(db, path), where('userId', '==', sanitizeId(fbUid)), orderBy('createdAt', 'desc'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

// ---------------------------------------------------------------------------
// 7. Exam Apps & Syllabus Management
// ---------------------------------------------------------------------------
export async function syncAppToFirestore(appData: any) {
  if (!appData || !appData.id) return null;
  if (!auth.currentUser || !isCurrentUserVerifiedAdmin()) return appData;

  const appId = sanitizeId(appData.id, 'app');
  const path = `apps/${appId}`;
  const ref = doc(db, 'apps', appId);

  try {
    const existing = await getDoc(ref);
    const syllabus = Array.isArray(appData.syllabus) ? appData.syllabus.slice(0, 100) : [];
    if (existing.exists()) {
      await updateDoc(ref, {
        name: clampStr(appData.name || 'Exam App', 160),
        packageName: clampStr(appData.packageName || '', 160),
        state: clampStr(appData.state || appData.stateName || '', 100),
        isActive: appData.isActive !== false,
        syllabus,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id: appId,
        name: clampStr(appData.name || 'Exam App', 160),
        packageName: clampStr(appData.packageName || '', 160),
        state: clampStr(appData.state || appData.stateName || '', 100),
        isActive: appData.isActive !== false,
        syllabus,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return appData;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchAppsFromFirestore() {
  if (!auth.currentUser) return [];
  const path = 'apps';
  try {
    const q = query(collection(db, path), where('isActive', '==', true), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

// ---------------------------------------------------------------------------
// 8. Posters, Banners & Home Promotions
// ---------------------------------------------------------------------------
export async function savePosterToFirestore(poster: any) {
  const docId = sanitizeId(poster.id || `poster_${Date.now()}`, 'poster');
  if (!auth.currentUser || !isCurrentUserVerifiedAdmin()) return poster;

  const path = `posters/${docId}`;
  const ref = doc(db, 'posters', docId);
  try {
    const existing = await getDoc(ref);
    const payload = {
      id: docId,
      appIds: Array.isArray(poster.appIds) ? poster.appIds.slice(0, 50) : ['all'],
      title: clampStr(poster.title || 'Announcement', 200),
      subtitle: clampStr(poster.subtitle || '', 300),
      badge: clampStr(poster.badge || '', 60),
      imageUrl: clampStr(poster.imageUrl || '', 1000),
      targetType: clampStr(poster.targetType || 'prelims', 40),
      ctaText: clampStr(poster.ctaText || '', 80),
      position: ['home-banner', 'home-carousel', 'sidebar'].includes(String(poster.position))
        ? String(poster.position)
        : 'home-banner',
      status: ['draft', 'scheduled', 'active', 'expired', 'disabled'].includes(String(poster.status))
        ? String(poster.status)
        : 'active',
      startDate: clampStr(poster.startDate || new Date().toISOString(), 64),
      endDate: clampStr(poster.endDate || '', 64),
      updatedAt: serverTimestamp(),
    };
    if (existing.exists()) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, { ...payload, createdAt: serverTimestamp() });
    }
    return poster;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchPostersFromFirestore(appId?: string) {
  if (!auth.currentUser) return [];
  const path = 'posters';
  try {
    const q = query(collection(db, path), where('status', '==', 'active'), limit(50));
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => ({ id: d.id, ...d.data() })) as any[];
    if (!appId) return items;
    return items.filter((p) => {
      const appIds = p.appIds || [];
      return appIds.includes('all') || appIds.includes(appId);
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

// ---------------------------------------------------------------------------
// 9. Admin Audit Logging
// ---------------------------------------------------------------------------
export async function recordAuditLogToFirestore(log: any) {
  const docId = sanitizeId(log.id || `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`, 'log');
  if (!auth.currentUser || !isCurrentUserVerifiedAdmin()) return log;

  const path = `audit_logs/${docId}`;
  try {
    await setDoc(doc(db, 'audit_logs', docId), {
      id: docId,
      adminUid: sanitizeId(auth.currentUser.uid, 'admin'),
      adminEmail: clampStr(auth.currentUser.email || log.adminEmail || AUTHORIZED_ADMIN_EMAIL, 254),
      action: clampStr(log.action || 'ADMIN_ACTION', 100),
      targetId: clampStr(log.targetId || '', 128),
      targetType: clampStr(log.targetType || 'app', 64),
      details: clampStr(log.details || '', 2000),
      createdAt: serverTimestamp(),
    });
    return log;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchAuditLogsFromFirestore() {
  if (!auth.currentUser || !isCurrentUserVerifiedAdmin()) return [];
  const path = 'audit_logs';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(150));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

// ---------------------------------------------------------------------------
// 10. Login Carousel Transitions Configuration Management
// ---------------------------------------------------------------------------
export async function fetchLoginCarouselConfigsFromFirestore(): Promise<LoginCarouselConfig[]> {
  const cached = localStorage.getItem(CAROUSEL_CONFIGS_STORAGE_KEY);
  let localList: LoginCarouselConfig[] = [];
  if (cached) {
    try {
      localList = JSON.parse(cached);
    } catch {
      // ignore parse errors
    }
  }
  if (!localList || localList.length === 0) {
    localList = [DEFAULT_CAROUSEL_CONFIG];
  }

  if (!auth.currentUser) {
    return localList;
  }

  const path = 'login_carousel_configs';
  try {
    const q = query(collection(db, path), where('is_active', '==', true), limit(50));
    const snap = await getDocs(q);
    if (snap.empty) return localList;

    const formatted: LoginCarouselConfig[] = snap.docs.map((d) => {
      const row = d.data() as any;
      return {
        id: d.id,
        scope_type: row.scope_type,
        app_ids: Array.isArray(row.app_ids) ? row.app_ids : ['all'],
        transition_style: row.transition_style,
        transition_duration: Number(row.transition_duration) || 600,
        speed_preset: row.speed_preset || 'normal',
        autoplay_enabled: Boolean(row.autoplay_enabled),
        autoplay_interval: Number(row.autoplay_interval) || 4500,
        transition_direction: row.transition_direction || 'left',
        infinite_loop: row.infinite_loop !== false,
        pause_on_interaction: row.pause_on_interaction !== false,
        reduce_motion_support: row.reduce_motion_support !== false,
        is_active: row.is_active !== false,
        created_at:
          typeof row.createdAt === 'string'
            ? row.createdAt
            : row.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
        updated_at:
          typeof row.updatedAt === 'string'
            ? row.updatedAt
            : row.updatedAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
      };
    });

    localStorage.setItem(CAROUSEL_CONFIGS_STORAGE_KEY, JSON.stringify(formatted));
    return formatted;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveLoginCarouselConfigToFirestore(
  config: LoginCarouselConfig
): Promise<LoginCarouselConfig> {
  const id = sanitizeId(config.id || `carousel_${Date.now()}`, 'carousel');
  const now = new Date().toISOString();

  const formattedConfig: LoginCarouselConfig = {
    ...config,
    id,
    created_at: config.created_at || now,
    updated_at: now,
  };

  try {
    const cached = localStorage.getItem(CAROUSEL_CONFIGS_STORAGE_KEY);
    const list: LoginCarouselConfig[] = cached ? JSON.parse(cached) : [];
    const existingIdx = list.findIndex((c) => c.id === id);
    if (existingIdx >= 0) {
      list[existingIdx] = formattedConfig;
    } else {
      list.unshift(formattedConfig);
    }
    localStorage.setItem(CAROUSEL_CONFIGS_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // ignore storage quota errors
  }

  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('aspirant_carousel_config_updated', { detail: formattedConfig })
    );
  }

  if (!auth.currentUser || !isCurrentUserVerifiedAdmin()) {
    return formattedConfig;
  }

  const path = `login_carousel_configs/${id}`;
  const ref = doc(db, 'login_carousel_configs', id);
  try {
    const existing = await getDoc(ref);
    const payload = {
      id,
      scope_type: clampStr(formattedConfig.scope_type, 40),
      app_ids: Array.isArray(formattedConfig.app_ids) ? formattedConfig.app_ids.slice(0, 50) : ['all'],
      transition_style: clampStr(formattedConfig.transition_style, 40),
      transition_duration: Math.max(100, Number(formattedConfig.transition_duration || 600)),
      speed_preset: clampStr(formattedConfig.speed_preset || 'normal', 24),
      autoplay_enabled: Boolean(formattedConfig.autoplay_enabled),
      autoplay_interval: Math.max(500, Number(formattedConfig.autoplay_interval || 4500)),
      transition_direction: clampStr(formattedConfig.transition_direction || 'left', 16),
      infinite_loop: formattedConfig.infinite_loop !== false,
      pause_on_interaction: formattedConfig.pause_on_interaction !== false,
      reduce_motion_support: formattedConfig.reduce_motion_support !== false,
      is_active: formattedConfig.is_active !== false,
      updatedAt: serverTimestamp(),
    };
    if (existing.exists()) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, { ...payload, createdAt: serverTimestamp() });
    }
    return formattedConfig;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteLoginCarouselConfigFromFirestore(id: string): Promise<boolean> {
  try {
    const cached = localStorage.getItem(CAROUSEL_CONFIGS_STORAGE_KEY);
    if (cached) {
      const list: LoginCarouselConfig[] = JSON.parse(cached);
      localStorage.setItem(CAROUSEL_CONFIGS_STORAGE_KEY, JSON.stringify(list.filter((c) => c.id !== id)));
    }
  } catch {
    // ignore
  }

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('aspirant_carousel_config_deleted', { detail: { id } }));
  }

  if (!auth.currentUser || !isCurrentUserVerifiedAdmin()) return true;

  const cleanId = sanitizeId(id, 'carousel');
  const path = `login_carousel_configs/${cleanId}`;
  try {
    await deleteDoc(doc(db, 'login_carousel_configs', cleanId));
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function getResolvedCarouselConfig(
  appId: string,
  configs?: LoginCarouselConfig[]
): LoginCarouselConfig {
  let list = configs;
  if (!list) {
    const cached = localStorage.getItem(CAROUSEL_CONFIGS_STORAGE_KEY);
    if (cached) {
      try {
        list = JSON.parse(cached);
      } catch {
        // ignore
      }
    }
  }
  return resolveCarouselConfig(appId, list || []);
}

// ---------------------------------------------------------------------------
// 11. Live Content Versions (Cloudflare R2 Manifest Pointers)
// ---------------------------------------------------------------------------
export interface ContentVersionRecord {
  id: string;
  appId: string;
  version: number;
  mcqJsonKey: string;
  mcqJsonUrl: string;
  questionCount?: number;
  assetsManifestUrl?: string;
  notes?: string;
  isActive: boolean;
  updatedBy: string;
  createdAt?: string;
  updatedAt?: string;
}

export async function fetchContentVersionFromFirestore(
  appId: string
): Promise<ContentVersionRecord | null> {
  if (!auth.currentUser) return null;
  const cleanAppId = sanitizeId(appId, 'app');
  const path = `content_versions/${cleanAppId}`;
  try {
    const snap = await getDoc(doc(db, 'content_versions', cleanAppId));
    if (!snap.exists()) return null;
    const row = snap.data() as any;
    return {
      id: snap.id,
      appId: row.appId || cleanAppId,
      version: Number(row.version) || 1,
      mcqJsonKey: String(row.mcqJsonKey || ''),
      mcqJsonUrl: String(row.mcqJsonUrl || ''),
      questionCount: typeof row.questionCount === 'number' ? row.questionCount : undefined,
      assetsManifestUrl: row.assetsManifestUrl ? String(row.assetsManifestUrl) : undefined,
      notes: row.notes ? String(row.notes) : undefined,
      isActive: row.isActive !== false,
      updatedBy: String(row.updatedBy || ''),
      createdAt:
        typeof row.createdAt === 'string'
          ? row.createdAt
          : row.createdAt?.toDate?.()?.toISOString?.(),
      updatedAt:
        typeof row.updatedAt === 'string'
          ? row.updatedAt
          : row.updatedAt?.toDate?.()?.toISOString?.(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveContentVersionToFirestore(params: {
  appId: string;
  version: number;
  mcqJsonKey: string;
  mcqJsonUrl: string;
  questionCount?: number;
  assetsManifestUrl?: string;
  notes?: string;
  isActive?: boolean;
}): Promise<ContentVersionRecord | null> {
  if (!auth.currentUser || !isCurrentUserVerifiedAdmin()) return null;
  const cleanAppId = sanitizeId(params.appId, 'app');
  const path = `content_versions/${cleanAppId}`;
  const ref = doc(db, 'content_versions', cleanAppId);

  try {
    const existing = await getDoc(ref);
    const existingVersion = existing.exists() ? Number(existing.data()?.version || 0) : 0;
    const nextVersion = Math.max(1, Number(params.version) || 1, existingVersion);
    const updatedBy = clampStr(
      auth.currentUser.email || AUTHORIZED_ADMIN_EMAIL,
      254
    );

    const payload: Record<string, any> = {
      id: cleanAppId,
      appId: cleanAppId,
      version: nextVersion,
      mcqJsonKey: clampStr(params.mcqJsonKey, 256),
      mcqJsonUrl: clampStr(params.mcqJsonUrl, 1000),
      isActive: params.isActive !== false,
      updatedBy,
      updatedAt: serverTimestamp(),
    };

    if (typeof params.questionCount === 'number' && params.questionCount >= 0) {
      payload.questionCount = Math.floor(params.questionCount);
    }
    if (params.assetsManifestUrl) {
      payload.assetsManifestUrl = clampStr(params.assetsManifestUrl, 1000);
    }
    if (params.notes) {
      payload.notes = clampStr(params.notes, 500);
    }

    if (existing.exists()) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, { ...payload, createdAt: serverTimestamp() });
    }

    return {
      id: cleanAppId,
      appId: cleanAppId,
      version: nextVersion,
      mcqJsonKey: payload.mcqJsonKey,
      mcqJsonUrl: payload.mcqJsonUrl,
      questionCount: payload.questionCount,
      assetsManifestUrl: payload.assetsManifestUrl,
      notes: payload.notes,
      isActive: payload.isActive,
      updatedBy,
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
