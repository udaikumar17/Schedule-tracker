import { createClient } from '@supabase/supabase-js';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim();
const supabasePublishableKey = (
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  ''
).trim();

export const supabaseConfig = {
  url: supabaseUrl,
  hasUrl: Boolean(supabaseUrl),
  hasKey: Boolean(supabasePublishableKey),
  isConfigured: Boolean(supabaseUrl && supabasePublishableKey),
};

export const supabase = supabaseConfig.isConfigured
  ? createClient(supabaseUrl, supabasePublishableKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

export function requireSupabase() {
  if (!supabase) {
    throw new Error(
      'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to your .env file.'
    );
  }
  return supabase;
}

export function formatSupabaseError(error, fallback = 'An unexpected database error occurred.') {
  if (!error) return fallback;
  const message = error.message || error.error_description || fallback;

  if (message.includes('Failed to fetch') || message.includes('NetworkError')) {
    return 'Unable to reach Supabase. Check your internet connection and project URL.';
  }
  if (error.code === '42501') {
    return 'Permission denied by database security policy.';
  }
  if (error.code === '23505') {
    return 'A record with this unique value already exists.';
  }
  return message;
}
