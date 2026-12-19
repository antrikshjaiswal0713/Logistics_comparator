import type {
  CompareRatesHandlerDeps,
  CourierRateProviderAdapter,
  NormalizedProviderQuote,
  ProviderStatusSummary,
  RateLimitCheckResult,
  SupabaseAuthLikeClient,
  ValidatedShipmentInput,
  ValidRateLimitRpcRow,
} from './types.ts';
import {
  normalizeAndValidateProviderQuote,
  sanitizeProviderFailure,
  sanitizeUnsupportedReason,
  sanitizeWarningText,
} from './normalizer.ts';

export const ALLOWED_ORIGINS = new Set<string>([
  'http://localhost:5174',
  'https://logisticscomparator-bxwq.vercel.app',
]);

const VALID_PAYMENT_MODES = new Set<string>(['prepaid', 'cod']);
const VALID_SHIPPING_PREFERENCES = new Set<string>([
  'domestic',
  'express',
  'surface',
  'air',
  'ecommerce',
]);

const PIN_REGEX = /^[1-9]\d{5}$/;
export const DEFAULT_VOLUMETRIC_DIVISOR = 5000;
export const MIN_WEIGHT_KG = 0.05;
export const MAX_WEIGHT_KG = 500;
export const MIN_DIMENSION_CM = 1;
export const MAX_DIMENSION_CM = 300;
export const DEFAULT_PROVIDER_TIMEOUT_MS = 5000;

function roundTo2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function parseStrictFiniteNumber(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : NaN;
}

export function buildCorsHeaders(origin: string | null): Record<string, string> {
  const headers: Record<string, string> = {
    Vary: 'Origin',
    'Content-Type': 'application/json; charset=utf-8',
  };

  if (origin && ALLOWED_ORIGINS.has(origin)) {
    headers['Access-Control-Allow-Origin'] = origin;
    headers['Access-Control-Allow-Headers'] =
      'authorization, x-client-info, apikey, content-type';
    headers['Access-Control-Allow-Methods'] = 'POST, OPTIONS';
    headers['Access-Control-Max-Age'] = '86400';
  }

  return headers;
}

function jsonResponse(
  status: number,
  body: Record<string, unknown>,
  corsHeaders: Record<string, string>,
  extraHeaders: Record<string, string> = {}
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      ...extraHeaders,
    },
  });
}

function createAbortError(message: string): Error {
  const err = new Error(message);
  err.name = 'AbortError';
  return err;
}

function safeCancelStream(stream: ReadableStream<Uint8Array> | null | undefined): void {
  if (!stream || typeof stream.cancel !== 'function') return;
  try {
    void Promise.resolve(stream.cancel()).catch(() => {});
  } catch {
    // ignore synchronous stream cancel errors
  }
}

/**
 * Execute an asynchronous operation with a strict timeout signal that covers the
 * entire operation (not just initial connection headers).
 */
export async function runWithTimeoutSignal<T>(
  task: (signal: AbortSignal) => Promise<T>,
  timeoutMs: number = DEFAULT_PROVIDER_TIMEOUT_MS,
  upstreamSignal?: AbortSignal,
  timeoutLabel: string = 'Provider request'
): Promise<T> {
  const controller = new AbortController();
  let timedOut = false;
  let settled = false;

  const abortFromUpstream = () => {
    controller.abort(upstreamSignal?.reason ?? createAbortError(`${timeoutLabel} aborted`));
  };

  if (upstreamSignal) {
    if (upstreamSignal.aborted) {
      abortFromUpstream();
    } else {
      upstreamSignal.addEventListener('abort', abortFromUpstream, { once: true });
    }
  }

  const timerId = setTimeout(() => {
    if (settled) return;
    timedOut = true;
    controller.abort(createAbortError(`${timeoutLabel} timed out after ${timeoutMs}ms`));
  }, timeoutMs);

  let onAbortListener: (() => void) | null = null;
  const abortPromise = new Promise<never>((_resolve, reject) => {
    if (controller.signal.aborted) {
      reject(createAbortError(`${timeoutLabel} aborted`));
      return;
    }
    onAbortListener = () => {
      reject(
        timedOut
          ? createAbortError(`${timeoutLabel} timed out after ${timeoutMs}ms`)
          : createAbortError(`${timeoutLabel} aborted`)
      );
    };
    controller.signal.addEventListener('abort', onAbortListener, { once: true });
  });

  try {
    return await Promise.race([task(controller.signal), abortPromise]);
  } finally {
    settled = true;
    clearTimeout(timerId);
    if (upstreamSignal) {
      upstreamSignal.removeEventListener('abort', abortFromUpstream);
    }
    if (onAbortListener) {
      controller.signal.removeEventListener('abort', onAbortListener);
    }
  }
}

