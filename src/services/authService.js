import { supabaseConfigError } from '../lib/supabaseClient';
import { ensureUserProfile } from './profileService';

const DEFAULT_UNCONFIGURED_ERROR =
  'Supabase is not configured. Check VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in your .env file.';
const POST_AUTH_REDIRECT_STORAGE_KEY = 'shipora_post_auth_redirect';
const OAUTH_ERROR_QUERY_KEYS = ['error', 'error_description', 'error_code'];

function getUnconfiguredError() {
  return supabaseConfigError || DEFAULT_UNCONFIGURED_ERROR;
}

export function sanitizePostAuthRedirectPath(path) {
  if (typeof path !== 'string') return '';
  const trimmed = path.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) {
    return '';
  }
  return trimmed;
}

export function savePostAuthRedirect(path) {
  const safePath = sanitizePostAuthRedirectPath(path);
  if (!safePath || typeof window === 'undefined' || !window.sessionStorage) {
    return '';
  }
  try {
    window.sessionStorage.setItem(POST_AUTH_REDIRECT_STORAGE_KEY, safePath);
    return safePath;
  } catch {
    return '';
  }
}

export function consumePostAuthRedirect() {
  if (typeof window === 'undefined' || !window.sessionStorage) {
    return '';
  }
  try {
    const raw = window.sessionStorage.getItem(POST_AUTH_REDIRECT_STORAGE_KEY);
    window.sessionStorage.removeItem(POST_AUTH_REDIRECT_STORAGE_KEY);
    return sanitizePostAuthRedirectPath(raw);
  } catch {
    return '';
  }
}

