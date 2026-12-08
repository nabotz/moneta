#!/usr/bin/env tsx
/**
 * Validate `data/aliases.json` — the brand/product → Coingecko RWA asset id map
 * the scan matcher uses as its second matching step.
 *
 *   npx tsx scripts/data/validate-aliases.ts --from-samples   # offline
 *   npx tsx scripts/data/validate-aliases.ts                  # after a real catalog run
 *
 * An id is valid when it exists in `data/catalog.json`; in `--from-samples`
 * mode the offline universe `docs/samples/rwas_universe.json` also counts, so
 * aliases can be authored and checked before the Pro-key catalog run.
 *
 * Checks
 *   - every value is a known asset id (hard failure)
 *   - no duplicate alias keys after case/whitespace normalisation
 *   - no alias equals another asset's display name (would shadow a ticker match)
 *   - a minimum number of aliases is present
 *
 * Exit code 1 on any hard failure, so it can gate a merge.
 */
import { readJsonIfExists, PATHS, log } from './lib/io';
import { normalizeName } from './lib/names';

type AliasMap = Record<string, string>;

const MIN_ALIASES = 150;

async function main(): Promise<void> {
  const fromSamples = process.argv.includes('--from-samples');
  const strict = process.argv.includes('--strict');

  const aliases = (await readJsonIfExists<AliasMap>(PATHS.aliases)) ?? {};
  const catalog = (await readJsonIfExists<Array<{ id: string; name: string; symbol: string }>>(PATHS.catalog)) ?? [];
  const universe = fromSamples
    ? ((await readJsonIfExists<Array<{ id: string; name: string; symbol: string }>>(
        `${PATHS.samples}/rwas_universe.json`,
      )) ?? [])
    : [];

  const knownIds = new Set<string>([...catalog.map((entry) => entry.id), ...universe.map((entry) => entry.id)]);
  if (knownIds.size === 0) {
    log.fail('no catalog.json and no docs/samples/rwas_universe.json — cannot validate');
    process.exitCode = 1;
    return;
  }

  const namesById = new Map<string, { name: string; symbol: string }>();
  for (const entry of [...catalog, ...universe]) {
    if (!namesById.has(entry.id)) namesById.set(entry.id, { name: entry.name, symbol: entry.symbol });
  }

  log.step(`validate-aliases (${fromSamples ? 'sample universe' : 'catalog.json'}, ${knownIds.size} known ids)`);

  // ---- 1. ids -------------------------------------------------------------
  const badIds = Object.entries(aliases).filter(([, id]) => !knownIds.has(id));
  // ---- 2. duplicate keys after normalisation ------------------------------
  const normalizedKeys = new Map<string, string[]>();
  for (const key of Object.keys(aliases)) {
    const norm = normalizeName(key);
    normalizedKeys.set(norm, [...(normalizedKeys.get(norm) ?? []), key]);
  }
  const duplicateKeys = [...normalizedKeys.values()].filter((group) => group.length > 1);
  // ---- 3. alias keys colliding with a real asset name ---------------------
  const nameIndex = new Map<string, string[]>();
  for (const [id, meta] of namesById) {
    nameIndex.set(normalizeName(meta.name), [...(nameIndex.get(normalizeName(meta.name)) ?? []), id]);
  }
  const shadowing = Object.entries(aliases).filter(([key, id]) => {
    const owner = nameIndex.get(normalizeName(key));
    return owner && !owner.includes(id);
  });

  // ---- report -------------------------------------------------------------
  const byAsset = new Map<string, string[]>();
  for (const [alias, id] of Object.entries(aliases)) byAsset.set(id, [...(byAsset.get(id) ?? []), alias]);

  log.info(`aliases: ${Object.keys(aliases).length} · covered assets: ${byAsset.size}`);

  if (badIds.length) {
    log.fail(`${badIds.length} alias(es) point at an unknown asset id:`);
    for (const [alias, id] of badIds.slice(0, 40)) {
      const near = typeof id === 'string' && id
        ? [...knownIds].filter((candidate) => candidate.includes(id) || id.includes(candidate)).slice(0, 3)
        : [];
      log.fail(`  "${alias}" → "${id}"${near.length ? `  (did you mean: ${near.join(', ')}?)` : ''}`);
    }
    if (badIds.length > 40) log.fail(`  … and ${badIds.length - 40} more`);
  } else {
    log.ok('all alias ids exist');
  }

  if (duplicateKeys.length) {
    log.fail(`${duplicateKeys.length} alias key(s) collide after normalisation:`);
    for (const group of duplicateKeys.slice(0, 10)) log.fail(`  ${group.join(' / ')}`);
  } else {
    log.ok('no duplicate alias keys');
  }

  if (shadowing.length) {
    const message = `${shadowing.length} alias key(s) equal another asset's name (ticker match wins anyway, but it is confusing)`;
    if (strict) log.fail(message);
    else log.warn(message);
    for (const [key, id] of shadowing.slice(0, 10)) log.warn(`  "${key}" → ${id}`);
  }

  if (Object.keys(aliases).length < MIN_ALIASES) {
    log.fail(`only ${Object.keys(aliases).length} aliases, spec asks for ~${MIN_ALIASES}`);
    process.exitCode = 1;
  } else {
    log.ok(`${Object.keys(aliases).length} aliases (≥ ${MIN_ALIASES})`);
  }

  const samples = Object.entries(aliases).slice(0, 3);
  for (const [alias, id] of samples) log.info(`sample: "${alias}" → ${id} (${namesById.get(id)?.name ?? '?'})`);

  if (badIds.length || duplicateKeys.length || (strict && shadowing.length)) process.exitCode = 1;
}

main().catch((error) => {
  log.fail((error as Error).message);
  process.exitCode = 1;
});