/**
 * Reusable fetch wrapper whose timeout remains active across response headers,
 * body convenience methods (text/json/arrayBuffer/blob), and direct stream-reader
 * consumption (`response.body.getReader()`), with deterministic timer and listener cleanup.
 */
export async function fetchWithTimeout(
  url: string | URL,
  init: RequestInit = {},
  timeoutMs: number = DEFAULT_PROVIDER_TIMEOUT_MS,
  fetchImpl: typeof fetch = fetch
): Promise<Response> {
  const controller = new AbortController();
  const upstreamSignal = init.signal ?? undefined;
  let timedOut = false;
  let cleanedUp = false;
  let activeResponse: Response | null = null;

  let timerId: ReturnType<typeof setTimeout> | null = null;

  const cleanup = () => {
    if (cleanedUp) return;
    cleanedUp = true;
    if (timerId !== null) {
      clearTimeout(timerId);
      timerId = null;
    }
    if (upstreamSignal) {
      upstreamSignal.removeEventListener('abort', abortFromUpstream);
    }
    controller.signal.removeEventListener('abort', onControllerAbortCleanup);
  };

  const abortFromUpstream = () => {
    controller.abort(upstreamSignal?.reason ?? createAbortError('Request aborted'));
  };

  const onControllerAbortCleanup = () => {
    safeCancelStream(activeResponse?.body);
    cleanup();
  };

  controller.signal.addEventListener('abort', onControllerAbortCleanup, { once: true });

  if (upstreamSignal) {
    if (upstreamSignal.aborted) {
      abortFromUpstream();
    } else {
      upstreamSignal.addEventListener('abort', abortFromUpstream, { once: true });
    }
  }

  timerId = setTimeout(() => {
    timedOut = true;
    controller.abort(createAbortError(`Provider request timed out after ${timeoutMs}ms`));
  }, timeoutMs);

  let fetchAbortListener: (() => void) | null = null;
  const fetchAbortPromise = new Promise<never>((_resolve, reject) => {
    if (controller.signal.aborted) {
      reject(
        createAbortError(
          timedOut
            ? `Provider request timed out after ${timeoutMs}ms`
            : 'Request aborted'
        )
      );
      return;
    }
    fetchAbortListener = () => {
      reject(
        createAbortError(
          timedOut
            ? `Provider request timed out after ${timeoutMs}ms`
            : 'Request aborted'
        )
      );
    };
    controller.signal.addEventListener('abort', fetchAbortListener, { once: true });
  });

  let response: Response;
  try {
    response = await Promise.race([
      fetchImpl(url, {
        ...init,
        signal: controller.signal,
      }),
      fetchAbortPromise,
    ]);
    activeResponse = response;
  } catch (err) {
    cleanup();
    if (timedOut) {
      throw createAbortError(`Provider request timed out after ${timeoutMs}ms`);
    }
    throw err;
  } finally {
    if (fetchAbortListener) {
      controller.signal.removeEventListener('abort', fetchAbortListener);
    }
  }

  if (!response.body) {
    cleanup();
  }

  const raceWithAbort = <T>(
    operation: () => Promise<T>,
    timeoutMessage: string,
    abortMessage: string,
    cleanupAfter: boolean
  ): Promise<T> => {
    let bodyAbortListener: (() => void) | null = null;
    const abortBodyPromise = new Promise<never>((_resolve, reject) => {
      if (controller.signal.aborted) {
        safeCancelStream(response.body);
        reject(createAbortError(timedOut ? timeoutMessage : abortMessage));
        return;
      }
      bodyAbortListener = () => {
        safeCancelStream(response.body);
        reject(createAbortError(timedOut ? timeoutMessage : abortMessage));
      };
      controller.signal.addEventListener('abort', bodyAbortListener, { once: true });
    });

    return Promise.race([operation(), abortBodyPromise]).finally(() => {
      if (bodyAbortListener) {
        controller.signal.removeEventListener('abort', bodyAbortListener);
      }
      if (cleanupAfter) {
        cleanup();
      }
    });
  };

  const wrapBodyReader = <T>(readerFn: () => Promise<T>): Promise<T> =>
    raceWithAbort(
      readerFn,
      `Provider response body timed out after ${timeoutMs}ms`,
      'Provider response body aborted',
      true
    );

  const originalBody = response.body;
  let wrappedBody: ReadableStream<Uint8Array> | null = originalBody;

  if (originalBody && typeof originalBody === 'object') {
    wrappedBody = new Proxy(originalBody, {
      get(bodyTarget, bodyProp) {
        if (bodyProp === 'cancel') {
          return (reason?: unknown) => {
            cleanup();
            if (typeof bodyTarget.cancel === 'function') {
              return Promise.resolve(bodyTarget.cancel(reason)).catch(() => undefined);
            }
            return Promise.resolve(undefined);
          };
        }
        if (bodyProp === 'getReader') {
          return (...args: unknown[]) => {
            const rawReader = Reflect.apply(
              bodyTarget.getReader as (...a: unknown[]) => ReadableStreamDefaultReader<Uint8Array>,
              bodyTarget,
              args
            );
            return new Proxy(rawReader, {
              get(readerTarget, readerProp) {
                if (readerProp === 'read') {
                  return () =>
                    raceWithAbort(
                      () => readerTarget.read(),
                      `Provider response stream timed out after ${timeoutMs}ms`,
                      'Provider response stream aborted',
                      false
                    ).then(
                      (chunk) => {
                        if (chunk?.done) {
                          cleanup();
                        }
                        return chunk;
                      },
                      (err) => {
                        cleanup();
                        throw err;
                      }
                    );
                }
                if (readerProp === 'cancel') {
                  return (reason?: unknown) => {
                    cleanup();
                    if (typeof readerTarget.cancel === 'function') {
                      return Promise.resolve(readerTarget.cancel(reason)).catch(() => undefined);
                    }
                    return Promise.resolve(undefined);
                  };
                }
                if (readerProp === 'releaseLock') {
                  return () => {
                    cleanup();
                    if (typeof readerTarget.releaseLock === 'function') {
                      return readerTarget.releaseLock();
                    }
                    return undefined;
                  };
                }
                const readerVal = Reflect.get(readerTarget, readerProp, readerTarget);
                return typeof readerVal === 'function' ? readerVal.bind(readerTarget) : readerVal;
              },
            });
          };
        }
        const bodyVal = Reflect.get(bodyTarget, bodyProp, bodyTarget);
        return typeof bodyVal === 'function' ? bodyVal.bind(bodyTarget) : bodyVal;
      },
    });
  }

  const originalText = response.text.bind(response);
  const originalJson = response.json.bind(response);
  const originalArrayBuffer = response.arrayBuffer.bind(response);
  const originalBlob = response.blob.bind(response);

  return new Proxy(response, {
    get(target, prop) {
      if (prop === 'body') return wrappedBody;
      if (prop === 'text') return () => wrapBodyReader(originalText);
      if (prop === 'json') return () => wrapBodyReader(originalJson);
      if (prop === 'arrayBuffer') return () => wrapBodyReader(originalArrayBuffer);
      if (prop === 'blob') return () => wrapBodyReader(originalBlob);
      const value = Reflect.get(target, prop, target);
      return typeof value === 'function' ? value.bind(target) : value;
    },
  });
}

