import {
  PAYMENT_MODES,
  SHIPPING_PREFERENCES,
  resolveServiceParam,
} from '../config/shippingRules';
import { DEMO_COURIER_RECORDS } from '../data/demoCourierData';

export const QUOTE_SOURCES = {
  DEMONSTRATION: 'demonstration',
  PRE_PRICED: 'pre_priced',
  LIVE: 'live',
};

// Module-private verification token reserved for Phase 4B/4C validated Edge Function
// responses so arbitrary frontend inputs cannot independently claim a verified live source.
const VERIFIED_LIVE_SOURCE_TOKEN = Symbol('shipora.verifiedLiveSource');

function round2(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function toFiniteNumber(value) {
  if (value === null || value === undefined || value === '') return null;
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

function toNonNegativeNumber(value) {
  const num = toFiniteNumber(value);
  return num !== null && num >= 0 ? num : null;
}

function toPositiveNumber(value) {
  const num = toFiniteNumber(value);
  return num !== null && num > 0 ? num : null;
}

function compareNullableAsc(a, b) {
  const aValid = a !== null && a !== undefined && Number.isFinite(a);
  const bValid = b !== null && b !== undefined && Number.isFinite(b);
  if (aValid && bValid) return a - b;
  if (aValid) return -1;
  if (bValid) return 1;
  return 0;
}

/**
 * Determine whether a courier record is a raw demonstration tariff template
 * or an already-priced quote record (e.g. from a future carrier API adapter).
 */
export function isPrePricedQuoteRecord(record) {
  if (!record || typeof record !== 'object') return false;
  if (record.quoteType === 'pre_priced' || record.isPrePriced === true) {
    return true;
  }
  const hasRawDemoSlabs =
    typeof record.baseChargeFirstHalfKg === 'number' &&
    typeof record.additionalHalfKgCharge === 'number';
  if (hasRawDemoSlabs) {
    return false;
  }
  return (
    'totalCost' in record ||
    'totalPrice' in record ||
    'breakdown' in record ||
    record.source === QUOTE_SOURCES.LIVE ||
    record.isDemonstration === false
  );
}

/**
 * Resolve quote origin explicitly without letting untrusted frontend inputs claim a verified live source.
 */
function resolveQuoteOrigin(record, liveVerificationToken = null) {
  const isVerifiedLiveContext = liveVerificationToken === VERIFIED_LIVE_SOURCE_TOKEN;

  if (
    isVerifiedLiveContext &&
    record?.isDemonstration === false &&
    record?.source !== QUOTE_SOURCES.DEMONSTRATION
  ) {
    return { source: QUOTE_SOURCES.LIVE, isDemonstration: false, verifiedLive: true };
  }

  if (record?.isDemonstration === false) {
    return {
      source:
        record?.source === QUOTE_SOURCES.DEMONSTRATION
          ? QUOTE_SOURCES.DEMONSTRATION
          : QUOTE_SOURCES.PRE_PRICED,
      isDemonstration: false,
      verifiedLive: false,
    };
  }

  return {
    source: QUOTE_SOURCES.DEMONSTRATION,
    isDemonstration: true,
    verifiedLive: false,
  };
}

/**
 * Determine whether a demonstration or pre-priced courier record supports the selected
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

function normalizeProviderBreakdown(rawBreakdown, fallbackTotalCost) {
  if (!rawBreakdown || typeof rawBreakdown !== 'object') {
    return null;
  }

  return {
    baseShippingCharge: toNonNegativeNumber(rawBreakdown.baseShippingCharge),
    fuelSurcharge: toNonNegativeNumber(rawBreakdown.fuelSurcharge),
    fuelSurchargePct: toNonNegativeNumber(rawBreakdown.fuelSurchargePct),
    codCharge: toNonNegativeNumber(rawBreakdown.codCharge),
    otherSurcharges: toNonNegativeNumber(rawBreakdown.otherSurcharges),
    gstAmount: toNonNegativeNumber(rawBreakdown.gstAmount),
    gstPct: toNonNegativeNumber(rawBreakdown.gstPct),
    totalCost: toNonNegativeNumber(rawBreakdown.totalCost) ?? fallbackTotalCost,
  };
}

/**
 * Normalize a pre-priced courier quote (e.g. from a live provider adapter or saved snapshot)
 * into Shipora's unified comparison quote contract without recalculating or inventing missing fields.
 */
export function normalizePrePricedQuote(
  record,
  shipment,
  effectivePaymentMode,
  liveVerificationToken = null
) {
  if (!record || typeof record !== 'object') return null;

  const rawId = record.id !== undefined && record.id !== null ? String(record.id).trim() : '';
  const rawName =
    record.name !== undefined && record.name !== null ? String(record.name).trim() : '';
  if (!rawId && !rawName) return null;

  const { source, isDemonstration, verifiedLive } = resolveQuoteOrigin(
    record,
    liveVerificationToken
  );
  const mode = effectivePaymentMode || shipment?.paymentMode || PAYMENT_MODES.PREPAID;
  const isCod = mode === PAYMENT_MODES.COD;

  const codSupported =
    record.codSupported === true ? true : record.codSupported === false ? false : null;

  const minDays = toPositiveNumber(record.minDays);
  const maxDays = toPositiveNumber(record.maxDays);
  const derivedAvgDays =
    minDays !== null && maxDays !== null
      ? (minDays + maxDays) / 2
      : minDays ?? maxDays ?? toPositiveNumber(record.avgDays);

  const totalCost =
    toNonNegativeNumber(record.totalCost) ??
    toNonNegativeNumber(record.totalPrice) ??
    toNonNegativeNumber(record.breakdown?.totalCost);

  const breakdown = normalizeProviderBreakdown(record.breakdown, totalCost);

  let availableForMode;
  if (record.serviceable === false || record.availableForMode === false) {
    availableForMode = false;
  } else if (isCod) {
    availableForMode = codSupported === true;
  } else {
    availableForMode = true;
  }

  // Only mark available when a valid provider price exists; do not invent missing pricing
  if (totalCost === null) {
    availableForMode = false;
  }

  const explicitValueScore = toFiniteNumber(record.valueScore);
  const valueScore =
    explicitValueScore !== null
      ? explicitValueScore
      : totalCost !== null && derivedAvgDays !== null
        ? round2(totalCost + derivedAvgDays * 28)
        : null;

  const chargeableWeightKg =
    toPositiveNumber(record.chargeableWeightKg) ??
    toPositiveNumber(shipment?.chargeableWeightKg);

  return {
    id: rawId || rawName,
    name: rawName || rawId,
    shippingMode:
      typeof record.shippingMode === 'string' && record.shippingMode.trim()
        ? record.shippingMode.trim()
        : null,
    serviceLabel:
      typeof record.serviceLabel === 'string' && record.serviceLabel.trim()
        ? record.serviceLabel.trim()
        : null,
    notes: typeof record.notes === 'string' ? record.notes : '',
    isDemonstration,
    source,
    ...(verifiedLive ? { verifiedLive: true } : {}),
    chargeableWeightKg,
    effectivePaymentMode: mode,
    codSupported,
    availableForMode,
    minDays,
    maxDays,
    avgDays: derivedAvgDays,
    recommendedRank: toFiniteNumber(record.recommendedRank) ?? 99,
    valueScore,
    totalCost,
    totalPrice: totalCost,
    breakdown,
    badges: [],
  };
}

/**
 * Evaluate a single demonstration tariff template against a shipment.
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
    source: QUOTE_SOURCES.DEMONSTRATION,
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
 * Accepts shipment details, either raw demonstration tariff records or pre-priced quotes,
 * sort key, and filters. Computes CHEAPEST / FASTEST / BEST VALUE badges where sufficient
 * data exists, applies filters, and sorts results cleanly.
 */
export function compareCouriers({
  shipment,
  couriers = DEMO_COURIER_RECORDS,
  sortBy = 'recommended',
  filters = {},
  liveVerificationToken = null,
}) {
  const emptySource =
    liveVerificationToken === VERIFIED_LIVE_SOURCE_TOKEN
      ? QUOTE_SOURCES.LIVE
      : QUOTE_SOURCES.DEMONSTRATION;

  if (!shipment || !Array.isArray(couriers) || couriers.length === 0) {
    return {
      results: [],
      priceBounds: { min: 0, max: 0 },
      categoryWinners: { cheapestId: null, fastestId: null, bestValueId: null },
      source: emptySource,
    };
  }

  const { shippingPreference } = resolveServiceParam(shipment.shippingPreference);
  const validRecords = couriers.filter((item) => item && typeof item === 'object');
  const preferenceMatchedCouriers = validRecords.filter((record) =>
    matchesShippingPreference(record, shippingPreference)
  );

  if (preferenceMatchedCouriers.length === 0) {
    return {
      results: [],
      priceBounds: { min: 0, max: 0 },
      categoryWinners: { cheapestId: null, fastestId: null, bestValueId: null },
      appliedPreference: shippingPreference,
      source: emptySource,
    };
  }

  const paymentFilter = filters.paymentFilter || 'all';
  const effectivePaymentMode =
    paymentFilter === PAYMENT_MODES.PREPAID
      ? PAYMENT_MODES.PREPAID
      : paymentFilter === PAYMENT_MODES.COD
        ? PAYMENT_MODES.COD
        : shipment.paymentMode;

  const evaluated = preferenceMatchedCouriers
    .map((record) =>
      isPrePricedQuoteRecord(record)
        ? normalizePrePricedQuote(record, shipment, effectivePaymentMode, liveVerificationToken)
        : evaluateCourierOption(record, shipment, effectivePaymentMode)
    )
    .filter(Boolean);

  if (evaluated.length === 0) {
    return {
      results: [],
      priceBounds: { min: 0, max: 0 },
      categoryWinners: { cheapestId: null, fastestId: null, bestValueId: null },
      appliedPreference: shippingPreference,
      source: QUOTE_SOURCES.DEMONSTRATION,
    };
  }

  // Dynamically identify category winners across eligible options with sufficient data
  const eligible = evaluated.filter((item) => item.availableForMode);
  const priceEligible = eligible.filter(
    (item) => item.totalCost !== null && Number.isFinite(item.totalCost)
  );
  const speedEligible = eligible.filter(
    (item) => item.avgDays !== null && Number.isFinite(item.avgDays)
  );
  const valueEligible = eligible.filter(
    (item) =>
      item.totalCost !== null &&
      Number.isFinite(item.totalCost) &&
      item.avgDays !== null &&
      Number.isFinite(item.avgDays) &&
      item.valueScore !== null &&
      Number.isFinite(item.valueScore)
  );

  let cheapestId = null;
  let fastestId = null;
  let bestValueId = null;

  if (priceEligible.length > 0) {
    cheapestId = [...priceEligible].sort(
      (a, b) => a.totalCost - b.totalCost || compareNullableAsc(a.avgDays, b.avgDays)
    )[0].id;
  }

  if (speedEligible.length > 0) {
    fastestId = [...speedEligible].sort(
      (a, b) => a.avgDays - b.avgDays || compareNullableAsc(a.totalCost, b.totalCost)
    )[0].id;
  }

  if (valueEligible.length > 0) {
    bestValueId = [...valueEligible].sort((a, b) => a.valueScore - b.valueScore)[0].id;
  }

  for (const item of evaluated) {
    if (cheapestId && item.id === cheapestId) item.badges.push('CHEAPEST');
    if (fastestId && item.id === fastestId) item.badges.push('FASTEST');
    if (bestValueId && item.id === bestValueId) item.badges.push('BEST VALUE');
  }

  const validPrices = evaluated
    .map((item) => item.totalCost)
    .filter((price) => price !== null && Number.isFinite(price));

  const priceBounds =
    validPrices.length > 0
      ? {
          min: Math.floor(Math.min(...validPrices)),
          max: Math.ceil(Math.max(...validPrices)),
        }
      : { min: 0, max: 0 };

  // Apply user filters safely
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
    if (paymentFilter === PAYMENT_MODES.COD && item.codSupported !== true) {
      return false;
    }
    if (maxPrice !== null && Number.isFinite(maxPrice)) {
      if (item.totalCost === null || item.totalCost > maxPrice) {
        return false;
      }
    }
    if (maxDeliveryDays !== null && Number.isFinite(maxDeliveryDays)) {
      const upperDays = item.maxDays ?? item.minDays ?? item.avgDays;
      if (upperDays === null || upperDays > maxDeliveryDays) {
        return false;
      }
    }
    return true;
  });

  // Sort results (always placing mode-unavailable items after available ones, and nulls last)
  const sorted = [...filtered].sort((a, b) => {
    if (a.availableForMode !== b.availableForMode) {
      return a.availableForMode ? -1 : 1;
    }
    if (sortBy === 'cheapest') {
      return (
        compareNullableAsc(a.totalCost, b.totalCost) ||
        compareNullableAsc(a.avgDays, b.avgDays)
      );
    }
    if (sortBy === 'fastest') {
      return (
        compareNullableAsc(a.avgDays, b.avgDays) ||
        compareNullableAsc(a.totalCost, b.totalCost)
      );
    }
    if (sortBy === 'best_value') {
      return (
        compareNullableAsc(a.valueScore, b.valueScore) ||
        compareNullableAsc(a.totalCost, b.totalCost)
      );
    }
    // recommended
    return (
      compareNullableAsc(a.recommendedRank, b.recommendedRank) ||
      compareNullableAsc(a.totalCost, b.totalCost)
    );
  });

  const allLive = evaluated.every(
    (item) =>
      item.verifiedLive === true &&
      item.source === QUOTE_SOURCES.LIVE &&
      item.isDemonstration === false
  );
  const allDemo = evaluated.every(
    (item) => item.source === QUOTE_SOURCES.DEMONSTRATION && item.isDemonstration === true
  );
  const allPrePriced = evaluated.every(
    (item) => item.source === QUOTE_SOURCES.PRE_PRICED && item.isDemonstration === false
  );
  const resolvedResultSource = allLive
    ? QUOTE_SOURCES.LIVE
    : allDemo
      ? QUOTE_SOURCES.DEMONSTRATION
      : allPrePriced
        ? QUOTE_SOURCES.PRE_PRICED
        : 'mixed';

  return {
    results: sorted,
    priceBounds,
    categoryWinners: { cheapestId, fastestId, bestValueId },
    appliedPreference: shippingPreference,
    source: resolvedResultSource,
  };
}

/**
 * Backward-compatible helper retained for existing callers/tests.
 */
export function generateIllustrativeComparison(shipment, sortBy = 'best_value') {
  return compareCouriers({ shipment, sortBy }).results;
}
