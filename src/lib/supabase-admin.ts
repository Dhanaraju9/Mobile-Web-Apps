/**
 * Supabase Admin Stub (Supabase Removed - Firebase Primary)
 */

export const isSupabaseAdminConfigured = false;

export const supabaseAdmin = {
  from: (_table: string) => ({
    select: () => Promise.resolve({ data: [], error: null }),
    upsert: () => Promise.resolve({ data: null, error: null }),
    insert: () => Promise.resolve({ data: null, error: null }),
    update: () => Promise.resolve({ data: null, error: null }),
    delete: () => Promise.resolve({ data: null, error: null }),
  }),
};

export default supabaseAdmin;
