/**
 * Unit tests for the data-builder helpers (pure functions only — no network, no
 * filesystem), plus contract checks on the committed data files.
 *
 *   npx vitest run scripts/data
 */
import { describe, expect, it, vi } from 'vitest';
import { BUYABLE_MIN_LIQUIDITY_USD, CatalogEntry, EtfProfile } from '@moneta/shared';
import { createCoingeckoClient, fetchAssetUniverse } from './coingecko';
import { chunk, fetchJson, RateLimiter } from './http';
import { assetCoreName, isLeveragedEtf, namesMatch, normalizeName, normalizeSymbol, tokenCoreName } from './names';
import { inferIssuer } from './samples';
import aliases from '../../../data/aliases.json';
import themes from '../../../data/themes.json';
import catalog from '../../../data/catalog.json';
import etfProfiles from '../../../data/etf_profiles.json';
import photos from '../../../data/eval/photos.json';
import universe from '../../../docs/samples/rwas_universe.json';

const universeIds = new Set((universe as Array<{ id: string }>).map((entry) => entry.id));

describe('names', () => {
  it('strips issuer boilerplate so tokens map back to assets', () => {
    expect(tokenCoreName('NVIDIA xStock')).toBe('nvidia');
    expect(tokenCoreName('Netflix - Securitize')).toBe('netflix');
    expect(tokenCoreName('Nvidia - Backpack Securities')).toBe('nvidia');
    expect(tokenCoreName('Palantir Technologies (Ondo Tokenized)')).toBe('palantir technologies');
  });

  it('strips share-class and ADR suffixes from asset names', () => {
    expect(assetCoreName('Alphabet Class A')).toBe('alphabet');
    expect(assetCoreName('SK Hynix - ADR')).toBe('sk hynix');
    expect(assetCoreName('Anthropic (Pre-IPO)')).toBe('anthropic');
  });

  it('matches issuer token names to asset names', () => {
    expect(namesMatch('NVIDIA xStock', 'Nvidia')).toBe(true);
    expect(namesMatch('Netflix - Securitize', 'Netflix')).toBe(true);
    expect(namesMatch('SanDisk Corporation xStock', 'SanDisk')).toBe(true);
    expect(namesMatch('NVIDIA xStock', 'Microsoft')).toBe(false);
    // names shorter than 4 characters never prefix-match ("Sea" vs "Seagate")
    expect(namesMatch('Sea', 'Sea Limited')).toBe(false);
    expect(namesMatch('Sea', 'Seagate')).toBe(false);
  });

  it('normalises names and symbols', () => {
    expect(normalizeName("McDonald's")).toBe('mcdonalds');
    expect(normalizeName('Johnson & Johnson')).toBe('johnson and johnson');
    expect(normalizeSymbol(' brk.b ')).toBe('BRK.B');
  });

  it('distinguishes inverse and leveraged ETFs from short-duration funds', () => {
    expect(isLeveragedEtf('Invesco Short Term Treasury ETF')).toBe(false);
    expect(isLeveragedEtf('AB Ultra Short Income ETF')).toBe(false);
    expect(isLeveragedEtf('ProShares Short QQQ')).toBe(true);
    expect(isLeveragedEtf('ProShares Ultra VIX Short-Term Futures ETF')).toBe(true);
    expect(isLeveragedEtf('Direxion Daily Semi Bull 3X ETF')).toBe(true);
  });
});

describe('issuer inference', () => {
  it('recognises every issuer that appears in the sample data', () => {
    expect(inferIssuer('nvidia-xstock')).toBe('xStocks');
    expect(inferIssuer('spacex-xstocks')).toBe('xStocks');
    expect(inferIssuer('nvidia-ondo-tokenized-stock')).toBe('Ondo Finance');
    expect(inferIssuer('nvidia-backpack-securities')).toBe('Backpack Securities');
    expect(inferIssuer('netflix-securitize-tokenized-stock')).toBe('Securitize');
    expect(inferIssuer('unknown-token')).toBe('Unknown issuer');
  });
});

