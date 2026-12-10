import { describe, it, expect } from 'vitest';
import { compareCouriers, generateIllustrativeComparison } from './comparisonEngine';
import { DEMO_COURIER_RECORDS } from '../data/demoCourierData';
import { PAYMENT_MODES, SHIPPING_PREFERENCES } from '../config/shippingRules';

describe('comparisonEngine', () => {
  const sampleShipment = {
    pickupPin: '110001',
    deliveryPin: '400001',
    actualWeightKg: 1.2,
    volumetricWeightKg: 1.85,
    chargeableWeightKg: 1.85,
    paymentMode: PAYMENT_MODES.PREPAID,
  };

  it('produces internally consistent price breakdowns', () => {
    const { results } = compareCouriers({
      shipment: sampleShipment,
      couriers: DEMO_COURIER_RECORDS,
      sortBy: 'cheapest',
    });

    expect(results.length).toBe(DEMO_COURIER_RECORDS.length);
    for (const item of results) {
      const b = item.breakdown;
      const sum =
        Math.round(
          (b.baseShippingCharge +
            b.fuelSurcharge +
            b.codCharge +
            b.otherSurcharges +
            b.gstAmount +
            Number.EPSILON) *
            100
        ) / 100;
      expect(b.totalCost).toBe(sum);
      expect(item.isDemonstration).toBe(true);
    }
  });

  it('assigns CHEAPEST, FASTEST, and BEST VALUE labels dynamically and sorts cheapest first', () => {
    const { results, categoryWinners } = compareCouriers({
      shipment: sampleShipment,
      sortBy: 'cheapest',
    });

    expect(categoryWinners.cheapestId).toBeTruthy();
    expect(categoryWinners.fastestId).toBeTruthy();
    expect(categoryWinners.bestValueId).toBeTruthy();
    expect(results[0].badges).toContain('CHEAPEST');

    for (let i = 1; i < results.length; i += 1) {
      expect(results[i].totalCost).toBeGreaterThanOrEqual(results[i - 1].totalCost);
    }
  });

  it('sorts fastest first when sortBy=fastest', () => {
    const { results } = compareCouriers({
      shipment: sampleShipment,
      sortBy: 'fastest',
    });
    for (let i = 1; i < results.length; i += 1) {
      expect(results[i].avgDays).toBeGreaterThanOrEqual(results[i - 1].avgDays);
    }
    expect(results[0].badges).toContain('FASTEST');
  });

  it('applies maxPrice, maxDeliveryDays, and COD filters accurately', () => {
    const { results: fastOnly } = compareCouriers({
      shipment: sampleShipment,
      filters: { maxDeliveryDays: 2 },
    });
    expect(fastOnly.every((r) => r.maxDays <= 2)).toBe(true);

    const { results: codOnly } = compareCouriers({
      shipment: { ...sampleShipment, paymentMode: PAYMENT_MODES.COD },
      filters: { paymentFilter: PAYMENT_MODES.COD },
    });
    expect(codOnly.every((r) => r.codSupported && r.breakdown.codCharge > 0)).toBe(true);

    const { results: noneMatching } = compareCouriers({
      shipment: sampleShipment,
      filters: { maxPrice: 10 },
    });
    expect(noneMatching).toEqual([]);
  });

  it('keeps generateIllustrativeComparison working for backward compatibility', () => {
    const rows = generateIllustrativeComparison(
      { ...sampleShipment, paymentMode: PAYMENT_MODES.COD },
      'cheapest'
    );
    const unavailable = rows.filter((r) => !r.availableForMode);
    expect(unavailable.length).toBeGreaterThan(0);
    expect(rows[rows.length - 1].availableForMode).toBe(false);
  });

  it('filters demonstration courier results according to shippingPreference without fabricating support', () => {
    const surface = compareCouriers({
      shipment: { ...sampleShipment, shippingPreference: SHIPPING_PREFERENCES.SURFACE },
    });
    expect(surface.results.length).toBe(2);
    expect(surface.results.every((r) => r.shippingMode === 'Surface')).toBe(true);

    const air = compareCouriers({
      shipment: { ...sampleShipment, shippingPreference: SHIPPING_PREFERENCES.AIR },
    });
    expect(air.results.length).toBe(1);
    expect(air.results[0].shippingMode).toBe('Air');

    const express = compareCouriers({
      shipment: { ...sampleShipment, shippingPreference: SHIPPING_PREFERENCES.EXPRESS },
    });
    expect(express.results.length).toBe(1);
    expect(express.results[0].shippingMode).toBe('Express');

    const ecommerce = compareCouriers({
      shipment: { ...sampleShipment, shippingPreference: SHIPPING_PREFERENCES.ECOMMERCE },
    });
    expect(ecommerce.results.length).toBe(4);
    expect(ecommerce.results.every((r) => r.codSupported)).toBe(true);

    const customUnconfirmed = compareCouriers({
      shipment: { ...sampleShipment, shippingPreference: SHIPPING_PREFERENCES.ECOMMERCE },
      couriers: [
        {
          ...DEMO_COURIER_RECORDS[0],
          supportedPreferences: undefined,
        },
      ],
    });
    expect(customUnconfirmed.results).toEqual([]);
  });

  it('handles empty/missing shipment safely and marks unavailable COD options without badges', () => {
    const empty = compareCouriers({ shipment: null });
    expect(empty.results).toEqual([]);
    expect(empty.priceBounds).toEqual({ min: 0, max: 0 });
    expect(empty.categoryWinners).toEqual({
      cheapestId: null,
      fastestId: null,
      bestValueId: null,
    });

    const codResults = compareCouriers({
      shipment: { ...sampleShipment, paymentMode: PAYMENT_MODES.COD },
      sortBy: 'best_value',
    });
    const unavailable = codResults.results.filter((r) => !r.availableForMode);
    expect(unavailable.length).toBe(1);
    expect(unavailable[0].id).toBe('demo-courier-d');
    expect(unavailable[0].badges).toEqual([]);
    expect(codResults.results.every((r) => r.isDemonstration)).toBe(true);
  });
});
