import { describe, it, expect, vi } from 'vitest';
import {
  buildEdgeFunctionComparePayload,
  prepareShipmentComparison,
} from './comparisonApi';
import { DEMO_COURIER_RECORDS } from '../data/demoCourierData';

const MOCK_CONFIG = {
  url: 'https://mock-project.supabase.co',
  publishableKey: 'sb_publishable_mock_key',
  isConfigured: true,
};

const VALID_STRING_FORM = {
  pickupPin: ' 110001 ',
  deliveryPin: '560001',
  weightKg: '1.25',
  lengthCm: '28',
  widthCm: '22',
  heightCm: '15.5',
  paymentMode: 'PREPAID',
  shippingPreference: 'EXPRESS',
};

function makeJsonResponse(status, body, headers = {}) {
  const normalizedHeaders = new Map(
    Object.entries(headers).map(([k, v]) => [k.toLowerCase(), String(v)])
  );
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: {
      get: (name) => normalizedHeaders.get(String(name).toLowerCase()) ?? null,
    },
    text: async () => JSON.stringify(body),
  };
}

describe('comparisonApi (Phase 4C-1 authenticated Edge Function client)', () => {
  it('converts calculator numeric strings into finite JSON numbers without extra price or source fields', () => {
    const payload = buildEdgeFunctionComparePayload(VALID_STRING_FORM);

    expect(payload).toEqual({
      pickupPin: '110001',
      deliveryPin: '560001',
      weightKg: 1.25,
      lengthCm: 28,
      widthCm: 22,
      heightCm: 15.5,
      paymentMode: 'prepaid',
      shippingPreference: 'express',
    });

    expect(typeof payload.weightKg).toBe('number');
    expect(typeof payload.lengthCm).toBe('number');
    expect(typeof payload.widthCm).toBe('number');
    expect(typeof payload.heightCm).toBe('number');
    expect('couriers' in payload).toBe(false);
    expect('source' in payload).toBe(false);
    expect('totalCost' in payload).toBe(false);
  });

  it('sends authenticated POST requests with Bearer JWT, apikey header, and strict numeric JSON body', async () => {
    const fetchFn = vi.fn().mockResolvedValue(
      makeJsonResponse(503, {
        status: 'unavailable',
        code: 'LIVE_PROVIDER_NOT_CONFIGURED',
        source: 'unconfigured',
        message: 'Live courier comparison is not yet available.',
        quotes: [],
      })
    );

    await prepareShipmentComparison(VALID_STRING_FORM, {
      isAuthenticated: true,
      session: { access_token: 'mock-session-jwt' },
      config: MOCK_CONFIG,
      fetchFn,
    });

    expect(fetchFn).toHaveBeenCalledTimes(1);
    const [url, init] = fetchFn.mock.calls[0];
    expect(url).toBe('https://mock-project.supabase.co/functions/v1/compare-rates');
    expect(init.method).toBe('POST');
    expect(init.headers).toEqual({
      'Content-Type': 'application/json',
      Authorization: 'Bearer mock-session-jwt',
      apikey: 'sb_publishable_mock_key',
    });

    const parsedBody = JSON.parse(init.body);
    expect(parsedBody).toEqual({
      pickupPin: '110001',
      deliveryPin: '560001',
      weightKg: 1.25,
      lengthCm: 28,
      widthCm: 22,
      heightCm: 15.5,
      paymentMode: 'prepaid',
      shippingPreference: 'express',
    });
    expect(typeof parsedBody.weightKg).toBe('number');
    expect(typeof parsedBody.lengthCm).toBe('number');
    expect(typeof parsedBody.widthCm).toBe('number');
    expect(typeof parsedBody.heightCm).toBe('number');
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });

  it('skips the Edge Function call for guest users and preserves clearly labeled demonstration results', async () => {
    const fetchFn = vi.fn();

    const result = await prepareShipmentComparison(VALID_STRING_FORM, {
      isAuthenticated: false,
      session: null,
      client: null,
      config: MOCK_CONFIG,
      fetchFn,
      demoDelayMs: 0,
    });

    expect(fetchFn).not.toHaveBeenCalled();
    expect(result.status).toBe('ready');
    expect(result.source).toBe('demonstration');
    expect(result.isLive).toBe(false);
    expect(result.couriers).toEqual(DEMO_COURIER_RECORDS);
    expect(result.couriers.every((item) => item.isDemonstration === true)).toBe(true);
    expect(result.liveStatus).toMatchObject({
      attempted: false,
      available: false,
      code: 'GUEST_SESSION',
    });
  });

  it('handles HTTP 503 LIVE_PROVIDER_NOT_CONFIGURED gracefully without marking demonstration records as live', async () => {
    const fetchFn = vi.fn().mockResolvedValue(
      makeJsonResponse(503, {
        status: 'unavailable',
        code: 'LIVE_PROVIDER_NOT_CONFIGURED',
        source: 'unconfigured',
        message: 'Live courier comparison is not yet available. No external courier provider is configured.',
        quotes: [],
        providerWarnings: [],
      })
    );

    const result = await prepareShipmentComparison(VALID_STRING_FORM, {
      isAuthenticated: true,
      session: { access_token: 'mock-session-jwt' },
      config: MOCK_CONFIG,
      fetchFn,
    });

    expect(result.status).toBe('unavailable');
    expect(result.source).toBe('demonstration');
    expect(result.isLive).toBe(false);
    expect(result.couriers).toEqual(DEMO_COURIER_RECORDS);
    expect(result.couriers.every((item) => item.isDemonstration === true)).toBe(true);
    expect(result.liveStatus).toEqual({
      attempted: true,
      available: false,
      statusCode: 503,
      code: 'LIVE_PROVIDER_NOT_CONFIGURED',
      message: 'Live courier comparison is not yet available. No external courier provider is configured.',
    });
  });

  it('classifies HTTP 400 VALIDATION_ERROR and propagates fieldErrors without returning demonstration fallback', async () => {
    const fetchFn = vi.fn().mockResolvedValue(
      makeJsonResponse(400, {
        status: 'error',
        code: 'VALIDATION_ERROR',
        message: 'Invalid shipment comparison request.',
        errors: {
          weightKg: 'weightKg must be a finite number between 0.05 and 500 kg.',
        },
      })
    );

    const result = await prepareShipmentComparison(VALID_STRING_FORM, {
      isAuthenticated: true,
      session: { access_token: 'mock-session-jwt' },
      config: MOCK_CONFIG,
      fetchFn,
    });

    expect(result.status).toBe('error');
    expect(result.isLive).toBe(false);
    expect(result.source).toBeNull();
    expect(result.couriers).toEqual([]);
    expect(result.error).toEqual({
      code: 'VALIDATION_ERROR',
      statusCode: 400,
      message: 'Invalid shipment comparison request.',
      fieldErrors: {
        weightKg: 'weightKg must be a finite number between 0.05 and 500 kg.',
      },
      retryable: false,
    });
  });

  it('classifies HTTP 401 UNAUTHORIZED without fabricating quotes or falling back silently', async () => {
    const fetchFn = vi.fn().mockResolvedValue(
      makeJsonResponse(401, {
        status: 'error',
        code: 'UNAUTHORIZED',
        message: 'Invalid or expired authentication session.',
      })
    );

    const result = await prepareShipmentComparison(VALID_STRING_FORM, {
      isAuthenticated: true,
      session: { access_token: 'expired-jwt' },
      config: MOCK_CONFIG,
      fetchFn,
    });

    expect(result.status).toBe('error');
    expect(result.isLive).toBe(false);
    expect(result.couriers).toEqual([]);
    expect(result.error.code).toBe('UNAUTHORIZED');
    expect(result.error.statusCode).toBe(401);
  });

  it('classifies HTTP 403 ORIGIN_NOT_ALLOWED cleanly', async () => {
    const fetchFn = vi.fn().mockResolvedValue(
      makeJsonResponse(403, {
        status: 'error',
        code: 'ORIGIN_NOT_ALLOWED',
        message: 'Request origin is not permitted.',
      })
    );

    const result = await prepareShipmentComparison(VALID_STRING_FORM, {
      isAuthenticated: true,
      session: { access_token: 'mock-session-jwt' },
      config: MOCK_CONFIG,
      fetchFn,
    });

    expect(result.status).toBe('error');
    expect(result.isLive).toBe(false);
    expect(result.couriers).toEqual([]);
    expect(result.error.code).toBe('ORIGIN_NOT_ALLOWED');
    expect(result.error.statusCode).toBe(403);
  });

  it('classifies HTTP 429 RATE_LIMITED cleanly as retryable', async () => {
    const fetchFn = vi.fn().mockResolvedValue(
      makeJsonResponse(429, {
        status: 'error',
        code: 'RATE_LIMITED',
        message: 'Too many comparison requests.',
      })
    );

    const result = await prepareShipmentComparison(VALID_STRING_FORM, {
      isAuthenticated: true,
      session: { access_token: 'mock-session-jwt' },
      config: MOCK_CONFIG,
      fetchFn,
    });

    expect(result.status).toBe('error');
    expect(result.isLive).toBe(false);
    expect(result.couriers).toEqual([]);
    expect(result.error.code).toBe('RATE_LIMITED');
    expect(result.error.statusCode).toBe(429);
    expect(result.error.retryable).toBe(true);
  });

  it('classifies network failures safely', async () => {
    const fetchFn = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'));

    const result = await prepareShipmentComparison(VALID_STRING_FORM, {
      isAuthenticated: true,
      session: { access_token: 'mock-session-jwt' },
      config: MOCK_CONFIG,
      fetchFn,
    });

    expect(result.status).toBe('error');
    expect(result.isLive).toBe(false);
    expect(result.couriers).toEqual([]);
    expect(result.error.code).toBe('NETWORK_ERROR');
    expect(result.error.retryable).toBe(true);
  });

  it('aborts and classifies request timeouts using AbortController', async () => {
    const fetchFn = vi.fn(
      (_url, { signal }) =>
        new Promise((_resolve, reject) => {
          signal.addEventListener(
            'abort',
            () => {
              const abortErr = new Error('Aborted');
              abortErr.name = 'AbortError';
              reject(abortErr);
            },
            { once: true }
          );
        })
    );

    const result = await prepareShipmentComparison(VALID_STRING_FORM, {
      isAuthenticated: true,
      session: { access_token: 'mock-session-jwt' },
      config: MOCK_CONFIG,
      fetchFn,
      timeoutMs: 15,
    });

    expect(result.status).toBe('error');
    expect(result.isLive).toBe(false);
    expect(result.couriers).toEqual([]);
    expect(result.error.code).toBe('REQUEST_TIMEOUT');
    expect(result.error.retryable).toBe(true);
  });

  it('rejects malformed, non-JSON, empty-quote, or demonstration-spoofed 200 responses', async () => {
    const nonJsonFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      text: async () => '<html>Bad Gateway</html>',
    });

    const nonJsonRes = await prepareShipmentComparison(VALID_STRING_FORM, {
      isAuthenticated: true,
      session: { access_token: 'mock-session-jwt' },
      config: MOCK_CONFIG,
      fetchFn: nonJsonFetch,
    });
    expect(nonJsonRes.status).toBe('error');
    expect(nonJsonRes.error.code).toBe('MALFORMED_RESPONSE');
    expect(nonJsonRes.isLive).toBe(false);

    const emptyQuotesFetch = vi.fn().mockResolvedValue(
      makeJsonResponse(200, {
        status: 'ready',
        code: 'OK',
        source: 'live',
        quotes: [],
      })
    );

    const emptyRes = await prepareShipmentComparison(VALID_STRING_FORM, {
      isAuthenticated: true,
      session: { access_token: 'mock-session-jwt' },
      config: MOCK_CONFIG,
      fetchFn: emptyQuotesFetch,
    });
    expect(emptyRes.status).toBe('error');
    expect(emptyRes.error.code).toBe('MALFORMED_RESPONSE');
    expect(emptyRes.isLive).toBe(false);

    const spoofedDemoFetch = vi.fn().mockResolvedValue(
      makeJsonResponse(200, {
        status: 'ready',
        code: 'OK',
        source: 'live',
        quotes: [{ id: 'demo-courier-a', name: 'Demo Courier A', isDemonstration: true, source: 'demonstration' }],
      })
    );

    const spoofedRes = await prepareShipmentComparison(VALID_STRING_FORM, {
      isAuthenticated: true,
      session: { access_token: 'mock-session-jwt' },
      config: MOCK_CONFIG,
      fetchFn: spoofedDemoFetch,
    });
    expect(spoofedRes.status).toBe('error');
    expect(spoofedRes.error.code).toBe('MALFORMED_RESPONSE');
    expect(spoofedRes.isLive).toBe(false);
    expect(spoofedRes.couriers).toEqual([]);
  });

  it('parses HTTP 429 RATE_LIMIT_EXCEEDED retry durations from JSON or Retry-After header without hardcoding and handles missing/invalid values safely', async () => {
    const jsonRetryRes = await prepareShipmentComparison(VALID_STRING_FORM, {
      isAuthenticated: true,
      session: { access_token: 'mock-session-jwt' },
      config: MOCK_CONFIG,
      fetchFn: vi.fn().mockResolvedValue(
        makeJsonResponse(
          429,
          {
            status: 'error',
            code: 'RATE_LIMIT_EXCEEDED',
            message: 'Backend rate-limit msg',
            limit: 10,
            remaining: 0,
            retryAfterSeconds: 23,
          },
          { 'Retry-After': '23' }
        )
      ),
    });

    expect(jsonRetryRes.status).toBe('error');
    expect(jsonRetryRes.isLive).toBe(false);
    expect(jsonRetryRes.couriers).toEqual([]);
    expect(jsonRetryRes.error).toMatchObject({
      code: 'RATE_LIMIT_EXCEEDED',
      statusCode: 429,
      retryAfterSeconds: 23,
      limit: 10,
      retryable: true,
    });
    expect(jsonRetryRes.error.message).toContain('23 seconds');

    const headerRetryRes = await prepareShipmentComparison(VALID_STRING_FORM, {
      isAuthenticated: true,
      session: { access_token: 'mock-session-jwt' },
      config: MOCK_CONFIG,
      fetchFn: vi.fn().mockResolvedValue(
        makeJsonResponse(
          429,
          {
            status: 'error',
            code: 'RATE_LIMIT_EXCEEDED',
          },
          { 'Retry-After': '19' }
        )
      ),
    });

    expect(headerRetryRes.error.retryAfterSeconds).toBe(19);
    expect(headerRetryRes.error.message).toContain('19 seconds');

    for (const badRetry of [0, -5, 12.5, 'abc', null, undefined]) {
      const invalidRetryRes = await prepareShipmentComparison(VALID_STRING_FORM, {
        isAuthenticated: true,
        session: { access_token: 'mock-session-jwt' },
        config: MOCK_CONFIG,
        fetchFn: vi.fn().mockResolvedValue(
          makeJsonResponse(
            429,
            {
              status: 'error',
              code: 'RATE_LIMIT_EXCEEDED',
              retryAfterSeconds: badRetry,
            },
            { 'Retry-After': String(badRetry ?? 'invalid') }
          )
        ),
      });

      expect(invalidRetryRes.status).toBe('error');
      expect(invalidRetryRes.couriers).toEqual([]);
      expect(invalidRetryRes.error.code).toBe('RATE_LIMIT_EXCEEDED');
      expect(invalidRetryRes.error.retryAfterSeconds).toBeNull();
      expect(invalidRetryRes.error.message).toBe(
        'You have reached the live comparison request limit. Please wait a moment and try again.'
      );
    }
  });

  it('handles HTTP 503 RATE_LIMIT_UNAVAILABLE separately from LIVE_PROVIDER_NOT_CONFIGURED without demo fallback', async () => {
    const res = await prepareShipmentComparison(VALID_STRING_FORM, {
      isAuthenticated: true,
      session: { access_token: 'mock-session-jwt' },
      config: MOCK_CONFIG,
      fetchFn: vi.fn().mockResolvedValue(
        makeJsonResponse(503, {
          status: 'unavailable',
          code: 'RATE_LIMIT_UNAVAILABLE',
          source: 'none',
          message: 'Rate-limit verification is temporarily unavailable.',
          quotes: [],
        })
      ),
    });

    expect(res.status).toBe('error');
    expect(res.source).toBeNull();
    expect(res.isLive).toBe(false);
    expect(res.couriers).toEqual([]);
    expect(res.error).toMatchObject({
      code: 'RATE_LIMIT_UNAVAILABLE',
      statusCode: 503,
      retryable: true,
    });
    expect(res.error.message).toContain('temporarily unavailable');
  });

  it('preserves partial provider failure metadata and sanitizes unsafe backend warnings on 200 and 502/504 responses', async () => {
    const partialRes = await prepareShipmentComparison(VALID_STRING_FORM, {
      isAuthenticated: true,
      session: { access_token: 'mock-session-jwt' },
      config: MOCK_CONFIG,
      fetchFn: vi.fn().mockResolvedValue(
        makeJsonResponse(200, {
          status: 'ready',
          code: 'OK',
          source: 'live',
          partialFailure: true,
          quotes: [
            {
              id: 'carrier-a:exp-1',
              name: 'Express A',
              isDemonstration: false,
              source: 'live',
              totalCost: 220,
            },
          ],
          providerStatuses: [
            { providerId: 'carrier-a', displayName: 'Carrier A', status: 'ok', quoteCount: 1 },
            {
              providerId: 'carrier-b',
              displayName: 'Carrier B',
              status: 'timeout',
              quoteCount: 0,
              code: 'PROVIDER_TIMEOUT',
              message: 'Carrier B timed out.',
            },
          ],
          providerWarnings: [
            'Carrier B timed out before returning rates.',
            'Raw error eyJhbGciOiJIUzI1NiJ9.eyJhIjoxfQ.sig at https://vendor.test?key=123',
            'Stack Error: boom at fetchRates (index.ts:10)',
          ],
        })
      ),
    });

    expect(partialRes.status).toBe('ready');
    expect(partialRes.isLive).toBe(true);
    expect(partialRes.partialFailure).toBe(true);
    expect(partialRes.incompleteCoverage).toBe(true);
    expect(partialRes.providerWarnings).toEqual([
      'Carrier B timed out before returning rates.',
    ]);
    expect(partialRes.liveStatus.partialFailure).toBe(true);
    expect(partialRes.liveStatus.providerStatuses).toHaveLength(2);

    const zeroTimeoutRes = await prepareShipmentComparison(VALID_STRING_FORM, {
      isAuthenticated: true,
      session: { access_token: 'mock-session-jwt' },
      config: MOCK_CONFIG,
      fetchFn: vi.fn().mockResolvedValue(
        makeJsonResponse(504, {
          status: 'unavailable',
          code: 'PROVIDER_TIMEOUT',
          source: 'none',
          partialFailure: true,
          message: 'All configured courier providers timed out before returning quotes.',
          quotes: [],
          providerWarnings: ['Carrier B timed out.', 'PGPASSWORD=secret relation missing'],
        })
      ),
    });

    expect(zeroTimeoutRes.status).toBe('error');
    expect(zeroTimeoutRes.isLive).toBe(false);
    expect(zeroTimeoutRes.couriers).toEqual([]);
    expect(zeroTimeoutRes.error.code).toBe('PROVIDER_TIMEOUT');
    expect(zeroTimeoutRes.error.providerWarnings).toEqual(['Carrier B timed out.']);
  });
});
