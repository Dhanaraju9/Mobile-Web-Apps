/**
 * Standalone Local/Firebase Auth Helper (Supabase Removed)
 * Keeps exact interface signatures for clean backward compatibility across components.
 */

export const supabaseUrl = '';
export const supabaseAnonKey = '';
export const isSupabaseConfigured = false;

export const supabase: any = {
  from: (_table: string) => ({
    select: () => Promise.resolve({ data: [], error: null }),
    upsert: () => Promise.resolve({ data: null, error: null }),
    insert: () => Promise.resolve({ data: null, error: null }),
    update: () => Promise.resolve({ data: null, error: null }),
    delete: () => Promise.resolve({ data: null, error: null }),
    eq: () => ({
      maybeSingle: () => Promise.resolve({ data: null, error: null }),
      select: () => Promise.resolve({ data: [], error: null }),
      delete: () => Promise.resolve({ data: null, error: null }),
      order: () => Promise.resolve({ data: [], error: null }),
    }),
  }),
  auth: {
    getSession: async () => ({ data: { session: null } }),
    onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
    signOut: async () => {},
  },
};

export const AUTHORIZED_ADMIN_EMAIL = 'sobhadhanaraju1@gmail.com';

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

export function toAuthUser(user: any): SupabaseAuthUser | null {
  if (!user) return null;
  const uid = user.id || user.uid || (typeof user === 'string' ? user : `user_${Date.now()}`);
  const email = user.email || user.user_metadata?.email || null;
  const isAuthorizedAdmin = email ? String(email).toLowerCase() === AUTHORIZED_ADMIN_EMAIL.toLowerCase() : false;

  const displayName =
    user.user_metadata?.full_name ||
    user.user_metadata?.displayName ||
    user.user_metadata?.name ||
    user.displayName ||
    (email ? email.split('@')[0] : null) ||
    'Aspirant';

  const phoneNumber = user.phone || user.phoneNumber || user.user_metadata?.phone || null;
  const photoURL = user.user_metadata?.avatar_url || user.photoURL || null;
  const emailVerified = Boolean(user.email_confirmed_at || user.emailVerified);

  return {
    uid,
    id: uid,
    email,
    displayName,
    phoneNumber,
    photoURL,
    emailVerified,
    isAnonymous: false,
    role: isAuthorizedAdmin ? 'admin' : (user.user_metadata?.role || 'student'),
    isPremium: isAuthorizedAdmin || Boolean(user.user_metadata?.is_premium),
    metadata: {
      creationTime: user.created_at || new Date().toISOString(),
      lastSignInTime: user.last_sign_in_at || new Date().toISOString(),
    },
    getIdToken: async (_forceRefresh?: boolean) => `local_token_${uid}_${Date.now()}`,
    toJSON: () => ({ uid, email, displayName, phoneNumber, photoURL }),
  };
}

let _cachedCurrentUser: SupabaseAuthUser | null = null;

export const supabaseAuthWrapper = {
  get currentUser(): SupabaseAuthUser | null {
    if (_cachedCurrentUser) return _cachedCurrentUser;
    const localEmail = localStorage.getItem('aspirant_user_email');
    const localUid = localStorage.getItem('aspirant_user_uid');
    if (localEmail && localUid) {
      _cachedCurrentUser = toAuthUser({ id: localUid, email: localEmail });
      return _cachedCurrentUser;
    }
    return null;
  },

  set currentUser(user: SupabaseAuthUser | null) {
    _cachedCurrentUser = user;
  },

  async signInWithEmail(email: string, _pass: string): Promise<SupabaseAuthCredential> {
    const cleanEmail = email.trim();
    const mockUser = toAuthUser({
      id: localStorage.getItem('aspirant_user_uid') || `user_${Date.now()}`,
      email: cleanEmail,
    })!;
    _cachedCurrentUser = mockUser;
    localStorage.setItem('aspirant_user_email', cleanEmail);
    localStorage.setItem('aspirant_user_uid', mockUser.uid);
    return { user: mockUser };
  },

  async signUpWithEmail(email: string, _pass: string, displayName?: string): Promise<SupabaseAuthCredential> {
    const cleanEmail = email.trim();
    const name = displayName || cleanEmail.split('@')[0];
    const mockUser = toAuthUser({
      id: `user_${Date.now()}`,
      email: cleanEmail,
      displayName: name,
    })!;
    _cachedCurrentUser = mockUser;
    localStorage.setItem('aspirant_user_email', cleanEmail);
    localStorage.setItem('aspirant_user_uid', mockUser.uid);
    return { user: mockUser };
  },

  async signInWithGoogle(): Promise<{ user?: SupabaseAuthUser; error?: string }> {
    const mockUser = toAuthUser({
      id: `google_${Date.now()}`,
      email: 'aspirant.google@gmail.com',
      displayName: 'Google Aspirant',
    })!;
    _cachedCurrentUser = mockUser;
    localStorage.setItem('aspirant_user_email', mockUser.email!);
    localStorage.setItem('aspirant_user_uid', mockUser.uid);
    return { user: mockUser };
  },

  async signInWithPhone(phoneNumber: string): Promise<{ success: boolean; message?: string; error?: string }> {
    const cleanDigits = String(phoneNumber || '').replace(/\D/g, '');
    const formatted = cleanDigits.length === 10 ? `+91${cleanDigits}` : `+${cleanDigits}`;
    return { success: true, message: `OTP sent to ${formatted}` };
  },

  async verifyPhoneOtp(phoneNumber: string, _token: string): Promise<SupabaseAuthCredential> {
    const cleanDigits = String(phoneNumber || '').replace(/\D/g, '');
    const formatted = cleanDigits.length === 10 ? `+91${cleanDigits}` : `+${cleanDigits}`;
    const mockUser = toAuthUser({
      id: `phone_${Date.now()}`,
      phone: formatted,
      phoneNumber: formatted,
      displayName: `Aspirant (${formatted.slice(-4)})`,
    })!;
    _cachedCurrentUser = mockUser;
    localStorage.setItem('aspirant_user_uid', mockUser.uid);
    localStorage.setItem('aspirant_user_phone', formatted);
    return { user: mockUser };
  },

  async resetPassword(_email: string): Promise<void> {
    return;
  },

  async signOut(): Promise<void> {
    _cachedCurrentUser = null;
    localStorage.removeItem('aspirant_user_email');
    localStorage.removeItem('aspirant_user_uid');
    localStorage.removeItem('aspirant_user_phone');
    localStorage.removeItem('aspirant_user_logged_in');
  },

  async updateUserProfile(updates: { displayName?: string; photoURL?: string }): Promise<SupabaseAuthUser | null> {
    if (_cachedCurrentUser) {
      if (updates.displayName) _cachedCurrentUser.displayName = updates.displayName;
      if (updates.photoURL) _cachedCurrentUser.photoURL = updates.photoURL;
    }
    return _cachedCurrentUser;
  },

  onAuthStateChange(callback: (user: SupabaseAuthUser | null) => void): () => void {
    const email = localStorage.getItem('aspirant_user_email');
    const uid = localStorage.getItem('aspirant_user_uid');
    if (email && uid) {
      const u = toAuthUser({ id: uid, email });
      _cachedCurrentUser = u;
      callback(u);
    } else {
      callback(null);
    }
    return () => {};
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
export const auth = supabaseAuthWrapper;

export const supabaseAuth = supabaseAuthWrapper;
export default supabase;
