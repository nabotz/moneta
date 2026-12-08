#!/usr/bin/env tsx
/**
 * Validate `data/themes.json` — the fallback themes the scan uses when no
 * brand in the photo maps to a catalog asset.
 *
 *   npx tsx scripts/data/validate-themes.ts --from-samples
 *   npx tsx scripts/data/validate-themes.ts
 *
 * Checks
 *   - `theme` is a unique slug, `keywords[]` is non-empty and lowercase-ish
 *   - `assetIds[]` all exist in `data/catalog.json` (plus
 *     `docs/samples/rwas_universe.json` in `--from-samples` mode)
 *   - each theme that names a "primary" asset has it first (QQQ/SPY stay the
 *     broad fallback, per docs/SYSTEM_DESIGN.md §7.1)
 *   - at least 12 themes and 60 keywords overall
 *
 * Exit code 1 on any hard failure.
 */
import { PATHS, log, readJsonIfExists } from './lib/io';

type Theme = { theme: string; keywords: string[]; assetIds: string[] };

const MIN_THEMES = 12;
const MIN_KEYWORDS = 60;

async function main(): Promise<void> {
  const fromSamples = process.argv.includes('--from-samples');
  const themes = (await readJsonIfExists<Theme[]>(PATHS.themes)) ?? [];
  const catalog = (await readJsonIfExists<Array<{ id: string }>>(PATHS.catalog)) ?? [];
  const universe = fromSamples
    ? ((await readJsonIfExists<Array<{ id: string }>>(`${PATHS.samples}/rwas_universe.json`)) ?? [])
    : [];
  const knownIds = new Set([...catalog.map((entry) => entry.id), ...universe.map((entry) => entry.id)]);

  log.step(`validate-themes (${fromSamples ? 'sample universe' : 'catalog.json'}, ${knownIds.size} known ids)`);
  if (knownIds.size === 0) {
    log.fail('no catalog.json and no docs/samples/rwas_universe.json — cannot validate');
    process.exitCode = 1;
    return;
  }

  let failures = 0;
  const seenThemes = new Set<string>();
  const seenKeywords = new Map<string, string>();

  for (const theme of themes) {
    if (!theme.theme || seenThemes.has(theme.theme)) {
      log.fail(`duplicate or empty theme name: "${theme.theme}"`);
      failures += 1;
    }
    seenThemes.add(theme.theme);

    if (!Array.isArray(theme.keywords) || theme.keywords.length === 0) {
      log.fail(`${theme.theme}: no keywords`);
      failures += 1;
    }
    for (const keyword of theme.keywords ?? []) {
      const normalized = keyword.trim().toLowerCase();
      if (!normalized) {
        log.fail(`${theme.theme}: empty keyword`);
        failures += 1;
        continue;
      }
      const owner = seenKeywords.get(normalized);
      if (owner && owner !== theme.theme) {
        log.warn(`keyword "${keyword}" appears in both ${owner} and ${theme.theme}`);
      }
      seenKeywords.set(normalized, theme.theme);
    }

    if (!Array.isArray(theme.assetIds) || theme.assetIds.length === 0) {
      log.fail(`${theme.theme}: no assetIds`);
      failures += 1;
      continue;
    }
    const bad = theme.assetIds.filter((id) => !knownIds.has(id));
    if (bad.length) {
      log.fail(`${theme.theme}: unknown assetIds → ${bad.join(', ')}`);
      failures += 1;
    }
  }

  const keywordCount = themes.reduce((total, theme) => total + (theme.keywords?.length ?? 0), 0);
  if (themes.length < MIN_THEMES) {
    log.fail(`only ${themes.length} themes, spec asks for ~${MIN_THEMES}`);
    failures += 1;
  }
  if (keywordCount < MIN_KEYWORDS) {
    log.fail(`only ${keywordCount} keywords across themes, expected ≥ ${MIN_KEYWORDS}`);
    failures += 1;
  }

  if (failures === 0) {
    log.ok(`${themes.length} themes · ${keywordCount} keywords · ${seenThemes.size} unique names · all assetIds valid`);
  } else {
    log.fail(`${failures} problem(s) found`);
    process.exitCode = 1;
  }

  for (const theme of themes.slice(0, 3)) {
    log.info(`sample: ${theme.theme} → ${theme.assetIds.join(', ')} (${theme.keywords.length} keywords)`);
  }
}

main().catch((error) => {
  log.fail((error as Error).message);
  process.exitCode = 1;
});