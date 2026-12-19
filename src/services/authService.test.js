import { describe, it, expect, vi } from 'vitest';
import {
  signUpWithSupabase,
  signInWithSupabase,
  signInWithGoogleOAuth,
  signOutWithSupabase,
  resetPasswordWithSupabase,
  extractOAuthCallbackError,
  buildUrlWithoutOAuthErrors,
  sanitizePostAuthRedirectPath,
  savePostAuthRedirect,
  consumePostAuthRedirect,
} from './authService';

describe('authService', () => {
  it('returns configuration error when Supabase client is null', async () => {
    const reg = await signUpWithSupabase(null, {
      fullName: 'Aarav',
      email: 'a@b.com',
      mobile: '9876543210',
      password: 'Password123',
    });
    expect(reg.error).toContain('Supabase is not configured');

    const login = await signInWithSupabase(null, {
      email: 'a@b.com',
      password: 'Password123',
    });
    expect(login.error).toContain('Supabase is not configured');
  });

  it('handles signUp requiring email confirmation (user returned, session null)', async () => {
    const mockClient = {
      auth: {
        signUp: vi.fn().mockResolvedValue({
          data: { user: { id: 'u1', email: 'seller@shipora.in' }, session: null },
          error: null,
        }),
      },
    };

    const res = await signUpWithSupabase(mockClient, {
      fullName: 'Aarav Sharma',
      email: ' seller@shipora.in ',
      mobile: '9876543210',
      password: 'Password123',
      emailRedirectTo: 'http://localhost:5173/login',
    });

    expect(mockClient.auth.signUp).toHaveBeenCalledWith({
      email: 'seller@shipora.in',
      password: 'Password123',
      options: {
        emailRedirectTo: 'http://localhost:5173/login',
        data: { full_name: 'Aarav Sharma', mobile: '9876543210' },
      },
    });
    expect(res.error).toBeNull();
    expect(res.requiresEmailConfirmation).toBe(true);
  });

  it('creates profile immediately during signUp when session is returned', async () => {
    const insertedRow = {
      id: 'u2',
      full_name: 'Priya Nair',
      email: 'priya@shipora.in',
      phone: '9876501234',
    };
    const insertMock = vi.fn(() => ({
      select: vi.fn(() => ({
        single: vi.fn().mockResolvedValue({ data: insertedRow, error: null }),
      })),
    }));

    const mockClient = {
      auth: {
        signUp: vi.fn().mockResolvedValue({
          data: {
            user: {
              id: 'u2',
              email: 'priya@shipora.in',
              user_metadata: { full_name: 'Priya Nair', mobile: '9876501234' },
            },
            session: { access_token: 'tok' },
          },
          error: null,
        }),
      },
      from: vi.fn(() => ({
        select: vi.fn(() => ({
          eq: vi.fn(() => ({
            maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
          })),
        })),
        insert: insertMock,
      })),
    };

    const res = await signUpWithSupabase(mockClient, {
      fullName: 'Priya Nair',
      email: 'priya@shipora.in',
      mobile: '9876501234',
      password: 'Password123',
      emailRedirectTo: 'http://localhost:5173/login',
    });

    expect(res.error).toBeNull();
    expect(res.requiresEmailConfirmation).toBe(false);
    expect(res.profile).toEqual(insertedRow);
    expect(res.profileError).toBeNull();
    expect(insertMock).toHaveBeenCalledTimes(1);
  });

  it('returns profileError gracefully when immediate-session profile insert fails', async () => {
    const mockClient = {
      auth: {
        signUp: vi.fn().mockResolvedValue({
          data: {
            user: {
              id: 'u3',
              email: 'kavya@shipora.in',
              user_metadata: { full_name: 'Kavya Rao', mobile: '9123456789' },
            },
            session: { access_token: 'tok' },
          },
          error: null,
        }),
      },
      from: vi.fn(() => ({
        select: vi.fn(() => ({
          eq: vi.fn(() => ({
            maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
          })),
        })),
        insert: vi.fn(() => ({
          select: vi.fn(() => ({
            single: vi.fn().mockResolvedValue({
              data: null,
              error: { code: '42501', message: 'row-level security policy violation' },
            }),
          })),
        })),
      })),
    };

    const res = await signUpWithSupabase(mockClient, {
      fullName: 'Kavya Rao',
      email: 'kavya@shipora.in',
      mobile: '9123456789',
      password: 'Password123',
      emailRedirectTo: 'http://localhost:5173/login',
    });

    expect(res.error).toBeNull();
    expect(res.profile).toBeNull();
    expect(res.profileError).toContain('Permission denied');
  });

  it('handles signInWithPassword success and invalid credentials errors', async () => {
    const mockClientOk = {
      auth: {
        signInWithPassword: vi.fn().mockResolvedValue({
          data: { session: { access_token: 'tok', user: { email: 'seller@shipora.in' } } },
          error: null,
        }),
      },
    };
    const ok = await signInWithSupabase(mockClientOk, {
      email: 'seller@shipora.in',
      password: 'Password123',
    });
    expect(ok.error).toBeNull();
    expect(ok.data.session.user.email).toBe('seller@shipora.in');

    const mockClientBad = {
      auth: {
        signInWithPassword: vi.fn().mockResolvedValue({
          data: { user: null, session: null },
          error: { message: 'Invalid login credentials' },
        }),
      },
    };
    const bad = await signInWithSupabase(mockClientBad, {
      email: 'seller@shipora.in',
      password: 'wrong',
    });
    expect(bad.error).toContain('Incorrect email address or password');
  });

  it('handles unconfirmed email error and signOut cleanly', async () => {
    const mockClientUnconfirmed = {
      auth: {
        signInWithPassword: vi.fn().mockResolvedValue({
          data: null,
          error: { message: 'Email not confirmed' },
        }),
        signOut: vi.fn().mockResolvedValue({ error: null }),
        resetPasswordForEmail: vi.fn().mockResolvedValue({ error: null }),
      },
    };

    const unconfirmed = await signInWithSupabase(mockClientUnconfirmed, {
      email: 'seller@shipora.in',
      password: 'Password123',
    });
    expect(unconfirmed.error).toContain('confirm your email address');

    const reset = await resetPasswordWithSupabase(mockClientUnconfirmed, {
      email: 'seller@shipora.in',
      redirectTo: 'http://localhost:5173/login',
    });
    expect(reset.error).toBeNull();

    const out = await signOutWithSupabase(mockClientUnconfirmed);
    expect(out.error).toBeNull();
  });

  it('calls signInWithOAuth with google provider and redirectTo and handles null client or errors', async () => {
    const nullRes = await signInWithGoogleOAuth(null, {
      redirectTo: 'http://localhost:5173/login',
    });
    expect(nullRes.data).toBeNull();
    expect(nullRes.error).toContain('Supabase is not configured');

    const mockClientOk = {
      auth: {
        signInWithOAuth: vi.fn().mockResolvedValue({
          data: { provider: 'google', url: 'https://accounts.google.com/o/oauth2/v2/auth' },
          error: null,
        }),
      },
    };
    const okRes = await signInWithGoogleOAuth(mockClientOk, {
      redirectTo: 'http://localhost:5173/login',
    });
    expect(mockClientOk.auth.signInWithOAuth).toHaveBeenCalledWith({
      provider: 'google',
      options: { redirectTo: 'http://localhost:5173/login' },
    });
    expect(okRes.error).toBeNull();
    expect(okRes.data.provider).toBe('google');

    const mockClientDisabled = {
      auth: {
        signInWithOAuth: vi.fn().mockResolvedValue({
          data: null,
          error: { message: 'Unsupported provider: provider is not enabled' },
        }),
      },
    };
    const disabledRes = await signInWithGoogleOAuth(mockClientDisabled, {
      redirectTo: 'http://localhost:5173/login',
    });
    expect(disabledRes.data).toBeNull();
    expect(disabledRes.error).toContain('Google sign-in is not enabled');

    const mockClientThrow = {
      auth: {
        signInWithOAuth: vi.fn().mockRejectedValue(new Error('Failed to fetch')),
      },
    };
    const throwRes = await signInWithGoogleOAuth(mockClientThrow);
    expect(throwRes.error).toContain('Unable to reach the authentication server');
  });

  it('parses OAuth callback errors cleanly, leaves valid auth params intact, and sanitizes post-auth redirects', () => {
    expect(
      extractOAuthCallbackError('?error=access_denied&error_description=User+denied+access', '')
    ).toContain('Google sign-in was cancelled');
    expect(
      extractOAuthCallbackError('', '#error=server_error&error_description=OAuth+failed')
    ).toBe('OAuth failed');
    expect(extractOAuthCallbackError('?code=pkce_auth_code_123', '')).toBe('');

    expect(
      buildUrlWithoutOAuthErrors(
        'https://logisticscomparator-bxwq.vercel.app/login?error=access_denied&error_description=Denied&from=nav'
      )
    ).toBe('/login?from=nav');
    expect(
      buildUrlWithoutOAuthErrors('https://logisticscomparator-bxwq.vercel.app/login?code=valid_pkce_code')
    ).toBeNull();

    expect(sanitizePostAuthRedirectPath('/dashboard')).toBe('/dashboard');
    expect(sanitizePostAuthRedirectPath('//evil.example.com')).toBe('');
    expect(sanitizePostAuthRedirectPath('https://evil.example.com')).toBe('');

    const origWindow = globalThis.window;
    const store = new Map();
    globalThis.window = {
      sessionStorage: {
        setItem: (k, v) => store.set(k, v),
        getItem: (k) => store.get(k) ?? null,
        removeItem: (k) => store.delete(k),
      },
    };
    try {
      expect(savePostAuthRedirect('/dashboard')).toBe('/dashboard');
      expect(consumePostAuthRedirect()).toBe('/dashboard');
      expect(consumePostAuthRedirect()).toBe('');
      expect(savePostAuthRedirect('https://evil.example.com')).toBe('');
    } finally {
      if (origWindow === undefined) {
        delete globalThis.window;
      } else {
        globalThis.window = origWindow;
      }
    }
  });
});
