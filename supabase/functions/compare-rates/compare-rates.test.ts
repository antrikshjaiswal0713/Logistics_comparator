import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { transformSync } from 'esbuild';
import { describe, it, expect, vi } from 'vitest';
import type {
  CourierRateProviderAdapter,
  ValidatedShipmentInput,
} from './types.ts';
import {
  getConfiguredProviderAdapters,
  getRegisteredProviderAdapters,
} from './providers/registry.ts';
import {
  namespaceQuoteId,
  normalizeAndValidateProviderQuote,
  sanitizeOptionalProviderText,
  sanitizeProviderFailure,
  sanitizeUnsupportedReason,
  sanitizeWarningText,
} from './normalizer.ts';
import {
  createCompareRatesHandler,
  executeProviderAdapters,
  fetchWithTimeout,
  validateCompareRatesPayload,
} from './orchestrator.ts';

const VALID_REQUEST_BODY = {
  pickupPin: '110001',
  deliveryPin: '560001',
  weightKg: 2.5,
  lengthCm: 20,
  widthCm: 15,
  heightCm: 10,
  paymentMode: 'prepaid',
  shippingPreference: 'domestic',
};

function makeAuthenticatedRequest(body: unknown = VALID_REQUEST_BODY, method = 'POST') {
  return new Request('https://example.supabase.co/functions/v1/compare-rates', {
    method,
    headers: {
      'Content-Type': 'application/json',
      Origin: 'http://localhost:5174',
      Authorization: 'Bearer valid-user-jwt',
    },
    body: method === 'POST' ? JSON.stringify(body) : undefined,
  });
}

function buildAllowedRpcRow(overrides: Record<string, unknown> = {}) {
  return {
    allowed: true,
    request_count: 1,
    max_requests: 10,
    remaining: 9,
    retry_after_seconds: 0,
    window_started_at: '2026-12-17T17:00:00.000Z',
    window_reset_at: '2026-12-17T17:01:00.000Z',
    ...overrides,
  };
}

function buildDeniedRpcRow(overrides: Record<string, unknown> = {}) {
  return {
    allowed: false,
    request_count: 10,
    max_requests: 10,
    remaining: 0,
    retry_after_seconds: 42,
    window_started_at: '2026-12-17T17:00:00.000Z',
    window_reset_at: '2026-12-17T17:01:00.000Z',
    ...overrides,
  };
}

function buildTestHandler(
  adapters: CourierRateProviderAdapter[],
  providerTimeoutMs = 500,
  options?: {
    rpc?: (
      fn: string,
      params?: Record<string, unknown>
    ) => Promise<{ data: unknown; error: unknown }>;
    omitRpcMethod?: boolean;
  }
) {
  const defaultRpc = vi.fn(async () => ({
    data: [buildAllowedRpcRow()],
    error: null,
  }));
  const rpcImpl = options?.rpc ?? defaultRpc;

  return createCompareRatesHandler({
    createSupabaseClient: (_url, _key, clientOptions) => ({
      auth: {
        getUser: async (jwt: string) => {
          const authHeader = String(
            (clientOptions?.global as { headers?: Record<string, string> })?.headers?.Authorization || ''
          );
          if (jwt !== 'valid-user-jwt' || authHeader !== 'Bearer valid-user-jwt') {
            return { data: { user: null }, error: { message: 'Invalid session' } };
          }
          return { data: { user: { id: 'user-123' } }, error: null };
        },
      },
      ...(options?.omitRpcMethod ? {} : { rpc: rpcImpl }),
    }),
    getEnv: (name: string) => {
      if (name === 'SUPABASE_URL') return 'https://example.supabase.co';
      if (name === 'SUPABASE_ANON_KEY') return 'anon-public-key';
      return undefined;
    },
    getAdapters: () => adapters,
    providerTimeoutMs,
  });
}

