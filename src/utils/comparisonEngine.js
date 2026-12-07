import {
  PAYMENT_MODES,
  SHIPPING_PREFERENCES,
  resolveServiceParam,
} from '../config/shippingRules';
import { DEMO_COURIER_RECORDS } from '../data/demoCourierData';

function round2(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/**
 * Determine whether a demonstration or backend courier record supports the selected
 * shipping preference without fabricating support for unconfirmed modes.
 */
function matchesShippingPreference(record, shippingPreference) {
  if (!shippingPreference || shippingPreference === SHIPPING_PREFERENCES.DOMESTIC) {
    return true;
  }
  if (Array.isArray(record.supportedPreferences)) {
    return record.supportedPreferences.includes(shippingPreference);
  }
  const mode = typeof record.shippingMode === 'string' ? record.shippingMode.toLowerCase() : '';
  return mode === shippingPreference;
}

/**
 * Normalize a single demonstration or future backend courier record against a shipment.
 * Produces an internally consistent illustrative price breakdown.
 */
function evaluateCourierOption(record, shipment, effectivePaymentMode) {
  const billableSlabs = Math.max(1, Math.ceil(shipment.chargeableWeightKg / 0.5));
  const isCod = effectivePaymentMode === PAYMENT_MODES.COD;
  const availableForMode = !isCod || record.codSupported;

  const baseShippingCharge = round2(
    record.baseChargeFirstHalfKg + (billableSlabs - 1) * record.additionalHalfKgCharge
  );
  const fuelSurcharge = round2(baseShippingCharge * record.fuelSurchargePct);
  const codCharge = isCod && record.codSupported ? round2(record.codChargeFlat) : 0;
  const otherSurcharges = round2(record.otherSurcharge);
  const taxableSubtotal = round2(
    baseShippingCharge + fuelSurcharge + codCharge + otherSurcharges
  );
  const gstAmount = round2(taxableSubtotal * record.gstPct);
  const totalCost = round2(taxableSubtotal + gstAmount);

  const avgDays = (record.minDays + record.maxDays) / 2;
  const valueScore = round2(totalCost + avgDays * 28);

  return {
    id: record.id,
    name: record.name,
    shippingMode: record.shippingMode,
    serviceLabel: record.serviceLabel,
    notes: record.notes,
    isDemonstration: Boolean(record.isDemonstration),
    chargeableWeightKg: shipment.chargeableWeightKg,
    effectivePaymentMode,
    codSupported: record.codSupported,
    availableForMode,
    minDays: record.minDays,
    maxDays: record.maxDays,
    avgDays,
    recommendedRank: record.recommendedRank ?? 99,
    valueScore,
    totalCost,
    // Alias for convenience
    totalPrice: totalCost,
    breakdown: {
      baseShippingCharge,
      fuelSurcharge,
      fuelSurchargePct: record.fuelSurchargePct,
      codCharge,
      otherSurcharges,
      gstAmount,
      gstPct: record.gstPct,
      totalCost,
    },
    badges: [],
  };
}

/**
 * Pure reusable comparison engine.
 * Accepts shipment details, courier records, sort key, and filters.
 * Computes dynamic CHEAPEST / FASTEST / BEST VALUE badges, applies filters,
 * and sorts results cleanly.
 */
export function compareCouriers({
  shipment,
  couriers = DEMO_COURIER_RECORDS,
  sortBy = 'recommended',
  filters = {},
}) {
  if (!shipment || !Array.isArray(couriers) || couriers.length === 0) {
    return {
      results: [],
      priceBounds: { min: 0, max: 0 },
      categoryWinners: { cheapestId: null, fastestId: null, bestValueId: null },
    };
  }

  const { shippingPreference } = resolveServiceParam(shipment.shippingPreference);
  const preferenceMatchedCouriers = couriers.filter((record) =>
    matchesShippingPreference(record, shippingPreference)
  );

  if (preferenceMatchedCouriers.length === 0) {
    return {
      results: [],
      priceBounds: { min: 0, max: 0 },
      categoryWinners: { cheapestId: null, fastestId: null, bestValueId: null },
      appliedPreference: shippingPreference,
    };
  }

  const paymentFilter = filters.paymentFilter || 'all';
  const effectivePaymentMode =
    paymentFilter === PAYMENT_MODES.PREPAID
      ? PAYMENT_MODES.PREPAID
      : paymentFilter === PAYMENT_MODES.COD
        ? PAYMENT_MODES.COD
        : shipment.paymentMode;

  const evaluated = preferenceMatchedCouriers.map((record) =>
    evaluateCourierOption(record, shipment, effectivePaymentMode)
  );

  // Dynamically identify category winners across payment-eligible options
  const eligible = evaluated.filter((item) => item.availableForMode);
  let cheapestId = null;
  let fastestId = null;
  let bestValueId = null;

  if (eligible.length > 0) {
    cheapestId = [...eligible].sort((a, b) => a.totalCost - b.totalCost)[0].id;
    fastestId = [...eligible].sort(
      (a, b) => a.avgDays - b.avgDays || a.totalCost - b.totalCost
    )[0].id;
    bestValueId = [...eligible].sort((a, b) => a.valueScore - b.valueScore)[0].id;

    for (const item of evaluated) {
      if (item.id === cheapestId) item.badges.push('CHEAPEST');
      if (item.id === fastestId) item.badges.push('FASTEST');
      if (item.id === bestValueId) item.badges.push('BEST VALUE');
    }
  }

  const prices = evaluated.map((item) => item.totalCost);
  const priceBounds = {
    min: Math.floor(Math.min(...prices)),
    max: Math.ceil(Math.max(...prices)),
  };

  // Apply user filters
  const maxPrice =
    filters.maxPrice !== undefined && filters.maxPrice !== null && filters.maxPrice !== ''
      ? Number(filters.maxPrice)
      : null;
  const maxDeliveryDays =
    filters.maxDeliveryDays !== undefined &&
    filters.maxDeliveryDays !== null &&
    filters.maxDeliveryDays !== 'all'
      ? Number(filters.maxDeliveryDays)
      : null;

  const filtered = evaluated.filter((item) => {
    if (paymentFilter === PAYMENT_MODES.COD && !item.codSupported) {
      return false;
    }
    if (maxPrice !== null && Number.isFinite(maxPrice) && item.totalCost > maxPrice) {
      return false;
    }
    if (
      maxDeliveryDays !== null &&
      Number.isFinite(maxDeliveryDays) &&
      item.maxDays > maxDeliveryDays
    ) {
      return false;
    }
    return true;
  });

  // Sort results (always placing mode-unavailable items after available ones)
  const sorted = [...filtered].sort((a, b) => {
    if (a.availableForMode !== b.availableForMode) {
      return a.availableForMode ? -1 : 1;
    }
    if (sortBy === 'cheapest') {
      return a.totalCost - b.totalCost;
    }
    if (sortBy === 'fastest') {
      return a.avgDays - b.avgDays || a.totalCost - b.totalCost;
    }
    if (sortBy === 'best_value') {
      return a.valueScore - b.valueScore;
    }
    // recommended
    return a.recommendedRank - b.recommendedRank;
  });

  return {
    results: sorted,
    priceBounds,
    categoryWinners: { cheapestId, fastestId, bestValueId },
    appliedPreference: shippingPreference,
  };
}

/**
 * Backward-compatible helper retained for existing callers/tests.
 */
export function generateIllustrativeComparison(shipment, sortBy = 'best_value') {
  return compareCouriers({ shipment, sortBy }).results;
}
