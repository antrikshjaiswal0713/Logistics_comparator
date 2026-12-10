import { supabaseConfigError } from '../lib/supabaseClient';
import { ensureUserProfile } from './profileService';

const DEFAULT_UNCONFIGURED_ERROR =
  'Supabase is not configured. Check VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in your .env file.';

function getUnconfiguredError() {
  return supabaseConfigError || DEFAULT_UNCONFIGURED_ERROR;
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
