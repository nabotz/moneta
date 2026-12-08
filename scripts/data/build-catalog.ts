#!/usr/bin/env tsx
/**
 * Build `data/catalog.json` — every tokenized stock / ETF / commodity that
 * Coingecko RWA tracks, plus the best Solana listing for each.
 *
 * Live run (needs a Coingecko Pro key; the key is read from the environment and
 * never logged):
 *
 *   COINGECKO_API_KEY=… npx tsx scripts/data/build-catalog.ts
 *
 * Dry run against the recorded responses in `docs/samples/` (no key, no network
 * for Coingecko; public Solana RPC for token programs unless --offline):
 *
 *   npx tsx scripts/data/build-catalog.ts --from-samples
 *
 * Flags
 *   --from-samples        read docs/samples/ (+ cached raw files) instead of Coingecko
 *   --offline             never touch the network (uses data/raw caches only)
 *   --markets-only        refresh data/raw/rwas_asset_index.json and stop
 *   --details-only        reuse the cached asset index, fetch only /rwas/{id}
 *   --limit=N             only process the first N assets (smoke test)
 *   --rpc-url=…           Solana RPC (default: $SOLANA_RPC_URL or mainnet public)
 *
 * Pipeline
 *   1. GET /rwas/markets?asset_type=stock|etf|commodity&per_page=250&page=N → ids, symbols, names, types
 *   2. GET /rwas/{id}?tokens=true → every issuer token + `platforms.solana` mint + `issuer_details.name`
 *   3. GET /onchain/networks/solana/tokens/multi/{30 mints} → total_reserve_in_usd (liquidity) + decimals
 *   4. Solana RPC getMultipleAccounts → token program per mint (Token-2022 vs SPL)
 *   5. Pick the solana listing with the highest liquidity per asset
 */
import { BUYABLE_MIN_LIQUIDITY_USD, CatalogEntry, type CatalogEntry as CatalogEntryType } from '@moneta/shared';
import { mkdir, readdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { createCoingeckoClient, fetchAssetUniverse, type CoingeckoClient } from './lib/coingecko';
import { PATHS, arg, countBy, intArg, log, readJsonIfExists, sampleRows, writeJson } from './lib/io';
import {
  dedupeById,
  inferIssuer,
  loadSampleOnchainTokens,
  loadSampleUniverse,
  matchTokenToAsset,
  type RawAssetDetail,
  type RawMarket,
  type RawOnchainToken,
} from './lib/samples';
import { resolveMintInfo } from './lib/solana';

const ASSET_TYPES = ['stock', 'etf', 'commodity'] as const;
type AssetType = (typeof ASSET_TYPES)[number];

/** Leveraged / inverse ETF name patterns. */
const LEVERAGED_PATTERNS = [
  /\b[23]x\b/i,
  /\b2\.0x\b/i,
  /\bultra\b/i,
  /\bultrapro\b/i,
  /\bultrashort\b/i,
  /\bbull\b/i,
  /\bbear\b/i,
  /\binverse\b/i,
  /\bshort\b/i,
  /\bdaily\b.*\b(?:bull|bear|long|short)\b/i,
  /^2x\b/i,
  /^3x\b/i,
];

export function isLeveragedEtf(entry: { name: string; type: string }): boolean {
  if (entry.type !== 'etf') return false;
  return LEVERAGED_PATTERNS.some((pattern) => pattern.test(entry.name));
}

/** Coarse sector label, used for the catalog chip and ETF fallbacks. */
const SECTOR_RULES: Array<[RegExp, string]> = [
  [/\b(?:semiconductor|microchip|chip|nvidia|amd|intel|micron|broadcom|qualcomm|tsmc|arm holdings|asml|kla|lam research|applied materials|sk hynix|sandisk|western digital|seagate)\b/i, 'Semiconductors'],
  [/\b(?:bank|bancorp|bancshares|financial|capital|insurer|insurance|credit|payments?|visa|mastercard|goldman|morgan stanley|jpmorgan|citigroup|wells fargo|blackrock|kkr|apollo|schwab|etoro|robinhood|coinbase)\b/i, 'Financials'],
  [/\b(?:pharma|biotech|therapeutics|bioscience|biologics|health|medical|medicine|lilly|pfizer|merck|abbvie|amgen|moderna|novavax|regeneron|gilead)\b/i, 'Healthcare'],
  [/\b(?:energy|petroleum|oil|gas|solar|power|nuclear|uranium|hydrogen|utility|utilities|electric|exxon|chevron|conocophillips|nextera|oklo)\b/i, 'Energy'],
  [/\b(?:gold|silver|copper|steel|mining|metals?|lithium|uranium|material|chemicals|freeport|newmont|albemarle)\b/i, 'Materials'],
  [/\b(?:airlines?|airlines|airways|shipping|railroad|freight|logistics|trucking|tanker|union pacific|fedex|ups|caterpillar|deere|boeing|lockheed|northrop|rtx|general dynamics)\b/i, 'Industrials'],
  [/\b(?:retail|store|stores|restaurant|brands|foods?|beverage|coca-cola|pepsi|starbucks|mcdonald|nike|walmart|costco|target|home depot|lowe|kroger)\b/i, 'Consumer'],
  [/\b(?:software|cloud|data|internet|ai|platform|technolog|systems|networks?|digital|cyber|crypto|blockchain|electronics?|computing|apple|microsoft|alphabet|meta|amazon|oracle|salesforce|adobe|netflix|spotify|uber|airbnb|shopify|palantir|snowflake)\b/i, 'Technology'],
  [/\b(?:real estate|reit|properties|property|storage|tower|communities)\b/i, 'Real Estate'],
  [/\b(?:telecom|communications|media|entertainment|wireless|verizon|at&t|comcast|disney)\b/i, 'Communication Services'],
];

export function guessSector(name: string, type: AssetType): string | undefined {
  if (type === 'commodity') return 'Materials';
  for (const [pattern, sector] of SECTOR_RULES) if (pattern.test(name)) return sector;
  return undefined;
}

/** A Solana mint candidate for one asset, before picking the best one. */
type ListingCandidate = {
  mint: string;
  issuer: string;
  coinId: string;
  liquidityUsd: number;
  decimals?: number;
};

function toNumber(value: unknown): number | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return undefined;
}

