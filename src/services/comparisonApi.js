import {
  supabase,
  supabaseConfig,
  isSupabaseConfigured,
} from '../lib/supabaseClient';
import { buildShipmentSummary } from '../utils/weightCalculator';
import { DEMO_COURIER_RECORDS } from '../data/demoCourierData';

import {
  sanitizeProviderStatuses,
  sanitizeProviderWarningText,
  sanitizeProviderWarnings,
} from '../components/comparison/comparisonStatusHelpers';

export const COMPARE_RATES_TIMEOUT_MS = 8000;

const ALLOWED_SHIPPING_PREFERENCES = new Set([
  'domestic',
  'express',
  'surface',
  'air',
  'ecommerce',
]);

const ALLOWED_PAYMENT_MODES = new Set(['prepaid', 'cod']);

function toStrictJsonNumber(value) {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : NaN;
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return NaN;
    const parsed = Number(trimmed);
    return Number.isFinite(parsed) ? parsed : NaN;
  }
  return NaN;
}

/**
 * Build the strict JSON request payload expected by the compare-rates Edge Function.
 * Converts calculator string fields into actual finite JavaScript numbers and excludes
 * client-calculated prices, couriers, or source flags.
 */
export function buildEdgeFunctionComparePayload(formValues = {}) {
  const pickupPin = String(formValues.pickupPin ?? '').trim();
  const deliveryPin = String(formValues.deliveryPin ?? '').trim();
  const weightKg = toStrictJsonNumber(formValues.weightKg);
  const lengthCm = toStrictJsonNumber(formValues.lengthCm);
  const widthCm = toStrictJsonNumber(formValues.widthCm);
  const heightCm = toStrictJsonNumber(formValues.heightCm);
  const paymentMode = String(formValues.paymentMode ?? '')
    .trim()
    .toLowerCase();
  const rawPreference = String(formValues.shippingPreference ?? 'domestic')
    .trim()
    .toLowerCase();
  const shippingPreference = ALLOWED_SHIPPING_PREFERENCES.has(rawPreference)
    ? rawPreference
    : 'domestic';

  return {
    pickupPin,
    deliveryPin,
    weightKg,
    lengthCm,
    widthCm,
    heightCm,
    paymentMode: ALLOWED_PAYMENT_MODES.has(paymentMode) ? paymentMode : paymentMode,
    shippingPreference,
  };
}

function hasValidNumericPayload(payload) {
  return (
    typeof payload.weightKg === 'number' &&
    Number.isFinite(payload.weightKg) &&
    typeof payload.lengthCm === 'number' &&
    Number.isFinite(payload.lengthCm) &&
    typeof payload.widthCm === 'number' &&
    Number.isFinite(payload.widthCm) &&
    typeof payload.heightCm === 'number' &&
    Number.isFinite(payload.heightCm)
  );
}

async function resolveAccessToken({ accessToken, session, isAuthenticated, client }) {
  if (typeof accessToken === 'string' && accessToken.trim()) {
    return accessToken.trim();
  }
  if (typeof session?.access_token === 'string' && session.access_token.trim()) {
    return session.access_token.trim();
  }
  if (isAuthenticated === false || !client?.auth?.getSession) {
    return '';
  }

  try {
    const { data, error } = await client.auth.getSession();
    if (error) return '';
    const token = data?.session?.access_token;
    return typeof token === 'string' ? token.trim() : '';
  } catch {
    return '';
  }
}

async function parseJsonSafely(response) {
  try {
    const text = await response.text();
    if (!text) return { ok: false, data: null };
    const parsed = JSON.parse(text);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: false, data: null };
    }
    return { ok: true, data: parsed };
  } catch {
    return { ok: false, data: null };
  }
}

function parseRetryAfterSeconds(response, payload) {
  const candidates = [
    payload?.retryAfterSeconds,
    payload?.retry_after_seconds,
    typeof response?.headers?.get === 'function' ? response.headers.get('Retry-After') : null,
  ];

  for (const candidate of candidates) {
    if (typeof candidate === 'number') {
      if (Number.isSafeInteger(candidate) && candidate >= 1) {
        return candidate;
      }
      continue;
    }
    if (typeof candidate === 'string') {
      const trimmed = candidate.trim();
      if (/^\d+$/.test(trimmed)) {
        const parsed = Number.parseInt(trimmed, 10);
        if (Number.isSafeInteger(parsed) && parsed >= 1) {
          return parsed;
        }
      }
    }
  }

  return null;
}

