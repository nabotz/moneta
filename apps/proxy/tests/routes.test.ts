/**
 * Route tests — every route must answer with a body that passes its `@moneta/shared` schema.
 *
 * Upstream is the recorded Coingecko sample (`tests/mock-fetch.ts`), so the assertions are about
 * *our* contract compliance and data mapping, not about Coingecko being up.
 */
import {
  AssetDetailResponse,
  CatalogResponse,
  EtfResponse,
  HealthResponse,
  RecapResponse,
  WalletResponse,
  INSTALL_ID_HEADER,
  CONTRACT_VERSION,
  ATTRIBUTION,
} from '@moneta/shared';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app';
import { EdgeCache, MemoryCache, STALE_MAX_SECONDS, TTL } from '../src/cache';
import { resetCatalogCache } from '../src/catalog';
import type { Env } from '../src/env';
import { MockEdgeCache } from './mock-edge-cache';
import { createMockFetch, sample } from './mock-fetch';

vi.mock('../src/data.generated', async () => {
  const { qqqProfile } = await import('@moneta/shared/fixtures');
  return { catalogJson: null, etfProfilesJson: { 'invesco-qqq-etf': qqqProfile } };
});

const WALLET = 'MoNeTaDemoWa11et1111111111111111111111111111';
const env: Env = { COINGECKO_API_KEY: 'test-key-not-a-real-secret' };

interface Harness {
  app: ReturnType<typeof createApp>;
  cache: MemoryCache;
  calls: Array<{ pathname: string; params: URLSearchParams }>;
}

/** One app + one shared cache per test, so cache behaviour is observable across two requests. */
function harness(options: Parameters<typeof createMockFetch>[0] = {}, rateLimit = false): Harness {
  const mock = createMockFetch(options);
  const cache = new MemoryCache();
  const app = createApp({ fetchImpl: mock.fetch, cache, rateLimit, env });
  return { app, cache, calls: mock.calls };
}

async function get(app: Harness['app'], path: string, init: RequestInit = {}) {
  return app.request(`https://proxy.moneta.test${path}`, {
    ...init,
    headers: { [INSTALL_ID_HEADER]: 'test-install-id', ...(init.headers ?? {}) },
  });
}

beforeEach(() => {
  resetCatalogCache();
});
afterEach(() => vi.restoreAllMocks());

describe('GET /health', () => {
  it('answers without a Coingecko key and matches HealthResponse', async () => {
    const { app } = harness();
    const response = await app.request('https://proxy.moneta.test/health', {}, {});
    expect(response.status).toBe(200);
    const body = HealthResponse.parse(await response.json());
    expect(body.ok).toBe(true);
    expect(body.contractVersion).toBe(CONTRACT_VERSION);
  });
});

describe('GET /.well-known/assetlinks.json', () => {
  const url = 'https://proxy.moneta.test/.well-known/assetlinks.json';

  it('serves Android Digital Asset Links without a wallet request header, KV or API keys', async () => {
    const releaseFingerprint = Array(32).fill('A1').join(':');
    const app = createApp();
    const response = await app.request(
      url,
      {},
      {
        ENVIRONMENT: 'production',
        ANDROID_RELEASE_CERT_SHA256: releaseFingerprint,
      },
    );
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe('application/json');
    expect(response.headers.get('location')).toBeNull();
    expect(await response.json()).toEqual([
      {
        relation: ['delegate_permission/common.handle_all_urls'],
        target: {
          namespace: 'android_app',
          package_name: 'app.moneta.own',
          sha256_cert_fingerprints: [releaseFingerprint],
        },
      },
    ]);
  });

  it.each([undefined, 'invalid-fingerprint'])('declines to publish an invalid fingerprint: %s', async (fingerprint) => {
    const app = createApp();
    const response = await app.request(url, {}, { ANDROID_RELEASE_CERT_SHA256: fingerprint });
    expect(response.status).toBe(503);
    expect(response.headers.get('cache-control')).toBe('no-store');
  });
});

