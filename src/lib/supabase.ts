/**
 * Firebase Authentication Bridge (preserving existing exported auth wrapper symbols)
 */
import {
  User,
  AuthCredential,
  GoogleAuthProvider,
  fetchSignInMethodsForEmail,
  linkWithCredential,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut as firebaseSignOut,
  onAuthStateChanged,
  updateProfile,
} from 'firebase/auth';
import { auth as firebaseAuth, googleProvider } from './firebase';

export const supabaseUrl = '';
export const supabaseAnonKey = '';
export const isSupabaseConfigured = false;
export const supabase: any = null;

export const AUTHORIZED_ADMIN_EMAIL = 'sobhadhanaraju1@gmail.com';

// Holds a pending OAuth credential when user hits auth/account-exists-with-different-credential
// so signing in with Email/Password once automatically links Google to the exact same UID.
let pendingOAuthLinkCredential: { email: string; credential: AuthCredential } | null = null;

export interface SupabaseAuthUser {
  uid: string;
  id: string;
  email: string | null;
  displayName: string | null;
  phoneNumber: string | null;
  photoURL: string | null;
  emailVerified: boolean;
  isAnonymous: boolean;
  role?: string;
  isPremium?: boolean;
  metadata?: {
    creationTime?: string;
    lastSignInTime?: string;
  };
  getIdToken: (forceRefresh?: boolean) => Promise<string>;
  delete?: () => Promise<void>;
  reload?: () => Promise<void>;
  toJSON?: () => object;
}

export interface SupabaseAuthCredential {
  user: SupabaseAuthUser;
  session?: any;
}

export function toAuthUser(user: User | any): SupabaseAuthUser | null {
  if (!user) return null;
  const uid = user.uid || user.id;
  if (!uid) return null;

  const email = user.email || null;
  const emailVerified = Boolean(user.emailVerified);
  const isAuthorizedAdmin =
    Boolean(email && String(email).toLowerCase() === AUTHORIZED_ADMIN_EMAIL.toLowerCase()) && emailVerified;

  const displayName =
    user.displayName ||
    (email ? email.split('@')[0] : null) ||
    'Aspirant';

  const phoneNumber = user.phoneNumber || null;
  const photoURL = user.photoURL || null;

  return {
    uid,
    id: uid,
    email,
    displayName,
    phoneNumber,
    photoURL,
    emailVerified,
    isAnonymous: Boolean(user.isAnonymous),
    role: isAuthorizedAdmin ? 'admin' : 'student',
    isPremium: isAuthorizedAdmin,
    metadata: {
      creationTime: user.metadata?.creationTime || new Date().toISOString(),
      lastSignInTime: user.metadata?.lastSignInTime || new Date().toISOString(),
    },
    getIdToken: async (forceRefresh?: boolean) => {
      if (typeof user.getIdToken === 'function') {
        return user.getIdToken(forceRefresh);
      }
      return '';
    },
    reload: typeof user.reload === 'function' ? () => user.reload() : undefined,
    toJSON: () => ({ uid, email, displayName, phoneNumber, photoURL, emailVerified }),
  };
}

export async function getFreshFirebaseIdToken(forceRefresh = false): Promise<string | null> {
  const user = firebaseAuth.currentUser;
  if (!user) return null;
  try {
    return await user.getIdToken(forceRefresh);
  } catch {
    return null;
  }
}

