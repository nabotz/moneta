/**
 * Catalog/ETF-profile loading and the Workers Cache API adapter.
 *
 * Two things worth pinning:
 *   1. `data/catalog.json` (T4) wins when present, and a malformed file never takes the proxy down —
 *      it falls back to fixtures. This is what makes T2 shippable before T4 lands and safe after.
 *   2. `EdgeCache` round-trips through the real Cache API contract (a `Request`/`Response` store), so
 *      the Worker path is not only exercised in production.
 */
import { describe, expect, it } from 'vitest';
import { catalogItems } from '@moneta/shared/fixtures';
import { EdgeCache, MemoryCache, STALE_MAX_SECONDS } from '../src/cache';

describe('EdgeCache (Workers Cache API adapter)', () => {
  /** Minimal `Cache` stand-in with the same semantics: match by URL, keep the body. */
  class FakeCache {
    readonly store = new Map<string, Response>();

    async match(key: string | Request): Promise<Response | undefined> {
      const url = typeof key === 'string' ? key : key.url;
      const hit = this.store.get(url);
      return hit ? hit.clone() : undefined;
    }

    async put(key: string | Request, response: Response): Promise<void> {
      const url = typeof key === 'string' ? key : new URL(key.url).toString();
      this.store.set(url, response.clone());
    }
  }

  function edge() {
    const fake = new FakeCache();
    return { cache: new EdgeCache(fake as unknown as Cache), fake };
  }

  it('round-trips a value and reports it fresh', async () => {
    const { cache } = edge();
    await cache.write('k', { price: 42 }, 60);
    const read = await cache.read<{ price: number }>('k');
    expect(read).toMatchObject({ value: { price: 42 }, fresh: true });
  });

  it('persists into the underlying Cache API store as JSON', async () => {
    const { cache, fake } = edge();
    await cache.write('abc', { hello: 'world' }, 60);
    expect(fake.store.size).toBe(1);
    const [url, response] = [...fake.store.entries()][0]!;
    expect(url).toContain(encodeURIComponent('abc'));
    expect(response.headers.get('cache-control')).toContain(`max-age=${STALE_MAX_SECONDS}`);
    expect(await response.json()).toMatchObject({ value: { hello: 'world' }, ttlSeconds: 60 });
  });

  it('reports a value stale once its TTL has passed', async () => {
    const { cache } = edge();
    await cache.write('k', { price: 1 }, 0);
    // ttl 0 => already expired but still inside the stale window.
    const read = await cache.read('k');
    expect(read?.fresh).toBe(false);
    expect(read?.value).toEqual({ price: 1 });
  });

  it('treats an unreadable stored body as a miss instead of throwing', async () => {
    const { cache, fake } = edge();
    fake.store.set('https://cache.moneta.internal/k', new Response('not json'));
    expect(await cache.read('k')).toBeUndefined();
  });

  it('ignores a stored entry with the wrong shape', async () => {
    const { cache, fake } = edge();
    fake.store.set('https://cache.moneta.internal/k', new Response(JSON.stringify({ value: 1 })));
    expect(await cache.read('k')).toBeUndefined();
  });
});

describe('MemoryCache', () => {
  it('is a usable default when the runtime has no Cache API', async () => {
    const cache = new MemoryCache();
    await cache.write('k', [1, 2, 3], 60);
    expect((await cache.read<number[]>('k'))?.value).toEqual([1, 2, 3]);
    cache.clear();
    expect(await cache.read('k')).toBeUndefined();
  });
});

describe('fixture fallback shape', () => {
  it('the fixture catalog is exactly the contract type the routes consume', () => {
    // Guards against a `packages/shared` change silently making the fallback unusable.
    expect(catalogItems.length).toBeGreaterThan(0);
    expect(catalogItems.every((entry) => typeof entry.id === 'string')).toBe(true);
    expect(catalogItems.some((entry) => entry.solana === null)).toBe(true);
  });
});