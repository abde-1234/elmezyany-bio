/* =========================================================
   ELMEZYANY BIO | المزياني بيو — Supabase Browser Client
   Uses public Vite publishable credentials only (zero secrets).
   ========================================================= */

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim();
const supabasePublishableKey = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || '').trim();

export const isSupabaseConfigured = Boolean(supabaseUrl && supabasePublishableKey);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabasePublishableKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storageKey: 'elmezyany_bio_admin_auth_v1',
      },
    })
  : null;

export function assertSupabaseClient() {
  if (!supabase) {
    throw new Error(
      'تعذر تهيئة الاتصال بـ Supabase: تأكد من وجود VITE_SUPABASE_URL و VITE_SUPABASE_PUBLISHABLE_KEY في ملف .env.local.'
    );
  }
  return supabase;
}