describe('compare-rates Phase 4C-3B backend provider adapter refactor & fixes', () => {
  it('keeps production registry empty and returns 503 LIVE_PROVIDER_NOT_CONFIGURED when unconfigured', async () => {
    expect(getRegisteredProviderAdapters()).toEqual([]);
    expect(getConfiguredProviderAdapters()).toEqual([]);

    const handler = buildTestHandler(getConfiguredProviderAdapters());
    const response = await handler(makeAuthenticatedRequest());
    const payload = await response.json();

    expect(response.status).toBe(503);
    expect(payload).toMatchObject({
      status: 'unavailable',
      code: 'LIVE_PROVIDER_NOT_CONFIGURED',
      source: 'unconfigured',
      quotes: [],
      providerStatuses: [],
      providerWarnings: [],
    });
  });

  it('prevents mock providers from activating in production index.ts even with arbitrary env vars', async () => {
    const indexPath = path.resolve('supabase/functions/compare-rates/index.ts');
    const orchestratorPath = path.resolve('supabase/functions/compare-rates/orchestrator.ts');
    const normalizerPath = path.resolve('supabase/functions/compare-rates/normalizer.ts');
    const registryPath = path.resolve('supabase/functions/compare-rates/providers/registry.ts');

    const compileCjs = (filePath: string) =>
      transformSync(fs.readFileSync(filePath, 'utf8'), {
        loader: 'ts',
        format: 'cjs',
        target: 'es2022',
      }).code;

    const moduleCache: Record<string, unknown> = {};
    let servedHandler: ((req: Request) => Promise<Response>) | null = null;

    const loadCjs = (filePath: string): unknown => {
      const normalized = path.normalize(filePath);
      if (moduleCache[normalized]) return moduleCache[normalized];
      const mod = { exports: {} };
      moduleCache[normalized] = mod.exports;
      const dir = path.dirname(normalized);
      const sandbox = {
        Deno: {
          env: {
            get: (name: string) => {
              if (name === 'SUPABASE_URL') return 'https://example.supabase.co';
              if (name === 'SUPABASE_ANON_KEY') return 'anon-public-key';
              if (name === 'ENABLE_MOCK_PROVIDERS') return 'true';
              return 'some-arbitrary-value';
            },
          },
          serve: (fn: (req: Request) => Promise<Response>) => {
            servedHandler = fn;
          },
        },
        require: (specifier: string) => {
          if (specifier.includes('@supabase/supabase-js')) {
            return {
              createClient: () => ({
                auth: {
                  getUser: async () => ({ data: { user: { id: 'user-123' } }, error: null }),
                },
              }),
            };
          }
          return loadCjs(path.resolve(dir, specifier));
        },
        module: mod,
        exports: mod.exports,
        Request,
        Response,
        Headers,
        AbortController,
        Proxy,
        Reflect,
        Promise,
        Number,
        String,
        Object,
        Array,
        Set,
        Math,
        JSON,
        Error,
        setTimeout,
        clearTimeout,
      };
      vm.runInNewContext(compileCjs(normalized), sandbox, { filename: normalized });
      moduleCache[normalized] = mod.exports;
      return mod.exports;
    };

    loadCjs(normalizerPath);
    loadCjs(registryPath);
    loadCjs(orchestratorPath);
    loadCjs(indexPath);

    expect(typeof servedHandler).toBe('function');
    const res = await servedHandler!(makeAuthenticatedRequest());
    const json = await res.json();
    expect(res.status).toBe(503);
    expect(json.code).toBe('LIVE_PROVIDER_NOT_CONFIGURED');
    expect(json.quotes).toEqual([]);
  });

  it('classifies HTTP handler zero-quote outcomes distinctly for all-unsupported (422), all-empty (422), all-failing (502), and all-timing-out (504)', async () => {
    // 1. All configured providers unsupported -> 422 UNSUPPORTED_SHIPMENT
    const unsupportedAdapter: CourierRateProviderAdapter = {
      id: 'light-only',
      displayName: 'Light Courier',
      isConfigured: () => true,
      supportsShipment: () => ({
        supported: false,
        reasonCode: 'WEIGHT_LIMIT_EXCEEDED',
      }),
      fetchRates: vi.fn(),
    };
    const unsupportedHandler = buildTestHandler([unsupportedAdapter]);
    const unsupportedRes = await unsupportedHandler(makeAuthenticatedRequest());
    const unsupportedJson = await unsupportedRes.json();

    expect(unsupportedRes.status).toBe(422);
    expect(unsupportedJson.code).toBe('UNSUPPORTED_SHIPMENT');
    expect(unsupportedJson.source).toBe('none');
    expect(unsupportedJson.partialFailure).toBe(false);
    expect(unsupportedJson.quotes).toEqual([]);
    expect(unsupportedJson.providerStatuses[0]).toMatchObject({
      providerId: 'light-only',
      status: 'unsupported',
      code: 'WEIGHT_LIMIT_EXCEEDED',
    });

    // 2. All configured providers empty -> 422 NO_SERVICEABLE_QUOTES (distinguishable from 503 unconfigured & 502 failures)
    const emptyAdapter: CourierRateProviderAdapter = {
      id: 'empty-provider',
      displayName: 'Empty Courier',
      isConfigured: () => true,
      fetchRates: async () => ({ providerId: 'empty-provider', status: 'empty', quotes: [] }),
    };
    const emptyHandler = buildTestHandler([emptyAdapter]);
    const emptyRes = await emptyHandler(makeAuthenticatedRequest());
    const emptyJson = await emptyRes.json();

    expect(emptyRes.status).toBe(422);
    expect(emptyJson.code).toBe('NO_SERVICEABLE_QUOTES');
    expect(emptyJson.source).toBe('none');
    expect(emptyJson.partialFailure).toBe(false);
    expect(emptyJson.providerStatuses[0]).toMatchObject({
      providerId: 'empty-provider',
      status: 'empty',
      code: 'NO_QUOTES_AVAILABLE',
    });

    // 3. All configured providers failing -> sanitized 502 NO_LIVE_QUOTES_RETURNED
    const failingAdapter: CourierRateProviderAdapter = {
      id: 'broken-provider',
      displayName: 'Broken Courier',
      isConfigured: () => true,
      fetchRates: async () => {
        throw new Error('Upstream 500 with eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjMifQ.sig');
      },
    };
    const failingHandler = buildTestHandler([failingAdapter]);
    const failingRes = await failingHandler(makeAuthenticatedRequest());
    const failingJson = await failingRes.json();

    expect(failingRes.status).toBe(502);
    expect(failingJson.code).toBe('NO_LIVE_QUOTES_RETURNED');
    expect(failingJson.source).toBe('none');
    expect(failingJson.partialFailure).toBe(true);
    expect(JSON.stringify(failingJson)).not.toContain('eyJhbGci');

    // 4. All configured providers timing out -> 504 PROVIDER_TIMEOUT
    const timeoutAdapter: CourierRateProviderAdapter = {
      id: 'timeout-provider',
      displayName: 'Timeout Courier',
      isConfigured: () => true,
      fetchRates: (_shipment, context) =>
        new Promise((_resolve, reject) => {
          context.signal.addEventListener(
            'abort',
            () => {
              const err = new Error('Timed out');
              err.name = 'AbortError';
              reject(err);
            },
            { once: true }
          );
        }),
    };
    const timeoutHandler = buildTestHandler([timeoutAdapter], 20);
    const timeoutRes = await timeoutHandler(makeAuthenticatedRequest());
    const timeoutJson = await timeoutRes.json();

    expect(timeoutRes.status).toBe(504);
    expect(timeoutJson.code).toBe('PROVIDER_TIMEOUT');
    expect(timeoutJson.source).toBe('none');
    expect(timeoutJson.partialFailure).toBe(true);
    expect(timeoutJson.providerStatuses[0]).toMatchObject({
      providerId: 'timeout-provider',
      status: 'timeout',
      code: 'PROVIDER_TIMEOUT',
    });
  });

  it('handles exceptions in isConfigured() and supportsShipment() safely without crashing healthy adapters', async () => {
    const crashingConfigAdapter: CourierRateProviderAdapter = {
      id: 'bad-config',
      displayName: 'Bad Config',
      isConfigured: () => {
        throw new Error('Config read failure');
      },
      fetchRates: vi.fn(),
    };

    // Only crashing isConfigured() -> treated as unconfigured 503
    const unconfHandler = buildTestHandler([crashingConfigAdapter]);
    const unconfRes = await unconfHandler(makeAuthenticatedRequest());
    expect(unconfRes.status).toBe(503);

    const crashingSupportAdapter: CourierRateProviderAdapter = {
      id: 'bad-support',
      displayName: 'Bad Support Provider',
      isConfigured: () => true,
      supportsShipment: () => {
        throw new Error('supportsShipment boom with account_id=acct_999');
      },
      fetchRates: vi.fn(),
    };

    const healthyAdapter: CourierRateProviderAdapter = {
      id: 'good-provider',
      displayName: 'Good Provider',
      isConfigured: () => true,
      fetchRates: async () => ({
        providerId: 'good-provider',
        quotes: [
          {
            id: 'exp-1',
            name: 'Express Air',
            shippingMode: 'Air',
            codSupported: true,
            totalCost: 210.25,
          },
        ],
      }),
    };

    const handler = buildTestHandler([
      crashingConfigAdapter,
      crashingSupportAdapter,
      healthyAdapter,
    ]);
    const res = await handler(makeAuthenticatedRequest());
    const data = await res.json();

    expect(res.status).toBe(200);
    expect(data.source).toBe('live');
    expect(data.partialFailure).toBe(true);
    expect(data.quotes).toHaveLength(1);
    expect(data.quotes[0].id).toBe('good-provider:exp-1');
    expect(JSON.stringify(data)).not.toContain('acct_999');
    expect(data.providerStatuses).toEqual([
      {
        providerId: 'bad-support',
        displayName: 'Bad Support Provider',
        status: 'upstream_error',
        quoteCount: 0,
        code: 'PROVIDER_UNAVAILABLE',
        message: 'Bad Support Provider is temporarily unavailable.',
      },
      {
        providerId: 'good-provider',
        displayName: 'Good Provider',
        status: 'ok',
        quoteCount: 1,
        code: 'OK',
      },
    ]);
  });

  it('handles mixed valid and invalid quotes from a single provider, disambiguates colliding fallback slugs, and rejects zero or contradictory prices', async () => {
    const mixedProvider: CourierRateProviderAdapter = {
      id: 'mixed-provider',
      displayName: 'Mixed Provider',
      isConfigured: () => true,
      fetchRates: async () => ({
        providerId: 'mixed-provider',
        quotes: [
          {
            name: 'Express!',
            shippingMode: 'Air',
            codSupported: true,
            minDays: 1,
            maxDays: 2,
            totalCost: 245.75,
            breakdown: {
              baseShippingCharge: 200,
              fuelSurcharge: null,
              codCharge: 0,
              otherSurcharges: null,
              gstAmount: 45.75,
              totalCost: 245.75,
            },
          },
          {
            // Different punctuation, identical slugified fallback name
            name: 'Express?',
            shippingMode: 'Air',
            codSupported: false,
            minDays: 2,
            maxDays: 3,
            totalCost: 199.5,
          },
          { id: 'zero-rate', name: 'Zero Placeholder', totalCost: 0 },
          { id: 'zero-price', name: 'Zero TotalPrice', totalPrice: 0 },
          {
            id: 'mismatch-cost-price',
            name: 'Contradictory TotalPrice',
            totalCost: 150,
            totalPrice: 220,
          },
          {
            id: 'mismatch-breakdown',
            name: 'Contradictory Breakdown',
            totalCost: 150,
            breakdown: { baseShippingCharge: 120, gstAmount: 30, totalCost: 180 },
          },
          { id: 'demo-spoof', name: 'Demo Spoof', totalCost: 100, isDemonstration: true },
        ],
      }),
    };

    const handler = buildTestHandler([mixedProvider]);
    const res = await handler(makeAuthenticatedRequest());
    const data = await res.json();

    expect(res.status).toBe(200);
    expect(data.quotes).toHaveLength(2);
    expect(data.quotes[0].id).toBe('mixed-provider:express');
    expect(data.quotes[1].id).toBe('mixed-provider:express-2');
    expect(data.quotes[0].totalCost).toBe(245.75);
    expect(data.quotes[0].breakdown).toEqual({
      baseShippingCharge: 200,
      fuelSurcharge: null,
      fuelSurchargePct: null,
      codCharge: 0,
      otherSurcharges: null,
      gstAmount: 45.75,
      gstPct: null,
      totalCost: 245.75,
    });
    expect(data.quotes[1].totalCost).toBe(199.5);
    expect(data.providerWarnings).toContain(
      'Mixed Provider returned 5 invalid quote entry(s) that were excluded.'
    );
  });

  it('sanitizes JWT-like tokens, signed query params, account IDs, and stack traces in notes, warnings, and reasons', async () => {
    const leakyAdapter: CourierRateProviderAdapter = {
      id: 'leaky-provider',
      displayName: 'Leaky Provider',
      isConfigured: () => true,
      fetchRates: async () => ({
        providerId: 'leaky-provider',
        warning: 'Upstream check failed at https://vendor.test/rates?sig=abc123&key=secretval',
        quotes: [
          {
            id: 'q-jwt',
            name: 'Air Tier',
            shippingMode: 'Air',
            notes: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyIjoiMTIzIn0.signature',
            codSupported: true,
            totalCost: 175.4,
          },
          {
            id: 'q-query',
            name: 'Surface Tier',
            shippingMode: 'Surface',
            notes: 'Debug info at https://internal.vendor/v1?auth_sig=xyz at fetchRates (index.ts:12)',
            codSupported: true,
            totalCost: 120.1,
          },
          {
            id: 'q-safe',
            name: 'Standard Tier',
            shippingMode: 'Standard',
            notes: 'Door-to-door standard delivery',
            codSupported: true,
            totalCost: 140.0,
          },
        ],
      }),
    };

    const handler = buildTestHandler([leakyAdapter]);
    const res = await handler(makeAuthenticatedRequest());
    const data = await res.json();

    expect(res.status).toBe(200);
    expect(data.quotes[0].notes).toBe('');
    expect(data.quotes[1].notes).toBe('');
    expect(data.quotes[2].notes).toBe('Door-to-door standard delivery');
    expect(data.providerWarnings).toEqual([
      'Leaky Provider reported a partial availability notice.',
    ]);

    const serialized = JSON.stringify(data);
    expect(serialized).not.toContain('eyJhbGci');
    expect(serialized).not.toContain('vendor.test');
    expect(serialized).not.toContain('internal.vendor');
    expect(serialized).not.toContain('auth_sig');

    // Unsupported reason with JWT or query params falls back to canonical safe message
    const unsafeReason = sanitizeUnsupportedReason(
      { id: 'u1', displayName: 'Carrier U1' },
      'WEIGHT_LIMIT_EXCEEDED',
      'https://vendor.test/check?client_id=9988&sig=abcd'
    );
    expect(unsafeReason).toBe('Shipment exceeds Carrier U1 weight limit.');
    expect(sanitizeOptionalProviderText('account_id: 99112233')).toBeUndefined();
    expect(
      sanitizeWarningText('Token eyJhbGciOiJIUzI1NiJ9.eyJhIjoxfQ.xyz invalid', 'Test')
    ).toBe('Test reported a partial availability notice.');
  });

  it('cleans up timers and abort listeners for header timeouts, body timeouts, direct stream readers, unread bodies, and upstream aborts', async () => {
    const clearSpy = vi.spyOn(globalThis, 'clearTimeout');

    // 1. Header timeout
    const neverHeadersFetch: typeof fetch = (_url, init) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener(
          'abort',
          () => {
            const err = new Error('Aborted');
            err.name = 'AbortError';
            reject(err);
          },
          { once: true }
        );
      });

    await expect(
      fetchWithTimeout('https://carrier.example.test/headers', {}, 20, neverHeadersFetch)
    ).rejects.toMatchObject({ name: 'AbortError' });

    // 2. Response body read timeout + stream cancellation
    const bodyCancelMock = vi.fn().mockRejectedValue(new Error('stream cancel error'));
    const slowBodyFetch: typeof fetch = async () =>
      ({
        ok: true,
        status: 200,
        body: {
          cancel: bodyCancelMock,
          getReader: () => ({
            read: () => new Promise(() => {}),
            cancel: bodyCancelMock,
            releaseLock: vi.fn(),
          }),
        } as unknown as ReadableStream<Uint8Array>,
        text: () => new Promise(() => {}),
        json: () => new Promise(() => {}),
        arrayBuffer: () => new Promise(() => {}),
        blob: () => new Promise(() => {}),
      }) as unknown as Response;

    const jsonTimeoutRes = await fetchWithTimeout(
      'https://carrier.example.test/body-json',
      {},
      20,
      slowBodyFetch
    );
    await expect(jsonTimeoutRes.json()).rejects.toMatchObject({ name: 'AbortError' });
    expect(bodyCancelMock).toHaveBeenCalled();

    // 3. Direct stream reader timeout + cancellation
    const streamCancelMock = vi.fn().mockResolvedValue(undefined);
    const slowStreamFetch: typeof fetch = async () =>
      ({
        ok: true,
        status: 200,
        body: {
          cancel: streamCancelMock,
          getReader: () => ({
            read: () => new Promise(() => {}),
            cancel: streamCancelMock,
            releaseLock: vi.fn(),
          }),
        } as unknown as ReadableStream<Uint8Array>,
        text: async () => '',
        json: async () => ({}),
        arrayBuffer: async () => new ArrayBuffer(0),
        blob: async () => new Blob([]),
      }) as unknown as Response;

    const streamRes = await fetchWithTimeout(
      'https://carrier.example.test/stream',
      {},
      20,
      slowStreamFetch
    );
    const reader = streamRes.body!.getReader();
    await expect(reader.read()).rejects.toMatchObject({ name: 'AbortError' });
    expect(streamCancelMock).toHaveBeenCalled();

    // 4. Unread response body explicitly cancelled cleans up timer & removes upstream listener
    const upstreamController = new AbortController();
    const removeListenerSpy = vi.spyOn(upstreamController.signal, 'removeEventListener');
    const unreadCancelMock = vi.fn().mockResolvedValue(undefined);
    const unreadFetch: typeof fetch = async () =>
      ({
        ok: false,
        status: 500,
        body: {
          cancel: unreadCancelMock,
          getReader: vi.fn(),
        } as unknown as ReadableStream<Uint8Array>,
        text: async () => 'err',
        json: async () => ({}),
        arrayBuffer: async () => new ArrayBuffer(0),
        blob: async () => new Blob([]),
      }) as unknown as Response;

    const clearCallsBeforeUnread = clearSpy.mock.calls.length;
    const unreadRes = await fetchWithTimeout(
      'https://carrier.example.test/unread',
      { signal: upstreamController.signal },
      5000,
      unreadFetch
    );
    await unreadRes.body!.cancel();
    expect(unreadCancelMock).toHaveBeenCalledTimes(1);
    expect(clearSpy.mock.calls.length).toBeGreaterThan(clearCallsBeforeUnread);
    expect(removeListenerSpy).toHaveBeenCalled();

    // 5. Upstream abort during direct stream read
    const upstreamAbort = new AbortController();
    const abortableStreamRes = await fetchWithTimeout(
      'https://carrier.example.test/upstream-abort',
      { signal: upstreamAbort.signal },
      5000,
      slowStreamFetch
    );
    const abortableReader = abortableStreamRes.body!.getReader();
    setTimeout(() => upstreamAbort.abort(), 10);
    await expect(abortableReader.read()).rejects.toMatchObject({ name: 'AbortError' });

    clearSpy.mockRestore();
  });

  it('rejects invalid standalone quote cases and preserves auth, CORS, HTTP method, and strict validation rules', async () => {
    const validation = validateCompareRatesPayload(VALID_REQUEST_BODY);
    expect(validation.isValid).toBe(true);
    if (!validation.isValid) return;
    const shipment: ValidatedShipmentInput = validation.shipment;
    const meta = { id: 'norm-test', displayName: 'Norm Test' };

    for (const invalid of [
      null,
      'str',
      { id: 'q0', name: 'Zero', totalCost: 0 },
      { id: 'qn', name: 'Neg', totalCost: -1 },
      { id: 'qnan', name: 'NaN', totalCost: Number.NaN },
      { id: 'qinf', name: 'Inf', totalCost: Number.POSITIVE_INFINITY },
      { id: 'qstr', name: 'Str', totalCost: '150' },
      { id: 'qdemo', name: 'Demo', totalCost: 150, isDemonstration: true },
      { id: 'qusd', name: 'USD', totalCost: 150, currency: 'USD' },
      { id: 'qeta', name: 'Bad ETA', totalCost: 150, minDays: 4, maxDays: 2 },
      { id: 'qconflict', name: 'Conflict', totalCost: 150, totalPrice: 175 },
    ]) {
      expect(normalizeAndValidateProviderQuote(invalid, meta, shipment)).toBeNull();
    }

    const validResult = await executeProviderAdapters([], shipment);
    expect(validResult.quotes).toEqual([]);

    const handler = buildTestHandler([]);
    const unauth = await handler(
      new Request('https://example.supabase.co/functions/v1/compare-rates', {
        method: 'POST',
        headers: { Origin: 'http://localhost:5174', 'Content-Type': 'application/json' },
        body: JSON.stringify(VALID_REQUEST_BODY),
      })
    );
    expect(unauth.status).toBe(401);

    const badOrigin = await handler(
      new Request('https://example.supabase.co/functions/v1/compare-rates', {
        method: 'POST',
        headers: { Origin: 'https://evil.example.com' },
      })
    );
    expect(badOrigin.status).toBe(403);

    const badMethod = await handler(makeAuthenticatedRequest(VALID_REQUEST_BODY, 'GET'));
    expect(badMethod.status).toBe(405);

    const badPayload = await handler(
      makeAuthenticatedRequest({ ...VALID_REQUEST_BODY, weightKg: '2.5' })
    );
    expect(badPayload.status).toBe(400);

    expect(namespaceQuoteId('Provider A', 'svc-1')).toBe('provider-a:svc-1');
    expect(
      sanitizeProviderFailure({ id: 'x', displayName: 'Provider X' }, { code: 'RATE_LIMITED' })
        .status
    ).toBe('rate_limited');
  });
});