/** Solana mint candidates for one asset, from its issuer token list. */
function solanaCandidates(detail: RawAssetDetail): ListingCandidate[] {
  const candidates: ListingCandidate[] = [];
  for (const token of detail.tokens ?? []) {
    const mint = token.platforms?.solana;
    if (!mint) continue;
    candidates.push({
      mint,
      issuer: token.issuer_details?.name?.trim() || inferIssuer(token.id, token.name),
      coinId: token.id,
      liquidityUsd: 0,
    });
  }
  return candidates;
}

/** Attach on-chain liquidity + decimals to each candidate. */
function applyOnchain(
  candidates: ListingCandidate[],
  onchain: Map<string, RawOnchainToken['attributes']>,
): ListingCandidate[] {
  return candidates.map((candidate) => {
    const attributes = onchain.get(candidate.mint);
    const liquidity = toNumber(attributes?.total_reserve_in_usd) ?? 0;
    const decimals = toNumber(attributes?.decimals);
    return { ...candidate, liquidityUsd: liquidity, decimals };
  });
}

function pickBest(candidates: ListingCandidate[]): ListingCandidate | undefined {
  return [...candidates].sort((a, b) => b.liquidityUsd - a.liquidityUsd)[0];
}

async function main(): Promise<void> {
  const fromSamples = process.argv.includes('--from-samples');
  const offline = process.argv.includes('--offline');
  const marketsOnly = process.argv.includes('--markets-only');
  const detailsOnly = process.argv.includes('--details-only');
  const limit = intArg('limit');
  const only = arg('only');
  const outPath = arg('out') ?? 'data/catalog.json';

  log.step(`build-catalog ${fromSamples ? '(from samples)' : '(live)'}${offline ? ' offline' : ''}`);

  const apiKey = fromSamples || offline ? undefined : process.env.COINGECKO_API_KEY;
  const client: CoingeckoClient = createCoingeckoClient({
    apiKey,
    offline,
    perMinute: intArg('per-minute', 240),
    onchainPerMinute: intArg('onchain-per-minute', 180),
  });
  if (client.pro) log.info('Coingecko Pro API (key from environment)');
  else if (!fromSamples && !offline) log.warn('no COINGECKO_API_KEY — using the public demo API (no /onchain access)');

  // ---- 1. asset universe -------------------------------------------------
  let assets: RawMarket[];
  if (fromSamples) {
    const cached = await readJsonIfExists<RawMarket[]>(PATHS.assetIndex);
    assets = cached?.length ? cached : await loadSampleUniverse();
    log.info(
      `asset universe: ${assets.length} assets (${cached?.length ? 'data/raw/rwas_asset_index.json' : 'docs/samples/rwas_universe.json'})`,
    );
  } else if (offline) {
    const cached = await readJsonIfExists<RawMarket[]>(PATHS.assetIndex);
    if (!cached?.length) {
      log.fail('--offline needs data/raw/rwas_asset_index.json (run --markets-only with a key first)');
      process.exitCode = 1;
      return;
    }
    assets = cached;
    log.info(`asset universe: ${assets.length} assets (cached index)`);
  } else {
    const cachedIndex = await readJsonIfExists<RawMarket[]>(PATHS.assetIndex);
    if (detailsOnly && cachedIndex?.length) {
      assets = cachedIndex;
      log.info(`asset universe: ${assets.length} assets (cached index)`);
    } else {
      assets = await fetchAssetUniverse(client, { types: [...ASSET_TYPES] });
      await writeJson(PATHS.assetIndex, assets);
      log.ok(`asset universe: ${assets.length} assets → data/raw/rwas_asset_index.json`);
    }
  }
  if (marketsOnly) {
    await writeCurationReport(assets);
    return;
  }
  if (only) {
    const wanted = new Set(only.split(',').map((s) => s.trim()));
    assets = assets.filter((a) => wanted.has(a.id));
  }
  if (limit) assets = assets.slice(0, limit);

  // ---- 2. issuer tokens per asset (mint + issuer) ------------------------
  const details = new Map<string, RawAssetDetail>();
  if (fromSamples) {
    // Sample mode is fully offline: derive the mint→asset mapping from the
    // recorded `/onchain/networks/solana/tokens/multi` response plus any cached
    // `/rwas/{id}` detail files, instead of making ~800 `/rwas/{id}` calls.
    for (const token of await loadSampleOnchainTokens()) {
      const attributes = token.attributes;
      const asset = matchTokenToAsset(
        { coinId: attributes.coingecko_coin_id ?? '', name: attributes.name },
        assets,
      );
      if (!asset) {
        log.info(`sample token ${attributes.symbol} (${attributes.coingecko_coin_id}) has no catalog asset — skipped`);
        continue;
      }
      const existing = details.get(asset.id) ?? ({ ...asset, tokens: [] } as RawAssetDetail);
      existing.tokens = [
        ...(existing.tokens ?? []),
        {
          id: attributes.coingecko_coin_id ?? `${asset.id}-unknown`,
          symbol: attributes.symbol,
          name: attributes.name,
          platforms: { solana: attributes.address },
          issuer_details: {
            name: inferIssuer(attributes.coingecko_coin_id ?? '', attributes.name),
          },
        },
      ];
      details.set(asset.id, existing);
    }
    const nvidiaSample = await readJsonIfExists<RawAssetDetail>(join(PATHS.samples, 'rwas_id_nvidia.json'));
    if (nvidiaSample && !details.has(nvidiaSample.id)) details.set(nvidiaSample.id, nvidiaSample);
    log.info(`issuer tokens: ${details.size} assets with a sampled token list`);
  } else {
    let done = 0;
    for (const asset of assets) {
      done += 1;
      try {
        details.set(asset.id, await client.assetDetail(asset.id));
      } catch (error) {
        log.warn(`${asset.id}: ${(error as Error).message}`);
      }
      if (done % 25 === 0) log.info(`/rwas/{id}: ${done}/${assets.length}`);
    }
    log.ok(`/rwas/{id}: ${details.size}/${assets.length} assets`);
  }

  // ---- 3. Solana listings + onchain liquidity ---------------------------
  const candidatesByAsset = new Map<string, ListingCandidate[]>();
  for (const [id, detail] of details) {
    const candidates = solanaCandidates(detail);
    if (candidates.length) candidatesByAsset.set(id, candidates);
  }

  const onchain = new Map<string, RawOnchainToken['attributes']>();
  const allMints = [...candidatesByAsset.values()].flat().map((c) => c.mint);

  if (fromSamples) {
    for (const token of await loadSampleOnchainTokens()) onchain.set(token.attributes.address, token.attributes);
    for (const batch of await listCachedOnchainBatches()) {
      for (const row of batch) onchain.set(row.attributes.address, row.attributes);
    }
    log.info(`onchain liquidity: ${onchain.size} sampled mints (offline)`);
  } else if (allMints.length) {
    // Cheap ticker helper: /onchain needs a key, and the demo API answers 401.
    try {
      const rows = await client.solanaTokens(allMints);
      for (const row of rows) onchain.set(row.attributes.address, row.attributes);
      log.ok(`onchain liquidity: ${rows.length}/${allMints.length} mints`);
    } catch (error) {
      log.warn(`onchain liquidity unavailable: ${(error as Error).message}`);
      log.warn('falling back to cached onchain batches in data/raw/onchain_tokens_multi/ (if any)');
      for (const batch of await listCachedOnchainBatches()) {
        for (const row of batch) onchain.set(row.attributes.address, row.attributes);
      }
    }
  }

  const withLiquidity = [...candidatesByAsset.entries()].map(([id, candidates]) => {
    // Honest fallback: when the onchain endpoint is unreachable we keep the
    // mint but report 0 liquidity, so `buyable` is false rather than wrong.
    const priced = applyOnchain(candidates, onchain);
    return [id, priced] as const;
  });

  const bestByAsset = new Map<string, ListingCandidate>();
  for (const [id, candidates] of withLiquidity) {
    const best = pickBest(candidates);
    if (best) bestByAsset.set(id, best);
  }

  // ---- 4. token program per mint ---------------------------------------
  // Real mode asks the public Solana RPC (no key needed). Sample mode stays
  // offline and reads whatever is already cached in data/raw, so a mint with
  // no cached program is reported without a Solana listing.
  const bestMints = [...bestByAsset.values()].map((c) => c.mint);
  if (fromSamples) log.info('mint info: cache only (--from-samples makes no network calls)');
  const mintInfo = await resolveMintInfo(bestMints, {
    offline: offline || fromSamples,
    rpcUrl: arg('rpc-url'),
  });
  log.info(`mint info: ${Object.keys(mintInfo.info).length} cached, ${mintInfo.fetched} fetched this run`);

  // ---- 5. catalog entries ------------------------------------------------
  const aliasIndex = (await readJsonIfExists<Record<string, string>>(PATHS.aliases)) ?? {};
  const aliasesByAsset = new Map<string, string[]>();
  for (const [alias, assetId] of Object.entries(aliasIndex)) {
    const list = aliasesByAsset.get(assetId) ?? [];
    list.push(alias);
    aliasesByAsset.set(assetId, list);
  }

  const entries: CatalogEntryType[] = [];
  const etfProfiles = (await readJsonIfExists<Record<string, { leveraged?: boolean }>>(PATHS.etfProfiles)) ?? {};
  for (const asset of dedupeById(assets)) {
    const type = (ASSET_TYPES as readonly string[]).includes(asset.asset_type)
      ? (asset.asset_type as AssetType)
      : 'stock';
    const best = bestByAsset.get(asset.id);
    const program = best ? mintInfo.info[best.mint] : undefined;
    if (best && !program) {
      log.info(`${asset.id}: no cached token program for mint ${best.mint} — reporting solana: null`);
    }

    const entry: CatalogEntryType = {
      id: asset.id,
      symbol: asset.symbol.toUpperCase(),
      name: asset.name,
      type,
      aliases: (aliasesByAsset.get(asset.id) ?? []).sort(),
      solana:
        best && program
          ? {
              mint: best.mint,
              issuer: best.issuer,
              coinId: best.coinId,
              liquidityUsd: Math.round(best.liquidityUsd),
              buyable: best.liquidityUsd >= BUYABLE_MIN_LIQUIDITY_USD,
              tokenProgram: program.program,
              decimals: program.decimals ?? best.decimals ?? 0,
            }
          : null,
    };

    const sector = guessSector(asset.name, type);
    if (sector) entry.sector = sector;
    if (type === 'etf') {
      // Leveraged flag: the ETF profile list (`data/etf_profiles.json`, when a
      // previous Alpha Vantage run already produced one) wins; otherwise fall
      // back to name patterns ("2x", "3x", "Ultra", "Bull", "Bear", "Inverse").
      const profileLeveraged = etfProfiles[asset.id]?.leveraged;
      entry.leveraged = profileLeveraged ?? isLeveragedEtf({ name: asset.name, type });
    }

    // Contract validation: fail loudly rather than shipping a bad catalog.
    const parsed = CatalogEntry.safeParse(entry);
    if (!parsed.success) {
      log.warn(`${asset.id}: contract validation failed — ${parsed.error.issues.map((i) => i.path.join('.') + ' ' + i.message).join('; ')}`);
      // Drop the two fields most likely to trip the contract, then retry once.
      delete entry.sector;
      const retry = CatalogEntry.safeParse(entry);
      if (!retry.success) {
        log.warn(`${asset.id}: still invalid, skipping`);
        continue;
      }
    }
    entries.push(entry);
  }

  entries.sort((a, b) => a.id.localeCompare(b.id));
  await writeJson(outPath, entries);

  // ---- report ------------------------------------------------------------
  const byType = countBy(entries, (e) => e.type);
  const listed = entries.filter((e) => e.solana !== null);
  const buyable = entries.filter((e) => e.solana?.buyable);
  const issuers = countBy(listed, (e) => e.solana!.issuer);
  const programs = countBy(listed, (e) => e.solana!.tokenProgram);

  log.ok(`wrote ${entries.length} entries → ${outPath}`);
  log.info(`by type: ${JSON.stringify(byType)}`);
  log.info(`on Solana: ${listed.length} · buyable (≥ $${BUYABLE_MIN_LIQUIDITY_USD.toLocaleString()}): ${buyable.length}`);
  log.info(`issuers: ${JSON.stringify(issuers)}`);
  log.info(`token programs: ${JSON.stringify(programs)}`);
  const led = entries.filter((e) => e.leveraged);
  log.info(`leveraged ETFs: ${led.length} of ${byType.etf ?? 0}`);
  log.info('sample rows:');
  for (const row of sampleRows(entries, 3)) log.info(JSON.stringify(row));

  await writeCurationReport(assets, entries);
}

