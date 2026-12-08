#!/usr/bin/env tsx
/**
 * Build `data/etf_profiles.json` — `Record<assetId, EtfProfile>` for every
 * **buyable** ETF in `data/catalog.json`.
 *
 * Source: Alpha Vantage `function=ETF_PROFILE&symbol=…&apikey=$ALPHAVANTAGE_API_KEY`
 * (free tier = 25 requests/day, so every raw response is cached under
 * `data/raw/alphavantage/<SYMBOL>.json` and cached symbols are skipped).
 *
 *   ALPHAVANTAGE_API_KEY=… npx tsx scripts/data/build-etf-profiles.ts
 *   npx tsx scripts/data/build-etf-profiles.ts --from-samples      # offline
 *   npx tsx scripts/data/build-etf-profiles.ts --offline           # cache only
 *
 * Flags
 *   --from-samples   use the recorded docs/samples/alphavantage_etf_profile_qqq.json
 *                    for QQQ and skip every other ETF (no network at all)
 *   --offline        never call Alpha Vantage; only read data/raw/alphavantage/
 *   --all-etfs       include ETFs that are not buyable on Solana (default: buyable only)
 *   --symbols=QQQ,SPY  limit the run (useful on the 25/day free tier)
 *   --max=N          stop after N live calls this run
 *
 * Holdings symbols are mapped to catalog ids (`assetId`) where possible, so the
 * ETF detail screen can deep-link a holding to its own asset page.
 */
import { EtfProfile, type EtfProfile as EtfProfileType } from '@moneta/shared';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { arg, PATHS, countBy, intArg, log, readJsonIfExists, sampleRows, sortRecord, writeJson } from './lib/io';
import { normalizeSymbol } from './lib/names';

type CatalogEntry = {
  id: string;
  symbol: string;
  name: string;
  type: string;
  leveraged?: boolean;
  solana: { buyable: boolean } | null;
};

type AlphaVantageEtfProfile = {
  net_assets?: string;
  net_expense_ratio?: string;
  portfolio_turnover?: string;
  dividend_yield?: string;
  inception_date?: string;
  leveraged?: string;
  sectors?: Array<{ sector: string; weight: string }>;
  holdings?: Array<{ symbol: string; description: string; weight: string }>;
  last_updated?: string;
  Information?: string;
  Note?: string;
  'Error Message'?: string;
};

const AV_BASE = 'https://www.alphavantage.co/query';

function num(value: string | undefined): number | undefined {
  if (value === undefined || value === null) return undefined;
  const trimmed = value.trim();
  if (trimmed === '' || trimmed.toLowerCase() === 'n/a' || trimmed === '-') return undefined;
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed)) return undefined;
  // Alpha Vantage writes percentages as fractions ("0.0018"), but some rows come
  // back as "2.5" meaning 2.5%. Normalise anything > 1 to a fraction.
  return parsed;
}

function pct(value: string | undefined): number | undefined {
  const parsed = num(value);
  if (parsed === undefined) return undefined;
  return parsed > 1 ? parsed / 100 : parsed;
}

function titleize(sector: string): string {
  return sector
    .toLowerCase()
    .split(/\s+/)
    .map((word) => (word.length > 2 ? word[0].toUpperCase() + word.slice(1) : word.toUpperCase()))
    .join(' ');
}

function titleizeDescription(description: string): string {
  if (!description || description.toLowerCase() === 'n/a') return '';
  return description
    .toLowerCase()
    .replace(/\b([a-z])/g, (m) => m.toUpperCase())
    .replace(/\b(Inc|Corp|Co|Ltd|Plc)\b/gi, (m) => m);
}

/** "/etf" symbols sometimes carry class suffixes (BRK.B) — compare the base too. */
function symbolKey(symbol: string): string {
  return normalizeSymbol(symbol).split('.')[0];
}

/** Convert one Alpha Vantage response into the contract's EtfProfile. */
export function toEtfProfile(
  raw: AlphaVantageEtfProfile,
  context: { symbol: string; leveragedFallback: boolean; catalogBySymbol: Map<string, string> },
): EtfProfileType {
  const holdings = (raw.holdings ?? []).map((holding) => {
    const weight = pct(holding.weight) ?? 0;
    const mapped = context.catalogBySymbol.get(symbolKey(holding.symbol));
    return {
      symbol: normalizeSymbol(holding.symbol),
      name: titleizeDescription(holding.description) || normalizeSymbol(holding.symbol),
      weight,
      ...(mapped ? { assetId: mapped } : {}),
    };
  });

  const sectors = (raw.sectors ?? [])
    .map((sector) => ({ sector: titleize(sector.sector), weight: pct(sector.weight) ?? 0 }))
    .filter((sector) => sector.weight > 0);
  const leveraged = raw.leveraged?.trim().toLowerCase();

  const profile: EtfProfileType = {
    netAssetsUsd: num(raw.net_assets),
    expenseRatio: pct(raw.net_expense_ratio) ?? 0,
    dividendYield: pct(raw.dividend_yield),
    leveraged: leveraged === 'yes' || leveraged === 'true'
      || (!['no', 'false'].includes(leveraged ?? '') && context.leveragedFallback),
    sectors,
    holdings,
    updatedAt: raw.last_updated ? new Date(raw.last_updated.replace(' ', 'T').replace(' UTC', 'Z')).toISOString() : new Date().toISOString(),
  };
  return profile;
}

