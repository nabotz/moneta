/**
 * Coingecko clients used by the builders — Pro API when a key is present, the
 * public demo API otherwise (no key, stricter limits, no `/onchain`).
 *
 * Every response is cached on disk so a rerun only fetches what is missing and
 * an interrupted daily refresh can resume:
 *   data/raw/rwas_asset_index.json        — the paged `/rwas/markets` universe
 *   data/raw/rwas_details/<id>.json       — `/rwas/{id}?tokens=true` per asset
 *   data/raw/onchain_tokens_multi/<hash>.json — 30-mint `/onchain/...` batches
 */
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { chunk, fetchJson, RateLimiter } from './http';
import { PATHS, log, readJsonIfExists, writeJson } from './io';
import type { RawAssetDetail, RawMarket, RawOnchainToken } from './samples';

export type CoingeckoClient = {
  /** True when requests go to the Pro API with a key. */
  pro: boolean;
  calls: Record<RequestKind, number>;
  /** GET `/rwas/markets` for one page of one asset type. */
  markets: (type: string, page: number, perPage: number) => Promise<RawMarket[]>;
  /** GET `/rwas/{id}?tokens=true`. */
  assetDetail: (id: string) => Promise<RawAssetDetail>;
  /** GET `/onchain/networks/solana/tokens/multi/{mints}` (30 max). */
  solanaTokens: (mints: string[]) => Promise<RawOnchainToken[]>;
};

type RequestKind = 'markets' | 'details' | 'onchain';

export type ClientOptions = {
  apiKey?: string;
  /** Maximum requests per minute across CoinGecko endpoints. */
  perMinute?: number;
  /** Additional requests-per-minute limit for `/onchain/*`. */
  onchainPerMinute?: number;
  /** Use the local caches, never the network. */
  offline?: boolean;
  /** Replace cached asset details and liquidity with new responses. */
  refresh?: boolean;
  /** `data/raw` prefix override (tests). */
  rawDir?: string;
};

const PUBLIC_BASE = 'https://api.coingecko.com/api/v3';
const PRO_BASE = 'https://pro-api.coingecko.com/api/v3';
const MAX_REQUESTS_PER_MINUTE = 300;

function rateLimit(value: number): number {
  if (!Number.isInteger(value) || value < 1 || value > MAX_REQUESTS_PER_MINUTE) {
    throw new Error(`CoinGecko request rates must be integers between 1 and ${MAX_REQUESTS_PER_MINUTE}`);
  }
  return value;
}

function hashKey(value: string): string {
  return createHash('sha1').update(value).digest('hex').slice(0, 16);
}

export function createCoingeckoClient(options: ClientOptions = {}): CoingeckoClient {
  const apiKey = options.apiKey?.trim();
  const pro = Boolean(apiKey);
  const base = pro ? PRO_BASE : PUBLIC_BASE;
  const headers: Record<string, string> = { accept: 'application/json' };
  if (pro && apiKey) headers['x-cg-pro-api-key'] = apiKey;
  const limiter = new RateLimiter(rateLimit(options.perMinute ?? 240));
  const onchainLimiter = new RateLimiter(rateLimit(options.onchainPerMinute ?? 180));
  const calls = { markets: 0, details: 0, onchain: 0 };

  const rawDir = options.rawDir ?? PATHS.raw;
  const detailsDir = join(rawDir, 'rwas_details');
  const onchainDir = join(rawDir, 'onchain_tokens_multi');

  function get<T>(url: string, kind: RequestKind, label: string): Promise<T> {
    return fetchJson<T>(url, {
      headers,
      limiter,
      label,
      beforeAttempt: kind === 'onchain' ? () => onchainLimiter.take() : undefined,
      onAttempt: () => { calls[kind] += 1; },
    });
  }

  return {
    pro,
    calls,
    async markets(type, page, perPage) {
      const url = `${base}/rwas/markets?asset_type=${type}&per_page=${perPage}&page=${page}`;
      const rows = await get<RawMarket[]>(url, 'markets', 'CoinGecko /rwas/markets');
      if (!Array.isArray(rows)) throw new Error(`unexpected /rwas/markets body for ${type} page ${page}`);
      return rows;
    },

    async assetDetail(id) {
      const cachePath = join(detailsDir, `${id.replace(/[^a-zA-Z0-9._-]/g, '_')}.json`);
      const cached = options.refresh && !options.offline ? null : await readJsonIfExists<RawAssetDetail>(cachePath);
      if (cached?.id === id && Array.isArray(cached.tokens)) return cached;
      if (options.offline) throw new Error(`offline: no valid cached detail for ${id}`);
      const url = `${base}/rwas/${encodeURIComponent(id)}?tokens=true`;
      const detail = await get<RawAssetDetail>(url, 'details', 'CoinGecko /rwas/{id}');
      if (detail?.id !== id || !Array.isArray(detail.tokens)) throw new Error('invalid CoinGecko asset detail');
      await writeJson(cachePath, detail);
      return detail;
    },

    async solanaTokens(mints) {
      const unique = [...new Set(mints)].filter(Boolean);
      const out: RawOnchainToken[] = [];
      for (const group of chunk(unique, 30)) {
        const cachePath = join(onchainDir, `${hashKey(group.join(','))}.json`);
        const cached = options.refresh && !options.offline ? null : await readJsonIfExists<RawOnchainToken[]>(cachePath);
        if (Array.isArray(cached)) {
          out.push(...cached);
          continue;
        }
        if (options.offline) throw new Error(`offline: no valid cached onchain batch ${cachePath}`);
        const url = `${base}/onchain/networks/solana/tokens/multi/${group.join(',')}`;
        const body = await get<{ data?: RawOnchainToken[] }>(url, 'onchain', 'CoinGecko onchain tokens/multi');
        if (!Array.isArray(body?.data)) throw new Error('invalid CoinGecko onchain token batch');
        const rows = body.data;
        await writeJson(cachePath, rows);
        out.push(...rows);
      }
      return out;
    },
  };
}

/** Fetch the full `/rwas/markets` universe (all pages) for every asset type. */
export async function fetchAssetUniverse(
  client: CoingeckoClient,
  options: { types?: string[]; perPage?: number } = {},
): Promise<RawMarket[]> {
  const types = options.types ?? ['stock', 'etf', 'commodity'];
  const perPage = options.perPage ?? 250;
  const out: RawMarket[] = [];
  const seen = new Set<string>();

  for (const type of types) {
    for (let page = 1; ; page++) {
      const rows = await client.markets(type, page, perPage);
      let added = 0;
      for (const row of rows) {
        if (seen.has(row.id)) continue;
        seen.add(row.id);
        out.push(row);
        added += 1;
      }
      log.info(`${type} page ${page}: ${rows.length} rows (${added} new)`);
      if (rows.length < perPage) break;
      if (added === 0) throw new Error(`CoinGecko repeated a full ${type} page at page ${page}`);
    }
  }
  return out;
}