describe('compare-rates Phase 4C-3C backend rate-limit integration', () => {
  function makeHealthyAdapter(
    overrides: Partial<CourierRateProviderAdapter> = {}
  ): CourierRateProviderAdapter {
    return {
      id: 'carrier-a',
      displayName: 'Carrier A',
      isConfigured: () => true,
      supportsShipment: vi.fn(() => ({ supported: true })),
      fetchRates: vi.fn(async () => ({
        providerId: 'carrier-a',
        quotes: [
          {
            id: 'std-1',
            name: 'Standard Surface',
            shippingMode: 'Surface',
            codSupported: true,
            minDays: 3,
            maxDays: 5,
            totalCost: 145,
          },
        ],
      })),
      ...overrides,
    };
  }

  it('does not call rate-limit RPC when production registry is empty or all adapters are unconfigured', async () => {
    const rpcMock = vi.fn(async () => ({
      data: [buildAllowedRpcRow()],
      error: null,
    }));

    const emptyHandler = buildTestHandler([], 500, { rpc: rpcMock });
    const emptyRes = await emptyHandler(makeAuthenticatedRequest());
    const emptyJson = await emptyRes.json();

    expect(emptyRes.status).toBe(503);
    expect(emptyJson.code).toBe('LIVE_PROVIDER_NOT_CONFIGURED');
    expect(rpcMock).not.toHaveBeenCalled();

    const unconfiguredAdapter = makeHealthyAdapter({ isConfigured: () => false });
    const unconfHandler = buildTestHandler([unconfiguredAdapter], 500, { rpc: rpcMock });
    const unconfRes = await unconfHandler(makeAuthenticatedRequest());
    const unconfJson = await unconfRes.json();

    expect(unconfRes.status).toBe(503);
    expect(unconfJson.code).toBe('LIVE_PROVIDER_NOT_CONFIGURED');
    expect(rpcMock).not.toHaveBeenCalled();
  });

  it('calls consume_compare_rates_rate_limit once with no client args when provider is configured and allowed, then proceeds to orchestration', async () => {
    const rpcMock = vi.fn(async () => ({
      data: [buildAllowedRpcRow({ request_count: 2, remaining: 8 })],
      error: null,
    }));
    const adapter = makeHealthyAdapter();
    const handler = buildTestHandler([adapter], 500, { rpc: rpcMock });

    const res = await handler(makeAuthenticatedRequest());
    const data = await res.json();

    expect(res.status).toBe(200);
    expect(data.source).toBe('live');
    expect(data.quotes).toHaveLength(1);
    expect(rpcMock).toHaveBeenCalledTimes(1);
    expect(rpcMock).toHaveBeenCalledWith('consume_compare_rates_rate_limit');
    expect(adapter.supportsShipment).toHaveBeenCalledTimes(1);
    expect(adapter.fetchRates).toHaveBeenCalledTimes(1);
  });

  it('returns HTTP 429 RATE_LIMIT_EXCEEDED with Retry-After header and never calls providers when RPC denies request', async () => {
    const rpcMock = vi.fn(async () => ({
      data: [buildDeniedRpcRow({ retry_after_seconds: 37 })],
      error: null,
    }));
    const adapter = makeHealthyAdapter();
    const handler = buildTestHandler([adapter], 500, { rpc: rpcMock });

    const res = await handler(makeAuthenticatedRequest());
    const data = await res.json();

    expect(res.status).toBe(429);
    expect(res.headers.get('Retry-After')).toBe('37');
    expect(res.headers.get('Access-Control-Expose-Headers')).toBe('Retry-After');
    expect(data).toMatchObject({
      status: 'error',
      code: 'RATE_LIMIT_EXCEEDED',
      limit: 10,
      remaining: 0,
      retryAfterSeconds: 37,
      windowResetAt: '2026-12-17T17:01:00.000Z',
    });
    expect(data.message).toContain('37 seconds');
    expect(rpcMock).toHaveBeenCalledTimes(1);
    expect(adapter.supportsShipment).not.toHaveBeenCalled();
    expect(adapter.fetchRates).not.toHaveBeenCalled();
  });

  it('fails closed with safe HTTP 503 RATE_LIMIT_UNAVAILABLE on RPC exceptions and SQL errors without calling providers', async () => {
    const throwingAdapter = makeHealthyAdapter();
    const throwingHandler = buildTestHandler([throwingAdapter], 500, {
      rpc: vi.fn(async () => {
        throw new Error('PGPASSWORD=secret SELECT * FROM public.api_rate_limits');
      }),
    });

    const throwRes = await throwingHandler(makeAuthenticatedRequest());
    const throwJson = await throwRes.json();

    expect(throwRes.status).toBe(503);
    expect(throwJson).toMatchObject({
      status: 'unavailable',
      code: 'RATE_LIMIT_UNAVAILABLE',
      source: 'none',
      quotes: [],
    });
    expect(JSON.stringify(throwJson)).not.toContain('PGPASSWORD');
    expect(JSON.stringify(throwJson)).not.toContain('api_rate_limits');
    expect(throwingAdapter.supportsShipment).not.toHaveBeenCalled();
    expect(throwingAdapter.fetchRates).not.toHaveBeenCalled();

    const errorAdapter = makeHealthyAdapter();
    const errorHandler = buildTestHandler([errorAdapter], 500, {
      rpc: vi.fn(async () => ({
        data: null,
        error: {
          code: '42501',
          message: 'permission denied for function consume_compare_rates_rate_limit',
        },
      })),
    });

    const errRes = await errorHandler(makeAuthenticatedRequest());
    const errJson = await errRes.json();

    expect(errRes.status).toBe(503);
    expect(errJson).toMatchObject({
      status: 'unavailable',
      code: 'RATE_LIMIT_UNAVAILABLE',
      source: 'none',
      quotes: [],
    });
    expect(JSON.stringify(errJson)).not.toContain('42501');
    expect(JSON.stringify(errJson)).not.toContain('consume_compare_rates_rate_limit');
    expect(errorAdapter.supportsShipment).not.toHaveBeenCalled();
    expect(errorAdapter.fetchRates).not.toHaveBeenCalled();
  });

  it('fails closed with safe HTTP 503 when RPC result is missing, malformed, or has invalid quota/retry fields', async () => {
    const invalidPayloads: unknown[] = [
      null,
      undefined,
      [],
      [buildAllowedRpcRow(), buildAllowedRpcRow()],
      'allowed',
      [{}],
      [buildAllowedRpcRow({ allowed: 'true' })],
      [buildAllowedRpcRow({ max_requests: 0 })],
      [buildAllowedRpcRow({ request_count: 0 })],
      [buildAllowedRpcRow({ request_count: 11, remaining: 0 })],
      [buildAllowedRpcRow({ request_count: 2, remaining: 9 })],
      [buildAllowedRpcRow({ retry_after_seconds: 5 })],
      [buildDeniedRpcRow({ retry_after_seconds: 0 })],
      [buildDeniedRpcRow({ retry_after_seconds: -1 })],
      [buildDeniedRpcRow({ retry_after_seconds: '15' })],
      [buildDeniedRpcRow({ remaining: 1 })],
      [buildDeniedRpcRow({ request_count: 9, remaining: 0 })],
      [buildAllowedRpcRow({ window_started_at: 'not-a-date' })],
      [
        buildAllowedRpcRow({
          window_started_at: '2026-12-17T17:01:00.000Z',
          window_reset_at: '2026-12-17T17:00:00.000Z',
        }),
      ],
    ];

    for (const data of invalidPayloads) {
      const adapter = makeHealthyAdapter();
      const handler = buildTestHandler([adapter], 500, {
        rpc: vi.fn(async () => ({ data, error: null })),
      });
      const res = await handler(makeAuthenticatedRequest());
      const json = await res.json();

      expect(res.status).toBe(503);
      expect(json.code).toBe('RATE_LIMIT_UNAVAILABLE');
      expect(json.quotes).toEqual([]);
      expect(adapter.supportsShipment).not.toHaveBeenCalled();
      expect(adapter.fetchRates).not.toHaveBeenCalled();
    }

    const noRpcAdapter = makeHealthyAdapter();
    const noRpcHandler = buildTestHandler([noRpcAdapter], 500, { omitRpcMethod: true });
    const noRpcRes = await noRpcHandler(makeAuthenticatedRequest());
    const noRpcJson = await noRpcRes.json();

    expect(noRpcRes.status).toBe(503);
    expect(noRpcJson.code).toBe('RATE_LIMIT_UNAVAILABLE');
    expect(noRpcAdapter.fetchRates).not.toHaveBeenCalled();
  });

  it('ignores client-supplied user IDs, request limits, counts, and timestamps and binds RPC to verified JWT client', async () => {
    const rpcClientsSeen: Array<{ authHeader: string; fn: string; params: unknown }> = [];
    const adapter = makeHealthyAdapter();

    const handler = createCompareRatesHandler({
      createSupabaseClient: (_url, key, clientOptions) => {
        expect(key).toBe('anon-public-key');
        const authHeader = String(
          (clientOptions?.global as { headers?: Record<string, string> })?.headers?.Authorization || ''
        );
        return {
          auth: {
            getUser: async () => ({ data: { user: { id: 'jwt-user-999' } }, error: null }),
          },
          rpc: async (fn: string, params?: Record<string, unknown>) => {
            rpcClientsSeen.push({ authHeader, fn, params });
            return {
              data: [buildDeniedRpcRow({ retry_after_seconds: 12 })],
              error: null,
            };
          },
        };
      },
      getEnv: (name: string) => {
        if (name === 'SUPABASE_URL') return 'https://example.supabase.co';
        if (name === 'SUPABASE_ANON_KEY') return 'anon-public-key';
        return undefined;
      },
      getAdapters: () => [adapter],
    });

    const forgedBody = {
      ...VALID_REQUEST_BODY,
      userId: 'other-user-id',
      user_id: 'other-user-id',
      maxRequests: 9999,
      max_requests: 9999,
      requestCount: 1,
      allowed: true,
      windowStartedAt: '2099-01-01T00:00:00.000Z',
    };

    const res = await handler(makeAuthenticatedRequest(forgedBody));
    const json = await res.json();

    expect(res.status).toBe(429);
    expect(json.limit).toBe(10);
    expect(rpcClientsSeen).toEqual([
      {
        authHeader: 'Bearer valid-user-jwt',
        fn: 'consume_compare_rates_rate_limit',
        params: undefined,
      },
    ]);
    expect(adapter.fetchRates).not.toHaveBeenCalled();
  });
});
