import { ATTRIBUTION, SkrPriceResponse } from '@moneta/shared';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app';
import { MemoryCache } from '../src/cache';
import { createMockFetch } from './mock-fetch';

const START = Date.parse('2026-12-13T03:00:00Z');
const ROUTE = 'https://moneta.test/prices/skr';

function setup(quote: () => Response) {
  const upstream = createMockFetch({
    extra: ({ pathname }) => (pathname === '/api/v3/simple/price' ? quote() : undefined),
  });
  const app = createApp({
    cache: new MemoryCache(),
    env: { COINGECKO_API_KEY: 'test-fixture' },
    fetchImpl: upstream.fetch,
    rateLimit: false,
  });
  return { request: () => app.request(ROUTE), calls: upstream.calls };
}

function quoteAt(timestamp: number) {
  return Response.json({ seeker: { usd: 0.00831234, last_updated_at: timestamp / 1_000 } });
}

beforeEach(() => vi.spyOn(Date, 'now').mockReturnValue(START));
afterEach(() => vi.restoreAllMocks());

describe('GET /prices/skr', () => {
  it('requests only SKR/USD and reuses the source timestamp throughout the 60-second cache window', async () => {
    const { request, calls } = setup(() => quoteAt(START));
    const response = await request();
    expect(response.status).toBe(200);
    const quote = SkrPriceResponse.parse(await response.json());
    expect(quote.data).toEqual({ priceUsd: 0.00831234, updatedAt: new Date(START).toISOString() });
    expect(quote.meta.attribution).toBe(ATTRIBUTION);
    expect(Object.fromEntries(calls[0]!.params)).toEqual({
      ids: 'seeker',
      vs_currencies: 'usd',
      include_last_updated_at: 'true',
    });
    vi.mocked(Date.now).mockReturnValue(START + 59_999);
    expect(await (await request()).json()).toEqual(quote);
    expect(calls).toHaveLength(1);
    vi.mocked(Date.now).mockReturnValue(START + 60_000);
    expect((await request()).status).toBe(200);
    expect(calls).toHaveLength(2);
  });

  it('rechecks source age during the cache window and does not serve the expired quote on failure', async () => {
    const { request, calls } = setup(() =>
      Date.now() === START ? quoteAt(START - 119_000) : new Response(null, { status: 429 }),
    );
    expect((await request()).status).toBe(200);
    vi.mocked(Date.now).mockReturnValue(START + 1_001);
    const response = await request();
    expect(response.status).toBe(502);
    expect(await response.json()).not.toHaveProperty('data');
    expect(calls).toHaveLength(2);
  });

  it.each([
    {},
    { seeker: { usd: 0.008 } },
    { seeker: { usd: 0, last_updated_at: START / 1_000 } },
    { seeker: { usd: 0.008, last_updated_at: Number.MAX_SAFE_INTEGER } },
    { seeker: { usd: 0.008, last_updated_at: START / 1_000 + 1 } },
    { seeker: { usd: 0.008, last_updated_at: START / 1_000 - 121 } },
  ])('rejects and does not cache an unavailable quote (%j)', async (body) => {
    const { request, calls } = setup(() => Response.json(body));
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const response = await request();
      expect(response.status).toBe(503);
      expect(await response.json()).not.toHaveProperty('data');
    }
    expect(calls).toHaveLength(2);
  });
});
