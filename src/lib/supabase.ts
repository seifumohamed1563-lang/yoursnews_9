import { createClient } from '@supabase/supabase-js';

const DEFAULT_PROJECT_REF = 'beeeckbbcdwktojtbwon';
const DEFAULT_PUBLISHABLE_KEY =
  'sb_publishable_2gxAV-59LP0c_q-cbOMN9g_dbK6wB2i';

function normalizeSupabaseUrl(raw: string | undefined): string {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) {
    return `https://${DEFAULT_PROJECT_REF}.supabase.co`;
  }
  if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) {
    return trimmed;
  }
  return `https://${trimmed.replace(/\.supabase\.co$/i, '')}.supabase.co`;
}

function resolveClientPublishableKey(raw: string | undefined): string {
  const trimmed = (raw ?? '').trim();
  // Never allow a server-only secret key (sb_secret_*) to be used in browser code
  if (!trimmed || trimmed.startsWith('sb_secret_')) {
    return DEFAULT_PUBLISHABLE_KEY;
  }
  return trimmed;
}

const supabaseUrl = normalizeSupabaseUrl(import.meta.env.VITE_SUPABASE_URL);
const supabaseAnonKey = resolveClientPublishableKey(
  import.meta.env.VITE_SUPABASE_ANON_KEY
);

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});
