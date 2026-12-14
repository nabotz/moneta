/**
 * Rate limits: 30 scans/day per install id and IP, and 300 other calls/hour per install id
 * or IP for anonymous requests.
 *
 * The limiter is tested with a fake KV for window math and writes, and through the app for the
 * contract's 429 body and `retry-after` header.
 */
import { INSTALL_ID_HEADER } from '@moneta/shared';
import { describe, expect, it } from 'vitest';
import { LIMITS, RateLimiter } from '../src/limits';
import { MemoryCache } from '../src/cache';
import { createApp } from '../src/app';
import type { Env, KvLike } from '../src/env';
import { createMockFetch } from './mock-fetch';

class FakeKv implements KvLike {
  readonly store = new Map<string, string>();
  writes = 0;
  reads = 0;
  cacheTtls: Array<number | undefined> = [];

  async get(key: string, options?: { cacheTtl?: number }): Promise<string | null> {
    this.reads += 1;
    this.cacheTtls.push(options?.cacheTtl);
    return this.store.get(key) ?? null;
  }

  async put(key: string, value: string, _options?: { expirationTtl?: number }): Promise<void> {
    this.writes += 1;
    this.store.set(key, value);
  }
}

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

describe('RateLimiter', () => {
  it('allows up to the limit then refuses, per install id', async () => {
    const limiter = new RateLimiter(new FakeKv());
    const decisions = [];
    for (let i = 0; i < LIMITS.standard.limit + 1; i += 1) {
      decisions.push(await limiter.check('standard', { installId: 'install-a' }));
    }
    expect(decisions.slice(0, LIMITS.standard.limit).every((d) => d.allowed)).toBe(true);
    expect(decisions.at(-1)).toMatchObject({ allowed: false, remaining: 0, limitedBy: 'install-id' });
  });

  it('counts both keys for an allowed scan and keeps the install quota across IP changes', async () => {
    const kv = new FakeKv();
    const limiter = new RateLimiter(kv);
    for (let i = 0; i < LIMITS.scan.limit; i += 1) {
      expect((await limiter.check('scan', { installId: 'install-b', ip: `203.0.113.${i}` })).allowed).toBe(true);
      expect(kv.writes).toBe(2 * (i + 1));
    }
    expect(await limiter.check('scan', { installId: 'install-b', ip: '198.51.100.10' })).toMatchObject({
      allowed: false,
      limitedBy: 'install-id',
    });
    expect(kv.writes).toBe(2 * LIMITS.scan.limit);
    // A scan does not consume the general hourly budget, and vice versa.
    expect(await limiter.check('standard', { installId: 'install-b' })).toMatchObject({ allowed: true });
  });

  it('counts by IP for requests without an install id', async () => {
    const limiter = new RateLimiter(new FakeKv());
    const subject = { ip: '203.0.113.7' };
    for (let i = 0; i < LIMITS.standard.limit; i += 1) {
      expect((await limiter.check('standard', subject)).allowed).toBe(true);
    }
    expect(await limiter.check('standard', subject)).toMatchObject({ allowed: false, limitedBy: 'ip' });
    expect(await limiter.check('standard', { ip: '203.0.113.8' })).toMatchObject({ allowed: true });
  });

  it('resets when the window rolls over', async () => {
    let now = Date.parse('2026-12-08T10:00:00Z');
    const limiter = new RateLimiter(new FakeKv(), () => now);
    for (let i = 0; i < LIMITS.standard.limit; i += 1) await limiter.check('standard', { installId: 'i' });
    expect((await limiter.check('standard', { installId: 'i' })).allowed).toBe(false);

    now += HOUR + 1000;
    expect((await limiter.check('standard', { installId: 'i' })).allowed).toBe(true);
  });

  it('resets scans on the next day boundary', async () => {
    let now = Date.parse('2026-12-08T10:00:00Z');
    const limiter = new RateLimiter(new FakeKv(), () => now);
    for (let i = 0; i < LIMITS.scan.limit; i += 1) await limiter.check('scan', { installId: 'i' });
    expect((await limiter.check('scan', { installId: 'i' })).allowed).toBe(false);

    now += DAY;
    expect((await limiter.check('scan', { installId: 'i' })).allowed).toBe(true);
  });

  it('supports local use without a KV binding', async () => {
    const limiter = new RateLimiter(undefined);
    const decision = await limiter.check('scan', { installId: 'install-c' });
    expect(decision.allowed).toBe(true);
  });

  it('reports seconds until reset', async () => {
    const now = Date.parse('2026-12-08T10:30:00Z');
    const limiter = new RateLimiter(new FakeKv(), () => now);
    const decision = await limiter.check('standard', { installId: 'i' });
    // 10:30 → the hour window ends at 11:00 = 1800 s.
    expect(decision.resetSeconds).toBe(1800);
  });

  it('uses the edge cache TTL for counter reads', async () => {
    const kv = new FakeKv();
    await new RateLimiter(kv).check('standard', { installId: 'cached-install' });
    expect(kv.cacheTtls).toEqual([60]);
  });
});

