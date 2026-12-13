/**
 * Two-level cache on top of the Workers Cache API.
 *
 * The Cache API only knows "store for N seconds, then forget", but the contract wants
 * **stale-on-error**: when Coingecko fails we must still serve the last good value and flag it with
 * `meta.stale = true`. So we store every entry with a long edge TTL (`STALE_MAX_SECONDS`) and keep
 * the per-resource TTL inside the payload; freshness is decided by us. One `cache.put` per refresh,
 * one `cache.match` per read.
 *
 * TTLs come straight from the T2 spec (see `TTL` below).
 */
import { isPermanentUpstreamError, isUpstreamAuthError } from './errors';

export const TTL = {
  /** Prices / quotes. */
  quotes: 60,
  /** Price charts (7d, 30d, 1y). */
  charts: 15 * 60,
  /** "Why it moved" insights. */
  insights: 30 * 60,
  /** Onchain holder counts. */
  holders: 6 * 60 * 60,
  /** Token metadata + risk flags. */
  tokenInfo: 24 * 60 * 60,
  /** Wallet balances + PnL. */
  wallet: 30,
  /** Weekly recap. */
  recap: 60 * 60,
  /**
   * FX rates (`/exchange_rates`). Not in the spec table — one hour is enough: USD→IDR etc. move
   * far less than prices and the conversion only has to look right on a price card.
   */
  rates: 60 * 60,
} as const;

/** Maximum age of an entry, including its fresh and stale-on-error windows. */
export const STALE_MAX_SECONDS = 7 * 24 * 60 * 60;

export interface CacheEntry<T> {
  storedAt: number;
  ttlSeconds: number;
  value: T;
}

export interface CacheRead<T> {
  value: T;
  fresh: boolean;
  ageSeconds: number;
}

/** Minimal cache abstraction so tests can run without the Workers runtime. */
export interface CacheStore {
  read<T>(key: string): Promise<CacheRead<T> | undefined>;
  write<T>(key: string, value: T, ttlSeconds: number): Promise<void>;
}

/** In-process cache: used by tests and as a fallback when `caches.default` is unavailable. */
export class MemoryCache implements CacheStore {
  private readonly entries = new Map<string, CacheEntry<unknown>>();

  async read<T>(key: string): Promise<CacheRead<T> | undefined> {
    const entry = this.entries.get(key) as CacheEntry<T> | undefined;
    if (!entry) return undefined;
    const ageSeconds = (Date.now() - entry.storedAt) / 1000;
    if (ageSeconds > STALE_MAX_SECONDS) {
      this.entries.delete(key);
      return undefined;
    }
    return { value: entry.value, fresh: ageSeconds < entry.ttlSeconds, ageSeconds };
  }

  async write<T>(key: string, value: T, ttlSeconds: number): Promise<void> {
    this.entries.set(key, { storedAt: Date.now(), ttlSeconds, value });
  }

  clear(): void {
    this.entries.clear();
  }
}

/** Cache API backed store. Keys are mapped to synthetic same-origin URLs (Cache API needs http). */
export class EdgeCache implements CacheStore {
  constructor(
    private readonly cache: Cache,
    private readonly origin = 'https://cache.moneta.internal',
  ) {}

  private url(key: string): string {
    return `${this.origin}/${encodeURIComponent(key)}`;
  }

  async matchResponse(key: string): Promise<Response | undefined> {
    return this.cache.match(this.url(key)).catch(() => undefined);
  }

  async putResponse(key: string, response: Response): Promise<void> {
    try {
      await this.cache.put(this.url(key), response);
    } catch {
      console.warn('The edge cache could not store an entry.');
    }
  }