const RATE_LIMIT_RPC_NAME = 'consume_compare_rates_rate_limit';
const RATE_LIMIT_UNAVAILABLE_MESSAGE =
  'Rate-limit verification is temporarily unavailable. Please try again shortly.';

function parseStrictSafeInteger(value: unknown): number | null {
  return typeof value === 'number' && Number.isSafeInteger(value) ? value : null;
}

function parseIsoTimestampMs(value: unknown): { iso: string; ms: number } | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  const ms = Date.parse(trimmed);
  if (!Number.isFinite(ms)) return null;
  return { iso: trimmed, ms };
}

/**
 * Strictly validate the row returned by `public.consume_compare_rates_rate_limit()`.
 * Fails closed on any missing, malformed, or internally contradictory quota/retry field.
 */
export function parseRateLimitRpcData(rawData: unknown): ValidRateLimitRpcRow | null {
  let rowCandidate: unknown = null;

  if (Array.isArray(rawData)) {
    if (rawData.length !== 1) return null;
    rowCandidate = rawData[0];
  } else if (rawData && typeof rawData === 'object') {
    rowCandidate = rawData;
  } else {
    return null;
  }

  if (!rowCandidate || typeof rowCandidate !== 'object' || Array.isArray(rowCandidate)) {
    return null;
  }

  const row = rowCandidate as Record<string, unknown>;
  if (typeof row.allowed !== 'boolean') {
    return null;
  }

  const maxRequests = parseStrictSafeInteger(row.max_requests);
  const requestCount = parseStrictSafeInteger(row.request_count);
  const remaining = parseStrictSafeInteger(row.remaining);
  const retryAfterSeconds = parseStrictSafeInteger(row.retry_after_seconds);

  if (
    maxRequests === null ||
    maxRequests < 1 ||
    requestCount === null ||
    requestCount < 1 ||
    remaining === null ||
    remaining < 0 ||
    remaining > maxRequests ||
    retryAfterSeconds === null ||
    retryAfterSeconds < 0
  ) {
    return null;
  }

  if (row.allowed) {
    if (
      requestCount > maxRequests ||
      remaining !== maxRequests - requestCount ||
      retryAfterSeconds !== 0
    ) {
      return null;
    }
  } else {
    if (
      requestCount < maxRequests ||
      remaining !== 0 ||
      retryAfterSeconds < 1
    ) {
      return null;
    }
  }

  const windowStarted = parseIsoTimestampMs(row.window_started_at);
  const windowReset = parseIsoTimestampMs(row.window_reset_at);
  if (!windowStarted || !windowReset || windowReset.ms <= windowStarted.ms) {
    return null;
  }

  return {
    allowed: row.allowed,
    requestCount,
    maxRequests,
    remaining,
    retryAfterSeconds,
    windowStartedAt: windowStarted.iso,
    windowResetAt: windowReset.iso,
  };
}