describe('http helpers', () => {
  it('chunks arrays without losing items', () => {
    expect(chunk([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
    expect(chunk([], 30)).toEqual([]);
  });

  it('throttles to the configured rate', async () => {
    const slept: number[] = [];
    const limiter = new RateLimiter(60, async (ms) => {
      slept.push(ms);
    });
    await limiter.take();
    expect(slept.length).toBe(0); // the first request never waits
    await limiter.take();
    expect(slept.length).toBe(1); // 60/min → one second apart
    expect(slept[0]).toBeGreaterThan(0);
  });

  it('retains authentication and counts each attempt when CoinGecko sends a 429', async () => {
    const fetch = vi.fn<typeof globalThis.fetch>()
      .mockResolvedValueOnce(new Response(null, { status: 429, headers: { 'Retry-After': '2' } }))
      .mockResolvedValueOnce(Response.json([]));
    const take = vi.spyOn(RateLimiter.prototype, 'take').mockResolvedValue();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.stubGlobal('fetch', fetch);
    vi.useFakeTimers();
    try {
      const client = createCoingeckoClient({ apiKey: 'fixture-credential' });
      const pending = client.markets('stock', 1, 250);
      await vi.advanceTimersByTimeAsync(1_999);
      expect(fetch).toHaveBeenCalledTimes(1);
      await vi.advanceTimersByTimeAsync(1);
      await expect(pending).resolves.toEqual([]);
      expect(client.calls).toEqual({ markets: 2, details: 0, onchain: 0 });
      expect(take).toHaveBeenCalledTimes(2);
      for (const [, init] of fetch.mock.calls) {
        expect(new Headers(init?.headers).get('x-cg-pro-api-key')).toBe('fixture-credential');
      }
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('retry 1/4 in 2000ms'));
    } finally {
      vi.useRealTimers();
      vi.unstubAllGlobals();
      vi.restoreAllMocks();
    }
  });

  it('keeps credential-like content from an upstream error out of logs', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('reflected-credential', { status: 401 })));
    try {
      await expect(fetchJson('https://example.test/?key=fixture-credential', {
        limiter: new RateLimiter(300),
        label: 'fixture endpoint',
      })).rejects.toThrow(/^HTTP 401 from fixture endpoint$/);
      expect(warn).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
      vi.restoreAllMocks();
    }
  });
});

describe('CoinGecko market pagination', () => {
  it('fetches beyond two full stock pages', async () => {
    const client = createCoingeckoClient();
    const markets = vi.spyOn(client, 'markets').mockImplementation(async (_type, page) => {
      const ids = page <= 2 ? [`company-${page}-a`, `company-${page}-b`] : ['company-3'];
      return ids.map((id) => ({ id, name: id, symbol: id, asset_type: 'stock' }));
    });
    const universe = await fetchAssetUniverse(client, { types: ['stock'], perPage: 2 });
    expect(universe).toHaveLength(5);
    expect(markets.mock.calls).toEqual([['stock', 1, 2], ['stock', 2, 2], ['stock', 3, 2]]);
  });
});

describe('data/catalog.json', () => {
  const entries = catalog as unknown as Array<Record<string, unknown>>;

  it('validates against the shared contract', () => {
    for (const entry of entries) {
      const parsed = CatalogEntry.safeParse(entry);
      expect(parsed.success, `${entry.id}: ${JSON.stringify(parsed.error?.issues)}`).toBe(true);
    }
  });

  it('has unique ids and uppercase symbols', () => {
    const ids = entries.map((entry) => entry.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const entry of entries) expect(entry.symbol).toBe(String(entry.symbol).toUpperCase());
  });

  it('marks buyable listings at the shared threshold', () => {
    for (const entry of entries) {
      const solana = entry.solana as { liquidityUsd: number; buyable: boolean } | null;
      if (!solana) continue;
      expect(solana.buyable).toBe(solana.liquidityUsd >= BUYABLE_MIN_LIQUIDITY_USD);
    }
  });

  it('only flags ETFs as leveraged', () => {
    for (const entry of entries) {
      if (entry.leveraged !== undefined) expect(entry.type).toBe('etf');
    }
  });

  it('exposes at least one buyable asset for the demo', () => {
    const buyable = entries.filter((entry) => (entry.solana as { buyable?: boolean } | null)?.buyable);
    expect(buyable.length).toBeGreaterThan(0);
  });
});

