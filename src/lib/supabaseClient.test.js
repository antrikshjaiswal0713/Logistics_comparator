import { describe, it, expect } from 'vitest';
import { createSupabaseClientFromEnv } from './supabaseClient';

describe('supabaseClient configuration', () => {
  it('returns clear configuration error when variables are missing', () => {
    const res = createSupabaseClientFromEnv({});
    expect(res.isConfigured).toBe(false);
    expect(res.supabase).toBeNull();
    expect(res.configError).toContain('VITE_SUPABASE_URL');
    expect(res.configError).toContain('VITE_SUPABASE_PUBLISHABLE_KEY');
  });

  it('treats .env template placeholders as unconfigured without crashing', () => {
    const res = createSupabaseClientFromEnv({
      VITE_SUPABASE_URL: 'YOUR_SUPABASE_PROJECT_URL',
      VITE_SUPABASE_PUBLISHABLE_KEY: 'YOUR_SUPABASE_PUBLISHABLE_KEY',
    });
    expect(res.isConfigured).toBe(false);
    expect(res.supabase).toBeNull();
    expect(res.configError).toContain('Supabase is not configured');
  });

  it('rejects non-http URLs gracefully', () => {
    const res = createSupabaseClientFromEnv({
      VITE_SUPABASE_URL: 'not-a-valid-url',
      VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_example_key',
    });
    expect(res.isConfigured).toBe(false);
    expect(res.supabase).toBeNull();
    expect(res.configError).toContain('valid https:// or http:// URL');
  });

  it('initializes createClient when valid URL and publishable key are supplied', () => {
    const res = createSupabaseClientFromEnv({
      VITE_SUPABASE_URL: 'https://exampleproject.supabase.co',
      VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test_123456',
    });
    expect(res.isConfigured).toBe(true);
    expect(res.configError).toBe('');
    expect(res.supabase).toBeTruthy();
    expect(typeof res.supabase.auth.signUp).toBe('function');
    expect(typeof res.supabase.auth.signInWithPassword).toBe('function');
    expect(typeof res.supabase.auth.signOut).toBe('function');
  });

  it('rejects mismatched URL and JWT project ref cleanly', () => {
    const payload = Buffer.from(
      JSON.stringify({ iss: 'supabase', ref: 'actualprojref', role: 'anon' })
    ).toString('base64url');
    const fakeAnonJwt = `hdr.${payload}.sig`;

    const res = createSupabaseClientFromEnv({
      VITE_SUPABASE_URL: 'https://wrongprojref.supabase.co',
      VITE_SUPABASE_PUBLISHABLE_KEY: fakeAnonJwt,
    });
    expect(res.isConfigured).toBe(false);
    expect(res.supabase).toBeNull();
    expect(res.configError).toContain('does not match the project ref');
  });

  it('blocks accidental service_role keys from frontend initialization', () => {
    const payload = Buffer.from(
      JSON.stringify({ iss: 'supabase', ref: 'actualprojref', role: 'service_role' })
    ).toString('base64url');
    const fakeServiceJwt = `hdr.${payload}.sig`;

    const res = createSupabaseClientFromEnv({
      VITE_SUPABASE_URL: 'https://actualprojref.supabase.co',
      VITE_SUPABASE_PUBLISHABLE_KEY: fakeServiceJwt,
    });
    expect(res.isConfigured).toBe(false);
    expect(res.supabase).toBeNull();
    expect(res.configError).toContain('service_role');
  });
});