function buildErrorResult({
  code,
  statusCode = null,
  message,
  fieldErrors = null,
  retryable = false,
  extraError = null,
  extraLiveStatus = null,
}) {
  return {
    status: 'error',
    source: null,
    isLive: false,
    shipment: null,
    couriers: [],
    error: {
      code,
      statusCode,
      message,
      ...(fieldErrors ? { fieldErrors } : {}),
      ...(extraError || {}),
      retryable,
    },
    liveStatus: {
      attempted: true,
      available: false,
      statusCode,
      code,
      message,
      ...(extraLiveStatus || {}),
    },
  };
}

function normalizeHttpErrorResponse(statusCode, payload, response = null) {
  const serverCode = typeof payload?.code === 'string' ? payload.code.trim() : '';
  const safeServerMessage = sanitizeProviderWarningText(payload?.message);
  const providerWarnings = sanitizeProviderWarnings(payload?.providerWarnings);
  const providerStatuses = sanitizeProviderStatuses(payload?.providerStatuses);

  if (statusCode === 400) {
    const fieldErrors =
      payload?.errors && typeof payload.errors === 'object' && !Array.isArray(payload.errors)
        ? payload.errors
        : null;
    return buildErrorResult({
      code: serverCode || 'VALIDATION_ERROR',
      statusCode: 400,
      message:
        safeServerMessage ||
        'Please review your shipment details and correct any invalid fields.',
      fieldErrors,
      retryable: false,
    });
  }

  if (statusCode === 401) {
    return buildErrorResult({
      code: serverCode || 'UNAUTHORIZED',
      statusCode: 401,
      message:
        'Your authentication session has expired or is invalid. Please sign in again to check live courier rates.',
      retryable: false,
    });
  }

  if (statusCode === 403) {
    return buildErrorResult({
      code: serverCode || 'ORIGIN_NOT_ALLOWED',
      statusCode: 403,
      message: 'Live courier rate lookup is not permitted from this application origin.',
      retryable: false,
    });
  }

  if (statusCode === 405) {
    return buildErrorResult({
      code: serverCode || 'METHOD_NOT_ALLOWED',
      statusCode: 405,
      message: 'Unsupported request method when contacting the courier comparison service.',
      retryable: false,
    });
  }

  if (statusCode === 422) {
    return buildErrorResult({
      code: serverCode || 'NO_SERVICEABLE_QUOTES',
      statusCode: 422,
      message:
        safeServerMessage ||
        'Configured courier providers could not service this shipment configuration.',
      retryable: false,
      extraError: { providerWarnings, providerStatuses },
      extraLiveStatus: { providerWarnings, providerStatuses },
    });
  }

  if (statusCode === 429) {
    const retryAfterSeconds = parseRetryAfterSeconds(response, payload);
    const limit =
      typeof payload?.limit === 'number' &&
      Number.isSafeInteger(payload.limit) &&
      payload.limit >= 1
        ? payload.limit
        : null;
    const waitUnit = retryAfterSeconds === 1 ? 'second' : 'seconds';
    const message =
      retryAfterSeconds !== null
        ? `You have reached the live comparison request limit${
            limit ? ` (${limit} requests per window)` : ''
          }. Please wait ${retryAfterSeconds} ${waitUnit} before trying again.`
        : 'You have reached the live comparison request limit. Please wait a moment and try again.';

    return buildErrorResult({
      code: serverCode || 'RATE_LIMITED',
      statusCode: 429,
      message,
      retryable: true,
      extraError: { retryAfterSeconds, limit },
      extraLiveStatus: { retryAfterSeconds, limit },
    });
  }

  if (statusCode === 502) {
    return buildErrorResult({
      code: serverCode || 'NO_LIVE_QUOTES_RETURNED',
      statusCode: 502,
      message:
        safeServerMessage || 'No live courier quotes could be retrieved for this shipment.',
      retryable: true,
      extraError: {
        partialFailure: Boolean(payload?.partialFailure),
        providerWarnings,
        providerStatuses,
      },
      extraLiveStatus: {
        partialFailure: Boolean(payload?.partialFailure),
        providerWarnings,
        providerStatuses,
      },
    });
  }

  if (statusCode === 503 && serverCode === 'RATE_LIMIT_UNAVAILABLE') {
    return buildErrorResult({
      code: 'RATE_LIMIT_UNAVAILABLE',
      statusCode: 503,
      message:
        'Rate-limit verification is temporarily unavailable. Your shipment details were preserved so you can try again shortly.',
      retryable: true,
    });
  }

  if (statusCode === 504) {
    return buildErrorResult({
      code: serverCode || 'PROVIDER_TIMEOUT',
      statusCode: 504,
      message:
        safeServerMessage ||
        'Live courier providers timed out before returning quotes. Please try again shortly.',
      retryable: true,
      extraError: {
        partialFailure: true,
        providerWarnings,
        providerStatuses,
      },
      extraLiveStatus: {
        partialFailure: true,
        providerWarnings,
        providerStatuses,
      },
    });
  }

  if (statusCode >= 500) {
    return buildErrorResult({
      code: serverCode || 'INTERNAL_ERROR',
      statusCode,
      message:
        'Live courier rate service encountered a temporary error. Please try again shortly.',
      retryable: true,
    });
  }

  return buildErrorResult({
    code: serverCode || 'UNEXPECTED_HTTP_ERROR',
    statusCode,
    message: 'Unexpected response received from the courier comparison service.',
    retryable: false,
  });
}