export function extractOAuthCallbackError(search = '', hash = '') {
  const cleanSearch = String(search || '').replace(/^\?/, '');
  const cleanHash = String(hash || '').replace(/^#/, '');

  const sources = [new URLSearchParams(cleanSearch), new URLSearchParams(cleanHash)];
  for (const params of sources) {
    const err = params.get('error');
    const desc = params.get('error_description');
    const code = params.get('error_code');
    if (err || desc || code) {
      return formatAuthError(
        { message: desc || err || code },
        'Google sign-in could not be completed. Please try again.'
      );
    }
  }
  return '';
}

export function buildUrlWithoutOAuthErrors(currentHref) {
  try {
    const url = new URL(currentHref);
    let changed = false;

    for (const key of OAUTH_ERROR_QUERY_KEYS) {
      if (url.searchParams.has(key)) {
        url.searchParams.delete(key);
        changed = true;
      }
    }

    if (url.hash && url.hash.length > 1) {
      const hashParams = new URLSearchParams(url.hash.slice(1));
      let hashChanged = false;
      for (const key of OAUTH_ERROR_QUERY_KEYS) {
        if (hashParams.has(key)) {
          hashParams.delete(key);
          hashChanged = true;
        }
      }
      if (hashChanged) {
        const nextHash = hashParams.toString();
        url.hash = nextHash ? `#${nextHash}` : '';
        changed = true;
      }
    }

    return changed ? `${url.pathname}${url.search}${url.hash}` : null;
  } catch {
    return null;
  }
}

export function formatAuthError(error, fallbackMessage) {
  if (!error) return fallbackMessage;
  const msg = String(error.message || '').trim();
  const lower = msg.toLowerCase();

  if (lower.includes('invalid login credentials')) {
    return 'Incorrect email address or password. Please check your credentials and try again.';
  }
  if (lower.includes('email not confirmed')) {
    return 'Please confirm your email address before signing in. Check your inbox for the verification link.';
  }
  if (lower.includes('user already registered')) {
    return 'An account with this email address already exists. Try logging in instead.';
  }
  if (lower.includes('rate limit') || lower.includes('too many requests')) {
    return 'Too many authentication attempts. Please wait a moment and try again.';
  }
  if (
    lower.includes('provider is not enabled') ||
    lower.includes('unsupported provider')
  ) {
    return 'Google sign-in is not enabled right now. Please sign in with your email and password.';
  }
  if (
    lower.includes('access_denied') ||
    lower.includes('user denied') ||
    lower.includes('cancelled') ||
    lower.includes('canceled')
  ) {
    return 'Google sign-in was cancelled. You can try again or use your email and password.';
  }
  if (lower.includes('failed to fetch') || lower.includes('networkerror')) {
    return 'Unable to reach the authentication server. Check your internet connection and verify VITE_SUPABASE_URL in .env matches your Supabase project.';
  }
  return msg || fallbackMessage;
}

export async function signUpWithSupabase(
  client,
  { fullName, email, mobile, password, emailRedirectTo }
) {
  if (!client) {
    return { data: null, requiresEmailConfirmation: false, error: getUnconfiguredError() };
  }

  try {
    const { data, error } = await client.auth.signUp({
      email: String(email).trim(),
      password,
      options: {
        emailRedirectTo,
        data: {
          full_name: String(fullName).trim(),
          mobile: String(mobile).trim(),
        },
      },
    });

    if (error) {
      return {
        data: null,
        requiresEmailConfirmation: false,
        error: formatAuthError(error, 'Unable to create account. Please try again.'),
      };
    }

    const requiresEmailConfirmation = Boolean(data?.user && !data?.session);
    let profile = null;
    let profileError = null;
    if (data?.session && data?.user) {
      const profileRes = await ensureUserProfile(client, data.user, {
        fullName,
        email,
        phone: mobile,
      });
      profile = profileRes.profile;
      profileError = profileRes.error || null;
    }

    return { data, requiresEmailConfirmation, profile, profileError, error: null };
  } catch (err) {
    return {
      data: null,
      requiresEmailConfirmation: false,
      error: formatAuthError(err, 'Network error while creating your account.'),
    };
  }
}

export async function signInWithSupabase(client, { email, password }) {
  if (!client) {
    return { data: null, error: getUnconfiguredError() };
  }

  try {
    const { data, error } = await client.auth.signInWithPassword({
      email: String(email).trim(),
      password,
    });

    if (error) {
      return {
        data: null,
        error: formatAuthError(error, 'Unable to sign in. Please try again.'),
      };
    }

    return { data, error: null };
  } catch (err) {
    return {
      data: null,
      error: formatAuthError(err, 'Network error while signing in.'),
    };
  }
}

export async function resetPasswordWithSupabase(client, { email, redirectTo }) {
  if (!client) {
    return { error: getUnconfiguredError() };
  }

  try {
    const { error } = await client.auth.resetPasswordForEmail(String(email).trim(), {
      redirectTo,
    });
    if (error) {
      return {
        error: formatAuthError(error, 'Unable to send password reset email.'),
      };
    }
    return { error: null };
  } catch (err) {
    return {
      error: formatAuthError(err, 'Network error while sending password reset email.'),
    };
  }
}

export async function signOutWithSupabase(client) {
  if (!client) {
    return { error: null };
  }

  try {
    const { error } = await client.auth.signOut();
    if (error) {
      return { error: formatAuthError(error, 'Unable to sign out cleanly.') };
    }
    return { error: null };
  } catch (err) {
    return { error: formatAuthError(err, 'Network error while signing out.') };
  }
}

export async function signInWithGoogleOAuth(client, { redirectTo } = {}) {
  if (!client) {
    return { data: null, error: getUnconfiguredError() };
  }

  try {
    const options = redirectTo ? { redirectTo } : undefined;
    const { data, error } = await client.auth.signInWithOAuth({
      provider: 'google',
      ...(options ? { options } : {}),
    });

    if (error) {
      return {
        data: null,
        error: formatAuthError(error, 'Unable to sign in with Google. Please try again.'),
      };
    }

    return { data: data ?? null, error: null };
  } catch (err) {
    return {
      data: null,
      error: formatAuthError(err, 'Network error while starting Google sign-in.'),
    };
  }
}