/**
 * Consume one rate-limit unit for the authenticated user via PostgreSQL RPC.
 * Uses the caller's authenticated Supabase client context so auth.uid() resolves
 * strictly from the verified JWT without any client-supplied user ID or limits.
 */
export async function consumeUserRateLimit(
  supabaseClient: SupabaseAuthLikeClient
): Promise<RateLimitCheckResult> {
  if (!supabaseClient || typeof supabaseClient.rpc !== 'function') {
    return {
      ok: false,
      code: 'RATE_LIMIT_UNAVAILABLE',
      message: RATE_LIMIT_UNAVAILABLE_MESSAGE,
    };
  }

  try {
    const rpcResult = await supabaseClient.rpc(RATE_LIMIT_RPC_NAME);
    if (!rpcResult || typeof rpcResult !== 'object') {
      return {
        ok: false,
        code: 'RATE_LIMIT_UNAVAILABLE',
        message: RATE_LIMIT_UNAVAILABLE_MESSAGE,
      };
    }

    if (
      rpcResult.error !== null &&
      rpcResult.error !== undefined &&
      rpcResult.error !== false
    ) {
      return {
        ok: false,
        code: 'RATE_LIMIT_UNAVAILABLE',
        message: RATE_LIMIT_UNAVAILABLE_MESSAGE,
      };
    }

    const parsed = parseRateLimitRpcData(rpcResult.data);
    if (!parsed) {
      return {
        ok: false,
        code: 'RATE_LIMIT_UNAVAILABLE',
        message: RATE_LIMIT_UNAVAILABLE_MESSAGE,
      };
    }

    return {
      ok: true,
      data: parsed,
    };
  } catch {
    return {
      ok: false,
      code: 'RATE_LIMIT_UNAVAILABLE',
      message: RATE_LIMIT_UNAVAILABLE_MESSAGE,
    };
  }
}

/**
 * Validate and normalize incoming shipment parameters strictly server-side.
 * Ignores any client-provided prices, courier arrays, source labels, or verification fields.
 */
