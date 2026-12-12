import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, it, expect } from 'vitest';
import {
  QUOTE_SOURCES,
  compareCouriers,
  generateIllustrativeComparison,
  isPrePricedQuoteRecord,
  normalizePrePricedQuote,
} from './comparisonEngine';
import { DEMO_COURIER_RECORDS } from '../data/demoCourierData';
import { PAYMENT_MODES, SHIPPING_PREFERENCES } from '../config/shippingRules';
import ComparisonCard from '../components/comparison/ComparisonCard';
import PriceBreakdown from '../components/comparison/PriceBreakdown';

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

  it('normalizes pre-priced quotes and preserves provider prices and breakdowns without recalculating', () => {
    const providerQuotes = [
      {
        id: 'live-delhivery-surface',
        name: 'Delhivery Surface',
        shippingMode: 'Surface',
        serviceLabel: 'Surface Standard',
        notes: 'Verified provider quote',
        source: QUOTE_SOURCES.LIVE,
        isDemonstration: false,
        codSupported: true,
        minDays: 4,
        maxDays: 5,
        totalCost: 142.37,
        breakdown: {
          baseShippingCharge: 100.0,
          fuelSurcharge: 15.65,
          codCharge: 5.0,
          otherSurcharges: null,
          gstAmount: 21.72,
          totalCost: 142.37,
        },
        recommendedRank: 2,
      },
      {
        id: 'live-bluedart-air',
        name: 'Blue Dart Air',
        shippingMode: 'Air',
        serviceLabel: 'Air Express',
        source: QUOTE_SOURCES.LIVE,
        isDemonstration: false,
        codSupported: false,
        minDays: 1,
        maxDays: 2,
        totalPrice: 249.5,
        recommendedRank: 1,
      },
    ];

    expect(isPrePricedQuoteRecord(providerQuotes[0])).toBe(true);
    expect(isPrePricedQuoteRecord(DEMO_COURIER_RECORDS[0])).toBe(false);

    const out = compareCouriers({
      shipment: sampleShipment,
      couriers: providerQuotes,
      sortBy: 'cheapest',
    });

    expect(out.source).toBe(QUOTE_SOURCES.PRE_PRICED);
    expect(out.priceBounds).toEqual({ min: 142, max: 250 });
    expect(out.categoryWinners.cheapestId).toBe('live-delhivery-surface');
    expect(out.categoryWinners.fastestId).toBe('live-bluedart-air');
    expect(out.categoryWinners.bestValueId).toBe('live-delhivery-surface');

    const first = out.results[0];
    expect(first.totalCost).toBe(142.37);
    expect(first.totalPrice).toBe(142.37);
    expect(first.isDemonstration).toBe(false);
    expect(first.source).toBe(QUOTE_SOURCES.PRE_PRICED);
    expect(first.verifiedLive).toBeUndefined();
    expect(first.breakdown).toEqual({
      baseShippingCharge: 100.0,
      fuelSurcharge: 15.65,
      fuelSurchargePct: null,
      codCharge: 5.0,
      otherSurcharges: null,
      gstAmount: 21.72,
      gstPct: null,
      totalCost: 142.37,
    });
    expect(first.badges).toContain('CHEAPEST');

    const second = out.results[1];
    expect(second.totalCost).toBe(249.5);
    expect(second.breakdown).toBeNull();
    expect(second.badges).toContain('FASTEST');
  });

  it('never allows frontend inputs to independently claim a verified live source', () => {
    const unverifiedQuote = normalizePrePricedQuote(
      { id: 'q-unverified', name: 'Quote Fixture', totalCost: 180 },
      sampleShipment,
      PAYMENT_MODES.PREPAID
    );
    expect(unverifiedQuote.isDemonstration).toBe(true);
    expect(unverifiedQuote.source).toBe(QUOTE_SOURCES.DEMONSTRATION);
    expect(unverifiedQuote.verifiedLive).toBeUndefined();

    const spoofedAttempt = normalizePrePricedQuote(
      {
        id: 'q-spoof',
        name: 'Spoof Attempt',
        totalCost: 180,
        source: QUOTE_SOURCES.LIVE,
        isDemonstration: false,
      },
      sampleShipment,
      PAYMENT_MODES.PREPAID,
      'not-a-real-token'
    );
    expect(spoofedAttempt.source).toBe(QUOTE_SOURCES.PRE_PRICED);
    expect(spoofedAttempt.verifiedLive).toBeUndefined();

    const compareSpoofAttempt = compareCouriers({
      shipment: sampleShipment,
      couriers: [
        {
          id: 'q-spoof-2',
          name: 'Spoof Compare',
          totalCost: 199,
          source: QUOTE_SOURCES.LIVE,
          isDemonstration: false,
        },
      ],
      liveVerificationToken: Symbol('fake'),
    });
    expect(compareSpoofAttempt.source).toBe(QUOTE_SOURCES.PRE_PRICED);
    expect(compareSpoofAttempt.results[0].source).not.toBe(QUOTE_SOURCES.LIVE);
  });

  it('handles missing delivery estimates, missing prices, unknown COD support, and omits BEST VALUE when insufficient', () => {
    const incompleteQuotes = [
      {
        id: 'quote-no-eta-cheap',
        name: 'Economy Unknown ETA',
        shippingMode: 'Surface',
        isDemonstration: false,
        source: QUOTE_SOURCES.LIVE,
        codSupported: true,
        totalCost: 110,
      },
      {
        id: 'quote-no-price',
        name: 'Price Missing Carrier',
        shippingMode: 'Air',
        isDemonstration: false,
        source: QUOTE_SOURCES.LIVE,
        codSupported: true,
        minDays: 1,
        maxDays: 2,
        totalCost: null,
      },
      {
        id: 'quote-unknown-cod',
        name: 'Unknown COD Support',
        shippingMode: 'Standard',
        isDemonstration: false,
        source: QUOTE_SOURCES.LIVE,
        totalCost: 150,
      },
    ];

    const prepaidOut = compareCouriers({
      shipment: sampleShipment,
      couriers: incompleteQuotes,
      sortBy: 'cheapest',
    });

    // Cheapest badge goes to valid priced quote; fastest & bestValue remain null because
    // the only ETA quote lacks a valid price and no quote has both price + ETA
    expect(prepaidOut.categoryWinners).toEqual({
      cheapestId: 'quote-no-eta-cheap',
      fastestId: null,
      bestValueId: null,
    });
    expect(prepaidOut.priceBounds).toEqual({ min: 110, max: 150 });
    expect(prepaidOut.results.every((r) => !r.badges.includes('BEST VALUE'))).toBe(true);

    const noPriceRow = prepaidOut.results.find((r) => r.id === 'quote-no-price');
    expect(noPriceRow.totalCost).toBeNull();
    expect(noPriceRow.availableForMode).toBe(false);
    expect(noPriceRow.valueScore).toBeNull();

    const unknownCodRow = prepaidOut.results.find((r) => r.id === 'quote-unknown-cod');
    expect(unknownCodRow.codSupported).toBeNull();

    // When COD is requested, quotes with unknown COD support must not be marked COD-available
    const codOut = compareCouriers({
      shipment: { ...sampleShipment, paymentMode: PAYMENT_MODES.COD },
      couriers: incompleteQuotes,
      sortBy: 'cheapest',
    });
    const codUnknownAfter = codOut.results.find((r) => r.id === 'quote-unknown-cod');
    expect(codUnknownAfter.availableForMode).toBe(false);
    // Available COD quote comes before unavailable ones
    expect(codOut.results[0].id).toBe('quote-no-eta-cheap');
  });

  it('supports sorting and filtering pre-priced quotes and handles empty, mixed, or invalid entries safely', () => {
    const emptyArrayOut = compareCouriers({
      shipment: sampleShipment,
      couriers: [],
    });
    expect(emptyArrayOut.results).toEqual([]);
    expect(emptyArrayOut.priceBounds).toEqual({ min: 0, max: 0 });
    expect(emptyArrayOut.categoryWinners).toEqual({
      cheapestId: null,
      fastestId: null,
      bestValueId: null,
    });

    const mixedCouriers = [
      null,
      'invalid-string',
      { id: '', name: '' },
      DEMO_COURIER_RECORDS[0],
      {
        id: 'pre-priced-fast',
        name: 'Pre-Priced Air',
        shippingMode: 'Air',
        source: QUOTE_SOURCES.LIVE,
        isDemonstration: false,
        codSupported: true,
        minDays: 1,
        maxDays: 2,
        totalCost: 260,
        recommendedRank: 1,
      },
    ];

    const mixedOut = compareCouriers({
      shipment: sampleShipment,
      couriers: mixedCouriers,
      sortBy: 'fastest',
      filters: { maxDeliveryDays: 2, maxPrice: 300, paymentFilter: PAYMENT_MODES.COD },
    });

    expect(mixedOut.source).toBe('mixed');
    expect(mixedOut.results).toHaveLength(1);
    expect(mixedOut.results[0].id).toBe('pre-priced-fast');
  });

  it('renders ComparisonCard and PriceBreakdown safely when pre-priced quote fields are missing', () => {
    const normalizedIncomplete = normalizePrePricedQuote(
      {
        id: 'safe-card-1',
        name: 'Pre-Priced Carrier',
        shippingMode: 'Surface',
        source: QUOTE_SOURCES.LIVE,
        isDemonstration: false,
        totalCost: null,
      },
      sampleShipment,
      PAYMENT_MODES.PREPAID
    );

    const cardHtml = renderToStaticMarkup(
      React.createElement(ComparisonCard, { courier: normalizedIncomplete })
    );
    expect(cardHtml).toContain('Pre-Priced Carrier');
    expect(cardHtml).toContain('Pre-priced Quote');
    expect(cardHtml).not.toContain('Live Quote');
    expect(cardHtml).toContain('Delivery estimate unavailable');
    expect(cardHtml).toContain('Rate unavailable');
    expect(cardHtml).not.toContain('View Price Details');

    const unitemizedChargesQuote = normalizePrePricedQuote(
      {
        id: 'safe-card-partial',
        name: 'Partial Breakdown Carrier',
        shippingMode: 'Surface',
        isDemonstration: false,
        totalCost: 120,
        breakdown: {
          baseShippingCharge: 120,
          fuelSurcharge: null,
          codCharge: null,
          otherSurcharges: null,
          gstAmount: null,
          totalCost: 120,
        },
      },
      sampleShipment,
      PAYMENT_MODES.PREPAID
    );

    const partialCardHtml = renderToStaticMarkup(
      React.createElement(ComparisonCard, { courier: unitemizedChargesQuote })
    );
    expect(partialCardHtml).toContain('Charges/GST unavailable');
    expect(partialCardHtml).not.toContain('₹0.00 charges/GST');

    const someNullChargesQuote = normalizePrePricedQuote(
      {
        id: 'safe-card-mixed-null',
        name: 'Mixed Null Charges Carrier',
        shippingMode: 'Surface',
        isDemonstration: false,
        totalCost: 141.6,
        breakdown: {
          baseShippingCharge: 120,
          fuelSurcharge: null,
          codCharge: 0,
          otherSurcharges: null,
          gstAmount: 21.6,
          totalCost: 141.6,
        },
      },
      sampleShipment,
      PAYMENT_MODES.PREPAID
    );
    const mixedNullHtml = renderToStaticMarkup(
      React.createElement(ComparisonCard, { courier: someNullChargesQuote })
    );
    expect(mixedNullHtml).toContain('Additional charges not fully itemized');
    expect(mixedNullHtml).not.toContain('₹0.00 charges/GST');

    const partialBreakdownHtml = renderToStaticMarkup(
      React.createElement(PriceBreakdown, {
        breakdown: {
          baseShippingCharge: 120,
          fuelSurcharge: null,
          codCharge: 0,
          otherSurcharges: null,
          gstAmount: 21.6,
          totalCost: 141.6,
        },
      })
    );
    expect(partialBreakdownHtml).toContain('₹120.00');
    expect(partialBreakdownHtml).toContain('Not provided');
    expect(partialBreakdownHtml).toContain('₹141.60');
  });
});
