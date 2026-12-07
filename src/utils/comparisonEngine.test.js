import { describe, it, expect } from 'vitest';
import { compareCouriers, generateIllustrativeComparison } from './comparisonEngine';
import { DEMO_COURIER_RECORDS } from '../data/demoCourierData';
import { PAYMENT_MODES } from '../config/shippingRules';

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
});
