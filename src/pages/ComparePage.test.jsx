import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, afterEach } from 'vitest';
import { AuthProvider } from '../context/AuthContext';
import { DEMO_COURIER_RECORDS, DEMONSTRATION_NOTICE } from '../data/demoCourierData';
import {
  buildShowAllDomesticNavigationState,
  hasVerifiedLiveQuotes,
  resolveComparisonStatusBanner,
  resolveLocationNavigationUpdate,
  resolvePartialFailureBanner,
  sanitizeProviderWarnings,
} from '../components/comparison/comparisonStatusHelpers';
import PriceBreakdown from '../components/comparison/PriceBreakdown';
import ComparePage from './ComparePage';

const SAMPLE_SHIPMENT = {
  pickupPin: '110001',
  deliveryPin: '400001',
  dimensionsCm: { length: 28, width: 22, height: 15 },
  divisor: 5000,
  actualWeightKg: 1.2,
  volumetricWeightKg: 1.85,
  chargeableWeightKg: 1.85,
  billingBasis: 'volumetric',
  paymentMode: 'prepaid',
  shippingPreference: 'domestic',
};

const SAMPLE_LIVE_QUOTES = [
  {
    id: 'live-carrier-1',
    name: 'Live Express Carrier',
    shippingMode: 'Air',
    serviceLabel: 'Air Express',
    notes: 'Live carrier quote',
    isDemonstration: false,
    source: 'live',
    chargeableWeightKg: 1.85,
    effectivePaymentMode: 'prepaid',
    codSupported: true,
    availableForMode: true,
    minDays: 2,
    maxDays: 3,
    avgDays: 2.5,
    totalCost: 199,
    totalPrice: 199,
    breakdown: {
      baseShippingCharge: 150,
      fuelSurcharge: 18.64,
      fuelSurchargePct: 0.12,
      codCharge: 0,
      otherSurcharges: 0,
      gstAmount: 30.36,
      gstPct: 0.18,
      totalCost: 199,
    },
    badges: [],
  },
  {
    id: 'live-carrier-2',
    name: 'Live Surface Carrier',
    shippingMode: 'Surface',
    serviceLabel: 'Surface Standard',
    notes: 'Live surface quote',
    isDemonstration: false,
    source: 'live',
    chargeableWeightKg: 1.85,
    effectivePaymentMode: 'prepaid',
    codSupported: true,
    availableForMode: true,
    minDays: 4,
    maxDays: 5,
    avgDays: 4.5,
    totalCost: 145,
    totalPrice: 145,
    breakdown: {
      baseShippingCharge: 122.88,
      fuelSurcharge: null,
      fuelSurchargePct: null,
      codCharge: 0,
      otherSurcharges: null,
      gstAmount: 22.12,
      gstPct: 0.18,
      totalCost: 145,
    },
    badges: [],
  },
];

const VERIFIED_OK_STATUS = {
  attempted: true,
  available: true,
  statusCode: 200,
  code: 'OK',
  message: 'Live courier rates retrieved.',
};

const ORIGINAL_SESSION_STORAGE = globalThis.sessionStorage;

function renderComparePage(initialEntry) {
  return renderToStaticMarkup(
    <MemoryRouter initialEntries={[initialEntry]}>
      <AuthProvider client={null}>
        <ComparePage />
      </AuthProvider>
    </MemoryRouter>
  );
}