describe('GET /catalog', () => {
  it('returns catalog entries with quotes and a contract-valid envelope', async () => {
    const { app } = harness();
    const response = await get(app, '/catalog');
    expect(response.status).toBe(200);

    const body = CatalogResponse.parse(await response.json());
    expect(body.meta.attribution).toBe(ATTRIBUTION);
    expect(body.meta.contractVersion).toBe(CONTRACT_VERSION);
    expect(body.data.length).toBeGreaterThan(0);

    const nvidia = body.data.find((item) => item.id === 'nvidia');
    expect(nvidia).toBeDefined();
    expect(nvidia?.quote).not.toBeNull();
    expect(nvidia?.quote?.currency).toBe('usd');
    // Price comes from the recorded `rwas_markets_ids.json` answer for nvidia.
    // `rwas_markets_ids.json` is the recorded answer for this ids= query.
    expect(nvidia?.quote?.price).toBeCloseTo(133.2, 4);
    expect(nvidia?.quote?.change7d).toBeCloseTo(-12.23999, 4);

    // An asset with no Solana listing is never "buyable".
    const walmart = body.data.find((item) => item.id === 'walmart');
    expect(walmart?.solana).toBeNull();
    expect(walmart?.quote).toBeNull();
  });

  it('filters by ?type=etf', async () => {
    const { app } = harness();
    const body = CatalogResponse.parse(await (await get(app, '/catalog?type=etf')).json());
    expect(body.data.length).toBeGreaterThan(0);
    expect(body.data.every((item) => item.type === 'etf')).toBe(true);
  });

  it('converts prices when ?currency=idr', async () => {
    const { app } = harness();
    const body = CatalogResponse.parse(await (await get(app, '/catalog?currency=idr')).json());
    const nvidia = body.data.find((item) => item.id === 'nvidia');
    expect(nvidia?.quote?.currency).toBe('idr');
    // Recorded rate: 1 IDR = usd/idr of a BTC, so IDR per USD ≈ 18379.49.
    const idrPerUsd = 872181566.622 / 47454.071;
    expect(nvidia?.quote?.price).toBeCloseTo(133.2 * idrPerUsd, 0);
  });

  it('rejects an unsupported currency with bad_request', async () => {
    const { app } = harness();
    const response = await get(app, '/catalog?currency=xyz');
    expect(response.status).toBe(400);
    const body = (await response.json()) as { error: { code: string } };
    expect(body.error.code).toBe('bad_request');
  });

  it('serves only one /rwas/markets call for repeated catalog requests (60 s cache)', async () => {
    const { app, calls } = harness();
    await get(app, '/catalog');
    const afterFirst = calls.filter((call) => call.pathname.endsWith('/rwas/markets')).length;
    await get(app, '/catalog');
    const afterSecond = calls.filter((call) => call.pathname.endsWith('/rwas/markets')).length;
    expect(afterFirst).toBe(1);
    expect(afterSecond).toBe(1);
  });

  it('reuses the assembled edge response for normalized queries with a separate quota per request', async () => {
    const now = Date.now();
    const clock = vi.spyOn(Date, 'now').mockReturnValue(now);
    const cache = new EdgeCache(new MockEdgeCache() as unknown as Cache);
    const read = vi.spyOn(cache, 'read');
    const mock = createMockFetch();
    const counts = new Map<string, string>();
    const app = createApp({
      cache,
      fetchImpl: mock.fetch,
      env: {
        ...env,
        RATE_LIMIT: {
          get: async (key) => counts.get(key) ?? null,
          put: async (key, value) => {
            counts.set(key, value);
          },
        },
      },
    });

    const first = await get(app, '/catalog?type=stock');
    expect(first.headers.get('cache-control')).toBe('public, max-age=60');
    expect(first.headers.get('x-ratelimit-remaining')).toBe('299');
    const body = CatalogResponse.parse(await first.json());
    read.mockClear();

    const hit = await get(app, '/catalog?currency=USD&type=STOCK');
    expect(hit.headers.get('x-ratelimit-remaining')).toBe('298');
    expect(hit.headers.get('access-control-allow-origin')).toBe('*');
    expect(await hit.json()).toEqual(body);
    expect(read).not.toHaveBeenCalled();

    const etfs = CatalogResponse.parse(await (await get(app, '/catalog?type=etf')).json());
    expect(etfs.data.map(({ type }) => type)).not.toContain('stock');
    const idr = CatalogResponse.parse(await (await get(app, '/catalog?type=stock&currency=idr')).json());
    expect(idr.data.find(({ id }) => id === 'nvidia')?.quote?.currency).toBe('idr');

    read.mockClear();
    clock.mockReturnValue(now + TTL.quotes * 1000);
    expect((await get(app, '/catalog?type=stock')).status).toBe(200);
    expect(read).toHaveBeenCalled();
  });

  it.each([401, 403])('serves cached quotes through HTTP %i, then returns null quotes after seven days', async (status) => {
    const now = Date.now();
    const clock = vi.spyOn(Date, 'now').mockReturnValue(now);
    const cache = new EdgeCache(new MockEdgeCache() as unknown as Cache);
    const mock = createMockFetch({ failWith: status, failWhen: () => Date.now() !== now });
    const app = createApp({ cache, fetchImpl: mock.fetch, rateLimit: false, env });
    const url = '/catalog?currency=idr';
    const original = CatalogResponse.parse(await (await get(app, url)).json());

    clock.mockReturnValue(now + STALE_MAX_SECONDS * 1000 - 1000);
    const stale = await get(app, url);
    expect(stale.status).toBe(200);
    expect(stale.headers.get('cache-control')).toBe('no-store');
    const body = CatalogResponse.parse(await stale.json());
    expect(body.meta.stale).toBe(true);
    expect(body.data.find(({ id }) => id === 'nvidia')?.quote).toEqual(
      original.data.find(({ id }) => id === 'nvidia')?.quote,
    );

    clock.mockReturnValue(now + STALE_MAX_SECONDS * 1000 + 1000);
    const expired = await get(app, url);
    expect(expired.status).toBe(200);
    expect(expired.headers.get('cache-control')).toBe('no-store');
    const empty = CatalogResponse.parse(await expired.json());
    expect(empty.data).toHaveLength(original.data.length);
    expect(empty.data.every(({ quote }) => quote === null)).toBe(true);
    expect(empty.meta.stale).toBeUndefined();
  });
});