describe('data/aliases.json', () => {
  const map = aliases as Record<string, string>;

  it('is non-trivial', () => {
    expect(Object.keys(map).length).toBeGreaterThanOrEqual(150);
  });

  it('points only at known asset ids', () => {
    const known = new Set([...universeIds, ...(catalog as Array<{ id: string }>).map((entry) => entry.id)]);
    for (const [alias, id] of Object.entries(map)) {
      expect(known.has(id), `"${alias}" → "${id}"`).toBe(true);
    }
  });

  it('has no keys that collide after normalisation', () => {
    const seen = new Map<string, string>();
    for (const key of Object.keys(map)) {
      const norm = normalizeName(key);
      expect(seen.has(norm), `"${key}" collides with "${seen.get(norm)}"`).toBe(false);
      seen.set(norm, key);
    }
  });
});

describe('data/themes.json', () => {
  const list = themes as Array<{ theme: string; keywords: string[]; assetIds: string[] }>;

  it('has ~15 themes with keywords and valid ids', () => {
    expect(list.length).toBeGreaterThanOrEqual(12);
    const known = new Set([...universeIds, ...(catalog as Array<{ id: string }>).map((entry) => entry.id)]);
    for (const theme of list) {
      expect(theme.keywords.length).toBeGreaterThan(0);
      expect(theme.assetIds.length).toBeGreaterThan(0);
      for (const id of theme.assetIds) expect(known.has(id), `${theme.theme} → ${id}`).toBe(true);
    }
  });

  it('keeps a broad-market fallback theme', () => {
    const fallback = list.find((theme) => theme.theme === 'no-brand-fallback');
    expect(fallback?.assetIds).toContain('spdr-s-p-500-etf-trust');
  });
});

describe('data/etf_profiles.json', () => {
  const profiles = etfProfiles as Record<string, unknown>;

  it('validates every profile against the shared contract', () => {
    for (const [id, profile] of Object.entries(profiles)) {
      const parsed = EtfProfile.safeParse(profile);
      expect(parsed.success, `${id}: ${JSON.stringify(parsed.error?.issues)}`).toBe(true);
    }
  });

  it('sorts sector and holding weights as fractions', () => {
    for (const profile of Object.values(profiles) as Array<{
      sectors: Array<{ weight: number }>;
      holdings: Array<{ weight: number }>;
    }>) {
      for (const sector of profile.sectors) {
        expect(sector.weight).toBeGreaterThanOrEqual(0);
        expect(sector.weight).toBeLessThanOrEqual(1);
      }
      for (const holding of profile.holdings) {
        expect(holding.weight).toBeGreaterThanOrEqual(0);
        expect(holding.weight).toBeLessThanOrEqual(1);
      }
    }
  });
});

describe('data/eval/photos.json', () => {
  const list = photos as Array<{ id: string; expectedAssetIds: string[]; license: string; sourceUrl: string }>;

  it('has 30 scenes with unique ids, a license and known expected ids', () => {
    expect(list.length).toBe(30);
    expect(new Set(list.map((photo) => photo.id)).size).toBe(30);
    for (const photo of list) {
      expect(photo.license.trim().length).toBeGreaterThan(0);
      expect(photo.sourceUrl.startsWith('https://')).toBe(true);
      for (const id of photo.expectedAssetIds) expect(universeIds.has(id), `${photo.id} → ${id}`).toBe(true);
    }
  });

  it('includes brand-free scenes so the fallback path is exercised', () => {
    expect(list.filter((photo) => photo.expectedAssetIds.length === 0).length).toBeGreaterThanOrEqual(3);
  });
});