describe('ComparePage Phase 4C-2 comparison status UI & safeguards', () => {
  afterEach(() => {
    if (ORIGINAL_SESSION_STORAGE === undefined) {
      delete globalThis.sessionStorage;
    } else {
      globalThis.sessionStorage = ORIGINAL_SESSION_STORAGE;
    }
  });

  it('shows a clear non-alarming informational banner for LIVE_PROVIDER_NOT_CONFIGURED and keeps prices labeled as demonstration', () => {
    const html = renderComparePage({
      pathname: '/compare',
      search: '?service=domestic',
      state: {
        shipment: SAMPLE_SHIPMENT,
        couriers: DEMO_COURIER_RECORDS,
        liveStatus: {
          attempted: true,
          available: false,
          statusCode: 503,
          code: 'LIVE_PROVIDER_NOT_CONFIGURED',
          message:
            'Live courier comparison is not yet available. No external courier provider is configured.',
        },
      },
    });

    expect(html).toContain('data-testid="comparison-status-banner"');
    expect(html).toContain('data-variant="info"');
    expect(html).toContain('role="status"');
    expect(html).toContain('Live courier providers are not connected yet');
    expect(html).toContain('demonstration estimates');
    expect(html).toContain(DEMONSTRATION_NOTICE);
    expect(html).toContain('Demo Courier A');
    expect(html).not.toContain('Live Quote');
  });

  it('clearly labels guest and unconfigured Supabase results as demonstration with accessible status semantics', () => {
    const guestHtml = renderComparePage({
      pathname: '/compare',
      search: '?service=domestic',
      state: {
        shipment: SAMPLE_SHIPMENT,
        couriers: DEMO_COURIER_RECORDS,
        liveStatus: {
          attempted: false,
          available: false,
          statusCode: null,
          code: 'GUEST_SESSION',
          message: 'Showing demonstration courier options. Sign in to check live rate availability.',
        },
      },
    });

    expect(guestHtml).toContain('data-variant="demo"');
    expect(guestHtml).toContain('role="status"');
    expect(guestHtml).toContain('Guest Demonstration Mode');
    expect(guestHtml).toContain('No authenticated live rate check or courier provider connection is active');
    expect(guestHtml).toContain(DEMONSTRATION_NOTICE);
    expect(guestHtml).not.toContain('Live Quote');

    const unconfiguredHtml = renderComparePage({
      pathname: '/compare',
      search: '?service=domestic',
      state: {
        shipment: SAMPLE_SHIPMENT,
        couriers: DEMO_COURIER_RECORDS,
        liveStatus: {
          attempted: false,
          available: false,
          statusCode: null,
          code: 'SUPABASE_UNCONFIGURED',
          message: 'Supabase is not configured. Showing demonstration courier options.',
        },
      },
    });

    expect(unconfiguredHtml).toContain('data-variant="demo"');
    expect(unconfiguredHtml).toContain('role="status"');
    expect(unconfiguredHtml).toContain('Authentication and live courier provider connections are not configured');
    expect(unconfiguredHtml).toContain(DEMONSTRATION_NOTICE);
    expect(unconfiguredHtml).not.toContain('Live Quote');
  });

  it('hides the demonstration banner and preserves live indicators when verified live quotes are present', () => {
    const html = renderComparePage({
      pathname: '/compare',
      search: '?service=domestic',
      state: {
        shipment: SAMPLE_SHIPMENT,
        couriers: SAMPLE_LIVE_QUOTES,
        liveStatus: VERIFIED_OK_STATUS,
      },
    });

    expect(html).not.toContain('data-testid="comparison-status-banner"');
    expect(html).not.toContain(DEMONSTRATION_NOTICE);
    expect(html).toContain('Live Express Carrier');
    expect(html).toContain('Live Surface Carrier');
    expect(html).toContain('Live Quote');
    expect(html).toContain('₹199.00');
    expect(html).toContain('₹145.00');
    expect(html).toContain('Showing <strong class="text-white">2</strong> live options');
    expect(html).toContain('Max Price');
    expect(html).not.toContain('Demo Courier A');
  });

  it('retains verified live status and live empty-state copy when filters return zero matches', () => {
    const html = renderComparePage({
      pathname: '/compare',
      search: '?service=express',
      state: {
        shipment: { ...SAMPLE_SHIPMENT, shippingPreference: 'express' },
        couriers: SAMPLE_LIVE_QUOTES,
        liveStatus: VERIFIED_OK_STATUS,
      },
    });

    expect(html).not.toContain('data-testid="comparison-status-banner"');
    expect(html).not.toContain(DEMONSTRATION_NOTICE);
    expect(html).toContain('No Courier Options Match Your Filters');
    expect(html).not.toContain('No Demonstration Options Match Your Filters');
    expect(html).toContain('Showing <strong class="text-white">0</strong> live options');
  });

  it('preserves active liveStatus and courier records across Show All Domestic Options and inline preference transitions', () => {
    const providerPendingStatus = {
      attempted: true,
      available: false,
      statusCode: 503,
      code: 'LIVE_PROVIDER_NOT_CONFIGURED',
      message: 'Live courier comparison is not yet available.',
    };

    const existingState = {
      shipment: { ...SAMPLE_SHIPMENT, shippingPreference: 'air' },
      couriers: DEMO_COURIER_RECORDS,
      liveStatus: providerPendingStatus,
      savedCourierResults: [{ id: 'stale-saved' }],
    };

    const updatedShipment = { ...SAMPLE_SHIPMENT, shippingPreference: 'domestic' };
    const nextNavState = buildShowAllDomesticNavigationState(existingState, updatedShipment);

    expect(nextNavState.liveStatus).toEqual(providerPendingStatus);
    expect(nextNavState.couriers).toEqual(DEMO_COURIER_RECORDS);
    expect(nextNavState.shipment.shippingPreference).toBe('domestic');
    expect('savedCourierResults' in nextNavState).toBe(false);

    // Rendering ComparePage after Show All Domestic retains the 503 informational banner
    const domesticHtml = renderComparePage({
      pathname: '/compare',
      search: '?service=domestic',
      state: nextNavState,
    });
    expect(domesticHtml).toContain('data-variant="info"');
    expect(domesticHtml).toContain('Live courier providers are not connected yet');

    // Rendering ComparePage during inline shipping preference filter preserves live status
    const airLiveHtml = renderComparePage({
      pathname: '/compare',
      search: '?service=air',
      state: {
        shipment: { ...SAMPLE_SHIPMENT, shippingPreference: 'air' },
        couriers: SAMPLE_LIVE_QUOTES,
        liveStatus: VERIFIED_OK_STATUS,
      },
    });
    expect(airLiveHtml).not.toContain('data-testid="comparison-status-banner"');
    expect(airLiveHtml).toContain('Live Express Carrier');
    expect(airLiveHtml).toContain('Live Quote');
  });

  it('clears stale liveStatus and unrelated old courier records on new navigations without liveStatus or with empty couriers', () => {
    const clearedOnShipmentOnly = resolveLocationNavigationUpdate({
      shipment: SAMPLE_SHIPMENT,
    });
    expect(clearedOnShipmentOnly.liveStatus).toBeNull();
    expect(clearedOnShipmentOnly.courierRecords).toEqual(DEMO_COURIER_RECORDS);

    const clearedOnEmptyCouriers = resolveLocationNavigationUpdate({
      shipment: SAMPLE_SHIPMENT,
      couriers: [],
      liveStatus: VERIFIED_OK_STATUS,
    });
    expect(clearedOnEmptyCouriers.courierRecords).toEqual([]);

    const clearedOnOpenCalculator = resolveLocationNavigationUpdate({
      openCalculator: true,
      shipment: SAMPLE_SHIPMENT,
    });
    expect(clearedOnOpenCalculator.activeShipment).toBeNull();
    expect(clearedOnOpenCalculator.liveStatus).toBeNull();
    expect(clearedOnOpenCalculator.courierRecords).toEqual(DEMO_COURIER_RECORDS);

    // Rendered UI with empty couriers array shows 0 options rather than falling back to old or demo cards
    const emptyCouriersHtml = renderComparePage({
      pathname: '/compare',
      search: '?service=domestic',
      state: {
        shipment: SAMPLE_SHIPMENT,
        couriers: [],
        liveStatus: VERIFIED_OK_STATUS,
      },
    });
    expect(emptyCouriersHtml).not.toContain('Demo Courier A');
    expect(emptyCouriersHtml).not.toContain('Live Quote');
    expect(emptyCouriersHtml).toContain('No Demonstration Options Match Your Filters');
    expect(emptyCouriersHtml).toContain(DEMONSTRATION_NOTICE);
  });

  it('keeps history-reopened saved results with forged verifiedLive: true non-live', () => {
    const forgedSavedResults = [
      {
        ...SAMPLE_LIVE_QUOTES[0],
        verifiedLive: true,
        source: 'live',
        isDemonstration: false,
      },
    ];

    const html = renderComparePage({
      pathname: '/compare',
      search: '?service=domestic',
      state: {
        shipment: SAMPLE_SHIPMENT,
        savedCourierResults: forgedSavedResults,
        liveStatus: VERIFIED_OK_STATUS,
        fromHistory: true,
      },
    });

    expect(html).toContain('data-testid="comparison-status-banner"');
    expect(html).toContain(DEMONSTRATION_NOTICE);
    expect(html).toContain('Pre-priced Quote');
    expect(html).not.toContain('Live Quote');
  });

  it('keeps mixed live/demonstration records and forged 200 liveStatus with demo quotes non-live in rendered UI', () => {
    const mixedHtml = renderComparePage({
      pathname: '/compare',
      search: '?service=domestic',
      state: {
        shipment: SAMPLE_SHIPMENT,
        couriers: [
          { ...SAMPLE_LIVE_QUOTES[0], verifiedLive: true },
          DEMO_COURIER_RECORDS[0],
        ],
        liveStatus: VERIFIED_OK_STATUS,
      },
    });

    expect(mixedHtml).toContain('data-testid="comparison-status-banner"');
    expect(mixedHtml).toContain(DEMONSTRATION_NOTICE);
    expect(mixedHtml).not.toContain('Live Quote');

    const forgedStatusHtml = renderComparePage({
      pathname: '/compare',
      search: '?service=domestic',
      state: {
        shipment: SAMPLE_SHIPMENT,
        couriers: DEMO_COURIER_RECORDS,
        liveStatus: VERIFIED_OK_STATUS,
      },
    });

    expect(forgedStatusHtml).toContain('data-testid="comparison-status-banner"');
    expect(forgedStatusHtml).toContain(DEMONSTRATION_NOTICE);
    expect(forgedStatusHtml).toContain('Demo Courier A');
    expect(forgedStatusHtml).not.toContain('Live Quote');

    expect(
      hasVerifiedLiveQuotes({
        liveStatus: null,
        courierRecords: SAMPLE_LIVE_QUOTES,
      })
    ).toBe(false);
  });

  it('defaults safely to non-live presentation when refreshed from sessionStorage without navigation state', () => {
    globalThis.sessionStorage = {
      getItem: (key) =>
        key === 'shipora_last_shipment' ? JSON.stringify(SAMPLE_SHIPMENT) : null,
      setItem: () => {},
      removeItem: () => {},
    };

    const refreshedHtml = renderComparePage({
      pathname: '/compare',
      search: '?service=domestic',
    });

    expect(refreshedHtml).toContain('110001');
    expect(refreshedHtml).toContain('400001');
    expect(refreshedHtml).toContain('data-testid="comparison-status-banner"');
    expect(refreshedHtml).toContain('data-variant="default"');
    expect(refreshedHtml).toContain(DEMONSTRATION_NOTICE);
    expect(refreshedHtml).toContain('Demo Courier A');
    expect(refreshedHtml).not.toContain('Live Quote');

    globalThis.sessionStorage = ORIGINAL_SESSION_STORAGE;
    const emptyStateHtml = renderComparePage({ pathname: '/compare' });
    expect(emptyStateHtml).toContain('Enter Shipment Details to Compare');
    expect(emptyStateHtml).toContain(DEMONSTRATION_NOTICE);
    expect(emptyStateHtml).not.toContain('Live Quote');

    const fallbackBanner = resolveComparisonStatusBanner({
      liveStatus: null,
      isVerifiedLive: false,
    });
    expect(fallbackBanner.showDemonstrationBanner).toBe(true);
    expect(fallbackBanner.notice).toBe(DEMONSTRATION_NOTICE);
  });

  it('renders PriceBreakdown cleanly without 0% labels when surcharge percentages are null', () => {
    const html = renderToStaticMarkup(
      <PriceBreakdown
        breakdown={{
          baseShippingCharge: 122.88,
          fuelSurcharge: null,
          fuelSurchargePct: null,
          codCharge: 0,
          otherSurcharges: null,
          gstAmount: 22.12,
          gstPct: 0.18,
          totalCost: 145,
        }}
        isLive
      />
    );

    expect(html).toContain('Price Breakdown');
    expect(html).toContain('Live Quote');
    expect(html).toContain('Fuel surcharge');
    expect(html).not.toContain('0%');
    expect(html).toContain('Not provided');
    expect(html).toContain('GST (18%)');
    expect(html).toContain('Total shipping cost');
    expect(html).toContain('₹145.00');
  });

  it('displays valid live quotes with a sanitized partial-coverage warning and does not label partial results as complete', () => {
    const partialLiveStatus = {
      ...VERIFIED_OK_STATUS,
      partialFailure: true,
      incompleteCoverage: true,
      providerStatuses: [
        { providerId: 'carrier-a', displayName: 'Carrier A', status: 'ok', quoteCount: 2 },
        {
          providerId: 'carrier-b',
          displayName: 'Carrier B',
          status: 'upstream_error',
          quoteCount: 0,
          code: 'PROVIDER_UNAVAILABLE',
          message: 'Carrier B is temporarily unavailable.',
        },
      ],
      providerWarnings: [
        'Carrier B is temporarily unavailable.',
        'Secret leak https://internal.vendor/rates?token=abc123 at fetchRates (index.ts:12)',
        'JWT eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjMifQ.sig',
      ],
    };

    const html = renderComparePage({
      pathname: '/compare',
      search: '?service=domestic',
      state: {
        shipment: SAMPLE_SHIPMENT,
        couriers: SAMPLE_LIVE_QUOTES,
        liveStatus: partialLiveStatus,
      },
    });

    expect(html).toContain('data-testid="partial-provider-warning-banner"');
    expect(html).toContain('Partial Provider Coverage');
    expect(html).toContain('Some courier providers could not return results');
    expect(html).toContain('not a complete comparison');
    expect(html).toContain('Carrier B is temporarily unavailable.');
    expect(html).not.toContain('internal.vendor');
    expect(html).not.toContain('eyJhbGci');
    expect(html).not.toContain('data-testid="comparison-status-banner"');
    expect(html).toContain('Live Express Carrier');
    expect(html).toContain('Live Surface Carrier');
    expect(html).toContain('Live Quote');
    expect(html).toContain('Showing <strong class="text-white">2</strong> partial live options');

    const airPartialHtml = renderComparePage({
      pathname: '/compare',
      search: '?service=air',
      state: {
        shipment: { ...SAMPLE_SHIPMENT, shippingPreference: 'air' },
        couriers: SAMPLE_LIVE_QUOTES,
        liveStatus: partialLiveStatus,
      },
    });
    expect(airPartialHtml).toContain('Live Express Carrier');
    expect(airPartialHtml).toContain('partial provider coverage');

    const partialInfo = resolvePartialFailureBanner({
      liveStatus: partialLiveStatus,
      isVerifiedLive: true,
    });
    expect(partialInfo.isPartialLive).toBe(true);
    expect(partialInfo.showPartialBanner).toBe(true);

    // Saved history with partialFailure flags never becomes partial live
    expect(
      resolvePartialFailureBanner({
        liveStatus: partialLiveStatus,
        isVerifiedLive: false,
      }).showPartialBanner
    ).toBe(false);

    expect(
      sanitizeProviderWarnings([
        'Safe notice here.',
        'Error: stack at fn (file.js:1)',
        'PGPASSWORD=secret',
      ])
    ).toEqual(['Safe notice here.']);
  });

  it('renders a clear failure state instead of demonstration fallback or empty results for RATE_LIMIT_UNAVAILABLE and zero-quote provider failures', () => {
    const rateLimitUnavailableHtml = renderComparePage({
      pathname: '/compare',
      search: '?service=domestic',
      state: {
        shipment: SAMPLE_SHIPMENT,
        liveStatus: {
          attempted: true,
          available: false,
          statusCode: 503,
          code: 'RATE_LIMIT_UNAVAILABLE',
          message: 'Rate-limit verification is temporarily unavailable.',
        },
      },
    });

    expect(rateLimitUnavailableHtml).toContain('data-testid="zero-quote-failure-state"');
    expect(rateLimitUnavailableHtml).toContain('Rate-Limit Check Temporarily Unavailable');
    expect(rateLimitUnavailableHtml).not.toContain('Live courier providers are not connected yet');
    expect(rateLimitUnavailableHtml).not.toContain('Demo Courier A');
    expect(rateLimitUnavailableHtml).not.toContain('Live Quote');
    expect(rateLimitUnavailableHtml).not.toContain('No Demonstration Options Match Your Filters');

    const allFailedHtml = renderComparePage({
      pathname: '/compare',
      search: '?service=domestic',
      state: {
        shipment: SAMPLE_SHIPMENT,
        couriers: [],
        liveStatus: {
          attempted: true,
          available: false,
          statusCode: 502,
          code: 'NO_LIVE_QUOTES_RETURNED',
          partialFailure: true,
          providerWarnings: ['Carrier A is temporarily unavailable.'],
        },
      },
    });

    expect(allFailedHtml).toContain('data-testid="zero-quote-failure-state"');
    expect(allFailedHtml).toContain('Unable to Retrieve Live Courier Quotes');
    expect(allFailedHtml).toContain('Carrier A is temporarily unavailable.');
    expect(allFailedHtml).not.toContain('No Demonstration Options Match Your Filters');
    expect(allFailedHtml).not.toContain('Demo Courier A');
  });
});
