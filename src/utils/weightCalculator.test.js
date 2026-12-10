import { describe, it, expect } from 'vitest';
import {
  calculateVolumetricWeight,
  calculateChargeableWeight,
  validateShipmentInput,
  buildShipmentSummary,
} from './weightCalculator';
import {
  PAYMENT_MODES,
  SHIPPING_PREFERENCES,
  resolveServiceParam,
} from '../config/shippingRules';

describe('weightCalculator', () => {
  it('computes volumetric weight with divisor 5000', () => {
    expect(calculateVolumetricWeight(25, 20, 10)).toBe(1);
    expect(calculateVolumetricWeight(30, 25, 20)).toBe(3);
  });

  it('returns 0 volumetric weight for missing or invalid dimensions', () => {
    expect(calculateVolumetricWeight(0, 20, 10)).toBe(0);
    expect(calculateVolumetricWeight('', 20, 10)).toBe(0);
    expect(calculateVolumetricWeight(-5, 20, 10)).toBe(0);
  });

  it('chooses the maximum of actual and volumetric weight as chargeable weight', () => {
    expect(calculateChargeableWeight(1.5, 3)).toBe(3);
    expect(calculateChargeableWeight(4.2, 2.5)).toBe(4.2);
  });

  it('validates 6-digit Indian PIN codes, positive weights, and positive dimensions', () => {
    const valid = validateShipmentInput({
      pickupPin: '110001',
      deliveryPin: '400001',
      weightKg: '1.5',
      lengthCm: '25',
      widthCm: '20',
      heightCm: '10',
      paymentMode: PAYMENT_MODES.PREPAID,
    });
    expect(valid.isValid).toBe(true);
    expect(valid.errors).toEqual({});

    const invalid = validateShipmentInput({
      pickupPin: '012345',
      deliveryPin: '4000',
      weightKg: '0',
      lengthCm: '-10',
      widthCm: '',
      heightCm: '0',
      paymentMode: 'invalid',
    });
    expect(invalid.isValid).toBe(false);
    expect(invalid.errors.pickupPin).toBeTruthy();
    expect(invalid.errors.deliveryPin).toBeTruthy();
    expect(invalid.errors.weightKg).toBeTruthy();
    expect(invalid.errors.lengthCm).toBeTruthy();
    expect(invalid.errors.widthCm).toBeTruthy();
    expect(invalid.errors.heightCm).toBeTruthy();
    expect(invalid.errors.paymentMode).toBeTruthy();

    const belowMin = validateShipmentInput({
      pickupPin: '110001',
      deliveryPin: '400001',
      weightKg: '0.01',
      lengthCm: '0.5',
      widthCm: '0.5',
      heightCm: '0.5',
      paymentMode: PAYMENT_MODES.PREPAID,
    });
    expect(belowMin.isValid).toBe(false);
    expect(belowMin.errors.weightKg).toBeTruthy();
    expect(belowMin.errors.lengthCm).toBeTruthy();
    expect(belowMin.errors.widthCm).toBeTruthy();
    expect(belowMin.errors.heightCm).toBeTruthy();
  });

  it('builds a complete shipment summary with billing basis', () => {
    const summary = buildShipmentSummary({
      pickupPin: '560001',
      deliveryPin: '110001',
      weightKg: '0.8',
      lengthCm: '30',
      widthCm: '20',
      heightCm: '15',
      paymentMode: PAYMENT_MODES.COD,
    });

    expect(summary.volumetricWeightKg).toBe(1.8);
    expect(summary.chargeableWeightKg).toBe(1.8);
    expect(summary.billingBasis).toBe('volumetric');
    expect(summary.paymentMode).toBe('cod');
    expect(summary.shippingPreference).toBe(SHIPPING_PREFERENCES.DOMESTIC);
  });

  it('resolves all six service params and falls back cleanly for invalid values', () => {
    expect(resolveServiceParam('domestic')).toMatchObject({
      shippingPreference: SHIPPING_PREFERENCES.DOMESTIC,
      paymentMode: null,
      isValid: true,
    });
    expect(resolveServiceParam('express')).toMatchObject({
      shippingPreference: SHIPPING_PREFERENCES.EXPRESS,
      paymentMode: null,
      isValid: true,
    });
    expect(resolveServiceParam('surface')).toMatchObject({
      shippingPreference: SHIPPING_PREFERENCES.SURFACE,
      paymentMode: null,
      isValid: true,
    });
    expect(resolveServiceParam('air')).toMatchObject({
      shippingPreference: SHIPPING_PREFERENCES.AIR,
      paymentMode: null,
      isValid: true,
    });
    expect(resolveServiceParam('cod')).toMatchObject({
      shippingPreference: SHIPPING_PREFERENCES.DOMESTIC,
      paymentMode: PAYMENT_MODES.COD,
      isValid: true,
    });
    expect(resolveServiceParam('ecommerce')).toMatchObject({
      shippingPreference: SHIPPING_PREFERENCES.ECOMMERCE,
      paymentMode: null,
      isValid: true,
    });
    expect(resolveServiceParam('unknown-service')).toMatchObject({
      shippingPreference: SHIPPING_PREFERENCES.DOMESTIC,
      paymentMode: null,
      isValid: false,
    });
  });
});