describe('rate limit through the app', () => {
  it('requires KV for production data requests and keeps health available', async () => {
    const app = createApp({ env: { ENVIRONMENT: 'production' } });
    expect((await app.request('https://x.test/health')).status).toBe(200);
    const response = await app.request('https://x.test/catalog');
    expect(response.status).toBe(503);
    expect(await response.json()).toMatchObject({ error: { code: 'internal', retryable: true } });
  });

  it('answers 429 rate_limited + retryable + retry-after once the hourly budget is gone', async () => {
    const kv = new FakeKv();
    const mock = createMockFetch();
    const env: Env = { COINGECKO_API_KEY: 'test-key', RATE_LIMIT: kv };
    const app = createApp({ fetchImpl: mock.fetch, cache: new MemoryCache(), env });

    // Pre-fill the counter so we do not have to send 300 requests.
    const now = Date.now();
    const windowStart = Math.floor(now / 1000 / 3600) * 3600;
    await kv.put(`rl:standard:${windowStart}:ip:198.51.100.9`, String(LIMITS.standard.limit));

    const response = await app.request('https://x.test/catalog', { headers: { 'CF-Connecting-IP': '198.51.100.9' } }, {});
    expect(response.status).toBe(429);
    const body = (await response.json()) as { error: { code: string; retryable: boolean } };
    expect(body.error).toMatchObject({ code: 'rate_limited', retryable: true });
    expect(Number(response.headers.get('retry-after'))).toBeGreaterThan(0);
  });

  it('sets x-ratelimit-remaining and writes one counter with both headers present', async () => {
    const kv = new FakeKv();
    const env: Env = { COINGECKO_API_KEY: 'test-key', RATE_LIMIT: kv };
    const app = createApp({ fetchImpl: createMockFetch().fetch, cache: new MemoryCache(), env });
    const response = await app.request(
      'https://x.test/catalog',
      { headers: { [INSTALL_ID_HEADER]: 'install-x', 'CF-Connecting-IP': '198.51.100.10' } },
      {},
    );
    expect(response.status).toBe(200);
    expect(response.headers.get('x-ratelimit-remaining')).toBe(String(LIMITS.standard.limit - 1));
    expect(kv.writes).toBe(1);
  });

  it('returns before a slow KV write and keeps the write in waitUntil', async () => {
    class SlowPutKv extends FakeKv {
      started = false;
      private releasePut?: () => void;

      override async put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void> {
        this.started = true;
        await new Promise<void>((resolve) => {
          this.releasePut = resolve;
        });
        await super.put(key, value, options);
      }

      release(): void {
        this.releasePut?.();
      }
    }

    const kv = new SlowPutKv();
    const pending: Promise<void>[] = [];
    const app = createApp({
      fetchImpl: createMockFetch().fetch,
      cache: new MemoryCache(),
      env: { COINGECKO_API_KEY: 'test-key', RATE_LIMIT: kv },
    });
    const executionCtx = {
      waitUntil: (promise: Promise<void>) => {
        pending.push(promise);
      },
    } as unknown as ExecutionContext;
    const response = await app.request(
      'https://x.test/catalog',
      { headers: { [INSTALL_ID_HEADER]: 'slow-install' } },
      {},
      executionCtx,
    );
    expect(response.status).toBe(200);
    expect(kv.started).toBe(true);
    expect(pending).toHaveLength(1);
    kv.release();
    await Promise.all(pending);
  });

  it('skips the limiter for health, logos and Android association metadata', async () => {
    const kv = new FakeKv();
    const fingerprint = Array(32).fill('A1').join(':');
    const app = createApp({
      env: { ENVIRONMENT: 'production', RATE_LIMIT: kv, ANDROID_RELEASE_CERT_SHA256: fingerprint },
      fetchImpl: async () => new Response(new Uint8Array([1]), { headers: { 'content-type': 'image/png' } }),
    });
    expect((await app.request('https://x.test/health')).status).toBe(200);
    expect((await app.request('https://x.test/logos/1/small/a.png')).status).toBe(200);
    expect((await app.request('https://x.test/.well-known/assetlinks.json')).status).toBe(200);
    expect(kv.reads).toBe(0);
  });

  it('gives scans their own 30/day budget', async () => {
    const kv = new FakeKv();
    const env: Env = { COINGECKO_API_KEY: 'test-key', RATE_LIMIT: kv };
    const app = createApp({ fetchImpl: createMockFetch().fetch, cache: new MemoryCache(), env });

    const windowStart = Math.floor(Date.now() / 1000 / (24 * 3600)) * (24 * 3600);
    await kv.put(`rl:scan:${windowStart}:install-id:install-scan`, String(LIMITS.scan.limit));

    const response = await app.request(
      'https://x.test/scan',
      {
        method: 'POST',
        headers: { [INSTALL_ID_HEADER]: 'install-scan', 'content-type': 'application/json' },
        body: JSON.stringify({ imageBase64: 'aGVsbG8=', mimeType: 'image/jpeg', currency: 'usd' }),
      },
      {},
    );
    expect(response.status).toBe(429);
    expect(((await response.json()) as { error: { code: string } }).error.code).toBe('rate_limited');
  });

  it('rejects scans from one IP after 30 requests even when the install ID rotates', async () => {
    const kv = new FakeKv();
    const app = createApp({
      env: { RATE_LIMIT: kv },
      fetchImpl: createMockFetch().fetch,
      now: () => Date.parse('2026-12-13T10:00:00Z'),
    });
    const scan = (install: number) =>
      app.request('/scan', {
        method: 'POST',
        headers: {
          [INSTALL_ID_HEADER]: `rotating-install-${install}`,
          'CF-Connecting-IP': '198.51.100.10',
          'content-type': 'application/json',
        },
        // A bad body stops the route before inference once the limiter admits the request.
        body: '{}',
      });
    for (let i = 0; i < LIMITS.scan.limit; i += 1) {
      const response = await scan(i);
      expect(response.status).toBe(400);
      expect(response.headers.get('x-ratelimit-remaining')).toBe(String(LIMITS.scan.limit - i - 1));
    }
    expect(kv.writes).toBe(2 * LIMITS.scan.limit);

    const response = await scan(LIMITS.scan.limit);
    expect(response.status).toBe(429);
    expect(await response.json()).toMatchObject({ error: { code: 'rate_limited' } });
    expect(kv.writes).toBe(2 * LIMITS.scan.limit);
  });

  it('rejects an oversized body with 413 before the route runs', async () => {
    const env: Env = { COINGECKO_API_KEY: 'test-key' };
    const app = createApp({ fetchImpl: createMockFetch().fetch, cache: new MemoryCache(), env, rateLimit: false });
    const response = await app.request(
      'https://x.test/scan',
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ imageBase64: 'A'.repeat(1_600_000), mimeType: 'image/jpeg', currency: 'usd' }),
      },
      {},
    );
    expect(response.status).toBe(413);
    expect(((await response.json()) as { error: { code: string } }).error.code).toBe('image_too_large');
  });
});
