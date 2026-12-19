import { createClient } from 'npm:@supabase/supabase-js@2';
import { getConfiguredProviderAdapters } from './providers/registry.ts';
import {
  createCompareRatesHandler,
  fetchWithTimeout,
} from './orchestrator.ts';

export * from './types.ts';
export { fetchWithTimeout };

/**
 * Shipora Edge Function: compare-rates (Phase 4C-3B Multi-Provider Skeleton)
 *
 * - Validates caller JWT server-side via auth.getUser(jwt) (no service_role key).
 * - Enforces strict CORS allowlist and input validation.
 * - Executes configured adapters from providers/registry.ts independently via Promise.allSettled().
 * - Production registry remains empty until approved provider adapters and secrets are configured.
 */
export const handleCompareRatesRequest = createCompareRatesHandler({
  createSupabaseClient: (url, key, options) => createClient(url, key, options),
  getEnv: (name) => Deno.env.get(name),
  getAdapters: () => getConfiguredProviderAdapters(),
});

Deno.serve(handleCompareRatesRequest);