export function validateCompareRatesPayload(
  rawBody: unknown
): { isValid: true; shipment: ValidatedShipmentInput } | { isValid: false; errors: Record<string, string> } {
  if (!rawBody || typeof rawBody !== 'object' || Array.isArray(rawBody)) {
    return {
      isValid: false,
      errors: { body: 'Request body must be a JSON object with shipment fields.' },
    };
  }

  const payload = rawBody as Record<string, unknown>;
  const errors: Record<string, string> = {};

  const pickupPin = typeof payload.pickupPin === 'string' ? payload.pickupPin.trim() : '';
  const deliveryPin = typeof payload.deliveryPin === 'string' ? payload.deliveryPin.trim() : '';

  if (!PIN_REGEX.test(pickupPin)) {
    errors.pickupPin = 'pickupPin must be a valid 6-digit Indian PIN code (starting with 1–9).';
  }
  if (!PIN_REGEX.test(deliveryPin)) {
    errors.deliveryPin = 'deliveryPin must be a valid 6-digit Indian PIN code (starting with 1–9).';
  }

  const weightKg = parseStrictFiniteNumber(payload.weightKg);
  if (!Number.isFinite(weightKg) || weightKg < MIN_WEIGHT_KG || weightKg > MAX_WEIGHT_KG) {
    errors.weightKg = `weightKg must be a finite number between ${MIN_WEIGHT_KG} and ${MAX_WEIGHT_KG} kg.`;
  }

  const dimensionEntries = [
    ['lengthCm', payload.lengthCm],
    ['widthCm', payload.widthCm],
    ['heightCm', payload.heightCm],
  ] as const;

  const parsedDims: Record<'lengthCm' | 'widthCm' | 'heightCm', number> = {
    lengthCm: 0,
    widthCm: 0,
    heightCm: 0,
  };

  for (const [key, rawVal] of dimensionEntries) {
    const num = parseStrictFiniteNumber(rawVal);
    if (!Number.isFinite(num) || num < MIN_DIMENSION_CM || num > MAX_DIMENSION_CM) {
      errors[key] = `${key} must be a finite number between ${MIN_DIMENSION_CM} and ${MAX_DIMENSION_CM} cm.`;
    } else {
      parsedDims[key] = roundTo2(num);
    }
  }

  const rawPaymentMode =
    typeof payload.paymentMode === 'string' ? payload.paymentMode.trim().toLowerCase() : '';
  if (!VALID_PAYMENT_MODES.has(rawPaymentMode)) {
    errors.paymentMode = "paymentMode must be either 'prepaid' or 'cod'.";
  }

  const rawPreference =
    typeof payload.shippingPreference === 'string'
      ? payload.shippingPreference.trim().toLowerCase()
      : '';
  if (!VALID_SHIPPING_PREFERENCES.has(rawPreference)) {
    errors.shippingPreference =
      "shippingPreference must be one of 'domestic', 'express', 'surface', 'air', or 'ecommerce'.";
  }

  if (Object.keys(errors).length > 0) {
    return { isValid: false, errors };
  }

  const normalizedWeightKg = roundTo2(weightKg);
  const volumetricWeightKg = roundTo2(
    (parsedDims.lengthCm * parsedDims.widthCm * parsedDims.heightCm) / DEFAULT_VOLUMETRIC_DIVISOR
  );
  const chargeableWeightKg = roundTo2(Math.max(normalizedWeightKg, volumetricWeightKg));

  return {
    isValid: true,
    shipment: {
      pickupPin,
      deliveryPin,
      weightKg: normalizedWeightKg,
      lengthCm: parsedDims.lengthCm,
      widthCm: parsedDims.widthCm,
      heightCm: parsedDims.heightCm,
      volumetricDivisor: DEFAULT_VOLUMETRIC_DIVISOR,
      volumetricWeightKg,
      chargeableWeightKg,
      paymentMode: rawPaymentMode as ValidatedShipmentInput['paymentMode'],
      shippingPreference: rawPreference as ValidatedShipmentInput['shippingPreference'],
    },
  };
}

/**
 * Execute configured provider adapters independently with pre-flight capability checks,
 * per-provider timeouts, Promise.allSettled isolation, strict quote sanitization,
 * and credential-free status reporting.
 */
