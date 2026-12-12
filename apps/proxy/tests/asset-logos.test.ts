import { CatalogResponse } from '@moneta/shared';
import { describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app';
import { logoPathFor } from '../src/routes/logo';

const cdnImage = 'https://coin-images.coingecko.com/coins/images/123/large/apple.png?1700000000';
const logoPath = '/logos/123/large/apple.png?1700000000';

describe('asset logo delivery', () => {
  it('adds a Moneta logo path using the existing market batch', async () => {
    const fetchImpl = vi.fn(async (input: RequestInfo | URL) => {
      const url = new URL(input instanceof Request ? input.url : input);
      if (url.pathname.endsWith('/rwas/markets')) {
        return Response.json([
          { id: 'apple', symbol: 'AAPL', image: cdnImage, tokenized_market_data: { current_price: 200 } },
        ]);
      }
      return Response.json({ data: [] });
    });
    const app = createApp({ rateLimit: false, fetchImpl, env: { COINGECKO_API_KEY: 'fixture' } });
    const result = await app.request('/catalog');
    expect(result.status).toBe(200);
    const catalog = CatalogResponse.parse(await result.json()).data;
    expect(catalog.find((entry) => entry.id === 'apple')?.logoPath).toBe(logoPath);
    expect(fetchImpl.mock.calls.filter(([input]) => String(input).includes('/rwas/markets'))).toHaveLength(1);
  });

  it('serves an image from the fixed CDN and excludes unsupported source URLs', async () => {
    expect(logoPathFor(cdnImage)).toBe(logoPath);
    expect(logoPathFor('https://images.example.com/coins/images/123/large/apple.png')).toBeUndefined();
    expect(logoPathFor('https://coin-images.coingecko.com/coins/images/123/large/apple.svg')).toBeUndefined();

    const fetchImpl = vi.fn(async () => new Response('image', { headers: { 'content-type': 'image/png' } }));
    const app = createApp({ fetchImpl, env: { ENVIRONMENT: 'production' } });
    const result = await app.request(logoPath);
    expect(result.status).toBe(200);
    expect(result.headers.get('content-type')).toBe('image/png');
    expect(result.headers.get('cache-control')).toContain('max-age');
    expect(fetchImpl).toHaveBeenCalledWith(cdnImage, expect.objectContaining({ redirect: 'manual' }));
    expect((await app.request('/catalog')).status).toBe(503);
  });

  it('rejects a CDN redirect without fetching the destination', async () => {
    const fetchImpl = vi.fn(async () => Response.redirect('https://example.com/logo.png'));
    const app = createApp({ fetchImpl });
    expect((await app.request(logoPath)).status).toBe(404);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });
});