describe('GET /assets/:id', () => {
  it('returns a contract-valid AssetDetail with chart, insights, holders and risk', async () => {
    const { app } = harness();
    const response = await get(app, '/assets/nvidia');
    expect(response.status).toBe(200);

    const body = AssetDetailResponse.parse(await response.json());
    expect(body.data.id).toBe('nvidia');
    expect(body.data.quote?.price).toBeGreaterThan(0);
    expect(body.data.chart.range).toBe('7d');
    expect(body.data.chart.points.length).toBeGreaterThan(0);
    expect(body.data.chart.points[0]).toMatchObject({ t: expect.any(Number), p: expect.any(Number) });
    expect(body.data.whyItMoved.length).toBeGreaterThan(0);
    expect(body.data.whyItMoved.length).toBeLessThanOrEqual(3);
    expect(body.data.holdersOnchain).toBeGreaterThan(0);
    // `onchain_token_info_nvdax.json` has freeze_authority "yes" and mint_authority "yes".
    expect(body.data.risk.freezable).toBe(true);
    expect(body.data.risk.note.length).toBeGreaterThan(10);
  });

  it('supports ?range=30d and forwards the day count to Coingecko', async () => {
    const { app, calls } = harness();
    const body = AssetDetailResponse.parse(await (await get(app, '/assets/nvidia?range=30d')).json());
    expect(body.data.chart.range).toBe('30d');
    const chartCall = calls.find((call) => call.pathname.includes('/market_chart'));
    expect(chartCall?.params.get('days')).toBe('30');
  });

  it('includes the ETF profile for an ETF asset', async () => {
    const { app } = harness();
    const body = AssetDetailResponse.parse(await (await get(app, '/assets/invesco-qqq-etf')).json());
    expect(body.data.etf).toBeDefined();
    expect(body.data.etf?.expenseRatio).toBeGreaterThan(0);
    expect(body.data.etf?.holdings.length).toBeGreaterThan(0);
  });

  it('404s an unknown id with not_found', async () => {
    const { app } = harness();
    const response = await get(app, '/assets/does-not-exist');
    expect(response.status).toBe(404);
    const body = (await response.json()) as { error: { code: string; retryable: boolean } };
    expect(body.error.code).toBe('not_found');
    expect(body.error.retryable).toBe(false);
  });

  it('400s a malformed id', async () => {
    const { app } = harness();
    const response = await get(app, '/assets/Not%20A%20Digest');
    expect(response.status).toBe(400);
  });

  it('keeps the screen alive when insights fail (degrades, does not 502)', async () => {
    const { app } = harness({ failWith: 503, failWhen: (call) => call.pathname.endsWith('/insights') });
    const response = await get(app, '/assets/nvidia');
    expect(response.status).toBe(200);
    const body = AssetDetailResponse.parse(await response.json());
    expect(body.data.whyItMoved).toEqual([]);
    expect(body.data.chart.points.length).toBeGreaterThan(0);
  });

  it('reports upstream_error when the required chart fails without a cached value', async () => {
    const { app } = harness({ failWith: 503, failWhen: (call) => call.pathname.endsWith('/market_chart') });
    const response = await get(app, '/assets/nvidia');
    expect(response.status).toBe(502);
    expect(await response.json()).toMatchObject({ error: { code: 'upstream_error', retryable: true } });
  });
});

