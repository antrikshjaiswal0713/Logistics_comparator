import type {
  CourierRateProviderAdapter,
  NormalizedProviderQuote,
  ProviderOutcomeStatus,
  ProviderUnsupportedReasonCode,
  QuoteBreakdown,
  RawProviderQuoteCandidate,
  ShippingPreference,
  ValidatedShipmentInput,
} from './types.ts';

const VALID_PREFERENCES = new Set<ShippingPreference>([
  'domestic',
  'express',
  'surface',
  'air',
  'ecommerce',
]);

const PRICE_CONSISTENCY_EPSILON = 0.01;
const MAX_SAFE_TEXT_LENGTH = 160;

const SENSITIVE_TEXT_PATTERNS: readonly RegExp[] = [
  // JWT / JWS tokens (including partial 2+ segment eyJ... tokens)
  /\beyJ[A-Za-z0-9_-]{6,}\.[A-Za-z0-9_.-]{6,}/,
  // Common provider/cloud secret prefixes
  /\b(?:sb_secret|sbp|sk|pk|rk|ak|ghp|gho|xox[baprs]|AIza)[_-]?[A-Za-z0-9_-]{8,}\b/i,
  // Long opaque token-like runs (32+ contiguous non-space credential chars)
  /(?:^|\s)[A-Za-z0-9+/_=-]{32,}(?:\s|$)/,
  // Authorization headers / schemes
  /\b(?:bearer|basic)\s+[A-Za-z0-9._~+/=-]+/i,
  // URLs or query-string credentials / parameters
  /https?:\/\/[^\s]+/i,
  /[?&][a-z0-9_.-]+=/i,
  // Key-value secret or identifier assignments
  /\b(?:token|api[_-]?key|apikey|secret|password|passwd|pwd|auth(?:orization)?|cookie|session|sig(?:nature)?|hmac|credential|client[_-]?(?:id|secret)|account[_-]?(?:id|no|number)|acct[_-]?id|merchant[_-]?id)\s*[:=]/i,
  // Sensitive keywords anywhere in text
  /\b(?:bearer|apikey|api_key|api-key|secret|token|password|passwd|authorization|cookie|set-cookie|x-api-key|credential|private_key|client_secret|account_id|account_number|merchant_id)\b/i,
  // Stack traces, file paths, raw JSON/XML dumps, control chars
  /\bat\s+[\w.$<>]+\s*\(/,
  /\b(?:Error|TypeError|SyntaxError|ReferenceError):/,
  /(?:file:\/\/\/|[A-Za-z]:\\|\/(?:usr|home|var|etc|app|srv)\/)/,
  /[{}<>`\r\n]/,
];

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function parseStrictNonNegativeNumber(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    return null;
  }
  return value;
}

function parseStrictPositiveNumber(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
    return null;
  }
  return value;
}

function normalizeOptionalString(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function containsSensitiveOrUnsafeText(text: string): boolean {
  if (text.length > MAX_SAFE_TEXT_LENGTH) {
    return true;
  }
  return SENSITIVE_TEXT_PATTERNS.some((pattern) => pattern.test(text));
}

/**
 * Sanitize optional free-form text (warnings, notes, reasons). Returns undefined
 * when the text is missing, empty, overly long, or matches sensitive/unsafe patterns.
 */
export function sanitizeOptionalProviderText(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  if (containsSensitiveOrUnsafeText(trimmed)) {
    return undefined;
  }
  return trimmed;
}

/**
 * Namespace a provider quote identifier safely so independent providers never collide.
 */
export function namespaceQuoteId(providerId: string, rawId: string): string {
  const safeProviderId = String(providerId || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-');
  const trimmedRawId = String(rawId || '').trim();
  if (!safeProviderId) {
    return trimmedRawId;
  }
  if (trimmedRawId.startsWith(`${safeProviderId}:`)) {
    return trimmedRawId;
  }
  return `${safeProviderId}:${trimmedRawId}`;
}

function normalizeBreakdown(
  rawBreakdown: unknown,
  expectedTotalCost: number
): { valid: true; breakdown: QuoteBreakdown | null } | { valid: false } {
  if (rawBreakdown === undefined || rawBreakdown === null) {
    return { valid: true, breakdown: null };
  }
  if (!isPlainObject(rawBreakdown)) {
    return { valid: false };
  }

  const fields = [
    'baseShippingCharge',
    'fuelSurcharge',
    'fuelSurchargePct',
    'codCharge',
    'otherSurcharges',
    'gstAmount',
    'gstPct',
    'totalCost',
  ] as const;

  const normalized: Record<string, number | null> = {};

  for (const field of fields) {
    const rawValue = rawBreakdown[field];
    if (rawValue === undefined || rawValue === null) {
      normalized[field] = null;
      continue;
    }
    const parsed = parseStrictNonNegativeNumber(rawValue);
    if (parsed === null) {
      return { valid: false };
    }
    normalized[field] = parsed;
  }

  if (normalized.totalCost !== null) {
    if (
      normalized.totalCost <= 0 ||
      Math.abs(normalized.totalCost - expectedTotalCost) > PRICE_CONSISTENCY_EPSILON
    ) {
      return { valid: false };
    }
  }

  return {
    valid: true,
    breakdown: {
      baseShippingCharge: normalized.baseShippingCharge,
      fuelSurcharge: normalized.fuelSurcharge,
      fuelSurchargePct: normalized.fuelSurchargePct,
      codCharge: normalized.codCharge,
      otherSurcharges: normalized.otherSurcharges,
      gstAmount: normalized.gstAmount,
      gstPct: normalized.gstPct,
      totalCost: normalized.totalCost ?? expectedTotalCost,
    },
  };
}

function normalizeSupportedPreferences(
  rawPreferences: unknown
): ShippingPreference[] | undefined {
  if (!Array.isArray(rawPreferences)) {
    return undefined;
  }
  const normalized = rawPreferences
    .filter((entry): entry is string => typeof entry === 'string')
    .map((entry) => entry.trim().toLowerCase() as ShippingPreference)
    .filter((entry) => VALID_PREFERENCES.has(entry));

  return normalized.length > 0 ? Array.from(new Set(normalized)) : undefined;
}

/**
 * Strictly validate and normalize a raw quote returned by a provider adapter.
 * - Rejects zero, negative, non-finite, string, missing, or contradictory prices.
 * - Preserves provider-supplied prices and null optional breakdown fields verbatim.
 * - Rejects demonstration or non-INR records.
 * - Generates unique namespaced IDs within a provider even when quote names slugify identically.
 */
export function normalizeAndValidateProviderQuote(
  rawQuote: unknown,
  adapter: Pick<CourierRateProviderAdapter, 'id' | 'displayName'>,
  shipment: ValidatedShipmentInput,
  seenNamespacedIds?: Set<string>
): NormalizedProviderQuote | null {
  if (!isPlainObject(rawQuote)) {
    return null;
  }

  const candidate = rawQuote as RawProviderQuoteCandidate;

  // Never allow demonstration records inside live Edge Function responses
  if (candidate.isDemonstration === true || candidate.source === 'demonstration') {
    return null;
  }

  if (candidate.currency !== undefined && candidate.currency !== null) {
    if (typeof candidate.currency !== 'string' || candidate.currency.trim().toUpperCase() !== 'INR') {
      return null;
    }
  }

  const name = normalizeOptionalString(candidate.name);
  const serviceCode = normalizeOptionalString(candidate.serviceCode);
  const explicitId = normalizeOptionalString(candidate.id) ?? serviceCode;
  const fallbackSlug =
    !explicitId && name
      ? name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'quote'
      : null;

  const rawId = explicitId ?? fallbackSlug;
  if (!name || !rawId) {
    return null;
  }

  // Strictly validate provided positive prices without fabricating or accepting 0-price placeholders
  const hasExplicitTotalCost =
    candidate.totalCost !== undefined && candidate.totalCost !== null;
  const hasExplicitTotalPrice =
    candidate.totalPrice !== undefined && candidate.totalPrice !== null;

  const parsedTotalCost = hasExplicitTotalCost
    ? parseStrictPositiveNumber(candidate.totalCost)
    : null;
  const parsedTotalPrice = hasExplicitTotalPrice
    ? parseStrictPositiveNumber(candidate.totalPrice)
    : null;

  if (hasExplicitTotalCost && parsedTotalCost === null) {
    return null;
  }
  if (hasExplicitTotalPrice && parsedTotalPrice === null) {
    return null;
  }

  if (
    parsedTotalCost !== null &&
    parsedTotalPrice !== null &&
    Math.abs(parsedTotalCost - parsedTotalPrice) > PRICE_CONSISTENCY_EPSILON
  ) {
    return null;
  }

  const totalCost = parsedTotalCost ?? parsedTotalPrice;
  if (totalCost === null) {
    return null;
  }

  const breakdownResult = normalizeBreakdown(candidate.breakdown, totalCost);
  if (!breakdownResult.valid) {
    return null;
  }

  // Reject invalid numeric transit days when explicitly provided
  let minDays: number | null = null;
  if (candidate.minDays !== undefined && candidate.minDays !== null) {
    minDays = parseStrictPositiveNumber(candidate.minDays);
    if (minDays === null) return null;
  }

  let maxDays: number | null = null;
  if (candidate.maxDays !== undefined && candidate.maxDays !== null) {
    maxDays = parseStrictPositiveNumber(candidate.maxDays);
    if (maxDays === null) return null;
  }

  if (minDays !== null && maxDays !== null && maxDays < minDays) {
    return null;
  }

  let avgDays: number | null = null;
  if (minDays !== null && maxDays !== null) {
    avgDays = (minDays + maxDays) / 2;
  } else if (minDays !== null || maxDays !== null) {
    avgDays = minDays ?? maxDays;
  } else if (candidate.avgDays !== undefined && candidate.avgDays !== null) {
    avgDays = parseStrictPositiveNumber(candidate.avgDays);
    if (avgDays === null) return null;
  }

  let chargeableWeightKg = shipment.chargeableWeightKg;
  if (candidate.chargeableWeightKg !== undefined && candidate.chargeableWeightKg !== null) {
    const parsedWeight = parseStrictPositiveNumber(candidate.chargeableWeightKg);
    if (parsedWeight === null) return null;
    chargeableWeightKg = parsedWeight;
  }

  const codSupported =
    candidate.codSupported === true
      ? true
      : candidate.codSupported === false
        ? false
        : null;

  const isCodMode = shipment.paymentMode === 'cod';
  const availableForMode =
    candidate.availableForMode === false
      ? false
      : isCodMode
        ? codSupported === true
        : true;

  let recommendedRank: number | undefined;
  if (candidate.recommendedRank !== undefined && candidate.recommendedRank !== null) {
    const parsedRank = parseStrictPositiveNumber(candidate.recommendedRank);
    if (parsedRank === null) return null;
    recommendedRank = parsedRank;
  }

  let namespacedId = namespaceQuoteId(adapter.id, rawId);
  if (seenNamespacedIds) {
    if (!explicitId && seenNamespacedIds.has(namespacedId)) {
      let suffix = 2;
      while (seenNamespacedIds.has(`${namespacedId}-${suffix}`)) {
        suffix += 1;
      }
      namespacedId = `${namespacedId}-${suffix}`;
    } else if (explicitId && seenNamespacedIds.has(namespacedId)) {
      // Disambiguate colliding intra-provider explicit IDs safely
      let suffix = 2;
      while (seenNamespacedIds.has(`${namespacedId}-${suffix}`)) {
        suffix += 1;
      }
      namespacedId = `${namespacedId}-${suffix}`;
    }
    seenNamespacedIds.add(namespacedId);
  }

  const supportedPreferences = normalizeSupportedPreferences(candidate.supportedPreferences);
  const safeNotes = sanitizeOptionalProviderText(candidate.notes) ?? '';

  return {
    id: namespacedId,
    providerId: adapter.id,
    providerDisplayName: adapter.displayName,
    carrierName: normalizeOptionalString(candidate.carrierName) ?? name,
    serviceCode,
    currency: 'INR',
    name,
    shippingMode: normalizeOptionalString(candidate.shippingMode),
    serviceLabel: normalizeOptionalString(candidate.serviceLabel),
    ...(supportedPreferences ? { supportedPreferences } : {}),
    notes: safeNotes,
    isDemonstration: false,
    source: 'live',
    chargeableWeightKg,
    effectivePaymentMode: shipment.paymentMode,
    codSupported,
    availableForMode,
    minDays,
    maxDays,
    avgDays,
    totalCost,
    totalPrice: totalCost,
    breakdown: breakdownResult.breakdown,
    badges: [],
    ...(recommendedRank !== undefined ? { recommendedRank } : {}),
  };
}

const SAFE_STATUS_CODES: Record<ProviderOutcomeStatus, string> = {
  ok: 'OK',
  empty: 'NO_QUOTES_AVAILABLE',
  unsupported: 'UNSUPPORTED_SHIPMENT',
  timeout: 'PROVIDER_TIMEOUT',
  auth_error: 'PROVIDER_AUTH_ERROR',
  rate_limited: 'PROVIDER_RATE_LIMITED',
  upstream_error: 'PROVIDER_UNAVAILABLE',
  malformed_response: 'MALFORMED_PROVIDER_RESPONSE',
};

const CANONICAL_UNSUPPORTED_MESSAGES: Record<ProviderUnsupportedReasonCode, string> = {
  WEIGHT_LIMIT_EXCEEDED: 'exceeds this provider weight limit.',
  DIMENSION_LIMIT_EXCEEDED: 'exceeds this provider parcel dimension limit.',
  PAYMENT_MODE_UNSUPPORTED: 'does not support the selected payment mode.',
  PREFERENCE_UNSUPPORTED: 'does not support the selected shipping preference.',
  UNSUPPORTED_SHIPMENT: 'does not support this shipment configuration.',
};

/**
 * Produce a canonical, credential-free message for unsupported shipment skips.
 * Prefers canonical code-based descriptions and drops unsafe arbitrary text.
 */
export function sanitizeUnsupportedReason(
  adapter: Pick<CourierRateProviderAdapter, 'id' | 'displayName'>,
  reasonCode: ProviderUnsupportedReasonCode | undefined,
  rawReason: unknown
): string {
  const label = adapter.displayName || adapter.id || 'Courier provider';
  const safeCustom = sanitizeOptionalProviderText(rawReason);
  if (safeCustom && !reasonCode) {
    return safeCustom;
  }
  const canonicalSuffix =
    CANONICAL_UNSUPPORTED_MESSAGES[reasonCode ?? 'UNSUPPORTED_SHIPMENT'] ??
    CANONICAL_UNSUPPORTED_MESSAGES.UNSUPPORTED_SHIPMENT;
  if (reasonCode === 'WEIGHT_LIMIT_EXCEEDED' || reasonCode === 'DIMENSION_LIMIT_EXCEEDED') {
    return `Shipment ${canonicalSuffix.replace('this provider', label)}`;
  }
  return `${label} ${canonicalSuffix}`;
}

/**
 * Convert any upstream error or provider failure into a sanitized, credential-free message.
 * Never returns raw error messages, upstream bodies, headers, tokens, or stack traces.
 */
export function sanitizeProviderFailure(
  adapter: Pick<CourierRateProviderAdapter, 'id' | 'displayName'>,
  error: unknown,
  fallbackStatus: ProviderOutcomeStatus = 'upstream_error'
): { status: ProviderOutcomeStatus; code: string; message: string } {
  const errName =
    error && typeof error === 'object' && 'name' in error
      ? String((error as { name?: unknown }).name || '')
      : '';
  const errCode =
    error && typeof error === 'object' && 'code' in error
      ? String((error as { code?: unknown }).code || '').toUpperCase()
      : '';

  let status: ProviderOutcomeStatus = fallbackStatus;
  if (errName === 'AbortError' || errCode === 'PROVIDER_TIMEOUT' || errCode === 'TIMEOUT') {
    status = 'timeout';
  } else if (errCode === 'AUTH_ERROR' || errCode === 'PROVIDER_AUTH_ERROR' || errCode === 'UNAUTHORIZED') {
    status = 'auth_error';
  } else if (errCode === 'RATE_LIMITED' || errCode === 'PROVIDER_RATE_LIMITED') {
    status = 'rate_limited';
  } else if (errCode === 'MALFORMED_RESPONSE' || errCode === 'MALFORMED_PROVIDER_RESPONSE') {
    status = 'malformed_response';
  } else if (errCode === 'UNSUPPORTED_SHIPMENT') {
    status = 'unsupported';
  }

  const label = adapter.displayName || adapter.id || 'Courier provider';

  switch (status) {
    case 'timeout':
      return {
        status,
        code: SAFE_STATUS_CODES.timeout,
        message: `${label} did not respond within the allowed time.`,
      };
    case 'auth_error':
      return {
        status,
        code: SAFE_STATUS_CODES.auth_error,
        message: `${label} could not authenticate with its configured service.`,
      };
    case 'rate_limited':
      return {
        status,
        code: SAFE_STATUS_CODES.rate_limited,
        message: `${label} is temporarily rate limited. Please try again shortly.`,
      };
    case 'malformed_response':
      return {
        status,
        code: SAFE_STATUS_CODES.malformed_response,
        message: `${label} returned an invalid quote response and was skipped.`,
      };
    case 'unsupported':
      return {
        status,
        code: SAFE_STATUS_CODES.unsupported,
        message: `${label} does not support this shipment configuration.`,
      };
    case 'empty':
      return {
        status,
        code: SAFE_STATUS_CODES.empty,
        message: `${label} returned no available rates for this route.`,
      };
    default:
      return {
        status: 'upstream_error',
        code: SAFE_STATUS_CODES.upstream_error,
        message: `${label} is temporarily unavailable.`,
      };
  }
}

/**
 * Strip potential credentials, JWTs, URLs, query parameters, stack traces, or
 * raw upstream details from adapter-provided warning strings.
 */
export function sanitizeWarningText(warning: unknown, fallbackLabel: string): string | undefined {
  if (typeof warning !== 'string') return undefined;
  const trimmed = warning.trim();
  if (!trimmed) return undefined;
  if (containsSensitiveOrUnsafeText(trimmed)) {
    return `${fallbackLabel} reported a partial availability notice.`;
  }
  return trimmed;
}
