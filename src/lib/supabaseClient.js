import { createClient } from '@supabase/supabase-js';

const PLACEHOLDER_VALUES = new Set([
  'YOUR_SUPABASE_PROJECT_URL',
  'YOUR_SUPABASE_PUBLISHABLE_KEY',
  'YOUR_SUPABASE_ANON_KEY',
]);

function isMissingOrPlaceholder(value) {
  const trimmed = String(value ?? '').trim();
  return !trimmed || PLACEHOLDER_VALUES.has(trimmed);
}

function isValidHttpUrl(value) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function decodeJwtPayload(token) {
  try {
    const parts = String(token ?? '').split('.');
    if (parts.length !== 3) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const pad = '='.repeat((4 - (base64.length % 4)) % 4);
    const json = atob(base64 + pad);
    return JSON.parse(json);
  } catch {
    return null;
  }
}

/**
 * Validates public Vite environment variables and builds a Supabase client
 * when valid credentials are present. Never throws during app boot so the UI
 * can render a clear configuration error instead of crashing.
 */
export function createSupabaseClientFromEnv(env = import.meta.env) {
  const rawUrl = String(env?.VITE_SUPABASE_URL ?? '').trim().replace(/\/+$/, '');
  const rawKey = String(
    env?.VITE_SUPABASE_PUBLISHABLE_KEY ?? env?.VITE_SUPABASE_ANON_KEY ?? ''
  ).trim();

  const missing = [];
  if (isMissingOrPlaceholder(rawUrl)) {
    missing.push('VITE_SUPABASE_URL');
  }
  if (isMissingOrPlaceholder(rawKey)) {
    missing.push('VITE_SUPABASE_PUBLISHABLE_KEY');
  }

  if (missing.length > 0) {
    return {
      supabase: null,
      isConfigured: false,
      configError: `Supabase is not configured. Add real values for ${missing.join(
        ' and '
      )} in your .env file and restart the dev server.`,
      url: '',
      publishableKey: '',
    };
  }

  if (!isValidHttpUrl(rawUrl)) {
    return {
      supabase: null,
      isConfigured: false,
      configError:
        'Supabase configuration error: VITE_SUPABASE_URL must be a valid https:// or http:// URL.',
      url: '',
      publishableKey: '',
    };
  }

  const jwtPayload = decodeJwtPayload(rawKey);
  if (jwtPayload?.role === 'service_role' || rawKey.startsWith('sb_secret_')) {
    return {
      supabase: null,
      isConfigured: false,
      configError:
        'Security configuration error: Do not use a private service_role or secret key in frontend code. Use the public Publishable / anon key.',
      url: '',
      publishableKey: '',
    };
  }

  if (jwtPayload?.ref) {
    const host = new URL(rawUrl).hostname;
    if (host.endsWith('.supabase.co') && host !== `${jwtPayload.ref}.supabase.co`) {
      return {
        supabase: null,
        isConfigured: false,
        configError: `Supabase configuration mismatch: VITE_SUPABASE_URL (${host}) does not match the project ref (${jwtPayload.ref}) in your publishable key.`,
        url: '',
        publishableKey: '',
      };
    }
  }

  const client = createClient(rawUrl, rawKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });

  return {
    supabase: client,
    isConfigured: true,
    configError: '',
    url: rawUrl,
    publishableKey: rawKey,
  };
}

const initialized = createSupabaseClientFromEnv(import.meta.env);

if (!initialized.isConfigured && import.meta.env.DEV) {
  console.warn(`[Shipora Supabase] ${initialized.configError}`);
}

export const supabase = initialized.supabase;
export const isSupabaseConfigured = initialized.isConfigured;
export const supabaseConfigError = initialized.configError;

export const supabaseConfig = {
  url: initialized.url,
  publishableKey: initialized.publishableKey,
  isConfigured: initialized.isConfigured,
  configError: initialized.configError,
};
