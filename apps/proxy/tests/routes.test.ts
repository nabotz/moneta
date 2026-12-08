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
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { MemoryCache } from '../src/cache';
import { resetCatalogCache } from '../src/catalog';
import type { Env } from '../src/env';
import { createMockFetch } from './mock-fetch';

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
});

describe('POST /scan (T3 stub)', () => {
  it('answers "scan not implemented" with a contract error shape', async () => {
    const { app } = harness();
    const response = await get(app, '/scan', {
      method: 'POST',
      body: JSON.stringify({ imageBase64: 'aGVsbG8=', mimeType: 'image/jpeg', currency: 'usd' }),
      headers: { 'content-type': 'application/json' },
    });
    expect(response.status).toBe(501);
    const body = (await response.json()) as { error: { code: string; message: string } };
    expect(body.error.code).toBe('internal');
    expect(body.error.message).toBe('scan not implemented');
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