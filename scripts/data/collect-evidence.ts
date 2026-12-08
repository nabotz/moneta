#!/usr/bin/env tsx
/**
 * Regenerate `docs/evidence/T4/` — the counts, sample rows and command lines a
 * reviewer needs. Run after any builder run:
 *
 *   npx tsx scripts/data/collect-evidence.ts
 *
 * Reads only committed data files (no network), so it also works in a fresh
 * checkout that has never run a live builder.
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { BUYABLE_MIN_LIQUIDITY_USD } from '@moneta/shared';
import { countBy, log, PATHS, readJsonIfExists } from './lib/io';

type CatalogEntry = {
  id: string;
  symbol: string;
  name: string;
  type: string;
  aliases: string[];
  sector?: string;
  leveraged?: boolean;
  solana: {
    mint: string;
    issuer: string;
    coinId: string;
    liquidityUsd: number;
    buyable: boolean;
    tokenProgram: string;
    decimals: number;
  } | null;
};

type EtfProfileRow = {
  netAssetsUsd?: number;
  expenseRatio: number;
  dividendYield?: number;
  leveraged: boolean;
  sectors: Array<{ sector: string; weight: number }>;
  holdings: Array<{ symbol: string; name: string; weight: number; assetId?: string }>;
  updatedAt: string;
};

type Photo = {
  id: string;
  category: string;
  description: string;
  expectedAssetIds: string[];
  license: string;
  sourceUrl: string;
  status?: string;
  localFile?: string;
  resolvedLicense?: string;
};

const usd = (value: number) => `$${value.toLocaleString('en-US')}`;
const json = (value: unknown) => JSON.stringify(value);

async function main(): Promise<void> {
  const catalog = (await readJsonIfExists<CatalogEntry[]>(PATHS.catalog)) ?? [];
  const aliases = (await readJsonIfExists<Record<string, string>>(PATHS.aliases)) ?? {};
  const themes = (await readJsonIfExists<Array<{ theme: string; keywords: string[]; assetIds: string[] }>>(PATHS.themes)) ?? [];
  const profiles = (await readJsonIfExists<Record<string, EtfProfileRow>>(PATHS.etfProfiles)) ?? {};
  const photos = (await readJsonIfExists<Photo[]>(PATHS.evalPhotosJson)) ?? [];
  const universe =
    (await readJsonIfExists<Array<{ id: string; asset_type: string; symbol: string; name: string }>>(
      join(PATHS.samples, 'rwas_universe.json'),
    )) ?? [];

  if (catalog.length === 0) {
    log.fail('data/catalog.json missing — run scripts/data/build-catalog.ts first');
    process.exitCode = 1;
    return;
  }

  await mkdir(PATHS.evidence, { recursive: true });

  const byType = countBy(catalog, (entry) => entry.type);
  const listed = catalog.filter((entry) => entry.solana);
  const buyable = catalog.filter((entry) => entry.solana?.buyable);
  const issuers = countBy(listed, (entry) => entry.solana!.issuer);
  const programs = countBy(listed, (entry) => entry.solana!.tokenProgram);
  const leveragedEtfs = catalog.filter((entry) => entry.leveraged);
  const aliasAssets = new Set(Object.values(aliases));
  const photoCategories = countBy(photos, (photo) => photo.category);

  const lines: string[] = [
    '# T4 — data builders: evidence',
    '',
    `Generated ${new Date().toISOString()} by \`npx tsx scripts/data/collect-evidence.ts\`.`,
    '',
    '## Counts',
    '',
    '| Metric | Value |',
    '|---|---|',
    `| Assets in \`docs/samples/rwas_universe.json\` (offline universe) | ${universe.length} |`,
    `| Entries in \`data/catalog.json\` | ${catalog.length} |`,
    `| Stocks | ${byType.stock ?? 0} |`,
    `| ETFs | ${byType.etf ?? 0} |`,
    `| Commodities | ${byType.commodity ?? 0} |`,
    `| Leveraged / inverse ETFs | ${leveragedEtfs.length} |`,
    `| Assets with a Solana listing | ${listed.length} |`,
    `| Buyable on Solana (≥ ${usd(BUYABLE_MIN_LIQUIDITY_USD)}) | ${buyable.length} |`,
    `| Aliases in \`data/aliases.json\` | ${Object.keys(aliases).length} |`,
    `| Assets covered by aliases | ${aliasAssets.size} |`,
    `| Themes in \`data/themes.json\` | ${themes.length} |`,
    `| Theme keywords | ${themes.reduce((total, theme) => total + theme.keywords.length, 0)} |`,
    `| ETF profiles in \`data/etf_profiles.json\` | ${Object.keys(profiles).length} |`,
    `| Eval scenes in \`data/eval/photos.json\` | ${photos.length} |`,
    '',
    '### Solana issuers (among listed assets)',
    '',
    ...(Object.keys(issuers).length
      ? ['| Issuer | Assets |', '|---|---|', ...Object.entries(issuers).sort((a, b) => b[1] - a[1]).map(([k, v]) => `| ${k} | ${v} |`)]
      : ['_No asset in the sample catalog has a cached token program yet; a live run fills this in._']),
    '',
    '### Token programs',
    '',
    ...(Object.keys(programs).length
      ? ['| Program | Assets |', '|---|---|', ...Object.entries(programs).map(([k, v]) => `| ${k} | ${v} |`)]
      : ['_none yet_']),
    '',
    '## Sample rows — `data/catalog.json`',
    '',
    '```json',
    ...catalog.slice(0, 3).map((entry) => json(entry)),
    '```',
    '',
    'Buyable rows (what the demo can actually buy):',
    '',
    '```json',
    ...(buyable.length ? buyable.slice(0, 3).map((entry) => json(entry)) : ['(none in this run)']),
    '```',
    '',
    '## Sample rows — `data/aliases.json`',
    '',
    '```json',
    ...Object.entries(aliases).slice(0, 6).map(([alias, id]) => `${json(alias)}: ${json(id)}`),
    '```',
    '',
    '## Sample rows — `data/themes.json`',
    '',
    '```json',
    ...themes.slice(0, 3).map((theme) => json(theme)),
    '```',
    '',
    '## Sample rows — `data/etf_profiles.json`',
    '',
    '```json',
    ...(Object.keys(profiles).length
      ? Object.entries(profiles)
          .slice(0, 2)
          .map(([id, profile]) =>
            json({
              id,
              expenseRatio: profile.expenseRatio,
              leveraged: profile.leveraged,
              sectors: profile.sectors.slice(0, 3),
              holdings: profile.holdings.slice(0, 3),
              updatedAt: profile.updatedAt,
            }),
          )
      : ['(no profile yet — needs ALPHAVANTAGE_API_KEY)']),
    '```',
    '',
    '## Sample rows — `data/eval/photos.json`',
    '',
    '```json',
    ...photos.slice(0, 3).map((photo) => json(photo)),
    '```',
    '',
    `Scenes per category: ${Object.entries(photoCategories)
      .map(([category, count]) => `${category} ${count}`)
      .join(' · ')}`,
    '',
    `No-brand scenes (fallback path): ${photos.filter((photo) => photo.expectedAssetIds.length === 0).length}`,
    '',
    '## Commands',
    '',
    'Sample mode (no keys, no network):',
    '',
    '```sh',
    'npx tsx scripts/data/build-catalog.ts --from-samples',
    'npx tsx scripts/data/validate-aliases.ts --from-samples',
    'npx tsx scripts/data/validate-themes.ts --from-samples',
    'npx tsx scripts/data/build-etf-profiles.ts --from-samples',
    'npx tsx scripts/data/fetch-eval-photos.ts --check',
    'npx vitest run scripts/data',
    '```',
    '',
    'Real runs (needs keys — Codex or the coordinator):',
    '',
    '```sh',
    '# 1. catalog: /rwas/markets → /rwas/{id}?tokens=true → /onchain solana tokens/multi → RPC token programs',
    'COINGECKO_API_KEY=… npx tsx scripts/data/build-catalog.ts',
    '',
    '# 2. validators now check against the real catalog',
    'npx tsx scripts/data/validate-aliases.ts',
    'npx tsx scripts/data/validate-themes.ts',
    '',
    '# 3. ETF profiles (free tier = 25 calls/day; rerun on following days, cached symbols are skipped)',
    'ALPHAVANTAGE_API_KEY=… npx tsx scripts/data/build-etf-profiles.ts',
    '',
    '# 4. eval photos (Wikimedia Commons, openly licensed only)',
    'npx tsx scripts/data/fetch-eval-photos.ts',
    '',
    '# 5. refresh this evidence file',
    'npx tsx scripts/data/collect-evidence.ts',
    '```',
    '',
    '## Notes',
    '',
    '- `data/raw/rwas_asset_index.json` caches the paged `/rwas/markets` universe so `--details-only` resumes without refetching it.',
    '- `data/raw/rwas_details/<id>.json` caches `/rwas/{id}?tokens=true` (≈800 calls on a full run, throttled to ≤ 240/min with 429 backoff).',
    '- `data/raw/onchain_tokens_multi/` caches the 30-mint `/onchain` batches used for `total_reserve_in_usd` + `decimals`.',
    '- `data/raw/solana_token_programs.json` caches mint → token program + decimals from the public Solana RPC.',
    '- `data/raw/alphavantage/<SYMBOL>.json` caches raw ETF profiles so the 25/day free tier is enough.',
    '- `data/raw/curation_report.md` lists every asset id and its Solana coverage — the file to read when adding aliases.',
    '',
  ];

  const target = join(PATHS.evidence, 'COUNTS.md');
  await writeFile(target, `${lines.join('\n')}\n`, 'utf8');
  log.ok(`evidence → docs/evidence/T4/COUNTS.md`);
  log.info(`catalog ${catalog.length} (${byType.stock ?? 0} stocks / ${byType.etf ?? 0} ETFs / ${byType.commodity ?? 0} commodities)`);
  log.info(`listed ${listed.length} · buyable ${buyable.length} · aliases ${Object.keys(aliases).length} · themes ${themes.length} · ETF profiles ${Object.keys(profiles).length} · photos ${photos.length}`);
}

main().catch((error) => {
  log.fail((error as Error).message);
  process.exitCode = 1;
});