export async function executeProviderAdapters(
  adapters: readonly CourierRateProviderAdapter[],
  shipment: ValidatedShipmentInput,
  timeoutMs: number = DEFAULT_PROVIDER_TIMEOUT_MS
): Promise<{
  quotes: NormalizedProviderQuote[];
  providerStatuses: ProviderStatusSummary[];
  providerWarnings: string[];
  partialFailure: boolean;
}> {
  const quotes: NormalizedProviderQuote[] = [];
  const providerStatuses: ProviderStatusSummary[] = [];
  const providerWarnings: string[] = [];

  const runnableAdapters: CourierRateProviderAdapter[] = [];

  for (const adapter of adapters) {
    if (typeof adapter.supportsShipment === 'function') {
      try {
        const support = adapter.supportsShipment(shipment);
        if (support && support.supported === false) {
          const safeCode = support.reasonCode || 'UNSUPPORTED_SHIPMENT';
          const safeMessage = sanitizeUnsupportedReason(
            adapter,
            support.reasonCode,
            support.reason
          );
          providerStatuses.push({
            providerId: adapter.id,
            displayName: adapter.displayName,
            status: 'unsupported',
            quoteCount: 0,
            code: safeCode,
            message: safeMessage,
          });
          providerWarnings.push(safeMessage);
          continue;
        }
      } catch (err) {
        const sanitized = sanitizeProviderFailure(adapter, err, 'upstream_error');
        providerStatuses.push({
          providerId: adapter.id,
          displayName: adapter.displayName,
          status: sanitized.status,
          quoteCount: 0,
          code: sanitized.code,
          message: sanitized.message,
        });
        providerWarnings.push(sanitized.message);
        continue;
      }
    }
    runnableAdapters.push(adapter);
  }

  const settled = await Promise.allSettled(
    runnableAdapters.map((adapter) =>
      runWithTimeoutSignal(
        (signal) => adapter.fetchRates(shipment, { signal, timeoutMs }),
        timeoutMs,
        undefined,
        adapter.displayName || adapter.id
      )
    )
  );

  for (let i = 0; i < settled.length; i += 1) {
    const adapter = runnableAdapters[i];
    const outcome = settled[i];

    if (outcome.status === 'rejected') {
      const sanitized = sanitizeProviderFailure(adapter, outcome.reason, 'upstream_error');
      providerStatuses.push({
        providerId: adapter.id,
        displayName: adapter.displayName,
        status: sanitized.status,
        quoteCount: 0,
        code: sanitized.code,
        message: sanitized.message,
      });
      providerWarnings.push(sanitized.message);
      continue;
    }

    const rawResult = outcome.value;
    const rawQuotes = Array.isArray(rawResult?.quotes) ? rawResult.quotes : [];
    const validQuotes: NormalizedProviderQuote[] = [];
    const seenIds = new Set<string>();
    let rejectedQuoteCount = 0;

    for (const rawQuote of rawQuotes) {
      const normalized = normalizeAndValidateProviderQuote(
        rawQuote,
        adapter,
        shipment,
        seenIds
      );
      if (normalized) {
        validQuotes.push(normalized);
      } else {
        rejectedQuoteCount += 1;
      }
    }

    quotes.push(...validQuotes);

    const safeWarning = sanitizeWarningText(rawResult?.warning, adapter.displayName);
    if (safeWarning) {
      providerWarnings.push(safeWarning);
    }

    if (validQuotes.length > 0) {
      if (rejectedQuoteCount > 0 && !safeWarning) {
        providerWarnings.push(
          `${adapter.displayName} returned ${rejectedQuoteCount} invalid quote entry(s) that were excluded.`
        );
      }
      providerStatuses.push({
        providerId: adapter.id,
        displayName: adapter.displayName,
        status: 'ok',
        quoteCount: validQuotes.length,
        code: 'OK',
        ...(safeWarning ? { message: safeWarning } : {}),
      });
      continue;
    }

    if (rejectedQuoteCount > 0 || !Array.isArray(rawResult?.quotes)) {
      const sanitized = sanitizeProviderFailure(
        adapter,
        { code: 'MALFORMED_PROVIDER_RESPONSE' },
        'malformed_response'
      );
      providerStatuses.push({
        providerId: adapter.id,
        displayName: adapter.displayName,
        status: sanitized.status,
        quoteCount: 0,
        code: sanitized.code,
        message: sanitized.message,
      });
      if (!safeWarning) {
        providerWarnings.push(sanitized.message);
      }
      continue;
    }

    const requestedStatus = rawResult?.status;
    if (
      requestedStatus &&
      requestedStatus !== 'ok' &&
      requestedStatus !== 'empty'
    ) {
      const sanitized = sanitizeProviderFailure(
        adapter,
        { code: rawResult.errorCode || requestedStatus.toUpperCase() },
        requestedStatus
      );
      providerStatuses.push({
        providerId: adapter.id,
        displayName: adapter.displayName,
        status: sanitized.status,
        quoteCount: 0,
        code: sanitized.code,
        message: sanitized.message,
      });
      if (!safeWarning) {
        providerWarnings.push(sanitized.message);
      }
      continue;
    }

    const emptySummary = sanitizeProviderFailure(adapter, null, 'empty');
    providerStatuses.push({
      providerId: adapter.id,
      displayName: adapter.displayName,
      status: 'empty',
      quoteCount: 0,
      code: emptySummary.code,
      message: safeWarning || emptySummary.message,
    });
  }

  const partialFailure = providerStatuses.some(
    (entry) => entry.status !== 'ok' && entry.status !== 'unsupported' && entry.status !== 'empty'
  );

  return {
    quotes,
    providerStatuses,
    providerWarnings: Array.from(new Set(providerWarnings)),
    partialFailure,
  };
}

