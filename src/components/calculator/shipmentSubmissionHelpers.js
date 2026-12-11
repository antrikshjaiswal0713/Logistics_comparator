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
