/**
 * Rate limits: 30 scans/day, 300 other calls/hour, per install id **and** per IP.
 *
 * The limiter is tested at the unit level with a fake KV (so window math and the both-subjects rule
 * are explicit) and end to end through the app (so the 429 body and `retry-after` are contractual).
 */
import { INSTALL_ID_HEADER } from '@moneta/shared';
import { describe, expect, it } from 'vitest';
import { LIMITS, RateLimiter } from '../src/limits';
import { MemoryCache } from '../src/cache';
import { createApp } from '../src/app';
import type { KvLike } from '../src/env';
import type { Env } from '../src/env';
import { createMockFetch } from './mock-fetch';

class FakeKv implements KvLike {
  readonly store = new Map<string, string>();

  async get(key: string): Promise<string | null> {
    return this.store.get(key) ?? null;
  }

  async put(key: string, value: string): Promise<void> {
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

  it('counts scans against a separate, stricter bucket', async () => {
    const limiter = new RateLimiter(new FakeKv());
    for (let i = 0; i < LIMITS.scan.limit; i += 1) {
      expect((await limiter.check('scan', { installId: 'install-b' })).allowed).toBe(true);
    }
    expect(await limiter.check('scan', { installId: 'install-b' })).toMatchObject({ allowed: false });
    // A scan does not consume the general hourly budget, and vice versa.
    expect(await limiter.check('standard', { installId: 'install-b' })).toMatchObject({ allowed: true });
  });

  it('counts per IP even when the install id rotates', async () => {
    const limiter = new RateLimiter(new FakeKv());
    let last = { allowed: true } as { allowed: boolean };
    for (let i = 0; i < LIMITS.standard.limit + 1; i += 1) {
      last = await limiter.check('standard', { installId: `install-${i}`, ip: '203.0.113.7' });
    }
    expect(last.allowed).toBe(false);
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

    const response = await app.request('https://x.test/health', { headers: { 'CF-Connecting-IP': '198.51.100.9' } }, {});
    expect(response.status).toBe(429);
    const body = (await response.json()) as { error: { code: string; retryable: boolean } };
    expect(body.error).toMatchObject({ code: 'rate_limited', retryable: true });
    expect(Number(response.headers.get('retry-after'))).toBeGreaterThan(0);
  });

  it('sets x-ratelimit-remaining on an allowed request', async () => {
    const env: Env = { COINGECKO_API_KEY: 'test-key', RATE_LIMIT: new FakeKv() };
    const app = createApp({ fetchImpl: createMockFetch().fetch, cache: new MemoryCache(), env });
    const response = await app.request(
      'https://x.test/health',
      { headers: { [INSTALL_ID_HEADER]: 'install-x', 'CF-Connecting-IP': '198.51.100.10' } },
      {},
    );
    expect(response.status).toBe(200);
    expect(response.headers.get('x-ratelimit-remaining')).toBe(String(LIMITS.standard.limit - 1));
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
