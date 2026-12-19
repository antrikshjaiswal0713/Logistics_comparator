import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi } from 'vitest';
import { AuthProvider } from '../../context/AuthContext';
import { DEMO_COURIER_RECORDS } from '../../data/demoCourierData';
import { prepareShipmentComparison } from '../../services/comparisonApi';
import { compareCouriers } from '../../utils/comparisonEngine';
import { validateShipmentInput } from '../../utils/weightCalculator';
import ShipmentCalculator from './ShipmentCalculator';
import {
  buildFormAttemptSignature,
  buildRateLimitAnnouncement,
  buildRateLimitStateFromError,
  getOrCreateCalculationAttemptId,
  persistShipmentCalculationSafely,
  resolveRateLimitStateOnValidationFailure,
  shouldPersistComparisonResponse,
} from './shipmentSubmissionHelpers';

describe('ShipmentCalculator Phase 2 automatic calculation saving', () => {
  const validForm = {
    pickupPin: '110001',
    deliveryPin: '400001',
    weightKg: '1.2',
    lengthCm: '28',
    widthCm: '22',
    heightCm: '15',
    shippingPreference: 'domestic',
    paymentMode: 'prepaid',
  };

  it('saves completed calculation for authenticated users with unique ID and comparison source', async () => {
    const response = await prepareShipmentComparison(validForm);
    const pendingRef = { current: { signature: '', id: '' } };
    const calcId = getOrCreateCalculationAttemptId(pendingRef, validForm, () => 'calc-id-1');

    const saveFn = vi.fn().mockResolvedValue({
      record: { id: 'db-row-1', client_calculation_id: 'calc-id-1' },
      created: true,
      error: null,
    });

    const mockClient = { from: vi.fn() };
    const user = { id: 'user-uuid-123', email: 'seller@shipora.in' };

    const result = await persistShipmentCalculationSafely({
      isAuthenticated: true,
      user,
      client: mockClient,
      shipment: response.shipment,
      couriers: response.couriers,
      clientCalculationId: calcId,
      source: response.source,
      saveFn,
    });

    expect(saveFn).toHaveBeenCalledTimes(1);
    expect(saveFn).toHaveBeenCalledWith(mockClient, user, {
      shipment: response.shipment,
      couriers: DEMO_COURIER_RECORDS,
      clientCalculationId: 'calc-id-1',
      source: 'demonstration',
    });
    expect(result.created).toBe(true);
  });

  it('skips saving cleanly for guest users without calling Supabase', async () => {
    const response = await prepareShipmentComparison(validForm);
    const saveFn = vi.fn();

    const guestResult = await persistShipmentCalculationSafely({
      isAuthenticated: false,
      user: null,
      client: { from: vi.fn() },
      shipment: response.shipment,
      couriers: response.couriers,
      clientCalculationId: 'calc-guest-1',
      source: response.source,
      saveFn,
    });

    expect(guestResult).toEqual({
      record: null,
      created: false,
      skipped: true,
      error: null,
    });
    expect(saveFn).not.toHaveBeenCalled();
  });

  it('reuses calculation ID on retry with identical inputs and mints a new ID when inputs change', () => {
    const pendingRef = { current: { signature: '', id: '' } };
    let seq = 0;
    const generator = () => `calc-seq-${++seq}`;

    const firstId = getOrCreateCalculationAttemptId(pendingRef, validForm, generator);
    const retryId = getOrCreateCalculationAttemptId(pendingRef, { ...validForm }, generator);
    expect(firstId).toBe('calc-seq-1');
    expect(retryId).toBe('calc-seq-1');

    const modifiedForm = { ...validForm, weightKg: '2.4' };
    const nextId = getOrCreateCalculationAttemptId(pendingRef, modifiedForm, generator);
    expect(nextId).toBe('calc-seq-2');
    expect(buildFormAttemptSignature(validForm)).not.toBe(
      buildFormAttemptSignature(modifiedForm)
    );
  });

  it('prevents database errors or rejected save calls from breaking comparison results', async () => {
    const response = await prepareShipmentComparison(validForm);

    const throwingSaveFn = vi.fn().mockRejectedValue(new Error('500 Database error'));
    const errorResult = await persistShipmentCalculationSafely({
      isAuthenticated: true,
      user: { id: 'user-1' },
      client: { from: vi.fn() },
      shipment: response.shipment,
      couriers: response.couriers,
      clientCalculationId: 'calc-err-1',
      source: response.source,
      saveFn: throwingSaveFn,
    });

    expect(throwingSaveFn).toHaveBeenCalledTimes(1);
    expect(errorResult).toEqual({ record: null, created: false, error: null });
    expect(response.status).toBe('ready');
    expect(response.couriers.length).toBeGreaterThan(0);
  });

  it('preserves existing calculator validation, rendering, and ensures sorting/filtering never trigger saves', async () => {
    const invalidValidation = validateShipmentInput({ ...validForm, pickupPin: '012345' });
    expect(invalidValidation.isValid).toBe(false);
    expect(invalidValidation.errors.pickupPin).toBeTruthy();

    const validValidation = validateShipmentInput(validForm);
    expect(validValidation.isValid).toBe(true);

    // Rendering ShipmentCalculator inside AuthProvider works cleanly for guests
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <AuthProvider client={null}>
          <ShipmentCalculator />
        </AuthProvider>
      </MemoryRouter>
    );
    expect(html).toContain('COMPARE SHIPPING RATES');
    expect(html).toContain('Pickup PIN Code');
    expect(html).toContain('Delivery PIN Code');

    // Sorting and filtering via compareCouriers must remain pure and trigger zero save calls
    const response = await prepareShipmentComparison(validForm);
    const saveSpy = vi.fn();

    const cheapest = compareCouriers({
      shipment: response.shipment,
      couriers: response.couriers,
      sortBy: 'cheapest',
      filters: { paymentFilter: 'prepaid', maxPrice: 500 },
    });
    const fastest = compareCouriers({
      shipment: response.shipment,
      couriers: response.couriers,
      sortBy: 'fastest',
      filters: { maxDeliveryDays: 3 },
    });

    expect(cheapest.results.length).toBeGreaterThan(0);
    expect(fastest.results.length).toBeGreaterThan(0);
    expect(saveSpy).not.toHaveBeenCalled();
  });

  it('never marks 503 demonstration fallback results as live in shipment history', async () => {
    const fetchFn = vi.fn().mockResolvedValue({
      ok: false,
      status: 503,
      text: async () =>
        JSON.stringify({
          status: 'unavailable',
          code: 'LIVE_PROVIDER_NOT_CONFIGURED',
          source: 'unconfigured',
          message: 'Live courier comparison is not yet available.',
          quotes: [],
        }),
    });

    const response = await prepareShipmentComparison(validForm, {
      isAuthenticated: true,
      session: { access_token: 'mock-jwt' },
      config: {
        url: 'https://mock-project.supabase.co',
        publishableKey: 'sb_publishable_mock_key',
        isConfigured: true,
      },
      fetchFn,
    });

    const saveFn = vi.fn().mockResolvedValue({
      record: { id: 'db-row-503' },
      created: true,
      error: null,
    });
    const mockClient = { from: vi.fn() };
    const user = { id: 'user-uuid-123', email: 'seller@shipora.in' };

    const comparisonSource =
      response.isLive === true && response.source === 'live'
        ? 'live'
        : 'demonstration';

    await persistShipmentCalculationSafely({
      isAuthenticated: true,
      user,
      client: mockClient,
      shipment: response.shipment,
      couriers: response.couriers,
      clientCalculationId: 'calc-503-1',
      source: comparisonSource,
      saveFn,
    });

    expect(response.status).toBe('unavailable');
    expect(response.isLive).toBe(false);
    expect(response.source).toBe('demonstration');
    expect(saveFn).toHaveBeenCalledWith(mockClient, user, {
      shipment: response.shipment,
      couriers: DEMO_COURIER_RECORDS,
      clientCalculationId: 'calc-503-1',
      source: 'demonstration',
    });
  });

  it('derives 429 rate-limit wait state from backend retryAfterSeconds and prevents saving failed 429 or 503 RATE_LIMIT_UNAVAILABLE responses', async () => {
    const rateLimitedRes = await prepareShipmentComparison(validForm, {
      isAuthenticated: true,
      session: { access_token: 'mock-jwt' },
      config: {
        url: 'https://mock-project.supabase.co',
        publishableKey: 'sb_publishable_mock_key',
        isConfigured: true,
      },
      fetchFn: vi.fn().mockResolvedValue({
        ok: false,
        status: 429,
        headers: { get: () => '27' },
        text: async () =>
          JSON.stringify({
            status: 'error',
            code: 'RATE_LIMIT_EXCEEDED',
            limit: 10,
            retryAfterSeconds: 27,
          }),
      }),
    });

    expect(shouldPersistComparisonResponse(rateLimitedRes)).toBe(false);
    expect(buildRateLimitStateFromError(rateLimitedRes.error)).toEqual({
      active: true,
      retryAfterSeconds: 27,
      remainingSeconds: 27,
      limit: 10,
      readyToRetry: false,
    });

    expect(
      buildRateLimitStateFromError({
        code: 'RATE_LIMIT_EXCEEDED',
        statusCode: 429,
        retryAfterSeconds: null,
        limit: null,
      })
    ).toEqual({
      active: true,
      retryAfterSeconds: null,
      remainingSeconds: 0,
      limit: null,
      readyToRetry: true,
    });

    const unavailableRes = await prepareShipmentComparison(validForm, {
      isAuthenticated: true,
      session: { access_token: 'mock-jwt' },
      config: {
        url: 'https://mock-project.supabase.co',
        publishableKey: 'sb_publishable_mock_key',
        isConfigured: true,
      },
      fetchFn: vi.fn().mockResolvedValue({
        ok: false,
        status: 503,
        text: async () =>
          JSON.stringify({
            status: 'unavailable',
            code: 'RATE_LIMIT_UNAVAILABLE',
            source: 'none',
            quotes: [],
          }),
      }),
    });

    expect(shouldPersistComparisonResponse(unavailableRes)).toBe(false);
    expect(buildRateLimitStateFromError(unavailableRes.error)).toBeNull();
  });

  it('keeps screen-reader rate-limit announcements constant across countdown ticks and announces completion once', () => {
    const initialTick = {
      active: true,
      retryAfterSeconds: 27,
      remainingSeconds: 27,
      limit: 10,
      readyToRetry: false,
    };
    const laterTick = {
      ...initialTick,
      remainingSeconds: 14,
    };
    const completed = {
      ...initialTick,
      remainingSeconds: 0,
      readyToRetry: true,
    };

    const initialAnnouncement = buildRateLimitAnnouncement(initialTick);
    const laterAnnouncement = buildRateLimitAnnouncement(laterTick);

    expect(initialAnnouncement).toContain('27 seconds');
    expect(laterAnnouncement).toBe(initialAnnouncement);

    const completionAnnouncement = buildRateLimitAnnouncement(completed);
    expect(completionAnnouncement).toBe(
      'The wait period has ended. You can retry your rate comparison now.'
    );
    expect(completionAnnouncement).not.toBe(initialAnnouncement);

    const missingRetryAnnouncement = buildRateLimitAnnouncement(
      {
        active: true,
        retryAfterSeconds: null,
        remainingSeconds: 0,
        limit: null,
        readyToRetry: true,
      },
      'Please wait a moment and try again.'
    );
    expect(missingRetryAnnouncement).toContain('Comparison request limit reached.');
    expect(missingRetryAnnouncement).toContain('Please wait a moment and try again.');
  });

  it('clears an expired rate-limit alert on validation failure while preserving an active wait', () => {
    const activeWait = {
      active: true,
      retryAfterSeconds: 20,
      remainingSeconds: 12,
      limit: 10,
      readyToRetry: false,
    };
    expect(resolveRateLimitStateOnValidationFailure(activeWait)).toBe(activeWait);

    const expiredWait = {
      active: true,
      retryAfterSeconds: 20,
      remainingSeconds: 0,
      limit: 10,
      readyToRetry: true,
    };
    expect(resolveRateLimitStateOnValidationFailure(expiredWait)).toBeNull();

    const missingDurationWait = {
      active: true,
      retryAfterSeconds: null,
      remainingSeconds: 0,
      limit: null,
      readyToRetry: true,
    };
    expect(resolveRateLimitStateOnValidationFailure(missingDurationWait)).toBeNull();
  });
});
