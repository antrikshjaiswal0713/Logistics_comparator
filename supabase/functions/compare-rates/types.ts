export type PaymentMode = 'prepaid' | 'cod';

export type ShippingPreference =
  | 'domestic'
  | 'express'
  | 'surface'
  | 'air'
  | 'ecommerce';

export interface ValidatedShipmentInput {
  pickupPin: string;
  deliveryPin: string;
  weightKg: number;
  lengthCm: number;
  widthCm: number;
  heightCm: number;
  volumetricDivisor: number;
  volumetricWeightKg: number;
  chargeableWeightKg: number;
  paymentMode: PaymentMode;
  shippingPreference: ShippingPreference;
}

export interface QuoteBreakdown {
  baseShippingCharge: number | null;
  fuelSurcharge: number | null;
  fuelSurchargePct: number | null;
  codCharge: number | null;
  otherSurcharges: number | null;
  gstAmount: number | null;
  gstPct: number | null;
  totalCost: number | null;
}

export interface NormalizedProviderQuote {
  id: string;
  providerId: string;
  providerDisplayName: string;
  carrierName: string | null;
  serviceCode: string | null;
  currency: 'INR';
  name: string;
  shippingMode: string | null;
  serviceLabel: string | null;
  supportedPreferences?: ShippingPreference[];
  notes: string;
  isDemonstration: false;
  source: 'live';
  chargeableWeightKg: number | null;
  effectivePaymentMode: PaymentMode;
  codSupported: boolean | null;
  availableForMode: boolean;
  minDays: number | null;
  maxDays: number | null;
  avgDays: number | null;
  totalCost: number;
  totalPrice: number;
  breakdown: QuoteBreakdown | null;
  badges: string[];
  recommendedRank?: number;
}

export interface RawProviderQuoteCandidate {
  id?: unknown;
  serviceCode?: unknown;
  carrierName?: unknown;
  name?: unknown;
  shippingMode?: unknown;
  serviceLabel?: unknown;
  supportedPreferences?: unknown;
  notes?: unknown;
  currency?: unknown;
  isDemonstration?: unknown;
  source?: unknown;
  chargeableWeightKg?: unknown;
  codSupported?: unknown;
  availableForMode?: unknown;
  minDays?: unknown;
  maxDays?: unknown;
  avgDays?: unknown;
  totalCost?: unknown;
  totalPrice?: unknown;
  breakdown?: unknown;
  recommendedRank?: unknown;
}

export type ProviderUnsupportedReasonCode =
  | 'WEIGHT_LIMIT_EXCEEDED'
  | 'DIMENSION_LIMIT_EXCEEDED'
  | 'PAYMENT_MODE_UNSUPPORTED'
  | 'PREFERENCE_UNSUPPORTED'
  | 'UNSUPPORTED_SHIPMENT';

export interface ProviderSupportResult {
  supported: boolean;
  reasonCode?: ProviderUnsupportedReasonCode;
  reason?: string;
}

export interface ProviderCallContext {
  signal: AbortSignal;
  timeoutMs: number;
}

export type ProviderOutcomeStatus =
  | 'ok'
  | 'empty'
  | 'unsupported'
  | 'timeout'
  | 'auth_error'
  | 'rate_limited'
  | 'upstream_error'
  | 'malformed_response';

export interface ProviderFetchResult {
  providerId: string;
  status?: ProviderOutcomeStatus;
  quotes: RawProviderQuoteCandidate[];
  warning?: string;
  errorCode?: string;
}

export interface ProviderStatusSummary {
  providerId: string;
  displayName: string;
  status: ProviderOutcomeStatus;
  quoteCount: number;
  code?: string;
  message?: string;
}

export interface CourierRateProviderAdapter {
  readonly id: string;
  readonly displayName: string;
  isConfigured(): boolean;
  supportsShipment?(shipment: ValidatedShipmentInput): ProviderSupportResult;
  fetchRates(
    shipment: ValidatedShipmentInput,
    context: ProviderCallContext
  ): Promise<ProviderFetchResult>;
}

export interface ValidRateLimitRpcRow {
  allowed: boolean;
  requestCount: number;
  maxRequests: number;
  remaining: number;
  retryAfterSeconds: number;
  windowStartedAt: string;
  windowResetAt: string;
}

export type RateLimitCheckResult =
  | { ok: true; data: ValidRateLimitRpcRow }
  | { ok: false; code: 'RATE_LIMIT_UNAVAILABLE'; message: string };

export interface SupabaseRpcResponse<T = unknown> {
  data: T | null;
  error: unknown;
}

export interface SupabaseAuthLikeClient {
  auth: {
    getUser(jwt: string): Promise<{
      data: { user: { id?: string | null } | null } | null;
      error: unknown;
    }>;
  };
  rpc?: (
    fn: string,
    params?: Record<string, unknown>
  ) => Promise<SupabaseRpcResponse>;
}

export type CreateSupabaseClientFn = (
  url: string,
  key: string,
  options: Record<string, unknown>
) => SupabaseAuthLikeClient;

export interface CompareRatesHandlerDeps {
  createSupabaseClient: CreateSupabaseClientFn;
  getEnv: (name: string) => string | undefined;
  getAdapters: () => CourierRateProviderAdapter[];
  providerTimeoutMs?: number;
}
