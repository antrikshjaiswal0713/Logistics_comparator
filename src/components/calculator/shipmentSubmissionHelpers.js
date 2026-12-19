import { saveShipmentCalculation } from '../../services/shipmentHistoryService';

/**
 * Generate a client-side unique calculation ID for idempotent saving.
 */
export function generateClientCalculationId() {
  if (typeof globalThis !== 'undefined' && globalThis.crypto?.randomUUID) {
    return globalThis.crypto.randomUUID();
  }
  const rand = Math.random().toString(36).slice(2, 10);
  return `calc-${Date.now()}-${rand}`;
}

/**
 * Deterministic signature of all shipment calculator inputs so retries on identical
 * form values reuse the same client_calculation_id while edited inputs get a new ID.
 */
export function buildFormAttemptSignature(form = {}) {
  return JSON.stringify([
    String(form.pickupPin ?? '').trim(),
    String(form.deliveryPin ?? '').trim(),
    String(form.weightKg ?? '').trim(),
    String(form.lengthCm ?? '').trim(),
    String(form.widthCm ?? '').trim(),
    String(form.heightCm ?? '').trim(),
    String(form.shippingPreference ?? '').trim(),
    String(form.paymentMode ?? '').trim(),
  ]);
}

/**
 * Reuse the existing attempt ID when the form values have not changed, or mint a new ID
 * when starting a fresh or modified calculation.
 */
export function getOrCreateCalculationAttemptId(
  pendingRef,
  form,
  idGenerator = generateClientCalculationId
) {
  const signature = buildFormAttemptSignature(form);
  if (pendingRef?.current?.signature === signature && pendingRef.current.id) {
    return pendingRef.current.id;
  }
  const nextId = idGenerator();
  if (pendingRef) {
    pendingRef.current = { signature, id: nextId };
  }
  return nextId;
}

/**
 * Persist a completed calculation for authenticated users in the background without
 * blocking navigation/results or surfacing technical database errors to the calculator UI.
 */
export async function persistShipmentCalculationSafely({
  isAuthenticated,
  user,
  client,
  shipment,
  couriers,
  clientCalculationId,
  source = 'demonstration',
  saveFn = saveShipmentCalculation,
}) {
  if (!isAuthenticated || !user?.id || !client) {
    return { record: null, created: false, skipped: true, error: null };
  }

  try {
    return await saveFn(client, user, {
      shipment,
      couriers,
      clientCalculationId,
      source,
    });
  } catch {
    return { record: null, created: false, error: null };
  }
}

/**
 * Derive rate-limit UI notice state from an error response without hardcoding retry durations.
 */
export function buildRateLimitStateFromError(error) {
  if (
    !error ||
    (error.code !== 'RATE_LIMIT_EXCEEDED' &&
      error.code !== 'RATE_LIMITED' &&
      error.statusCode !== 429)
  ) {
    return null;
  }

  const retryAfterSeconds =
    typeof error.retryAfterSeconds === 'number' &&
    Number.isSafeInteger(error.retryAfterSeconds) &&
    error.retryAfterSeconds > 0
      ? error.retryAfterSeconds
      : null;

  const limit =
    typeof error.limit === 'number' &&
    Number.isSafeInteger(error.limit) &&
    error.limit >= 1
      ? error.limit
      : null;

  return {
    active: true,
    retryAfterSeconds,
    remainingSeconds: retryAfterSeconds ?? 0,
    limit,
    readyToRetry: retryAfterSeconds === null,
  };
}

/**
 * Only completed comparisons with non-empty couriers and non-error status may be persisted.
 */
export function shouldPersistComparisonResponse(response) {
  return Boolean(
    response &&
      response.status !== 'error' &&
      Array.isArray(response.couriers) &&
      response.couriers.length > 0
  );
}

/**
 * Build non-ticking screen-reader announcement text for 429 rate-limit states so
 * announcements fire only on initial limit or expiry, never every second.
 */
export function buildRateLimitAnnouncement(rateLimitState, fallbackMessage = '') {
  if (!rateLimitState?.active) return '';

  if (rateLimitState.remainingSeconds > 0) {
    const initialSeconds = rateLimitState.retryAfterSeconds ?? rateLimitState.remainingSeconds;
    const waitUnit = initialSeconds === 1 ? 'second' : 'seconds';
    return `Comparison request limit reached. You have reached the live comparison request limit${
      rateLimitState.limit ? ` (${rateLimitState.limit} requests per window)` : ''
    }. Please wait ${initialSeconds} ${waitUnit} before trying again.`;
  }

  if (rateLimitState.retryAfterSeconds !== null) {
    return 'The wait period has ended. You can retry your rate comparison now.';
  }

  return `Comparison request limit reached. ${
    fallbackMessage || 'Please wait a moment and try again.'
  }`;
}

/**
 * Clear an expired rate-limit alert when form validation fails, while keeping active waits intact.
 */
export function resolveRateLimitStateOnValidationFailure(rateLimitState) {
  if (!rateLimitState) return null;
  if (
    typeof rateLimitState.remainingSeconds === 'number' &&
    rateLimitState.remainingSeconds > 0
  ) {
    return rateLimitState;
  }
  return null;
}
