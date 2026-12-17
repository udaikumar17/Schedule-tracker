import { formatSupabaseError, requireSupabase, supabaseConfig } from '../lib/supabaseClient.js';

export async function getSettings() {
  const client = requireSupabase();
  const { data, error } = await client
    .from('settings')
    .select('id, setting_key, setting_value, updated_at')
    .order('setting_key', { ascending: true });

  if (error) {
    throw new Error(formatSupabaseError(error, 'Failed to fetch settings.'));
  }
  return data || [];
}

export async function getSetting(settingKey) {
  const client = requireSupabase();
  const { data, error } = await client
    .from('settings')
    .select('id, setting_key, setting_value, updated_at')
    .eq('setting_key', settingKey)
    .maybeSingle();

  if (error) {
    throw new Error(formatSupabaseError(error, 'Failed to fetch setting.'));
  }
  return data;
}

export async function upsertSetting(settingKey, settingValue) {
  const client = requireSupabase();
  const { data, error } = await client
    .from('settings')
    .upsert(
      {
        setting_key: settingKey,
        setting_value: settingValue ?? {},
      },
      { onConflict: 'user_id,setting_key' }
    )
    .select('id, setting_key, setting_value, updated_at')
    .single();

  if (error) {
    throw new Error(formatSupabaseError(error, 'Failed to save setting.'));
  }
  return data;
}

export async function checkDatabaseConnection() {
  if (!supabaseConfig.isConfigured) {
    return {
      connected: false,
      latencyMs: null,
      error: 'Missing VITE_SUPABASE_URL or VITE_SUPABASE_PUBLISHABLE_KEY.',
    };
  }

  const startedAt = performance.now();
  try {
    const client = requireSupabase();
    const { error } = await client.from('schedules').select('id').limit(1);
    const latencyMs = Math.round(performance.now() - startedAt);
    if (error) {
      return {
        connected: false,
        latencyMs,
        error: formatSupabaseError(error, 'Database check failed.'),
      };
    }
    return {
      connected: true,
      latencyMs,
      error: null,
    };
  } catch (err) {
    return {
      connected: false,
      latencyMs: null,
      error: err.message,
    };
  }
}