function classifyZeroQuoteOutcome(
  providerStatuses: readonly ProviderStatusSummary[],
  partialFailure: boolean
): { httpStatus: number; code: string; message: string } {
  if (
    providerStatuses.length > 0 &&
    providerStatuses.every((entry) => entry.status === 'unsupported')
  ) {
    return {
      httpStatus: 422,
      code: 'UNSUPPORTED_SHIPMENT',
      message: 'No configured courier provider supports this shipment configuration.',
    };
  }

  if (
    providerStatuses.length > 0 &&
    providerStatuses.every((entry) => entry.status === 'timeout')
  ) {
    return {
      httpStatus: 504,
      code: 'PROVIDER_TIMEOUT',
      message: 'All configured courier providers timed out before returning quotes.',
    };
  }

  if (
    providerStatuses.length > 0 &&
    !partialFailure &&
    providerStatuses.every(
      (entry) => entry.status === 'empty' || entry.status === 'unsupported'
    )
  ) {
    return {
      httpStatus: 422,
      code: 'NO_SERVICEABLE_QUOTES',
      message: 'Configured courier providers returned no available quotes for this route.',
    };
  }

  return {
    httpStatus: 502,
    code: 'NO_LIVE_QUOTES_RETURNED',
    message: 'No live courier quotes could be retrieved for this shipment.',
  };
}

/**
 * Build the Edge Function HTTP handler with injectable dependencies for clean testing.
 */
