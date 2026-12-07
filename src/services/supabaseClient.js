/**
 * Public Supabase client configuration placeholder.
 * Only public browser-safe variables (VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY)
 * belong on the client side. Private courier credentials and service_role keys
 * must live exclusively in backend services or Supabase Edge Functions.
 */
export const supabaseConfig = {
  url: import.meta.env.VITE_SUPABASE_URL || '',
  anonKey: import.meta.env.VITE_SUPABASE_ANON_KEY || '',
  isConfigured: Boolean(
    import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY
  ),
};
