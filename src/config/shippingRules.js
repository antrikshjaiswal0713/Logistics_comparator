/**
 * Central shipping calculation configuration.
 * Keeping the volumetric divisor and limits in config makes it easy
 * to adjust per-courier rules when live carrier APIs are integrated later.
 */
export const DEFAULT_VOLUMETRIC_DIVISOR = 5000;

export const PAYMENT_MODES = {
  PREPAID: 'prepaid',
  COD: 'cod',
};

export const SHIPPING_PREFERENCES = {
  DOMESTIC: 'domestic',
  EXPRESS: 'express',
  SURFACE: 'surface',
  AIR: 'air',
  ECOMMERCE: 'ecommerce',
};

export const SHIPPING_PREFERENCE_OPTIONS = [
  { id: SHIPPING_PREFERENCES.DOMESTIC, label: 'Domestic Shipping' },
  { id: SHIPPING_PREFERENCES.EXPRESS, label: 'Express Delivery' },
  { id: SHIPPING_PREFERENCES.SURFACE, label: 'Surface Shipping' },
  { id: SHIPPING_PREFERENCES.AIR, label: 'Air Shipping' },
  { id: SHIPPING_PREFERENCES.ECOMMERCE, label: 'E-commerce Shipping' },
];

/**
 * Resolve a URL ?service= parameter into a validated shipping preference and optional payment mode.
 * Invalid or missing parameters safely fall back to Domestic Shipping.
 */
export function resolveServiceParam(serviceParam) {
  const normalized =
    typeof serviceParam === 'string' ? serviceParam.trim().toLowerCase() : '';

  if (normalized === 'cod') {
    return {
      serviceId: 'cod',
      shippingPreference: SHIPPING_PREFERENCES.DOMESTIC,
      paymentMode: PAYMENT_MODES.COD,
      isValid: true,
      label: 'COD Shipping',
    };
  }

  const matched = SHIPPING_PREFERENCE_OPTIONS.find((opt) => opt.id === normalized);
  if (matched) {
    return {
      serviceId: matched.id,
      shippingPreference: matched.id,
      paymentMode: null,
      isValid: true,
      label: matched.label,
    };
  }

  return {
    serviceId: SHIPPING_PREFERENCES.DOMESTIC,
    shippingPreference: SHIPPING_PREFERENCES.DOMESTIC,
    paymentMode: null,
    isValid: false,
    label: 'Domestic Shipping',
  };
}

export const VALIDATION_LIMITS = {
  PIN_LENGTH: 6,
  MIN_WEIGHT_KG: 0.05,
  MAX_WEIGHT_KG: 500,
  MIN_DIMENSION_CM: 1,
  MAX_DIMENSION_CM: 300,
};

export const WEIGHT_RULE_DISCLAIMER =
  'Volumetric weight uses the standard divisor of 5000 ((L × W × H) / 5000). Actual divisor, rounding increments (e.g., 500g slabs), and chargeable-weight rules may vary by courier partner.';
