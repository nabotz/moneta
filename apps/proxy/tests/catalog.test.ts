/**
 * Data-file parsing: `data/catalog.json` and `data/etf_profiles.json` come from T4 and are embedded
 * at build time. The proxy must be robust to both "file not there yet" (today) and "file there but
 * one row is broken" (after every regeneration), because a bad row must never take the API down.
 */
import { describe, expect, it, vi } from 'vitest';
import { catalogItems, qqqProfile } from '@moneta/shared/fixtures';
import { findEtfProfile, loadCatalog, loadEtfProfiles, parseCatalog, parseEtfProfiles, resetCatalogCache } from '../src/catalog';

vi.mock('../src/data.generated', () => ({ catalogJson: null, etfProfilesJson: null }));

const { quote: _quote, ...appleEntry } = catalogItems[0]!;
const { quote: _qqqQuote, ...qqqEntry } = catalogItems.find((entry) => entry.id === 'invesco-qqq-etf')!;

describe('parseCatalog', () => {
  it('accepts a catalog-shaped array', () => {
    const parsed = parseCatalog([appleEntry]);
    expect(parsed).toHaveLength(1);
    expect(parsed?.[0]?.id).toBe('apple');
  });

  it('drops malformed rows but keeps the good ones', () => {
    const parsed = parseCatalog([appleEntry, { id: 'broken' }, null, 42]);
    expect(parsed).toHaveLength(1);
  });

  it('returns undefined for non-arrays, empty arrays and all-bad rows', () => {
    expect(parseCatalog(null)).toBeUndefined();
    expect(parseCatalog({})).toBeUndefined();
    expect(parseCatalog([])).toBeUndefined();
    expect(parseCatalog([{ id: 'broken' }])).toBeUndefined();
  });

  it('rejects a catalog whose solana listing violates the contract', () => {
    const bad = { ...appleEntry, solana: { ...appleEntry.solana, tokenProgram: 'spl-token-v9' } };
    expect(parseCatalog([bad])).toBeUndefined();
  });
});

describe('parseEtfProfiles', () => {
  it('accepts a Record<assetId, EtfProfile>', () => {
    const parsed = parseEtfProfiles({ 'invesco-qqq-etf': qqqProfile });
    expect(parsed?.['invesco-qqq-etf']?.expenseRatio).toBe(qqqProfile.expenseRatio);
  });

  it('drops malformed profiles and returns undefined when none survive', () => {
    expect(parseEtfProfiles({ bad: { leveraged: 'yes' } })).toBeUndefined();
    expect(parseEtfProfiles([qqqProfile])).toBeUndefined();
    expect(parseEtfProfiles(null)).toBeUndefined();
  });
});

describe('loadCatalog / loadEtfProfiles', () => {
  it('falls back to @moneta/shared fixtures when data/*.json is absent', () => {
    resetCatalogCache();
    const catalog = loadCatalog();
    expect(catalog.map((entry) => entry.id)).toContain('nvidia');
    // Fixtures carry `quote` on each item; the catalog must not (quotes are live, not static).
    expect('quote' in catalog[0]!).toBe(false);
  });

  it('reports a missing ETF profile when the file is absent', () => {
    resetCatalogCache();
    const profiles = loadEtfProfiles();
    expect(profiles).toEqual({});
    expect(findEtfProfile('invesco-qqq-etf')).toBeUndefined();
  });

  it('memoises the catalog (no re-parse per request)', () => {
    resetCatalogCache();
    expect(loadCatalog()).toBe(loadCatalog());
  });

  void qqqEntry;
});
