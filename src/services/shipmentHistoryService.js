import { DEFAULT_VOLUMETRIC_DIVISOR } from '../config/shippingRules';
import { compareCouriers } from '../utils/comparisonEngine';

/**
 * Client-safe shipment calculation history service using the authenticated user's
 * Supabase session. Never uses service_role keys; relies on RLS policies enforcing
 * auth.uid() = user_id for SELECT, INSERT, and DELETE.
 */

const CALCULATION_SELECT_COLUMNS = [
  'id',
  'user_id',
  'client_calculation_id',
  'pickup_pin',
  'delivery_pin',
  'actual_weight_kg',
  'length_cm',
  'width_cm',
  'height_cm',
  'volumetric_divisor',
  'volumetric_weight_kg',
  'chargeable_weight_kg',
  'billing_basis',
  'payment_mode',
  'shipping_preference',
  'comparison_source',
  'courier_results',
  'cheapest_price',
  'fastest_days',
  'created_at',
].join(', ');

const inFlightCalculationSaves = new WeakMap();

function isMissingCalculationsTableError(error) {
  const code = String(error?.code || '').toUpperCase();
  const message = String(error?.message || '').toLowerCase();
  return (
    code === '42P01' ||
    code === 'PGRST205' ||
    message.includes('could not find the table') ||
    message.includes('does not exist')
  );
}

export function formatHistoryError(error, fallbackMessage = 'Unable to process shipment calculation history.') {
  if (!error) return null;
  const rawMessage = typeof error === 'string' ? error : error.message || '';
  const code = typeof error === 'object' ? String(error.code || '') : '';
  const normalized = rawMessage.toLowerCase();

  if (code === '42501' || normalized.includes('row-level security') || normalized.includes('permission denied')) {
    return 'Permission denied while accessing shipment calculation history. Please verify your session and database permissions.';
  }

  if (normalized.includes('failed to fetch') || normalized.includes('networkerror') || normalized.includes('network')) {
    return 'Network error while syncing shipment calculation history. Your comparison results are still available.';
  }

  return rawMessage || fallbackMessage;
}

function normalizeTimestamp(value) {
  if (!value) return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toISOString();
}