export async function fetchWithFirebaseAuth(input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> {
  const token = await getFreshFirebaseIdToken(false);
  const headers = new Headers(init.headers || {});
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  const response = await fetch(input, { ...init, headers });
  if (response.status === 401 && firebaseAuth.currentUser) {
    const refreshed = await getFreshFirebaseIdToken(true);
    if (refreshed) {
      headers.set('Authorization', `Bearer ${refreshed}`);
      return fetch(input, { ...init, headers });
    }
  }
  return response;
}

export const supabaseAuthWrapper = {
  get currentUser(): SupabaseAuthUser | null {
    return toAuthUser(firebaseAuth.currentUser);
  },

  async signInWithEmail(email: string, password: string): Promise<SupabaseAuthCredential> {
    const cleanEmail = email.trim();
    const cred = await signInWithEmailAndPassword(firebaseAuth, cleanEmail, password);

    if (
      pendingOAuthLinkCredential &&
      pendingOAuthLinkCredential.email.toLowerCase() === cleanEmail.toLowerCase()
    ) {
      try {
        await linkWithCredential(cred.user, pendingOAuthLinkCredential.credential);
        pendingOAuthLinkCredential = null;
      } catch (linkErr) {
        console.warn('Could not auto-link pending Google credential:', linkErr);
      }
    }

    const wrapped = toAuthUser(cred.user)!;
    return { user: wrapped };
  },

  async signUpWithEmail(email: string, password: string, displayName?: string): Promise<SupabaseAuthCredential> {
    const cleanEmail = email.trim();
    try {
      const cred = await createUserWithEmailAndPassword(firebaseAuth, cleanEmail, password);
      if (displayName && displayName.trim()) {
        await updateProfile(cred.user, { displayName: displayName.trim() });
      }
      const wrapped = toAuthUser(cred.user)!;
      return { user: wrapped };
    } catch (err: any) {
      if (err?.code === 'auth/email-already-in-use') {
        try {
          const methods = await fetchSignInMethodsForEmail(firebaseAuth, cleanEmail);
          if (methods.includes('google.com')) {
            const enhanced = new Error(
              'This email is already registered with Google Sign-In. Please click "Continue with Google" to access your unified account.'
            ) as any;
            enhanced.code = err.code;
            throw enhanced;
          }
        } catch (lookupErr: any) {
          if (lookupErr?.code === 'auth/email-already-in-use') throw lookupErr;
        }
      }
      throw err;
    }
  },

  async signInWithGoogle(): Promise<{ user?: SupabaseAuthUser; error?: string }> {
    try {
      const cred = await signInWithPopup(firebaseAuth, googleProvider);
      const wrapped = toAuthUser(cred.user)!;
      return { user: wrapped };
    } catch (err: any) {
      if (err?.code === 'auth/account-exists-with-different-credential') {
        const conflictEmail = String(err?.customData?.email || '').trim();
        const pendingCred = GoogleAuthProvider.credentialFromError(err);
        if (conflictEmail && pendingCred) {
          pendingOAuthLinkCredential = { email: conflictEmail, credential: pendingCred };
        }
        let methods: string[] = [];
        if (conflictEmail) {
          try {
            methods = await fetchSignInMethodsForEmail(firebaseAuth, conflictEmail);
          } catch {
            // ignore
          }
        }
        const providerHint = methods.includes('password')
          ? 'Email & Password'
          : 'your existing sign-in method';
        const linkError = new Error(
          `An account for ${conflictEmail || 'this email'} already exists via ${providerHint}. Sign in with your password once to automatically link Google and keep your single account.`
        ) as any;
        linkError.code = err.code;
        throw linkError;
      }
      throw err;
    }
  },

  async resetPassword(email: string): Promise<void> {
    await sendPasswordResetEmail(firebaseAuth, email.trim());
  },

  async signOut(): Promise<void> {
    pendingOAuthLinkCredential = null;
    await firebaseSignOut(firebaseAuth);
    localStorage.removeItem('aspirant_user_email');
    localStorage.removeItem('aspirant_user_uid');
    localStorage.removeItem('aspirant_user_phone');
    localStorage.removeItem('aspirant_user_logged_in');
  },

  async updateUserProfile(updates: { displayName?: string; photoURL?: string }): Promise<SupabaseAuthUser | null> {
    if (firebaseAuth.currentUser) {
      await updateProfile(firebaseAuth.currentUser, updates);
      return toAuthUser(firebaseAuth.currentUser);
    }
    return null;
  },

  onAuthStateChange(callback: (user: SupabaseAuthUser | null) => void): () => void {
    return onAuthStateChanged(firebaseAuth, (fbUser) => {
      callback(toAuthUser(fbUser));
    });
  },
};

export const registerWithSupabaseEmailPassword = (email: string, pass: string, name?: string) =>
  supabaseAuthWrapper.signUpWithEmail(email, pass, name).then((res) => res.user);

export const loginWithSupabaseEmailPassword = (email: string, pass: string) =>
  supabaseAuthWrapper.signInWithEmail(email, pass).then((res) => res.user);

export const resetSupabaseUserPassword = (email: string) =>
  supabaseAuthWrapper.resetPassword(email);

export const logoutSupabaseUser = () =>
  supabaseAuthWrapper.signOut();

export const subscribeToSupabaseAuthChanges = (cb: (user: SupabaseAuthUser | null) => void) =>
  supabaseAuthWrapper.onAuthStateChange(cb);

export const loginWithSupabaseGoogle = () =>
  supabaseAuthWrapper.signInWithGoogle();

export const registerWithEmailPassword = registerWithSupabaseEmailPassword;
export const loginWithEmailPassword = loginWithSupabaseEmailPassword;
export const resetUserPassword = resetSupabaseUserPassword;
export const logoutUser = logoutSupabaseUser;
export const subscribeToAuthChanges = subscribeToSupabaseAuthChanges;
export const signInWithGoogle = loginWithSupabaseGoogle;
export const auth = firebaseAuth;

export const supabaseAuth = supabaseAuthWrapper;
export default firebaseAuth;
