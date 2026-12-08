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
import { URL } from 'node:url';
import { chunk, fetchJson } from './http';
import { PATHS, log, readJsonIfExists, writeJson } from './io';
import type { RawAssetDetail, RawMarket, RawOnchainToken } from './samples';

export type CoingeckoClient = {
  /** True when requests go to the Pro API with a key. */
  pro: boolean;
  /** GET `/rwas/markets` for one page of one asset type. */
  markets: (type: string, page: number, perPage: number) => Promise<RawMarket[]>;
  /** GET `/rwas/{id}?tokens=true`. */
  assetDetail: (id: string) => Promise<RawAssetDetail>;
  /** GET `/onchain/networks/solana/tokens/multi/{mints}` (30 max). */
  solanaTokens: (mints: string[]) => Promise<RawOnchainToken[]>;
};

export type ClientOptions = {
  apiKey?: string;
  /** Requests per minute for `/rwas/*`. */
  perMinute?: number;
  /** Requests per minute for `/onchain/*` (separate quota bucket). */
  onchainPerMinute?: number;
  /** Use the local caches, never the network. */
  offline?: boolean;
  /** `data/raw` prefix override (tests). */
  rawDir?: string;
};

const PUBLIC_BASE = 'https://api.coingecko.com/api/v3';
const PRO_BASE = 'https://pro-api.coingecko.com/api/v3';

function hashKey(value: string): string {
  return createHash('sha1').update(value).digest('hex').slice(0, 16);
}

export function createCoingeckoClient(options: ClientOptions = {}): CoingeckoClient {
  const apiKey = options.apiKey?.trim();
  const pro = Boolean(apiKey);
  const base = pro ? PRO_BASE : PUBLIC_BASE;
  const headers: Record<string, string> = { accept: 'application/json' };
  if (pro && apiKey) headers['x-cg-pro-api-key'] = apiKey;

  const rawDir = options.rawDir ?? PATHS.raw;
  const detailsDir = join(rawDir, 'rwas_details');
  const onchainDir = join(rawDir, 'onchain_tokens_multi');

  async function get<T>(url: string, label: string, perMinute: number): Promise<T> {
    const res = await fetch(url, { headers });
    const text = await res.text();
    if (!res.ok) {
      const retryable = res.status === 429 || res.status >= 500;
      if (!retryable) throw new Error(`HTTP ${res.status} ${url}: ${text.slice(0, 200)}`);
      // Reuse the shared retry policy for transient failures.
      return fetchJson<T>(url, { perMinute, label });
    }
    void perMinute;
    return JSON.parse(text) as T;
  }

  return {
    pro,
    async markets(type, page, perPage) {
      const url = `${base}/rwas/markets?asset_type=${type}&per_page=${perPage}&page=${page}`;
      const rows = await get<RawMarket[]>(url, 'rwas/markets', options.perMinute ?? 240);
      if (!Array.isArray(rows)) throw new Error(`unexpected /rwas/markets body for ${type} page ${page}`);
      return rows;
    },

    async assetDetail(id) {
      const cachePath = join(detailsDir, `${id.replace(/[^a-zA-Z0-9._-]/g, '_')}.json`);
      if (options.offline) {
        const cached = await readJsonIfExists<RawAssetDetail>(cachePath);
        if (cached) return cached;
        throw new Error(`offline: no cached detail for ${id}`);
      }
      const cached = await readJsonIfExists<RawAssetDetail>(cachePath);
      if (cached?.tokens) return cached;
      const url = `${base}/rwas/${encodeURIComponent(id)}?tokens=true`;
      const detail = await get<RawAssetDetail>(url, 'rwas/{id}', options.perMinute ?? 240);
      await writeJson(cachePath, detail);
      return detail;
    },

    async solanaTokens(mints) {
      const unique = [...new Set(mints)].filter(Boolean);
      const out: RawOnchainToken[] = [];
      for (const group of chunk(unique, 30)) {
        const cachePath = join(onchainDir, `${hashKey(group.join(','))}.json`);
        if (options.offline) {
          const cached = await readJsonIfExists<RawOnchainToken[]>(cachePath);
          if (!cached) throw new Error(`offline: no cached onchain batch ${cachePath}`);
          out.push(...cached);
          continue;
        }
        const cached = await readJsonIfExists<RawOnchainToken[]>(cachePath);
        if (cached) {
          out.push(...cached);
          continue;
        }
        const url = `${base}/onchain/networks/solana/tokens/multi/${group.join(',')}`;
        const body = await get<{ data?: RawOnchainToken[] }>(url, 'onchain/tokens/multi', options.onchainPerMinute ?? 180);
        const rows = body?.data ?? [];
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
  options: { types?: string[]; perPage?: number; maxPages?: number } = {},
): Promise<RawMarket[]> {
  const types = options.types ?? ['stock', 'etf', 'commodity'];
  const perPage = options.perPage ?? 250;
  const maxPages = options.maxPages ?? 12;
  const out: RawMarket[] = [];
  const seen = new Set<string>();

  for (const type of types) {
    for (let page = 1; page <= maxPages; page++) {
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
    }
  }
  return out;
}