function toFiniteNumberOrNull(value) {
  if (value === null || value === undefined || value === '') return null;
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

function cloneEvaluatedCourier(item) {
  const totalCost = toFiniteNumberOrNull(item.totalCost);
  const totalPrice = toFiniteNumberOrNull(item.totalPrice) ?? totalCost;
  const breakdown = item.breakdown
    ? {
        baseShippingCharge: toFiniteNumberOrNull(item.breakdown.baseShippingCharge),
        fuelSurcharge: toFiniteNumberOrNull(item.breakdown.fuelSurcharge),
        fuelSurchargePct: toFiniteNumberOrNull(item.breakdown.fuelSurchargePct),
        codCharge: toFiniteNumberOrNull(item.breakdown.codCharge),
        otherSurcharges: toFiniteNumberOrNull(item.breakdown.otherSurcharges),
        gstAmount: toFiniteNumberOrNull(item.breakdown.gstAmount),
        gstPct: toFiniteNumberOrNull(item.breakdown.gstPct),
        totalCost: toFiniteNumberOrNull(item.breakdown.totalCost) ?? totalCost,
      }
    : null;

  return {
    id: item.id,
    name: item.name,
    shippingMode: item.shippingMode ?? null,
    serviceLabel: item.serviceLabel ?? null,
    notes: item.notes ?? '',
    isDemonstration: Boolean(item.isDemonstration),
    source: item.source ?? (item.isDemonstration === false ? null : 'demonstration'),
    chargeableWeightKg: toFiniteNumberOrNull(item.chargeableWeightKg),
    effectivePaymentMode: item.effectivePaymentMode,
    codSupported:
      item.codSupported === true ? true : item.codSupported === false ? false : null,
    availableForMode: item.availableForMode !== false,
    minDays: toFiniteNumberOrNull(item.minDays),
    maxDays: toFiniteNumberOrNull(item.maxDays),
    avgDays: toFiniteNumberOrNull(item.avgDays),
    recommendedRank: toFiniteNumberOrNull(item.recommendedRank) ?? 99,
    valueScore: toFiniteNumberOrNull(item.valueScore),
    totalCost,
    totalPrice,
    breakdown,
    badges: Array.isArray(item.badges) ? [...item.badges] : [],
  };
}

function normalizeEvaluatedCouriers(shipment, couriers = []) {
  if (!Array.isArray(couriers) || couriers.length === 0) {
    return [];
  }

  const alreadyEvaluated = couriers.every(
    (item) =>
      item &&
      typeof item === 'object' &&
      ('breakdown' in item || 'totalCost' in item) &&
      typeof item.baseChargeFirstHalfKg !== 'number'
  );

  if (alreadyEvaluated && couriers.every((item) => Array.isArray(item.badges))) {
    return couriers.map(cloneEvaluatedCourier);
  }

  const comparison = compareCouriers({
    shipment,
    couriers,
    sortBy: 'recommended',
  });
  return comparison.results.map(cloneEvaluatedCourier);
}

/**
 * Build a normalized public.shipment_calculations insert payload from a validated
 * shipment summary and courier records (or pre-evaluated comparison results).
 */
export function buildCalculationRecordPayload(
  user,
  shipment,
  couriers = [],
  clientCalculationId = null,
  source = 'demonstration'
) {
  if (!user?.id) {
    throw new Error('Authenticated user ID is required to build a calculation history record.');
  }
  if (!shipment?.pickupPin || !shipment?.deliveryPin) {
    throw new Error('Valid shipment summary is required to build a calculation history record.');
  }

  const evaluatedCouriers = normalizeEvaluatedCouriers(shipment, couriers);
  const eligible = evaluatedCouriers.filter(
    (item) => item.availableForMode !== false && Number.isFinite(item.totalCost)
  );

  const cheapestPrice =
    eligible.length > 0 ? Math.min(...eligible.map((item) => Number(item.totalCost))) : null;

  const dayValues = eligible
    .map((item) => Number(item.maxDays ?? item.minDays))
    .filter((days) => Number.isFinite(days) && days > 0);
  const fastestDays = dayValues.length > 0 ? Math.min(...dayValues) : null;

  const normalizedClientId =
    clientCalculationId === null || clientCalculationId === undefined
      ? null
      : String(clientCalculationId).trim() || null;

  return {
    user_id: user.id,
    client_calculation_id: normalizedClientId,
    pickup_pin: String(shipment.pickupPin).trim(),
    delivery_pin: String(shipment.deliveryPin).trim(),
    actual_weight_kg: Number(shipment.actualWeightKg),
    length_cm: Number(shipment.dimensionsCm?.length),
    width_cm: Number(shipment.dimensionsCm?.width),
    height_cm: Number(shipment.dimensionsCm?.height),
    volumetric_divisor: Number(shipment.divisor || DEFAULT_VOLUMETRIC_DIVISOR),
    volumetric_weight_kg: Number(shipment.volumetricWeightKg),
    chargeable_weight_kg: Number(shipment.chargeableWeightKg),
    billing_basis: shipment.billingBasis === 'volumetric' ? 'volumetric' : 'actual',
    payment_mode: shipment.paymentMode,
    shipping_preference: shipment.shippingPreference || 'domestic',
    comparison_source: String(source || 'demonstration').trim() || 'demonstration',
    courier_results: evaluatedCouriers,
    cheapest_price: cheapestPrice,
    fastest_days: fastestDays,
  };
}

async function fetchExistingByClientId(client, userId, clientCalculationId) {
  if (!clientCalculationId) {
    return { record: null, error: null };
  }
  try {
    const { data, error } = await client
      .from('shipment_calculations')
      .select(CALCULATION_SELECT_COLUMNS)
      .eq('user_id', userId)
      .eq('client_calculation_id', clientCalculationId)
      .maybeSingle();

    if (error) {
      if (isMissingCalculationsTableError(error)) {
        return { record: null, error: null, tableMissing: true };
      }
      return { record: null, error: formatHistoryError(error) };
    }

    return { record: data ?? null, error: null };
  } catch (err) {
    return { record: null, error: formatHistoryError(err) };
  }
}

async function runSaveShipmentCalculation(client, user, options) {
  const {
    shipment,
    couriers = [],
    clientCalculationId = null,
    source = 'demonstration',
  } = options;

  let payload;
  try {
    payload = buildCalculationRecordPayload(user, shipment, couriers, clientCalculationId, source);
  } catch (err) {
    return {
      record: null,
      created: false,
      error: err?.message || 'Invalid shipment calculation payload.',
    };
  }

  try {
    const { data, error } = await client
      .from('shipment_calculations')
      .insert(payload)
      .select(CALCULATION_SELECT_COLUMNS)
      .single();

    if (error) {
      // Handle idempotent duplicate client_calculation_id (PostgreSQL 23505) safely
      if (String(error.code || '') === '23505' && payload.client_calculation_id) {
        const existing = await fetchExistingByClientId(
          client,
          user.id,
          payload.client_calculation_id
        );
        return {
          record: existing.record,
          created: false,
          duplicate: true,
          error: existing.error,
        };
      }

      if (isMissingCalculationsTableError(error)) {
        return { record: null, created: false, tableMissing: true, error: null };
      }

      return {
        record: null,
        created: false,
        error: formatHistoryError(error, 'Unable to save shipment calculation.'),
      };
    }

    return {
      record: data ? { ...data, created_at: normalizeTimestamp(data.created_at) ?? data.created_at } : null,
      created: true,
      error: null,
    };
  } catch (err) {
    return {
      record: null,
      created: false,
      error: formatHistoryError(err, 'Network error while saving shipment calculation.'),
    };
  }
}

/**
 * Save a completed shipment calculation for an authenticated user.
 * Guests (null client or missing user.id) are ignored cleanly without saving.
 * Never throws so history persistence failures never block the calculator.
 */
export async function saveShipmentCalculation(client, user, options = {}) {
  if (!client || !user?.id) {
    return { record: null, created: false, skipped: true, error: null };
  }

  const clientCalcId = options?.clientCalculationId
    ? String(options.clientCalculationId).trim()
    : '';

  if (!clientCalcId) {
    return runSaveShipmentCalculation(client, user, options);
  }

  let clientMap = inFlightCalculationSaves.get(client);
  if (!clientMap) {
    clientMap = new Map();
    inFlightCalculationSaves.set(client, clientMap);
  }

  const cacheKey = `${user.id}:${clientCalcId}`;
  const inFlight = clientMap.get(cacheKey);
  if (inFlight) {
    return inFlight;
  }

  const savePromise = runSaveShipmentCalculation(client, user, options).finally(() => {
    clientMap.delete(cacheKey);
  });
  clientMap.set(cacheKey, savePromise);
  return savePromise;
}

/**
 * List saved shipment calculations for the authenticated user, newest first.
 */
export async function listShipmentCalculations(client, userId, { limit = 25 } = {}) {
  if (!client || !userId) {
    return { records: [], error: null };
  }

  const parsedLimit = Number(limit);
  const safeLimit =
    Number.isFinite(parsedLimit) && parsedLimit >= 1
      ? Math.min(Math.floor(parsedLimit), 100)
      : 25;

  try {
    const { data, error } = await client
      .from('shipment_calculations')
      .select(CALCULATION_SELECT_COLUMNS)
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(safeLimit);

    if (error) {
      if (isMissingCalculationsTableError(error)) {
        return { records: [], tableMissing: true, error: null };
      }
      return {
        records: [],
        error: formatHistoryError(error, 'Unable to load shipment calculation history.'),
      };
    }

    const normalizedRecords = Array.isArray(data)
      ? data.map((row) => ({
          ...row,
          created_at: normalizeTimestamp(row.created_at) ?? row.created_at,
        }))
      : [];

    return { records: normalizedRecords, error: null };
  } catch (err) {
    return {
      records: [],
      error: formatHistoryError(err, 'Network error while loading shipment calculation history.'),
    };
  }
}

/**
 * Delete a single saved shipment calculation belonging to the authenticated user.
 */
export async function deleteShipmentCalculation(client, userId, calculationId) {
  if (!client || !userId || !calculationId) {
    return { deleted: false, error: 'Signed-in user and calculation ID are required.' };
  }

  try {
    const { data, error } = await client
      .from('shipment_calculations')
      .delete()
      .eq('id', calculationId)
      .eq('user_id', userId)
      .select('id')
      .maybeSingle();

    if (error) {
      if (isMissingCalculationsTableError(error)) {
        return { deleted: false, tableMissing: true, error: null };
      }
      return {
        deleted: false,
        error: formatHistoryError(error, 'Unable to delete shipment calculation.'),
      };
    }

    if (!data) {
      return { deleted: false, notFound: true, error: 'Calculation record not found.' };
    }

    return { deleted: true, id: data.id, error: null };
  } catch (err) {
    return {
      deleted: false,
      error: formatHistoryError(err, 'Network error while deleting shipment calculation.'),
    };
  }
}

/**
 * Convert a database shipment_calculations row back into the shipment summary object
 * expected by ShipmentCalculator (initialShipment) and ComparePage.
 */
export function mapHistoryRowToShipment(row) {
  if (!row || typeof row !== 'object') {
    return null;
  }

  return {
    historyId: row.id ?? null,
    pickupPin: String(row.pickup_pin ?? '').trim(),
    deliveryPin: String(row.delivery_pin ?? '').trim(),
    dimensionsCm: {
      length: Number(row.length_cm),
      width: Number(row.width_cm),
      height: Number(row.height_cm),
    },
    divisor: Number(row.volumetric_divisor || DEFAULT_VOLUMETRIC_DIVISOR),
    actualWeightKg: Number(row.actual_weight_kg),
    volumetricWeightKg: Number(row.volumetric_weight_kg),
    chargeableWeightKg: Number(row.chargeable_weight_kg),
    billingBasis: row.billing_basis === 'volumetric' ? 'volumetric' : 'actual',
    paymentMode: row.payment_mode,
    shippingPreference: row.shipping_preference || 'domestic',
    comparisonSource: row.comparison_source || 'demonstration',
    courierResults: Array.isArray(row.courier_results)
      ? row.courier_results.map(cloneEvaluatedCourier)
      : [],
    createdAt: normalizeTimestamp(row.created_at),
  };
}
