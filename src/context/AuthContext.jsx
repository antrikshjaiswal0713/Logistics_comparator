import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  supabase,
  isSupabaseConfigured,
  supabaseConfigError,
} from '../lib/supabaseClient';
import {
  signUpWithSupabase,
  signInWithSupabase,
  signInWithGoogleOAuth,
  resetPasswordWithSupabase,
  signOutWithSupabase,
  savePostAuthRedirect,
} from '../services/authService';
import { ensureUserProfile, updateUserProfile } from '../services/profileService';

const AuthContext = createContext(null);

export function AuthProvider({ children, client = supabase }) {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(Boolean(client));
  const [authNotice, setAuthNotice] = useState('');

  const configured = Boolean(client) && (client !== supabase || isSupabaseConfigured);

  useEffect(() => {
    if (!client) {
      setSession(null);
      setProfile(null);
      setLoading(false);
      return undefined;
    }

    let isMounted = true;

    async function syncProfileForSession(activeSession) {
      if (!activeSession?.user) {
        if (isMounted) setProfile(null);
        return null;
      }
      const res = await ensureUserProfile(client, activeSession.user);
      if (!isMounted) return res;
      if (res.profile) {
        setProfile(res.profile);
      } else if (res.error) {
        setAuthNotice(res.error);
      }
      return res;
    }

    async function loadInitialSession() {
      try {
        const { data, error } = await client.auth.getSession();
        if (!isMounted) return;

        if (error) {
          setSession(null);
          setProfile(null);
          setAuthNotice('Your previous session could not be restored. Please sign in again.');
        } else {
          const initialSession = data?.session ?? null;
          setSession(initialSession);
          await syncProfileForSession(initialSession);
        }
      } catch {
        if (isMounted) {
          setSession(null);
          setProfile(null);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadInitialSession();

    const { data: listenerData } = client.auth.onAuthStateChange(
      (event, nextSession) => {
        if (!isMounted) return;
        setSession(nextSession ?? null);
        setLoading(false);

        if (event === 'SIGNED_OUT' || !nextSession) {
          setProfile(null);
          if (event === 'SIGNED_OUT') {
            setAuthNotice('');
          } else if (event === 'TOKEN_REFRESHED' && !nextSession) {
            setAuthNotice('Your session has expired. Please sign in again.');
          }
          return;
        }

        if (event === 'SIGNED_IN' || event === 'USER_UPDATED') {
          syncProfileForSession(nextSession);
        }
      }
    );

    return () => {
      isMounted = false;
      listenerData?.subscription?.unsubscribe();
    };
  }, [client]);

  const signUp = async ({ fullName, email, mobile, password }) => {
    const emailRedirectTo =
      typeof window !== 'undefined' ? `${window.location.origin}/login` : undefined;
    const res = await signUpWithSupabase(client, {
      fullName,
      email,
      mobile,
      password,
      emailRedirectTo,
    });
    if (res.data?.session) {
      setSession(res.data.session);
      if (res.profile) {
        setProfile(res.profile);
        setAuthNotice('');
      } else if (res.profileError) {
        setAuthNotice(res.profileError);
      }
    }
    return res;
  };

  const signIn = async ({ email, password }) => {
    const res = await signInWithSupabase(client, { email, password });
    if (!res.error) {
      const nextSession = res.data?.session ?? null;
      setSession(nextSession);
      setAuthNotice('');
      if (nextSession?.user) {
        const profileRes = await ensureUserProfile(client, nextSession.user);
        if (profileRes.profile) {
          setProfile(profileRes.profile);
        } else if (profileRes.error) {
          setAuthNotice(profileRes.error);
        }
        return { ...res, profile: profileRes.profile, profileError: profileRes.error };
      }
    }
    return res;
  };

  const resetPassword = async (email) => {
    const redirectTo =
      typeof window !== 'undefined' ? `${window.location.origin}/login` : undefined;
    return resetPasswordWithSupabase(client, { email, redirectTo });
  };

  const signOut = async () => {
    const res = await signOutWithSupabase(client);
    if (!res.error) {
      setSession(null);
      setProfile(null);
      setAuthNotice('');
    }
    return res;
  };

  const signInWithGoogle = async ({ redirectFrom } = {}) => {
    if (redirectFrom) {
      savePostAuthRedirect(redirectFrom);
    }
    const redirectTo =
      typeof window !== 'undefined' ? `${window.location.origin}/login` : undefined;
    return signInWithGoogleOAuth(client, { redirectTo });
  };

  const refreshProfile = async () => {
    if (!client || !session?.user) return null;
    const res = await ensureUserProfile(client, session.user);
    if (res.profile) {
      setProfile(res.profile);
    }
    return res.profile;
  };

  const updateProfile = async ({ fullName, phone }) => {
    if (!client || !session?.user) {
      return { profile: null, error: 'You must be signed in to update your profile.' };
    }
    const res = await updateUserProfile(client, session.user, { fullName, phone });
    if (res.profile) {
      setProfile(res.profile);
      setAuthNotice('');
    }
    return res;
  };

  const value = useMemo(
    () => ({
      user: session?.user ?? null,
      session,
      profile,
      loading,
      isAuthenticated: Boolean(session?.user),
      isConfigured: configured,
      configError: configured ? '' : supabaseConfigError,
      authNotice,
      clearAuthNotice: () => setAuthNotice(''),
      refreshProfile,
      updateProfile,
      signUp,
      signIn,
      signInWithGoogle,
      resetPassword,
      signOut,
    }),
    [session, profile, loading, configured, authNotice]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider.');
  }
  return ctx;
}
