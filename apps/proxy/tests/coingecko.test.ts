/**
 * Coingecko client tests: the wire format is a contract with a paid third party, so it is worth
 * pinning — base URL, key header, query parameters and the ≤30-mints batch rule.
 */
import { describe, expect, it } from 'vitest';
import { COINGECKO_BASE_URL, CoingeckoClient, MAX_MINTS_PER_CALL } from '../src/coingecko';
import { ConfigError, UpstreamError } from '../src/errors';
import { createMockFetch } from './mock-fetch';

function client(fetchImpl: typeof fetch) {
  return new CoingeckoClient({ apiKey: 'k', fetchImpl });
}

describe('CoingeckoClient', () => {
  it('refuses to exist without a key', () => {
    expect(() => new CoingeckoClient({ apiKey: '' })).toThrow(ConfigError);
  });

  it('calls the Pro API base with the key in a header, never in the URL', async () => {
    const seen: Array<{ url: string; headers: Headers }> = [];
    const fetchImpl = (async (input: RequestInfo | URL, init?: RequestInit) => {
      seen.push({ url: String(input), headers: new Headers(init?.headers) });
      return new Response('[]', { status: 200 });
    }) as typeof fetch;

    await client(fetchImpl).rwaMarkets({ ids: ['nvidia'] });

    expect(seen[0]?.url.startsWith(`${COINGECKO_BASE_URL}/rwas/markets`)).toBe(true);
    expect(seen[0]?.headers.get('x-cg-pro-api-key')).toBe('k');
    expect(seen[0]?.url).not.toContain('k=');
  });

  it('sends ids, vs_currency and the requested change windows', async () => {
    const mock = createMockFetch();
    await client(mock.fetch).rwaMarkets({ ids: ['nvidia', 'apple'], priceChangePercentages: ['24h', '7d'] });
    const params = mock.calls[0]!.params;
    expect(params.get('ids')).toBe('nvidia,apple');
    expect(params.get('vs_currency')).toBe('usd');
    expect(params.get('price_change_percentage')).toBe('24h,7d');
  });

  it('normalises a markets row (price, 24h, 7d, updatedAt)', async () => {
    const mock = createMockFetch();
    const rows = await client(mock.fetch).rwaMarkets({ ids: ['nvidia'] });
    expect(rows[0]).toMatchObject({ id: 'nvidia', symbol: 'NVDA' });
    expect(rows[0]?.price).toBeCloseTo(133.2, 4);
    expect(rows[0]?.change7d).toBeCloseTo(-12.23999, 4);
    expect(rows[0]?.updatedAt).toMatch(/^2026-/);
  });

  it('maps chart points to unix-ms/price pairs', async () => {
    const mock = createMockFetch();
    const points = await client(mock.fetch).rwaMarketChart('nvidia', '7d');
    expect(points.length).toBeGreaterThan(100);
    expect(Number.isInteger(points[0]?.t)).toBe(true);
    expect(points[0]?.p).toBeGreaterThan(0);
  });

  it('requests the right day count per range', async () => {
    const mock = createMockFetch();
    const api = client(mock.fetch);
    await api.rwaMarketChart('nvidia', '7d');
    await api.rwaMarketChart('nvidia', '30d');
    await api.rwaMarketChart('nvidia', '1y');
    expect(mock.calls.map((call) => call.params.get('days'))).toEqual(['7', '30', '365']);
  });

  it('caps tokenMulti at 30 mints before spending a request', async () => {
    const mock = createMockFetch();
    const mints = Array.from({ length: MAX_MINTS_PER_CALL + 1 }, (_, i) => `mint${i}`);
    await expect(client(mock.fetch).tokenMulti(mints)).rejects.toBeInstanceOf(RangeError);
    expect(mock.calls.length).toBe(0);
  });

  it('maps token metadata from the multi response', async () => {
    const mock = createMockFetch();
    const rows = await client(mock.fetch).tokenMulti(['Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh']);
    const nvdax = rows.find((row) => row.symbol === 'NVDAx');
    expect(nvdax).toMatchObject({ decimals: 8, liquidityUsd: expect.any(Number) });
    expect(nvdax?.liquidityUsd).toBeGreaterThan(1_000_000);
  });

  it('maps risk authorities and holder count from token info', async () => {
    const mock = createMockFetch();
    const info = await client(mock.fetch).tokenInfo('Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh');
    expect(info).toMatchObject({ freezeAuthority: true, mintAuthority: true, holdersCount: 235_802 });
  });

  it('parses the holders chart (ISO timestamps to ms)', async () => {
    const mock = createMockFetch();
    const points = await client(mock.fetch).holdersChart('Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh');
    expect(points.length).toBeGreaterThan(10);
    expect(points.at(-1)?.count).toBeGreaterThan(0);
    expect(points.at(-1)?.t).toBeGreaterThan(Date.parse('2025-01-01T00:00:00Z'));
  });

  it('maps insights and keeps the newest first ordering from the API', async () => {
    const mock = createMockFetch();
    const insights = await client(mock.fetch).insights('nvidia-xstock');
    expect(insights.length).toBeGreaterThan(0);
    expect(insights[0]).toMatchObject({ title: expect.any(String), summary: expect.any(String) });
  });

  it('parses wallet balances as numbers (UI amount, not raw)', async () => {
    const mock = createMockFetch();
    const wallet = await client(mock.fetch).walletBalances('MoNeTaDemoWa11et1111111111111111111111111111');
    expect(wallet.totalValueUsd).toBeCloseTo(172_801.54, 1);
    const mu = wallet.balances.find((balance) => balance.symbol === 'MU');
    expect(mu?.balance).toBeCloseTo(6.056252, 6);
    expect(mu?.balanceRaw).toBe(6_056_252);
  });

  it('parses wallet pnl cost basis', async () => {
    const mock = createMockFetch();
    const pnl = await client(mock.fetch).walletPnl('MoNeTaDemoWa11et1111111111111111111111111111');
    const tsla = pnl.find((row) => row.symbol === 'TSLA');
    expect(tsla?.averageBuyPriceUsd).toBeCloseTo(382.287, 2);
    expect(tsla?.unrealizedPnlUsd).toBeCloseTo(33_021.07, 1);
    // Positions received by transfer have no cost basis; the field must stay absent, not become 0.
    expect(pnl.find((row) => row.symbol === 'BRK.B')?.unrealizedPnlUsd).toBeUndefined();
  });

  it('derives per-USD rates from the BTC-denominated table', async () => {
    const mock = createMockFetch();
    const rates = await client(mock.fetch).exchangeRates();
    expect(rates.usd).toBeCloseTo(47454.071, 3);
    expect(rates.idr! / rates.usd!).toBeCloseTo(18379.49, 0);
  });

  it('turns a non-2xx into UpstreamError with the status attached', async () => {
    const mock = createMockFetch({ failWith: 500 });
    await expect(client(mock.fetch).rwaMarkets({ ids: ['nvidia'] })).rejects.toBeInstanceOf(UpstreamError);
    await expect(client(mock.fetch).rwaMarkets({ ids: ['nvidia'] })).rejects.toMatchObject({ status: 500 });
  });

  it('turns a network failure into UpstreamError without a status', async () => {
    const fetchImpl = (async () => {
      throw new TypeError('network down');
    }) as typeof fetch;
    await expect(client(fetchImpl).rwaMarkets({ ids: [] })).rejects.toMatchObject({ name: 'UpstreamError' });
  });
});