describe('GET /etf/:id', () => {
  it('returns the profile plus a quote', async () => {
    const { app } = harness();
    const response = await get(app, '/etf/invesco-qqq-etf');
    expect(response.status).toBe(200);
    const body = EtfResponse.parse(await response.json());
    expect(body.data.assetId).toBe('invesco-qqq-etf');
    expect(body.data.profile.sectors.length).toBeGreaterThan(0);
    expect(body.data.quote?.buyable).toBe(true);
  });

  it('404s an id without a profile', async () => {
    const { app } = harness();
    const response = await get(app, '/etf/nvidia');
    expect(response.status).toBe(404);
    expect(((await response.json()) as { error: { code: string } }).error.code).toBe('not_found');
  });
});

describe('GET /wallet/:address', () => {
  it('keeps only catalog mints and never re-applies decimals', async () => {
    const { app } = harness();
    const response = await get(app, `/wallet/${WALLET}`);
    expect(response.status).toBe(200);

    const body = WalletResponse.parse(await response.json());
    const ids = body.data.holdings.map((holding) => holding.assetId);
    // The recorded wallet holds Micron via its Backpack mint (6 decimals) — that mint *is* the
    // catalog listing, so it survives the catalog filter.
    expect(ids).toContain('micron-technology');
    // The same wallet's NVDA is the Backpack mint (NVDAVu…), while the catalog lists NVDA on xStocks
    // (Xsc9qv…). Different mint = not the asset we listed, so it is correctly dropped.
    expect(ids).not.toContain('nvidia');
    expect(ids).toHaveLength(1);
    // USDC and Small-cap tokens in the sample are not catalog assets.
    expect(body.data.holdings.every((holding) => holding.mint.length >= 32)).toBe(true);
    expect(ids).not.toContain('usd-coin');

    // The sample reports MU as 6.056252 tokens: UI amount, not 6056252 raw units.
    const micron = body.data.holdings.find((holding) => holding.assetId === 'micron-technology');
    expect(micron?.amount).toBeCloseTo(6.056252, 6);

    const sum = body.data.holdings.reduce((total, holding) => total + holding.valueUsd, 0);
    expect(body.data.totalUsd).toBeCloseTo(sum, 4);
    expect(body.data.address).toBe(WALLET);
  });

  it('rejects a non-base58 address before calling upstream', async () => {
    const { app, calls } = harness();
    const response = await get(app, '/wallet/not-an-address');
    expect(response.status).toBe(400);
    expect(calls.length).toBe(0);
  });

  it('uses the effective Token-2022 multiplier and keeps wallet totals in USD', async () => {
    const mint = 'Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh';
    const balances = sample<{ data: { attributes: { balances: unknown[] } } }>('onchain_wallet_balances');
    balances.data.attributes.balances = [{
      address: mint,
      decimals: 8,
      balance: '80910.68561854',
      balance_raw: '8091068561854',
      value_usd: '10856320.785827',
    }];
    const extension = {
      extension: 'scaledUiAmountConfig',
      state: {
        multiplier: '1.001701196801074',
        newMultiplier: '1.0028200945446666',
        newMultiplierEffectiveTimestamp: 1796175000,
      },
    };
    const mintInfo = { type: 'mint', info: { extensions: [extension] } };
    const mock = createMockFetch({
      extra: (call) => {
        if (call.pathname.endsWith('/balances')) return Response.json(balances);
        if (call.pathname === '/') return Response.json({ result: { value: { data: { parsed: mintInfo } } } });
      },
    });
    let now = 1796175000 * 1_000 - 1;
    const app = createApp({ fetchImpl: mock.fetch, cache: new MemoryCache(), rateLimit: false, env, now: () => now });

    const first = WalletResponse.parse(await (await get(app, `/wallet/${WALLET}`)).json());
    expect(first.data.holdings[0]?.amount).toBe(81048.33061808);

    now += 1;
    const response = await get(app, `/wallet/${WALLET}?currency=idr`);
    const body = WalletResponse.parse(await response.json());
    expect(body.data.holdings[0]).toMatchObject({ amount: 81138.86140165, valueUsd: 10856320.785827 });
    expect(body.data.totalUsd).toBe(first.data.totalUsd);
    expect(mock.calls.filter((call) => call.pathname === '/')).toHaveLength(1);
    expect(mock.calls.some((call) => call.pathname.endsWith('/exchange_rates'))).toBe(false);
  });

  it('returns upstream_error when Token-2022 mint RPC fails on a cold cache', async () => {
    const { app } = harness({ extra: (call) => call.pathname === '/' ? new Response(null, { status: 503 }) : undefined });
    const response = await get(app, `/wallet/${WALLET}`);
    expect(response.status).toBe(502);
    expect(await response.json()).toMatchObject({ error: { code: 'upstream_error', retryable: true } });
  });
});

