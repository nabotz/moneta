import { PulseResponse } from '@moneta/shared';
import { describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app';
import { MemoryCache } from '../src/cache';

const updatedAt = '2026-12-12T09:00:00Z';
const market = (id: string, change7d?: number) => ({
  id,
  tokenized_market_data: {
    current_price: 200,
    price_change_percentage_7d_in_currency: change7d,
    last_updated: updatedAt,
  },
});

describe('/pulse', () => {
  const env = { COINGECKO_API_KEY: 'fixture', ENVIRONMENT: 'production' as const };

  it('bounds inputs and rejects invalid or repeated parameters before upstream work', async () => {
    const fetchImpl = vi.fn();
    const app = createApp({ env, fetchImpl });
    for (const query of ['', '?ids=apple,,nvidia', '?ids=apple&ids=nvidia', '?ids=' + Array(11).fill('apple').join(',')]) {
      expect((await app.request('/pulse' + query)).status).toBe(400);
    }
    expect(await (await app.request('/pulse?ids=missing')).json()).toMatchObject({ data: [] });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('reuses the cached market snapshot for distinct sets and leaves the KV limiter out of pulse', async () => {
    const fetchImpl = vi.fn(async () => Response.json([market('apple', -6.5), market('nvidia'), market('broadcom', 8)]));
    const app = createApp({ env, cache: new MemoryCache(), fetchImpl });
    const a = await app.request('/pulse?ids=broadcom,nvidia,apple,apple');
    const b = await app.request('/pulse?ids=apple');
    expect(PulseResponse.parse(await a.json()).data).toEqual([
      { assetId: 'apple', change7d: -6.5, price: 200, currency: 'usd', updatedAt },
      { assetId: 'broadcom', change7d: 8, price: 200, currency: 'usd', updatedAt },
    ]);
    expect(PulseResponse.parse(await b.json()).data).toHaveLength(1);
    expect(PulseResponse.parse(await (await app.request('/pulse?ids=broadcom')).json()).data).toHaveLength(1);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect((await app.request('/catalog')).status).toBe(503);
  });

  it('flags a stale market snapshot on upstream failure and keeps its timestamp', async () => {
    const cache = new MemoryCache();
    await cache.write('pulse:v1:usd', [{ assetId: 'apple', change7d: 2, price: 200, currency: 'usd', updatedAt }], 0);
    const fetchImpl = vi.fn(async () => new Response(null, { status: 503 }));
    const app = createApp({ env, cache, fetchImpl });
    const { data, meta } = PulseResponse.parse(await (await app.request('/pulse?ids=apple')).json());
    expect(meta.stale).toBe(true);
    expect(data[0]?.updatedAt).toBe(updatedAt);
    expect(PulseResponse.parse(await (await app.request('/pulse?ids=apple')).json()).meta.stale).toBe(true);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });
});
