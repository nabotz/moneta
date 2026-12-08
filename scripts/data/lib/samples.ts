/**
 * `--from-samples` loaders: every builder can run with no API key and no
 * network by reading the recorded responses in `docs/samples/`.
 *
 * Live prices/quotes are irrelevant here — the builders only need *shape*:
 * which assets exist, which issuer tokens sit on Solana, and how much
 * liquidity each mint has.
 */
import { join } from 'node:path';
import { PATHS, log, readJson, readJsonIfExists } from './io';
import { assetCoreName, normalizeSymbol, namesMatch, tokenCoreName } from './names';

export type RawMarket = { id: string; symbol: string; name: string; asset_type: string };
export type RawToken = {
  id: string;
  symbol: string;
  name: string;
  platforms?: Record<string, string>;
  issuer_details?: { id?: string; name?: string };
};
export type RawAssetDetail = RawMarket & { tokens?: RawToken[] };
export type RawOnchainToken = {
  attributes: {
    address: string;
    name: string;
    symbol: string;
    decimals: number | null;
    coingecko_coin_id: string | null;
    total_reserve_in_usd: string | null;
  };
};

/** `data/raw/rwas_asset_index.json` — ids/symbols/names/types for every RWA market. */
export type AssetIndex = RawMarket[];

function samplePath(file: string): string {
  return join(PATHS.samples, file);
}

/**
 * `docs/samples/rwas_universe.json` — every tokenized asset id from
 * `/rwas/markets` (`{id, symbol, name, asset_type}`). This is the offline
 * universe used by `--from-samples` when no live index cache exists.
 */
export async function loadSampleUniverse(): Promise<RawMarket[]> {
  const rows = await readJsonIfExists<RawMarket[]>(join(PATHS.samples, 'rwas_universe.json'));
  if (rows?.length) return rows;
  return loadSampleMarkets();
}

/** The recorded `/rwas/markets` sample pages (`docs/samples/`), typed as market rows. */
export async function loadSampleMarkets(): Promise<RawMarket[]> {
  const stock = (await readJson<RawMarket[]>(samplePath('rwas_markets_stock.json'))) ?? [];
  const etf = (await readJson<RawMarket[]>(samplePath('rwas_markets_etf.json'))) ?? [];
  // Commodities only appear in the ids sample (gold), and in the asset index (gold, silver).
  const mixed = (await readJson<RawMarket[]>(samplePath('rwas_markets_ids.json'))) ?? [];
  const commodity = mixed.filter((row) => row.asset_type === 'commodity');
  return dedupeById([...stock, ...etf, ...commodity]);
}

export function dedupeById<T extends { id: string }>(rows: T[]): T[] {
  const seen = new Map<string, T>();
  for (const row of rows) if (!seen.has(row.id)) seen.set(row.id, row);
  return [...seen.values()];
}

/** `/rwas/{id}?tokens=true` samples, keyed by asset id. */
export async function loadSampleAssetDetails(): Promise<Map<string, RawAssetDetail>> {
  const detail = await readJson<RawAssetDetail>(samplePath('rwas_id_nvidia.json'));
  const map = new Map<string, RawAssetDetail>();
  if (detail?.id) map.set(detail.id, detail);
  return map;
}

/** The 30-mint `/onchain/networks/solana/tokens/multi` response. */
export async function loadSampleOnchainTokens(): Promise<RawOnchainToken[]> {
  const body = await readJson<{ data: RawOnchainToken[] }>(samplePath('onchain_tokens_multi.json'));
  return body?.data ?? [];
}

/**
 * Issuer label for a token whose authoritative `issuer_details` we do not have
 * (sample mode only — the real run reads it from `/rwas/{id}?tokens=true`).
 */
const ISSUER_BY_COIN_ID: Array<[RegExp, string]> = [
  [/xstocks?(?:-|$)/, 'xStocks'],
  [/ondo-tokenized/, 'Ondo Finance'],
  [/backpack-securities/, 'Backpack Securities'],
  [/securitize-tokenized/, 'Securitize'],
  [/prestocks|tessera/, 'PreStocks'],
  [/dinari-tokenized/, 'Dinari'],
  [/st0x-tokenized/, 'ST0x'],
  [/reality|rstock/, 'Reality'],
  [/coinbase-tokenized/, 'Coinbase'],
  [/eqx-tokenized/, 'EQX'],
  [/stove-tokenized/, 'Stove Finance'],
  [/bstocks/, 'BTech Holdings'],
  [/robinhood-tokenized|robinhood-chain/, 'Robinhood Assets'],
  [/anchored|astock/, 'Anchored Capital'],
];

/** Issuer label from a token's coin id (authoritative name comes from `issuer_details`). */
export function inferIssuer(coinId: string, tokenName = ''): string {
  const id = coinId.toLowerCase();
  for (const [pattern, issuer] of ISSUER_BY_COIN_ID) if (pattern.test(id)) return issuer;
  const name = tokenName.toLowerCase();
  if (name.includes('xstock')) return 'xStocks';
  if (name.includes('ondo')) return 'Ondo Finance';
  if (name.includes('backpack')) return 'Backpack Securities';
  if (name.includes('securitize')) return 'Securitize';
  return 'Unknown issuer';
}

/**
 * Reverse-map an on-chain token sample to a catalog asset id.
 * Used only in `--from-samples` mode; the real run gets the mapping for free
 * from `/rwas/{id}?tokens=true`.
 */
export function matchTokenToAsset(
  token: { coinId: string; name: string },
  assets: RawMarket[],
): RawMarket | undefined {
  const bySymbol = assets.find(
    (asset) => normalizeSymbol(asset.symbol) === normalizeSymbol(token.coinId.split('-').at(-1) ?? ''),
  );
  const byName = assets.find((asset) => namesMatch(token.name, asset.name));
  if (byName) return byName;
  if (bySymbol) return bySymbol;

  // Last resort: the coin id usually starts with the asset name ("nvidia-xstock").
  const core = tokenCoreName(token.coinId.replace(/-/g, ' '));
  return assets.find((asset) => {
    const assetCore = assetCoreName(asset.name);
    return assetCore.length >= 4 && (core.startsWith(`${assetCore} `) || core === assetCore);
  });
}

/** Read the cached paged market list written by a previous `--markets-only` run. */
export async function loadAssetIndexCache(): Promise<AssetIndex | null> {
  const index = await readJsonIfExists<AssetIndex>(PATHS.assetIndex);
  if (index && index.length > 0) return index;
  return null;
}

export async function requireAssetUniverse(fromSamples: boolean): Promise<{
  assets: RawMarket[];
  source: string;
}> {
  if (fromSamples) {
    const cached = await loadAssetIndexCache();
    if (cached) {
      log.info(`sample mode: asset universe from data/raw/rwas_asset_index.json (${cached.length} assets)`);
      return { assets: cached, source: 'data/raw/rwas_asset_index.json' };
    }
    const markets = await loadSampleMarkets();
    log.info(`sample mode: asset universe from docs/samples/ (${markets.length} assets)`);
    return { assets: markets, source: 'docs/samples' };
  }
  const cacheKey = PATHS.assetIndex;
  const cached = await readJsonIfExists<AssetIndex>(cacheKey);
  if (cached) return { assets: cached, source: cacheKey };
  throw new Error('no asset index cache; run with --markets-only first');
}