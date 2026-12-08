/**
 * The catalog: which tokenized stocks/ETFs/commodities exist and where they trade on Solana.
 *
 * Source of truth is `data/catalog.json`, built by T4 and embedded at build time
 * (`scripts/embed-data.mjs` → `src/data.generated.ts`). Before T4 lands — and in branches that do
 * not carry `data/` — we fall back to the `catalogItems` fixtures from `@moneta/shared`, exactly as
 * the T2 spec says, so the app can be built end-to-end against the contract on day one.
 */
import { CatalogEntry, EtfProfile } from '@moneta/shared';
import { catalogItems, qqqProfile } from '@moneta/shared/fixtures';
import { catalogJson, etfProfilesJson } from './data.generated';

export type Catalog = CatalogEntry[];

let cachedCatalog: Catalog | undefined;
let cachedEtfProfiles: Record<string, EtfProfileType> | undefined;

/** `EtfProfile` is both a zod schema and a type in the contract; alias the type once. */
type EtfProfileType = import('@moneta/shared').EtfProfile;

function stripQuote(entry: (typeof catalogItems)[number]): CatalogEntry {
  const { quote: _quote, ...rest } = entry;
  return rest;
}

/**
 * Parse `data/catalog.json`; anything malformed is dropped rather than crashing the Worker.
 * Exported for tests: T4 will produce this file, so the parse path must be covered before then.
 */
export function parseCatalog(raw: unknown): Catalog | undefined {
  if (!Array.isArray(raw) || raw.length === 0) return undefined;
  const parsed: CatalogEntry[] = [];
  for (const item of raw) {
    const result = CatalogEntry.safeParse(item);
    if (result.success) parsed.push(result.data);
  }
  return parsed.length > 0 ? parsed : undefined;
}

export function loadCatalog(): Catalog {
  if (cachedCatalog) return cachedCatalog;
  cachedCatalog = parseCatalog(catalogJson) ?? catalogItems.map(stripQuote);
  return cachedCatalog;
}

/** Test hook: forget the memoised catalog (only used by unit tests). */
export function resetCatalogCache(): void {
  cachedCatalog = undefined;
  cachedEtfProfiles = undefined;
}

export function findEntry(id: string): CatalogEntry | undefined {
  return loadCatalog().find((entry) => entry.id === id);
}

export function findEntryByMint(mint: string): CatalogEntry | undefined {
  return loadCatalog().find((entry) => entry.solana?.mint === mint);
}

/** Solana mints we care about, deduped (used to ask for prices in batches of 30). */
export function catalogMints(): string[] {
  const mints = new Set<string>();
  for (const entry of loadCatalog()) if (entry.solana?.mint) mints.add(entry.solana.mint);
  return [...mints];
}

/**
 * ETF profiles from `data/etf_profiles.json`.
 *
 * Until T4 produces that file we fall back to the single `qqqProfile` fixture so `GET /etf/:id`
 * and the ETF card in `GET /assets/:id` have a real, schema-valid answer for the demo ETF. The
 * fallback is only used when the data file is absent — never to shadow real data.
 */
export function loadEtfProfiles(): Record<string, EtfProfileType> {
  if (cachedEtfProfiles) return cachedEtfProfiles;
  const parsed = parseEtfProfiles(etfProfilesJson);
  cachedEtfProfiles = parsed ?? { 'invesco-qqq-etf': qqqProfile };
  return cachedEtfProfiles;
}

/** Exported for tests, same reason as `parseCatalog`. */
export function parseEtfProfiles(raw: unknown): Record<string, EtfProfileType> | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const out: Record<string, EtfProfileType> = {};
  for (const [assetId, profile] of Object.entries(raw as Record<string, unknown>)) {
    const result = EtfProfile.safeParse(profile);
    if (result.success) out[assetId] = result.data;
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

export function findEtfProfile(assetId: string): EtfProfileType | undefined {
  return loadEtfProfiles()[assetId];
}

/** Catalog entries keyed by their Solana mint (assets without a mint are absent). */
export function catalogByMint(): Map<string, CatalogEntry> {
  const map = new Map<string, CatalogEntry>();
  for (const entry of loadCatalog()) if (entry.solana?.mint) map.set(entry.solana.mint, entry);
  return map;
}
