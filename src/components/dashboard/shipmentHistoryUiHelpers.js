import {
  PAYMENT_MODES,
  SHIPPING_PREFERENCE_OPTIONS,
} from '../../config/shippingRules';

export function formatCalculationDate(dateString, includeTime = false) {
  if (!dateString) return 'Date unavailable';
  const parsed = new Date(dateString);
  if (Number.isNaN(parsed.getTime())) return 'Date unavailable';
  try {
    return new Intl.DateTimeFormat(
      'en-IN',
      includeTime
        ? {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
          }
        : {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
          }
    ).format(parsed);
  } catch {
    return parsed.toISOString().slice(0, 10);
  }
}

export function formatPaymentModeLabel(paymentMode) {
  return String(paymentMode || '').toLowerCase() === PAYMENT_MODES.COD
    ? 'COD'
    : 'Prepaid';
}

export function formatPreferenceLabel(preference) {
  const normalized = String(preference || 'domestic').toLowerCase();
  return (
    SHIPPING_PREFERENCE_OPTIONS.find((opt) => opt.id === normalized)?.label ||
    'Domestic Shipping'
  );
}

export function formatBillingBasisLabel(basis) {
  return basis === 'volumetric' ? 'Volumetric' : 'Actual';
}

export function formatIllustrativePrice(amount) {
  const num = Number(amount);
  if (!Number.isFinite(num) || num <= 0) return null;
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 2,
    }).format(num);
  } catch {
    return `INR ${num.toFixed(2)}`;
  }
}

/**
 * Filter and sort previously evaluated historical courier results cleanly
 * without re-invoking the pricing engine or triggering a new calculation save.
 */
export function filterAndSortSavedCourierResults(
  savedResults = [],
  sortBy = 'recommended',
  filters = {}
) {
  if (!Array.isArray(savedResults) || savedResults.length === 0) {
    return {
      results: [],
      priceBounds: { min: 0, max: 0 },
      categoryWinners: { cheapestId: null, fastestId: null, bestValueId: null },
    };
  }

  const compareNullable = (a, b) => {
    const aValid = a !== null && a !== undefined && Number.isFinite(Number(a));
    const bValid = b !== null && b !== undefined && Number.isFinite(Number(b));
    if (aValid && bValid) return Number(a) - Number(b);
    if (aValid) return -1;
    if (bValid) return 1;
    return 0;
  };

  const prices = savedResults
    .map((item) => item.totalCost)
    .filter((p) => p !== null && p !== undefined && Number.isFinite(Number(p)))
    .map(Number);
  const priceBounds =
    prices.length > 0
      ? { min: Math.floor(Math.min(...prices)), max: Math.ceil(Math.max(...prices)) }
      : { min: 0, max: 0 };

  const paymentFilter = filters.paymentFilter || 'all';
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

  const filtered = savedResults.filter((item) => {
    if (paymentFilter === PAYMENT_MODES.COD && item.codSupported !== true) {
      return false;
    }
    if (maxPrice !== null && Number.isFinite(maxPrice)) {
      if (item.totalCost === null || item.totalCost === undefined || Number(item.totalCost) > maxPrice) {
        return false;
      }
    }
    if (maxDeliveryDays !== null && Number.isFinite(maxDeliveryDays)) {
      const upperDays = item.maxDays ?? item.minDays ?? item.avgDays;
      if (upperDays === null || upperDays === undefined || Number(upperDays) > maxDeliveryDays) {
        return false;
      }
    }
    return true;
  });

  const sorted = [...filtered].sort((a, b) => {
    const aAvail = a.availableForMode !== false;
    const bAvail = b.availableForMode !== false;
    if (aAvail !== bAvail) return aAvail ? -1 : 1;

    if (sortBy === 'cheapest') {
      return compareNullable(a.totalCost, b.totalCost);
    }
    if (sortBy === 'fastest') {
      return compareNullable(a.avgDays, b.avgDays) || compareNullable(a.totalCost, b.totalCost);
    }
    if (sortBy === 'best_value') {
      return compareNullable(a.valueScore, b.valueScore) || compareNullable(a.totalCost, b.totalCost);
    }
    return compareNullable(a.recommendedRank ?? 99, b.recommendedRank ?? 99);
  });

  return {
    results: sorted,
    priceBounds,
    categoryWinners: {
      cheapestId: savedResults.find((item) => item.badges?.includes('CHEAPEST'))?.id || null,
      fastestId: savedResults.find((item) => item.badges?.includes('FASTEST'))?.id || null,
      bestValueId: savedResults.find((item) => item.badges?.includes('BEST VALUE'))?.id || null,
    },
  };
}