function isValidLiveSuccessEnvelope(data) {
  return (
    Boolean(data) &&
    typeof data === 'object' &&
    data.status === 'ready' &&
    data.code === 'OK' &&
    data.source === 'live' &&
    Array.isArray(data.quotes) &&
    data.quotes.length > 0 &&
    data.quotes.every(
      (quote) =>
        quote &&
        typeof quote === 'object' &&
        quote.isDemonstration === false &&
        quote.source === 'live'
    )
  );
}

/**
 * Service boundary separating UI components from the backend Edge Function and
 * demonstration fallback dataset.
 *
 * - Authenticated users with an active Supabase session invoke the deployed
 *   `compare-rates` Edge Function via authenticated POST with an 8-second timeout.
 * - Guests (no active session) skip the authenticated Edge Function and use
 *   clearly labeled demonstration courier records.
 * - HTTP 503 (`LIVE_PROVIDER_NOT_CONFIGURED`) is treated gracefully as an
 *   unavailable live service with explicit demonstration fallback metadata,
 *   never as a live comparison.
 */
export async function prepareShipmentComparison(formValues, options = {}) {
  const {
    session = null,
    accessToken = '',
    isAuthenticated,
    client = supabase,
    fetchFn = typeof globalThis !== 'undefined' ? globalThis.fetch : undefined,
    config = {
      url: supabaseConfig.url,
      publishableKey: supabaseConfig.publishableKey,
      isConfigured: isSupabaseConfigured,
    },
    timeoutMs = COMPARE_RATES_TIMEOUT_MS,
    demoDelayMs = 450,
    signal: upstreamSignal,
  } = options;

  const shipment = buildShipmentSummary(formValues);
  const resolvedToken = await resolveAccessToken({
    accessToken,
    session,
    isAuthenticated,
    client,
  });

  const hasConfig = Boolean(
    config?.isConfigured && config?.url && config?.publishableKey
  );

  // Guests (and unconfigured environments) preserve the existing demonstration experience
  if (!resolvedToken && isAuthenticated !== true) {
    if (demoDelayMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, demoDelayMs));
    }
    return {
      status: 'ready',
      source: 'demonstration',
      isLive: false,
      shipment,
      couriers: DEMO_COURIER_RECORDS,
      liveStatus: {
        attempted: false,
        available: false,
        statusCode: null,
        code: hasConfig ? 'GUEST_SESSION' : 'SUPABASE_UNCONFIGURED',
        message: hasConfig
          ? 'Showing demonstration courier options. Sign in to check live rate availability.'
          : 'Supabase is not configured. Showing demonstration courier options.',
      },
    };
  }

  if (!hasConfig) {
    if (demoDelayMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, demoDelayMs));
    }
    return {
      status: 'ready',
      source: 'demonstration',
      isLive: false,
      shipment,
      couriers: DEMO_COURIER_RECORDS,
      liveStatus: {
        attempted: false,
        available: false,
        statusCode: null,
        code: 'SUPABASE_UNCONFIGURED',
        message: 'Supabase is not configured. Showing demonstration courier options.',
      },
    };
  }

  if (!resolvedToken) {
    return buildErrorResult({
      code: 'UNAUTHORIZED',
      statusCode: 401,
      message:
        'Your authentication session is missing or expired. Please sign in again to compare live rates.',
      retryable: false,
    });
  }

  const requestPayload = buildEdgeFunctionComparePayload(formValues);
  if (!hasValidNumericPayload(requestPayload)) {
    return buildErrorResult({
      code: 'VALIDATION_ERROR',
      statusCode: 400,
      message: 'Weight and parcel dimensions must be valid finite numbers.',
      retryable: false,
    });
  }

  if (typeof fetchFn !== 'function') {
    return buildErrorResult({
      code: 'NETWORK_ERROR',
      statusCode: null,
      message: 'Network client is unavailable in this environment.',
      retryable: true,
    });
  }

  const baseUrl = String(config.url).trim().replace(/\/+$/, '');
  const endpointUrl = `${baseUrl}/functions/v1/compare-rates`;

  const controller = new AbortController();
  let timedOut = false;

  const abortFromUpstream = () => controller.abort(upstreamSignal?.reason);
  if (upstreamSignal) {
    if (upstreamSignal.aborted) {
      controller.abort(upstreamSignal.reason);
    } else {
      upstreamSignal.addEventListener('abort', abortFromUpstream, { once: true });
    }
  }

  const timerId = setTimeout(() => {
    timedOut = true;
    controller.abort(new Error('Request timed out'));
  }, timeoutMs);

  let response;
  try {
    response = await fetchFn(endpointUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${resolvedToken}`,
        apikey: String(config.publishableKey).trim(),
      },
      body: JSON.stringify(requestPayload),
      signal: controller.signal,
    });
  } catch (err) {
    if (timedOut || err?.name === 'AbortError') {
      return buildErrorResult({
        code: 'REQUEST_TIMEOUT',
        statusCode: null,
        message:
          'The live rate comparison request timed out. Please try again in a moment.',
        retryable: true,
      });
    }
    return buildErrorResult({
      code: 'NETWORK_ERROR',
      statusCode: null,
      message:
        'Unable to reach the courier comparison service. Check your connection and try again.',
      retryable: true,
    });
  } finally {
    clearTimeout(timerId);
    if (upstreamSignal) {
      upstreamSignal.removeEventListener('abort', abortFromUpstream);
    }
  }

  const { ok: isJsonValid, data } = await parseJsonSafely(response);
  if (!isJsonValid) {
    return buildErrorResult({
      code: 'MALFORMED_RESPONSE',
      statusCode: response.status,
      message:
        'Received an invalid response from the courier comparison service. Please try again.',
      retryable: true,
    });
  }

  // Expected Phase 4B response when no external courier provider is configured
  if (
    response.status === 503 &&
    data.code === 'LIVE_PROVIDER_NOT_CONFIGURED' &&
    data.status === 'unavailable'
  ) {
    const unavailableMessage =
      typeof data.message === 'string' && data.message.trim()
        ? data.message.trim()
        : 'Live courier comparison is not yet available. No external courier provider is configured.';

    return {
      status: 'unavailable',
      source: 'demonstration',
      isLive: false,
      shipment,
      couriers: DEMO_COURIER_RECORDS,
      liveStatus: {
        attempted: true,
        available: false,
        statusCode: 503,
        code: 'LIVE_PROVIDER_NOT_CONFIGURED',
        message: unavailableMessage,
      },
    };
  }

  if (!response.ok) {
    return normalizeHttpErrorResponse(response.status, data, response);
  }

  if (!isValidLiveSuccessEnvelope(data)) {
    return buildErrorResult({
      code: 'MALFORMED_RESPONSE',
      statusCode: response.status,
      message:
        'Live courier quote response format was invalid or incomplete. Please try again.',
      retryable: true,
    });
  }

  const providerStatuses = sanitizeProviderStatuses(data.providerStatuses);
  const providerWarnings = sanitizeProviderWarnings(data.providerWarnings);
  const hasFailedProviderStatus = providerStatuses.some(
    (entry) => entry.status !== 'ok' && entry.status !== 'unsupported' && entry.status !== 'empty'
  );
  const partialFailure = Boolean(data.partialFailure) || hasFailedProviderStatus;
  const incompleteCoverage =
    partialFailure ||
    providerStatuses.some((entry) => entry.status !== 'ok') ||
    providerWarnings.length > 0;

  return {
    status: 'ready',
    source: 'live',
    isLive: true,
    partialFailure,
    incompleteCoverage,
    shipment,
    couriers: data.quotes,
    providerStatuses,
    providerWarnings,
    liveStatus: {
      attempted: true,
      available: true,
      statusCode: response.status,
      code: 'OK',
      partialFailure,
      incompleteCoverage,
      providerStatuses,
      providerWarnings,
      message: incompleteCoverage
        ? 'Partial live courier rates retrieved.'
        : 'Live courier rates retrieved.',
    },
  };
}
