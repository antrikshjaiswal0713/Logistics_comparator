/**
 * Client-safe profile service using the authenticated user's Supabase session.
 * Never uses service_role keys; relies on Supabase RLS policies where id = auth.uid().
 */

function isMissingProfilesTableError(error) {
  const code = String(error?.code || '').toUpperCase();
  const message = String(error?.message || '').toLowerCase();
  return (
    code === '42P01' ||
    code === 'PGRST205' ||
    message.includes('could not find the table') ||
    message.includes('does not exist')
  );
}

/**
 * Normalize a profile payload from a Supabase auth user and optional form overrides.
 */
export function buildProfilePayload(user, overrides = {}) {
  if (!user?.id) {
    throw new Error('Authenticated user ID is required to build a profile payload.');
  }

  const rawName =
    overrides.fullName ??
    user.user_metadata?.full_name ??
    user.user_metadata?.name ??
    '';
  const rawEmail = overrides.email ?? user.email ?? '';
  const rawPhone = overrides.phone ?? user.user_metadata?.mobile ?? null;
  const trimmedPhone = rawPhone === null || rawPhone === undefined ? '' : String(rawPhone).trim();

  return {
    id: user.id,
    full_name: String(rawName).trim() || null,
    email: String(rawEmail).trim() || null,
    phone: trimmedPhone || null,
  };
}

/**
 * Fetch the authenticated user's profile row from public.profiles.
 */
export async function getUserProfile(client, userId) {
  if (!client || !userId) {
    return { profile: null, error: null };
  }

  try {
    const { data, error } = await client
      .from('profiles')
      .select('id, full_name, email, phone, created_at, updated_at')
      .eq('id', userId)
      .maybeSingle();

    if (error) {
      if (isMissingProfilesTableError(error)) {
        return { profile: null, error: null, tableMissing: true };
      }
      return { profile: null, error: error.message || 'Unable to load user profile.' };
    }

    return { profile: data ?? null, error: null };
  } catch (err) {
    return { profile: null, error: err?.message || 'Unable to load user profile.' };
  }
}

const inFlightProfileSyncs = new WeakMap();

/**
 * Format Supabase / PostgREST profile errors into friendly customer-facing messages.
 */
export function formatProfileError(error) {
  if (!error) return null;
  const rawMessage = typeof error === 'string' ? error : error.message || '';
  const code = typeof error === 'object' ? String(error.code || '') : '';
  const normalized = rawMessage.toLowerCase();

  if (code === '42501' || normalized.includes('row-level security') || normalized.includes('permission denied')) {
    return 'Permission denied while saving your profile. Please make sure your session is verified and try signing in again.';
  }

  if (normalized.includes('failed to fetch') || normalized.includes('networkerror') || normalized.includes('network')) {
    return 'Network error while syncing your profile. Your account is still authenticated and will sync on your next sign-in.';
  }

  return rawMessage || 'Unable to sync your user profile right now.';
}

async function runEnsureUserProfile(client, user, overrides = {}) {
  const existing = await getUserProfile(client, user.id);
  if (existing.tableMissing) {
    return { profile: null, created: false, error: null, tableMissing: true };
  }
  if (existing.profile) {
    return { profile: existing.profile, created: false, error: null };
  }
  if (existing.error) {
    return { profile: null, created: false, error: formatProfileError(existing.error) };
  }

  const payload = buildProfilePayload(user, overrides);

  try {
    const { data, error } = await client
      .from('profiles')
      .insert(payload)
      .select('id, full_name, email, phone, created_at, updated_at')
      .single();

    if (error) {
      // Handle race condition if another tab or concurrent auth event created the profile first
      if (String(error.code || '') === '23505') {
        const refetched = await getUserProfile(client, user.id);
        return {
          profile: refetched.profile,
          created: false,
          error: refetched.error ? formatProfileError(refetched.error) : null,
        };
      }
      if (isMissingProfilesTableError(error)) {
        return { profile: null, created: false, error: null, tableMissing: true };
      }
      return { profile: null, created: false, error: formatProfileError(error) };
    }

    return { profile: data, created: true, error: null };
  } catch (err) {
    return { profile: null, created: false, error: formatProfileError(err) };
  }
}

/**
 * Ensure a public.profiles row exists for the authenticated user.
 * Inserts the row only if it does not already exist and coalesces concurrent sync calls
 * for the same client + user ID to avoid duplicate queries during auth transitions.
 */
export async function ensureUserProfile(client, user, overrides = {}) {
  if (!client || !user?.id) {
    return { profile: null, created: false, error: null };
  }

  let clientMap = inFlightProfileSyncs.get(client);
  if (!clientMap) {
    clientMap = new Map();
    inFlightProfileSyncs.set(client, clientMap);
  }

  const existingPromise = clientMap.get(user.id);
  if (existingPromise) {
    return existingPromise;
  }

  const syncPromise = runEnsureUserProfile(client, user, overrides).finally(() => {
    clientMap.delete(user.id);
  });
  clientMap.set(user.id, syncPromise);
  return syncPromise;
}

/**
 * Safely update only full_name and phone on the authenticated user's public.profiles row.
 * Scopes the update strictly to user.id (enforced alongside RLS auth.uid() = id),
 * preserves email/id/created_at as read-only, and inserts the row via ensureUserProfile
 * if no profile row exists yet.
 */
export async function updateUserProfile(client, user, { fullName, phone }) {
  if (!client || !user?.id) {
    return { profile: null, error: 'You must be signed in to update your profile.' };
  }

  const normalizedName = String(fullName ?? '').trim();
  const normalizedPhone = String(phone ?? '').replace(/\D/g, '').trim() || null;

  try {
    const { data, error } = await client
      .from('profiles')
      .update({
        full_name: normalizedName || null,
        phone: normalizedPhone,
      })
      .eq('id', user.id)
      .select('id, full_name, email, phone, created_at, updated_at')
      .maybeSingle();

    if (error) {
      if (isMissingProfilesTableError(error)) {
        return {
          profile: null,
          error: 'Profiles table is unavailable. Please verify your Supabase profiles migration.',
          tableMissing: true,
        };
      }
      return { profile: null, error: formatProfileError(error) };
    }

    if (!data) {
      const ensured = await ensureUserProfile(client, user, {
        fullName: normalizedName,
        phone: normalizedPhone,
      });
      if (ensured.tableMissing) {
        return {
          profile: null,
          error: 'Profiles table is unavailable. Please verify your Supabase profiles migration.',
          tableMissing: true,
        };
      }
      if (ensured.error) {
        return { profile: null, error: ensured.error };
      }
      return { profile: ensured.profile, error: null };
    }

    return { profile: data, error: null };
  } catch (err) {
    return { profile: null, error: formatProfileError(err) };
  }
}