  async read<T>(key: string): Promise<CacheRead<T> | undefined> {
    try {
      const hit = await this.matchResponse(key);
      if (!hit) return undefined;
      const entry = (await hit.json()) as CacheEntry<T>;
      if (typeof entry?.storedAt !== 'number' || typeof entry?.ttlSeconds !== 'number') return undefined;
      const ageSeconds = (Date.now() - entry.storedAt) / 1000;
      if (ageSeconds > STALE_MAX_SECONDS) return undefined;
      return { value: entry.value, fresh: ageSeconds < entry.ttlSeconds, ageSeconds };
    } catch {
      return undefined;
    }
  }

  async write<T>(key: string, value: T, ttlSeconds: number, retentionSeconds = STALE_MAX_SECONDS): Promise<void> {
    const entry: CacheEntry<T> = { storedAt: Date.now(), ttlSeconds, value };
    const response = new Response(JSON.stringify(entry), {
      headers: {
        'content-type': 'application/json',
        'cache-control': `public, max-age=${retentionSeconds}`,
      },
    });
    await this.putResponse(key, response);
  }
}

/** Pick the edge cache when the runtime has one (Workers, wrangler dev, miniflare). */
export function createCache(fallback: CacheStore = new MemoryCache()): CacheStore {
  const cacheApi = (globalThis as { caches?: { default?: Cache } }).caches;
  return cacheApi?.default ? new EdgeCache(cacheApi.default) : fallback;
}

export interface SwrResult<T> {
  value: T;
  /** True when upstream failed and this value came from the cache. */
  stale: boolean;
  ageSeconds: number;
}

/**
 * Read-through with stale-on-error.
 *
 * - fresh hit → serve it, no upstream call
 * - miss / expired → call upstream, store on success
 * - upstream *transient* error (5xx, 429, network) and we have a value → serve it, `stale: true`
 * - upstream *permanent* error (4xx: unknown id, bad param) → rethrow: stale data would hide a
 *   genuine "this asset does not exist"
 */
export async function swr<T>(
  store: CacheStore,
  key: string,
  ttlSeconds: number,
  fetcher: () => Promise<T>,
  tracker?: StaleTracker,
  shouldCache: () => boolean = () => true,
): Promise<SwrResult<T>> {
  const cached = await store.read<T>(key);
  if (cached?.fresh) return { value: cached.value, stale: false, ageSeconds: cached.ageSeconds };
  const readAt = Date.now();

  try {
    const value = await fetcher();
    if (shouldCache()) await store.write(key, value, ttlSeconds);
    return { value, stale: false, ageSeconds: 0 };
  } catch (error) {
    if (cached && (!isPermanentUpstreamError(error) || (tracker?.allowAuthFallback && isUpstreamAuthError(error)))) {
      const ageSeconds = cached.ageSeconds + (Date.now() - readAt) / 1000;
      if (ageSeconds <= STALE_MAX_SECONDS) {
        tracker?.mark(ageSeconds);
        return { value: cached.value, stale: true, ageSeconds };
      }
    }
    throw error;
  }
}

/** Cache key helper — keeps namespacing in one place. */
export function cacheKey(...parts: Array<string | number>): string {
  return parts.map((p) => String(p)).join(':');
}

/**
 * Per-request "did any upstream fall back to cache" flag. Routes read `isStale` once, at envelope
 * build time, so `meta.stale` is set when any part of the body came from an expired entry.
 *
 * `swr()` cannot know which response it feeds, so it cannot set this itself; callers do.
 */
export class StaleTracker {
  /** Display routes can opt in to serving old market data on provider 401/403. */
  allowAuthFallback = false;
  private oldestStoredAt?: number;

  mark(ageSeconds: number): void {
    const storedAt = Date.now() - ageSeconds * 1000;
    this.oldestStoredAt = Math.min(this.oldestStoredAt ?? storedAt, storedAt);
  }

  get isStale(): boolean {
    return this.oldestStoredAt !== undefined;
  }

  get oldestStaleAgeSeconds(): number {
    return this.oldestStoredAt === undefined ? 0 : (Date.now() - this.oldestStoredAt) / 1000;
  }
}
