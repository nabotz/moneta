/**
 * Cache behaviour: freshness, TTL expiry and **stale-on-error**.
 *
 * Stale-on-error is the whole reason `cache.ts` does not just use the edge TTL: when Coingecko has a
 * bad minute the app must still render yesterday's price with a `meta.stale` flag rather than a
 * spinner. These tests drive the cache through `swr()` directly (deterministic) and through the app
 * (end-to-end `meta.stale`).
 */
import { CatalogResponse } from '@moneta/shared';
import { QuoteService } from '../src/quotes';
import { Converter } from '../src/currency';
import { CoingeckoClient } from '../src/coingecko';
import { describe, expect, it, vi } from 'vitest';
import { MemoryCache, TTL, cacheKey, swr } from '../src/cache';
import { UpstreamError } from '../src/errors';
import { createApp } from '../src/app';
import type { Env } from '../src/env';
import { createMockFetch } from './mock-fetch';

const env: Env = { COINGECKO_API_KEY: 'test-key-not-a-real-secret' };

describe('swr()', () => {
  it('serves a fresh entry without calling upstream again', async () => {
    const cache = new MemoryCache();
    const fetcher = vi.fn(async () => ({ price: 1 }));

    const first = await swr(cache, 'k', 60, fetcher);
    const second = await swr(cache, 'k', 60, fetcher);

    expect(first).toMatchObject({ value: { price: 1 }, stale: false });
    expect(second).toMatchObject({ value: { price: 1 }, stale: false });
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it('refetches once the TTL has expired', async () => {
    const cache = new MemoryCache();
    let price = 1;
    const fetcher = vi.fn(async () => ({ price }));

    await swr(cache, 'k', 1, fetcher);
    price = 2;
    // Expire the entry the same way time would.
    await cache.write('k', { price: 1 }, 1);
    const entry = await cache.read('k');
    expect(entry?.fresh).toBe(true);

    vi.useFakeTimers();
    vi.setSystemTime(Date.now() + 2000);
    const afterExpiry = await swr(cache, 'k', 1, fetcher);
    vi.useRealTimers();

    expect(afterExpiry.value).toEqual({ price: 2 });
    expect(afterExpiry.stale).toBe(false);
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it('serves the last value with stale=true when upstream has a transient error', async () => {
    const cache = new MemoryCache();
    await cache.write('k', { price: 7 }, TTL.quotes);

    // Expire it so the next read has to go upstream…
    vi.useFakeTimers();
    vi.setSystemTime(Date.now() + (TTL.quotes + 5) * 1000);
    const result = await swr(cache, 'k', TTL.quotes, async () => {
      throw new UpstreamError('Coingecko responded 503', 503);
    });
    vi.useRealTimers();

    expect(result).toMatchObject({ value: { price: 7 }, stale: true });
  });

  it('treats a 429 as transient (stale is better than an empty screen)', async () => {
    const cache = new MemoryCache();
    await cache.write('k', { price: 7 }, 1);
    vi.useFakeTimers();
    vi.setSystemTime(Date.now() + 5000);
    const result = await swr(cache, 'k', 1, async () => {
      throw new UpstreamError('rate limited', 429);
    });
    vi.useRealTimers();
    expect(result.stale).toBe(true);
  });

  it('does not mask a permanent 4xx with stale data', async () => {
    const cache = new MemoryCache();
    await cache.write('k', { price: 7 }, 1);
    vi.useFakeTimers();
    vi.setSystemTime(Date.now() + 5000);
    await expect(
      swr(cache, 'k', 1, async () => {
        throw new UpstreamError('not found', 404);
      }),
    ).rejects.toThrow('not found');
    vi.useRealTimers();
  });

  it('throws when upstream fails and there is nothing cached', async () => {
    const cache = new MemoryCache();
    await expect(
      swr(cache, 'missing', 60, async () => {
        throw new UpstreamError('boom', 500);
      }),
    ).rejects.toThrow('boom');
  });

  it('forgets entries older than the stale window', async () => {
    const cache = new MemoryCache();
    await cache.write('k', { price: 1 }, 1);
    // 8 days later: past STALE_MAX_SECONDS (7 days) — we refuse to show a week-old price as current.
    vi.useFakeTimers();
    vi.setSystemTime(Date.now() + 8 * 24 * 60 * 60 * 1000);
    const cached = await cache.read('k');
    vi.useRealTimers();
    expect(cached).toBeUndefined();
  });

  it('cacheKey namespaces parts', () => {
    expect(cacheKey('quotes', 'rwa', 3)).toBe('quotes:rwa:3');
  });
});

describe('quote cache keys', () => {
  /**
   * The cache key is a short hash of the id set (keys must stay small), so the stored value carries
   * the exact ids it belongs to. A stale entry for a *different* id set must be refetched, never
   * reused — otherwise two different catalogs could show each other's prices.
   */
  it('refetches instead of reusing a cached entry stored for different ids', async () => {
    const cache = new MemoryCache();
    const mock = createMockFetch();
    const client = new CoingeckoClient({ apiKey: 'k', fetchImpl: mock.fetch });
    const quotes = new QuoteService(client, cache, new Converter(client, cache));

    // Poison every quote entry with rows that belong to a different id set.
    const entries = (cache as unknown as { entries: Map<string, unknown> }).entries;
    await quotes.quotesFor([{ id: 'nvidia' } as never], 'usd');
    for (const key of [...entries.keys()]) {
      entries.set(key, {
        storedAt: Date.now(),
        ttlSeconds: TTL.quotes,
        value: { ids: ['apple'], rows: [{ id: 'apple', symbol: 'AAPL', name: 'Apple', assetType: 'stock', price: 1 }] },
      });
    }

    const markets = mock.calls.filter((call) => call.pathname.endsWith('/rwas/markets')).length;
    const quotesForNvidia = await quotes.quotesFor([{ id: 'nvidia' } as never], 'usd');
    const after = mock.calls.filter((call) => call.pathname.endsWith('/rwas/markets')).length;

    expect(quotesForNvidia.get('nvidia')?.price).toBeCloseTo(133.2, 4);
    expect(after).toBe(markets + 1); // it went and fetched, it did not trust the poisoned entry
  });
});

describe('meta.stale end to end', () => {
  it('is absent on a normal response', async () => {
    const mock = createMockFetch();
    const app = createApp({ fetchImpl: mock.fetch, cache: new MemoryCache(), rateLimit: false, env });
    const body = CatalogResponse.parse(await (await app.request('https://x.test/catalog', { headers: {} }, {})).json());
    expect(body.meta.stale).toBeUndefined();
  });

  it('is true when prices come from an expired cache after an outage', async () => {
    const cache = new MemoryCache();
    const healthy = createMockFetch();
    const app1 = createApp({ fetchImpl: healthy.fetch, cache, rateLimit: false, env });
    await app1.request('https://x.test/catalog', { headers: {} }, {});

    // Force the cached quote entry to look expired, then break upstream.
    const entries = (cache as unknown as { entries: Map<string, { storedAt: number }> }).entries;
    for (const entry of entries.values()) entry.storedAt -= (TTL.quotes + 30) * 1000;

    const broken = createMockFetch({ failWith: 503 });
    const app2 = createApp({ fetchImpl: broken.fetch, cache, rateLimit: false, env });
    const response = await app2.request('https://x.test/catalog', { headers: {} }, {});
    expect(response.status).toBe(200);

    const body = CatalogResponse.parse(await response.json());
    expect(body.meta.stale).toBe(true);
    expect(body.data.find((item) => item.id === 'nvidia')?.quote?.price).toBeGreaterThan(0);
  });

  it('answers upstream_error (502, retryable) when nothing is cached', async () => {
    const broken = createMockFetch({ failWith: 503 });
    const app = createApp({ fetchImpl: broken.fetch, cache: new MemoryCache(), rateLimit: false, env });
    const response = await app.request('https://x.test/catalog', { headers: {} }, {});
    expect(response.status).toBe(502);
    const body = (await response.json()) as { error: { code: string; retryable: boolean } };
    expect(body.error.code).toBe('upstream_error');
    expect(body.error.retryable).toBe(true);
  });
});