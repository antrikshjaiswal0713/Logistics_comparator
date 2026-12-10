import {
  DEFAULT_VOLUMETRIC_DIVISOR,
  PAYMENT_MODES,
  SHIPPING_PREFERENCE_OPTIONS,
  VALIDATION_LIMITS,
  resolveServiceParam,
} from '../config/shippingRules';

/**
 * Round a numeric value cleanly to a fixed number of decimal places.
 */
function roundTo(value, decimals = 2) {
  const factor = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

/**
 * Calculate volumetric weight in kg from parcel dimensions (cm).
 * Formula: (Length * Width * Height) / divisor
 */
export function calculateVolumetricWeight(
  lengthCm,
  widthCm,
  heightCm,
  divisor = DEFAULT_VOLUMETRIC_DIVISOR
) {
  const l = Number(lengthCm);
  const w = Number(widthCm);
  const h = Number(heightCm);
  const div = Number(divisor);

  if (!Number.isFinite(l) || !Number.isFinite(w) || !Number.isFinite(h) || l <= 0 || w <= 0 || h <= 0) {
    return 0;
  }
  if (!Number.isFinite(div) || div <= 0) {
    throw new Error('Volumetric divisor must be a positive number.');
  }

  return roundTo((l * w * h) / div, 2);
}

/**
 * Determine chargeable weight: max(actualWeightKg, volumetricWeightKg).
 */
export function calculateChargeableWeight(actualWeightKg, volumetricWeightKg) {
  const actual = Number(actualWeightKg);
  const volumetric = Number(volumetricWeightKg);

  const safeActual = Number.isFinite(actual) && actual > 0 ? roundTo(actual, 2) : 0;
  const safeVol = Number.isFinite(volumetric) && volumetric > 0 ? roundTo(volumetric, 2) : 0;

  return roundTo(Math.max(safeActual, safeVol), 2);
}

/**
 * Validate a 6-digit Indian PIN code (first digit 1-9, 6 digits total).
 */
export function isValidIndianPin(pin) {
  if (typeof pin !== 'string') return false;
  return /^[1-9]\d{5}$/.test(pin.trim());
}

/**
 * Validate all shipment calculator fields and return field-level errors.
 */
export function validateShipmentInput(form) {
  const errors = {};

  const pickupPin = String(form.pickupPin ?? '').trim();
  const deliveryPin = String(form.deliveryPin ?? '').trim();
  const weight = Number(form.weightKg);
  const length = Number(form.lengthCm);
  const width = Number(form.widthCm);
  const height = Number(form.heightCm);

  if (!/^\d{6}$/.test(pickupPin)) {
    errors.pickupPin = 'Enter a valid 6-digit pickup PIN code.';
  } else if (!isValidIndianPin(pickupPin)) {
    errors.pickupPin = 'Indian PIN codes must start with a digit from 1 to 9.';
  }

  if (!/^\d{6}$/.test(deliveryPin)) {
    errors.deliveryPin = 'Enter a valid 6-digit delivery PIN code.';
  } else if (!isValidIndianPin(deliveryPin)) {
    errors.deliveryPin = 'Indian PIN codes must start with a digit from 1 to 9.';
  }

  if (form.weightKg === '' || !Number.isFinite(weight) || weight <= 0) {
    errors.weightKg = 'Weight must be greater than 0 kg.';
  } else if (weight < VALIDATION_LIMITS.MIN_WEIGHT_KG) {
    errors.weightKg = `Weight must be at least ${VALIDATION_LIMITS.MIN_WEIGHT_KG} kg.`;
  } else if (weight > VALIDATION_LIMITS.MAX_WEIGHT_KG) {
    errors.weightKg = `Weight cannot exceed ${VALIDATION_LIMITS.MAX_WEIGHT_KG} kg.`;
  }

  const dimensionFields = [
    ['lengthCm', length, 'Length'],
    ['widthCm', width, 'Width'],
    ['heightCm', height, 'Height'],
  ];

  for (const [key, val, label] of dimensionFields) {
    if (form[key] === '' || !Number.isFinite(val) || val <= 0) {
      errors[key] = `${label} must be a positive number (cm).`;
    } else if (val < VALIDATION_LIMITS.MIN_DIMENSION_CM) {
      errors[key] = `${label} must be at least ${VALIDATION_LIMITS.MIN_DIMENSION_CM} cm.`;
    } else if (val > VALIDATION_LIMITS.MAX_DIMENSION_CM) {
      errors[key] = `${label} cannot exceed ${VALIDATION_LIMITS.MAX_DIMENSION_CM} cm.`;
    }
  }

  if (form.paymentMode !== PAYMENT_MODES.PREPAID && form.paymentMode !== PAYMENT_MODES.COD) {
    errors.paymentMode = 'Select either Prepaid or Cash on Delivery (COD).';
  }

  if (
    form.shippingPreference !== undefined &&
    form.shippingPreference !== '' &&
    !SHIPPING_PREFERENCE_OPTIONS.some((opt) => opt.id === form.shippingPreference)
  ) {
    errors.shippingPreference = 'Select a valid shipping preference.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

/**
 * Build a complete weight & shipment summary object from validated inputs.
 */
export function buildShipmentSummary(form, divisor = DEFAULT_VOLUMETRIC_DIVISOR) {
  const actualWeightKg = roundTo(Number(form.weightKg), 2);
  const volumetricWeightKg = calculateVolumetricWeight(
    form.lengthCm,
    form.widthCm,
    form.heightCm,
    divisor
  );
  const chargeableWeightKg = calculateChargeableWeight(actualWeightKg, volumetricWeightKg);
  const billingBasis =
    volumetricWeightKg > actualWeightKg ? 'volumetric' : 'actual';
  const { shippingPreference } = resolveServiceParam(form.shippingPreference);

  return {
    pickupPin: String(form.pickupPin).trim(),
    deliveryPin: String(form.deliveryPin).trim(),
    dimensionsCm: {
      length: Number(form.lengthCm),
      width: Number(form.widthCm),
      height: Number(form.heightCm),
    },
    divisor,
    actualWeightKg,
    volumetricWeightKg,
    chargeableWeightKg,
    billingBasis,
    paymentMode: form.paymentMode,
    shippingPreference,
  };
}
