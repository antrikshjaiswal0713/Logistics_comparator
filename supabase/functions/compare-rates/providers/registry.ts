import type { CourierRateProviderAdapter } from '../types.ts';

/**
 * Production provider adapter registry.
 *
 * Intentionally empty until approved courier API adapters and Supabase Edge Function
 * secrets are added in a future phase. Mock adapters must NEVER be registered here.
 */
const PRODUCTION_PROVIDER_ADAPTERS: readonly CourierRateProviderAdapter[] = [];

export function getRegisteredProviderAdapters(): CourierRateProviderAdapter[] {
  return [...PRODUCTION_PROVIDER_ADAPTERS];
}

export function getConfiguredProviderAdapters(
  adapters: readonly CourierRateProviderAdapter[] = PRODUCTION_PROVIDER_ADAPTERS
): CourierRateProviderAdapter[] {
  return adapters.filter((adapter) => {
    try {
      return Boolean(adapter && adapter.isConfigured());
    } catch {
      return false;
    }
  });
}
