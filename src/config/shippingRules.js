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

export const VALIDATION_LIMITS = {
  PIN_LENGTH: 6,
  MIN_WEIGHT_KG: 0.05,
  MAX_WEIGHT_KG: 500,
  MIN_DIMENSION_CM: 1,
  MAX_DIMENSION_CM: 300,
};

export const WEIGHT_RULE_DISCLAIMER =
  'Volumetric weight uses the standard divisor of 5000 ((L × W × H) / 5000). Actual divisor, rounding increments (e.g., 500g slabs), and chargeable-weight rules may vary by courier partner.';