async function fetchAlphaVantage(symbol: string, apiKey: string): Promise<AlphaVantageEtfProfile> {
  const url = `${AV_BASE}?function=ETF_PROFILE&symbol=${encodeURIComponent(symbol)}&apikey=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(30_000) }).catch(() => {
    throw new Error('Alpha Vantage request failed');
  });
  if (!res.ok) throw new Error(`Alpha Vantage HTTP ${res.status}`);
  const body = (await res.json().catch(() => {
    throw new Error('Alpha Vantage returned invalid JSON');
  })) as AlphaVantageEtfProfile;
  if (body.Information || body.Note || body['Error Message']) throw new Error('Alpha Vantage did not return a profile');
  return body;
}

async function main(): Promise<void> {
  const fromSamples = process.argv.includes('--from-samples');
  const offline = process.argv.includes('--offline');
  // Sample mode defaults to every ETF so the recorded QQQ profile is exercised
  // even when the sample catalog has no buyable ETF of its own.
  const allEtfs = process.argv.includes('--all-etfs') || fromSamples;
  const onlySymbols = arg('symbols')?.split(',').map((s) => normalizeSymbol(s));
  const maxCalls = Math.min(intArg('max', 25) ?? 25, 25);
  const outPath = arg('out') ?? 'data/etf_profiles.json';
  const apiKey = offline || fromSamples ? undefined : process.env.ALPHAVANTAGE_API_KEY;

  log.step(`build-etf-profiles ${fromSamples ? '(from samples)' : offline ? '(cache only)' : '(live)'}`);

  const catalog = (await readJsonIfExists<CatalogEntry[]>(PATHS.catalog)) ?? [];
  if (catalog.length === 0) {
    log.fail('data/catalog.json is missing or empty — run scripts/data/build-catalog.ts first');
    process.exitCode = 1;
    return;
  }

  const etfs = catalog
    .filter((entry) => entry.type === 'etf')
    .filter((entry) => allEtfs || entry.solana?.buyable)
    .filter((entry) => !onlySymbols || onlySymbols.includes(normalizeSymbol(entry.symbol)));

  // Symbol → catalog id, for both stocks and ETFs, so holdings can deep-link.
  const catalogBySymbol = new Map<string, string>();
  for (const entry of catalog) {
    const key = symbolKey(entry.symbol);
    if (!catalogBySymbol.has(key)) catalogBySymbol.set(key, entry.id);
  }

  if (!apiKey && !offline && !fromSamples) {
    log.warn('no ALPHAVANTAGE_API_KEY — building from cache + recorded samples only');
  }

  const profiles: Record<string, EtfProfileType> = {};
  let liveCalls = 0;
  let fromCache = 0;
  let fromSample = 0;
  const missing: string[] = [];

  for (const etf of etfs) {
    const symbol = normalizeSymbol(etf.symbol);
    const cachePath = join(PATHS.avCache, `${symbol}.json`);
    const leveragedFallback = Boolean(etf.leveraged);

    let raw = await readJsonIfExists<AlphaVantageEtfProfile>(cachePath);
    if (raw) {
      fromCache += 1;
    } else if (fromSamples && symbol === 'QQQ') {
      raw = await readJsonIfExists<AlphaVantageEtfProfile>(join(PATHS.samples, 'alphavantage_etf_profile_qqq.json'));
      if (raw) fromSample += 1;
    }

    if (!raw && !offline && !fromSamples && apiKey && liveCalls < maxCalls) {
      try {
        liveCalls += 1;
        raw = await fetchAlphaVantage(symbol, apiKey);
        await mkdir(PATHS.avCache, { recursive: true });
        await writeFile(cachePath, `${JSON.stringify(raw, null, 1)}\n`, 'utf8');
      } catch (error) {
        log.warn(`${symbol}: ${(error as Error).message}`);
      }
    }

    if (!raw || raw.Information || raw.Note || raw['Error Message']) {
      missing.push(symbol);
      continue;
    }

    const profile = toEtfProfile(raw, { symbol, leveragedFallback, catalogBySymbol });
    const parsed = EtfProfile.safeParse(profile);
    if (!parsed.success) {
      log.warn(
        `${symbol}: contract validation failed — ${parsed.error.issues.map((i) => `${i.path.join('.')} ${i.message}`).join('; ')}`,
      );
      missing.push(symbol);
      continue;
    }
    profiles[etf.id] = parsed.data;
  }

  await writeJson(outPath, sortRecord(profiles));

  const mappedHoldings = Object.values(profiles).reduce(
    (total, profile) => total + profile.holdings.filter((holding) => holding.assetId).length,
    0,
  );
  const totalHoldings = Object.values(profiles).reduce((total, profile) => total + profile.holdings.length, 0);

  log.ok(`wrote ${Object.keys(profiles).length} ETF profiles → ${outPath}`);
  log.info(`buyable ETFs in catalog: ${etfs.length} · cached: ${fromCache} · sample: ${fromSample} · live calls: ${liveCalls}`);
  if (missing.length) {
    log.warn(`${missing.length} ETF(s) without a profile: ${missing.join(', ')}`);
    log.info('on the free tier (25/day) rerun tomorrow — cached symbols are skipped');
  }
  log.info(`holdings mapped to catalog ids: ${mappedHoldings}/${totalHoldings}`);
  log.info(`leveraged profiles: ${countBy(Object.values(profiles), (p) => String(p.leveraged))['true'] ?? 0}`);
  for (const [id, profile] of sampleRows(Object.entries(profiles), 3)) {
    log.info(
      `sample: ${id} → expenseRatio=${profile.expenseRatio} leveraged=${profile.leveraged} holdings=${profile.holdings.length} top=${profile.holdings[0]?.symbol ?? '—'}`,
    );
  }
}

main().catch((error) => {
  log.fail((error as Error).message);
  process.exitCode = 1;
});