describe('GET /recap/:address', () => {
  it('returns a value-weighted 7-day change and one insight per holding', async () => {
    const { app } = harness();
    const response = await get(app, `/recap/${WALLET}`);
    expect(response.status).toBe(200);

    const body = RecapResponse.parse(await response.json());
    expect(body.data.address).toBe(WALLET);
    expect(body.data.items.length).toBeGreaterThan(0);
    expect(body.data.items.map((item) => item.assetId)).toContain('micron-technology');
    expect(typeof body.data.weekChangePct).toBe('number');

    // One item per holding, each carrying its 7d change (0 when Coingecko has no figure for it).
    for (const item of body.data.items) expect(typeof item.change7d).toBe('number');
    // The insights fixture is for nvidia-xstock, so the Micron holding has no insight to show.
    const micron = body.data.items.find((item) => item.assetId === 'micron-technology');
    expect(micron?.topInsight).toBeNull();
  });

  it('uses the one-hour recap TTL and keeps stale recaps eligible for a refresh', async () => {
    vi.useFakeTimers();
    try {
      const { app, cache, calls } = harness();
      const path = `/recap/${WALLET}`;
      const original = RecapResponse.parse(await (await get(app, path)).json());
      const firstCallCount = calls.length;
      const now = Date.now();
      vi.setSystemTime(now + 59 * 60_000);
      expect(await (await get(app, path)).json()).toEqual(original);
      expect(calls).toHaveLength(firstCallCount);

      vi.setSystemTime(now + 61 * 60_000);
      const broken = createMockFetch({ failWith: 503 });
      const expiredApp = createApp({ fetchImpl: broken.fetch, cache, rateLimit: false, env });
      const expired = RecapResponse.parse(await (await get(expiredApp, path)).json());
      expect(expired.data).toEqual(original.data);
      expect(expired.meta.stale).toBe(true);
      expect(broken.calls.length).toBeGreaterThan(0);

      const restored = RecapResponse.parse(await (await get(app, path)).json());
      expect(restored.meta.stale).toBeUndefined();
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('POST /scan', () => {
  it('returns a contract error when vision is unconfigured', async () => {
    const { app, calls } = harness();
    const response = await get(app, '/scan', {
      method: 'POST',
      body: JSON.stringify({ imageBase64: '/9j/2Q==', mimeType: 'image/jpeg', currency: 'usd' }),
      headers: { 'content-type': 'application/json' },
    });
    expect(response.status).toBe(503);
    expect(await response.json()).toMatchObject({ error: { code: 'vision_failed', retryable: false } });
    expect(calls).toHaveLength(0);
  });

  it('rejects a body over 1.5 MB with image_too_large', async () => {
    const { app, calls } = harness();
    const response = await get(app, '/scan', {
      method: 'POST',
      body: JSON.stringify({ imageBase64: 'A'.repeat(1_600_000), mimeType: 'image/jpeg', currency: 'usd' }),
      headers: { 'content-type': 'application/json' },
    });
    expect(response.status).toBe(413);
    expect(((await response.json()) as { error: { code: string } }).error.code).toBe('image_too_large');
    expect(calls.length).toBe(0); // rejected before any paid call
  });

  it('rejects a body that does not match ScanRequest', async () => {
    const { app } = harness();
    const response = await get(app, '/scan', {
      method: 'POST',
      body: JSON.stringify({ mimeType: 'image/png' }),
      headers: { 'content-type': 'application/json' },
    });
    expect(response.status).toBe(400);
    expect(((await response.json()) as { error: { code: string } }).error.code).toBe('bad_request');
  });
});

describe('unknown routes', () => {
  it('404s with the ApiError shape', async () => {
    const { app } = harness();
    const response = await get(app, '/nope');
    expect(response.status).toBe(404);
    const body = (await response.json()) as { error: { code: string; message: string } };
    expect(body.error.code).toBe('not_found');
  });
});

describe('missing configuration', () => {
  it('answers 500 internal (not a crash) when COINGECKO_API_KEY is unset', async () => {
    const mock = createMockFetch();
    const emptyEnv: Env = {};
    const app = createApp({ fetchImpl: mock.fetch, cache: new MemoryCache(), rateLimit: false, env: emptyEnv });
    const response = await app.request('https://proxy.moneta.test/catalog', { headers: {} }, {});
    expect(response.status).toBe(500);
    expect(((await response.json()) as { error: { code: string } }).error.code).toBe('internal');
  });
});
