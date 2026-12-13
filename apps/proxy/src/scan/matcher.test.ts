import type { CatalogEntry } from '@moneta/shared';
import { describe, expect, it } from 'vitest';
import { createMatcher } from './matcher';
import type { VisionResult } from './vision';

const apple: CatalogEntry = {
  id: 'apple',
  symbol: 'AAPL',
  name: 'Apple Inc.',
  type: 'stock',
  aliases: ['MacBook'],
  solana: {
    mint: '12345678901234567890123456789012',
    issuer: 'xStocks',
    coinId: 'apple-xstock',
    decimals: 8,
    liquidityUsd: 200_000,
    buyable: true,
    tokenProgram: 'token-2022',
  },
};
const catalog: CatalogEntry[] = [
  apple,
  { ...apple, id: 'starbucks', symbol: 'SBUX', name: 'Starbucks', aliases: [], solana: null },
  { ...apple, id: 'invesco-qqq-etf', symbol: 'QQQ', name: 'Invesco QQQ', type: 'etf', aliases: [] },
  { ...apple, id: 'gold', symbol: 'XAU', name: 'Gold', type: 'commodity', aliases: [], solana: null },
];
const themes = [
  { theme: 'drinks', keywords: ['tea', 'mug'], assetIds: ['starbucks', 'missing', 'starbucks'] },
  { theme: 'jewelry', keywords: ['ring', 'gold bar'], assetIds: ['gold'] },
  { theme: 'no-brand-fallback', keywords: ['unbranded'], assetIds: ['invesco-qqq-etf'] },
];
const matcher = createMatcher(catalog, { iPhone: 'apple', 'Ghost brand': 'missing' }, themes);
const company = (name: string, ticker?: string, confidence = 0.8): VisionResult['companies'][number] => ({
  name,
  ticker,
  confidence,
  relation: 'makes',
  why: 'This company makes the visible product.',
});

describe('scan matcher', () => {
  it('prefers the exact ticker to aliases and names', () => {
    expect(matcher.matchCompanies([company('iPhone', '$sbux')])[0].entry.id).toBe('starbucks');
  });

  it('matches explicit aliases and catalog aliases, and drops invalid alias targets', () => {
    expect(
      matcher
        .matchCompanies([company(' IPHONE '), company('MacBook'), company('Ghost brand')])
        .map(({ entry }) => entry.id),
    ).toEqual(['apple']);
  });

  it('normalizes legal suffixes and matches a conservative typo', () => {
    expect(
      matcher
        .matchCompanies([company('APPLE Corporation'), company('Starbuck Corporation')])
        .map(({ entry }) => entry.id),
    ).toEqual(['apple', 'starbucks']);
  });

  it('drops unknown or equally plausible fuzzy names', () => {
    const similar = [
      { ...apple, id: 'examplea', symbol: 'AAA', name: 'Examplea' },
      { ...apple, id: 'exampleb', symbol: 'BBB', name: 'Exampleb' },
      { ...apple, id: 'examplec', symbol: 'CCC', name: 'Examplec' },
    ];
    expect(createMatcher(similar, {}, []).matchCompanies([company('Examplez')])).toEqual([]);
    expect(matcher.matchCompanies([company('Unknown Vendor', 'FAKE'), company('Appl')])).toEqual([]);
  });

  it('retains the highest-confidence duplicate and ranks with buyability', () => {
    const matches = matcher.matchCompanies([
      company('Starbucks', 'SBUX', 0.96),
      company('iPhone', '', 0.5),
      company('Apple', 'AAPL', 0.7),
    ]);
    expect(matches.map(({ entry, company: result }) => [entry.id, result.confidence])).toEqual([
      ['apple', 0.7],
      ['starbucks', 0.96],
    ]);
    const extra = Array.from({ length: 6 }, (_, index) => ({ ...apple, id: `test-${index}`, symbol: `TEST${index}` }));
    expect(
      createMatcher(extra, null, null).matchCompanies(extra.map(({ symbol }) => company('Photo brand', symbol))),
    ).toHaveLength(5);
  });

  it('chooses a specific theme with catalog-valid IDs or a broad fallback', () => {
    expect(matcher.fallbackFor([{ label: 'Ceramic mugs', confidence: 0.95 }]).fallback?.assetIds).toEqual([
      'starbucks',
    ]);
    expect(matcher.fallbackFor([{ label: 'Steaming spring', confidence: 0.99 }]).fallback?.assetIds).toEqual([
      'invesco-qqq-etf',
    ]);
    expect(
      matcher.fallbackFor([
        { label: 'Gold bars', confidence: 0.85 },
        { label: 'tea', confidence: 0.95 },
      ]).fallback?.assetIds,
    ).toEqual(['gold']);
    expect(createMatcher(catalog, null, null).fallbackFor([]).fallback?.assetIds).toEqual(['invesco-qqq-etf']);
    expect(createMatcher([], null, themes).fallbackFor([]).fallback).toBeUndefined();
  });
});