export function createCompareRatesHandler(deps: CompareRatesHandlerDeps) {
  const timeoutMs = deps.providerTimeoutMs ?? DEFAULT_PROVIDER_TIMEOUT_MS;

  async function authenticateRequest(
    req: Request
  ): Promise<
    | { userId: string; supabaseClient: SupabaseAuthLikeClient }
    | { errorCode: string; message: string; status: number }
  > {
    const authHeader = req.headers.get('Authorization')?.trim() ?? '';
    if (!/^Bearer\s+\S+$/i.test(authHeader)) {
      return {
        status: 401,
        errorCode: 'UNAUTHORIZED',
        message: 'Authentication required. Missing or invalid Authorization bearer token.',
      };
    }

    const jwt = authHeader.replace(/^Bearer\s+/i, '').trim();
    const supabaseUrl = (deps.getEnv('SUPABASE_URL') || '').trim();
    const supabasePublicKey = (
      deps.getEnv('SUPABASE_PUBLISHABLE_KEY') ||
      deps.getEnv('SUPABASE_ANON_KEY') ||
      ''
    ).trim();

    if (!supabaseUrl || !supabasePublicKey) {
      return {
        status: 500,
        errorCode: 'SERVER_AUTH_UNCONFIGURED',
        message: 'Server authentication environment is not configured.',
      };
    }

    const supabaseClient = deps.createSupabaseClient(supabaseUrl, supabasePublicKey, {
      global: {
        headers: {
          Authorization: authHeader,
        },
      },
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    const { data, error } = await supabaseClient.auth.getUser(jwt);
    if (error || !data?.user?.id) {
      return {
        status: 401,
        errorCode: 'UNAUTHORIZED',
        message: 'Invalid or expired authentication session.',
      };
    }

    return { userId: data.user.id, supabaseClient };
  }

  return async function handleCompareRatesRequest(req: Request): Promise<Response> {
    const origin = req.headers.get('Origin')?.trim() ?? null;
    const corsHeaders = buildCorsHeaders(origin);

    if (origin && !ALLOWED_ORIGINS.has(origin)) {
      return jsonResponse(
        403,
        {
          status: 'error',
          code: 'ORIGIN_NOT_ALLOWED',
          message: 'Request origin is not permitted.',
        },
        corsHeaders
      );
    }

    if (req.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: corsHeaders,
      });
    }

    if (req.method !== 'POST') {
      return jsonResponse(
        405,
        {
          status: 'error',
          code: 'METHOD_NOT_ALLOWED',
          message: 'Method not allowed. Use POST.',
        },
        corsHeaders,
        { Allow: 'POST, OPTIONS' }
      );
    }

    try {
      const authResult = await authenticateRequest(req);
      if ('errorCode' in authResult) {
        return jsonResponse(
          authResult.status,
          {
            status: 'error',
            code: authResult.errorCode,
            message: authResult.message,
          },
          corsHeaders
        );
      }

      let rawBody: unknown;
      try {
        rawBody = await req.json();
      } catch {
        return jsonResponse(
          400,
          {
            status: 'error',
            code: 'INVALID_JSON',
            message: 'Request body must contain valid JSON.',
          },
          corsHeaders
        );
      }

      const validation = validateCompareRatesPayload(rawBody);
      if (!validation.isValid) {
        return jsonResponse(
          400,
          {
            status: 'error',
            code: 'VALIDATION_ERROR',
            message: 'Invalid shipment comparison request.',
            errors: validation.errors,
          },
          corsHeaders
        );
      }

      const registeredAdapters = deps.getAdapters();
      const configuredAdapters = registeredAdapters.filter((adapter) => {
        try {
          return Boolean(adapter && adapter.isConfigured());
        } catch {
          return false;
        }
      });

      if (configuredAdapters.length === 0) {
        return jsonResponse(
          503,
          {
            status: 'unavailable',
            code: 'LIVE_PROVIDER_NOT_CONFIGURED',
            source: 'unconfigured',
            message:
              'Live courier comparison is not yet available. No external courier provider is configured.',
            shipment: validation.shipment,
            quotes: [],
            providerStatuses: [],
            providerWarnings: [],
          },
          corsHeaders
        );
      }

      const rateLimit = await consumeUserRateLimit(authResult.supabaseClient);
      if (!rateLimit.ok) {
        return jsonResponse(
          503,
          {
            status: 'unavailable',
            code: rateLimit.code,
            source: 'none',
            message: rateLimit.message,
            shipment: validation.shipment,
            quotes: [],
            providerStatuses: [],
            providerWarnings: [],
          },
          corsHeaders
        );
      }

      if (!rateLimit.data.allowed) {
        const waitSeconds = rateLimit.data.retryAfterSeconds;
        const waitUnit = waitSeconds === 1 ? 'second' : 'seconds';
        const retryHeaders: Record<string, string> = {
          'Retry-After': String(waitSeconds),
        };
        if (origin && ALLOWED_ORIGINS.has(origin)) {
          retryHeaders['Access-Control-Expose-Headers'] = 'Retry-After';
        }

        return jsonResponse(
          429,
          {
            status: 'error',
            code: 'RATE_LIMIT_EXCEEDED',
            message: `Too many comparison requests. Maximum ${rateLimit.data.maxRequests} requests allowed per window. Please retry in ${waitSeconds} ${waitUnit}.`,
            limit: rateLimit.data.maxRequests,
            remaining: rateLimit.data.remaining,
            retryAfterSeconds: waitSeconds,
            windowResetAt: rateLimit.data.windowResetAt,
          },
          corsHeaders,
          retryHeaders
        );
      }

      const { quotes, providerStatuses, providerWarnings, partialFailure } =
        await executeProviderAdapters(
          configuredAdapters,
          validation.shipment,
          timeoutMs
        );

      if (quotes.length === 0) {
        const outcome = classifyZeroQuoteOutcome(providerStatuses, partialFailure);
        return jsonResponse(
          outcome.httpStatus,
          {
            status: 'unavailable',
            code: outcome.code,
            source: 'none',
            partialFailure,
            message: outcome.message,
            shipment: validation.shipment,
            quotes: [],
            providerStatuses,
            providerWarnings,
          },
          corsHeaders
        );
      }

      return jsonResponse(
        200,
        {
          status: 'ready',
          code: 'OK',
          source: 'live',
          partialFailure,
          shipment: validation.shipment,
          quotes,
          providerStatuses,
          providerWarnings,
        },
        corsHeaders
      );
    } catch {
      return jsonResponse(
        500,
        {
          status: 'error',
          code: 'INTERNAL_ERROR',
          message: 'Unable to process rate comparison request.',
        },
        corsHeaders
      );
    }
  };
}