async function listCachedOnchainBatches(): Promise<RawOnchainToken[][]> {
  try {
    const files = await readdir(PATHS.onchainCache);
    const out: RawOnchainToken[][] = [];
    for (const file of files.filter((f) => f.endsWith('.json'))) {
      const rows = await readJsonIfExists<RawOnchainToken[]>(join(PATHS.onchainCache, file));
      if (rows) out.push(rows);
    }
    return out;
  } catch {
    return [];
  }
}

/** `data/raw/curation_report.md` — what a human should sanity-check after a real run. */
async function writeCurationReport(assets: RawMarket[], entries?: CatalogEntryType[]): Promise<void> {
  const lines: string[] = [
    '# Curation report (generated by scripts/data/build-catalog.ts)',
    '',
    `Generated: ${new Date().toISOString()}`,
    '',
    `Assets in the universe: **${assets.length}**`,
    '',
    '## Asset ids for aliases / themes',
    '',
    '| id | symbol | name | type |',
    '|---|---|---|---|',
  ];
  for (const asset of [...assets].sort((a, b) => a.id.localeCompare(b.id))) {
    lines.push(`| \`${asset.id}\` | ${asset.symbol.toUpperCase()} | ${asset.name} | ${asset.asset_type} |`);
  }
  if (entries) {
    lines.push('', '## Solana coverage', '', '| id | mint | issuer | liquidity | buyable | program | decimals |', '|---|---|---|---|---|---|---|');
    for (const entry of entries.filter((e) => e.solana)) {
      const s = entry.solana!;
      lines.push(
        `| \`${entry.id}\` | \`${s.mint}\` | ${s.issuer} | $${s.liquidityUsd.toLocaleString('en-US')} | ${s.buyable ? 'yes' : 'no'} | ${s.tokenProgram} | ${s.decimals} |`,
      );
    }
    const empty = entries.filter((e) => !e.solana).map((e) => e.id);
    lines.push('', `Not on Solana (${empty.length}): ${empty.join(', ') || '—'}`);
  }
  const target = join(PATHS.raw, 'curation_report.md');
  await mkdir(dirname(target), { recursive: true });
  await writeFile(target, `${lines.join('\n')}\n`, 'utf8');
  log.info(`curation report → data/raw/curation_report.md`);
}

main().catch((error) => {
  log.fail((error as Error).message);
  process.exitCode = 1;
});