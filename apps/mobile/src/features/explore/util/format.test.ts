import { describe, expect, it } from 'vitest'
import { catalogItems, qqqProfile } from '@moneta/shared/fixtures'

import {
  buyabilityLabel,
  buyableState,
  catalogById,
  filterCatalog,
  isValidCatalogEntry,
  matchesQuery,
} from './catalog-filter'
import { catalogDisplay } from '../../api/util/catalog-display'
import { chartChange, chartGeometry, chartWithQuote } from './chart'
import { fundFacts, isLeveraged, sortedHoldings, sortedSectors } from './etf'
import { exploreHighlights } from './explore-highlights'
import {
  formatBpsPercent,
  formatFractionPercent,
  formatIsoDate,
  formatPercentChange,
  formatSourceAge,
  formatWeightInput,
  parseWeightPercentInput,
  describeError,
} from './format'
import type { CatalogItem } from '@moneta/shared'

function row(overrides: Partial<CatalogItem> & { id: string }): CatalogItem {
  const base = catalogItems.find((item) => item.id === 'apple')
  if (!base) throw new Error('apple fixture missing')
  return { ...base, ...overrides }
}

describe('formatFractionPercent', () => {
  it('renders the QQQ expense ratio as 0.18%, not 0.0018%', () => {
    expect(formatFractionPercent(qqqProfile.expenseRatio)).toBe('0.18%')
    expect(formatFractionPercent(qqqProfile.dividendYield ?? 0)).toBe('0.45%')
  })

  it('renders fund holding and sector weights', () => {
    expect(formatFractionPercent(0.0863)).toBe('8.63%')
    expect(formatFractionPercent(0.521)).toBe('52.1%')
    expect(formatFractionPercent(0)).toBe('0%')
    expect(formatFractionPercent(1)).toBe('100%')
  })

  it('never prints NaN or Infinity', () => {
    expect(formatFractionPercent(Number.NaN)).toBe('Not available')
    expect(formatFractionPercent(Number.POSITIVE_INFINITY)).toBe('Not available')
  })

  it('keeps two decimals where they carry meaning', () => {
    expect(formatFractionPercent(0.0018)).toBe('0.18%')
    expect(formatFractionPercent(0.0045)).toBe('0.45%')
    expect(formatFractionPercent(0.0001)).toBe('0.01%')
  })
})

describe('percent and money formatting', () => {
  it('formats basis points back to a percent', () => {
    expect(formatBpsPercent(10_000)).toBe('100%')
    expect(formatBpsPercent(3_550)).toBe('35.5%')
    expect(formatBpsPercent(1)).toBe('0.01%')
  })

  it('formats changes without a sign and never as NaN', () => {
    expect(formatPercentChange(-4.2)).toBe('4.2%')
    expect(formatPercentChange(0.8)).toBe('0.8%')
    expect(formatPercentChange(Number.NaN)).toBe('Not available')
  })

  it('formats dates and degrades honestly', () => {
    expect(formatIsoDate('2026-12-04T00:01:00.000Z')).toMatch(/^4 Dec 2026$/)
    expect(formatIsoDate('not a date')).toBe('Date unavailable')
  })

  it('labels insight sources with an age', () => {
    const now = Date.parse('2026-12-07T12:00:00.000Z')
    expect(formatSourceAge('2026-12-05T09:12:00.000Z', now)).toBe('CoinGecko, 2 days ago')
    expect(formatSourceAge('2026-12-07T09:00:00.000Z', now)).toBe('CoinGecko, 3 hours ago')
    expect(formatSourceAge('2026-11-01T09:00:00.000Z', now)).toBe('CoinGecko, 1 Nov 2026')
    expect(formatSourceAge('bogus', now)).toBe('CoinGecko, date unavailable')
  })

  it('round-trips a manual weight field', () => {
    expect(parseWeightPercentInput('35.5')).toEqual({ ok: true, weightBps: 3550 })
    expect(parseWeightPercentInput(' 12.34% ')).toEqual({ ok: true, weightBps: 1234 })
    expect(parseWeightPercentInput('')).toEqual({ ok: false, problem: 'Enter a weight.' })
    expect(parseWeightPercentInput('12.345')).toEqual({
      ok: false,
      problem: 'Use a number from 0 to 100 with up to two decimals.',
    })
    expect(parseWeightPercentInput('-5')).toEqual({
      ok: false,
      problem: 'Use a number from 0 to 100 with up to two decimals.',
    })
    expect(parseWeightPercentInput('abc')).toEqual({
      ok: false,
      problem: 'Use a number from 0 to 100 with up to two decimals.',
    })
    expect(parseWeightPercentInput('120')).toEqual({ ok: false, problem: 'A weight cannot be above 100%.' })
    expect(formatWeightInput(3550)).toBe('35.5')
    expect(formatWeightInput(10_000)).toBe('100')
  })

  it('describes offline errors in plain English', () => {
    expect(describeError(new TypeError('Network request failed')).message).toBe(
      'Moneta cannot reach the network. Check your connection and try again.',
    )
    // A timeout is a connection problem with its own advice, not raw upstream text.
    expect(describeError(new Error('Upstream timeout')).message).toBe(
      'Moneta waited too long for an answer. Check your connection and try again.',
    )
    expect(describeError(new Error('This asset is not in the catalog.')).message).toBe(
      'Moneta could not load this data. Try again.',
    )
    expect(describeError('a string').canRetry).toBe(true)
    expect(describeError(undefined).message).toBe('Moneta could not load this data. Try again.')
  })
})

describe('catalog filtering', () => {
  const catalog = catalogItems

  it('matches name, ticker and aliases case-insensitively', () => {
    expect(matchesQuery(catalogItems[0], 'aapl')).toBe(true)
    expect(matchesQuery(catalogItems[0], 'apple')).toBe(true)
    expect(matchesQuery(catalogItems[0], 'airpods')).toBe(true)
    expect(matchesQuery(catalogItems[0], 'zzz')).toBe(false)
    expect(matchesQuery(catalogItems[0], '   ')).toBe(true)
  })

  it('sorts Stocks by quoted liquidity with missing quotes last', () => {
    const stocks = filterCatalog(catalog, { filter: 'stocks', query: '' })
    expect(stocks.every((item) => item.type === 'stock')).toBe(true)
    expect(stocks.map((item) => item.id)).toEqual(['nvidia', 'micron-technology', 'apple', 'broadcom', 'walmart'])
  })

  it('breaks liquidity ties by name and keeps zero-liquidity quotes before missing quotes', () => {
    const quote = catalogItems[0].quote!
    const rows = [
      row({ id: 'unquoted', name: 'Aaron', quote: null }),
      row({ id: 'z', name: 'Zeta', quote: { ...quote, liquidityUsd: 50 } }),
      row({ id: 'a', name: 'Alpha', quote: { ...quote, liquidityUsd: 50 } }),
      row({ id: 'zero', name: 'Zero', quote: { ...quote, liquidityUsd: 0, buyable: false } }),
    ]
    expect(filterCatalog(rows, { filter: 'stocks', query: '' }).map(({ id }) => id)).toEqual([
      'a',
      'z',
      'zero',
      'unquoted',
    ])
  })

  it('filters ETFs and Gold tabs', () => {
    expect(filterCatalog(catalog, { filter: 'etfs', query: '' }).map((item) => item.symbol)).toEqual(['QQQ'])
    expect(filterCatalog(catalog, { filter: 'gold', query: '' }).map((item) => item.symbol)).toEqual(['XAU'])
  })

  it('returns nothing for a query with no match', () => {
    expect(filterCatalog(catalog, { filter: 'stocks', query: 'zzzzz' })).toEqual([])
    expect(filterCatalog(catalog, { filter: 'stocks', query: 'qqq' })).toEqual([])
  })

  it('treats an empty query as all rows in the tab', () => {
    expect(filterCatalog(catalog, { filter: 'stocks', query: '  ' })).toHaveLength(5)
  })

  it('drops entries that cannot be shown honestly', () => {
    expect(isValidCatalogEntry(row({ id: 'apple' }))).toBe(true)
    expect(isValidCatalogEntry(row({ id: 'x', solana: { ...catalogItems[0].solana!, mint: 'short' } }))).toBe(false)
    expect(isValidCatalogEntry(row({ id: 'x', solana: { ...catalogItems[0].solana!, decimals: -1 } }))).toBe(false)
    expect(isValidCatalogEntry(row({ id: 'x', quote: { ...catalogItems[0].quote!, price: Number.NaN } }))).toBe(false)
    expect(isValidCatalogEntry(row({ id: 'x', symbol: '  ' }))).toBe(false)
  })

  it('never calls a listing buyable without a live price', () => {
    expect(buyableState(row({ id: 'apple' }))).toBe('buyable')
    expect(buyabilityLabel(row({ id: 'apple' }))).toBe('Buyable on Solana')
    expect(buyableState(row({ id: 'x', quote: null }))).toBe('no-price')
    expect(buyabilityLabel(row({ id: 'x', quote: null }))).toBe('No price right now, buying is paused')
    expect(buyableState(catalogItems.find((item) => item.id === 'walmart')!)).toBe('no-listing')
    expect(
      buyableState(
        row({
          id: 'thin',
          solana: { ...catalogItems[0].solana!, buyable: false, liquidityUsd: 12 },
        }),
      ),
    ).toBe('thin-liquidity')
    expect(
      buyableState(
        row({
          id: 'stale',
          quote: { ...catalogItems[0].quote!, buyable: false, liquidityUsd: 12 },
        }),
      ),
    ).toBe('thin-liquidity')
  })

  it('indexes the catalog by id', () => {
    expect(catalogById(catalog).get('nvidia')?.symbol).toBe('NVDA')
    expect(catalogById(catalog).get('nope')).toBeUndefined()
  })
})

describe('Explore home highlights', () => {
  const quote = catalogItems[0].quote!

  it('ranks the five largest absolute moves and excludes leveraged and unavailable assets', () => {
    const assets = [
      ...[2, -5, 3, 4, 8, -7].map((change7d) => row({ id: `move-${change7d}`, quote: { ...quote, change7d } })),
      row({ id: 'leveraged', leveraged: true, quote: { ...quote, change7d: 40 } }),
      row({ id: 'not-buyable', quote: { ...quote, buyable: false, change7d: -50 } }),
      row({ id: 'unquoted', quote: null }),
    ]
    expect(exploreHighlights(assets).movers.map(({ id }) => id)).toEqual([
      'move-8',
      'move--7',
      'move--5',
      'move-4',
      'move-3',
    ])
    expect(exploreHighlights(assets.slice(0, 2)).movers).toEqual([])
  })

  it('shows only catalogued brands in the curated order once four are present', () => {
    const assets = ['nike', 'unknown', 'coca-cola', 'apple', 'tesla'].map((id) => row({ id }))
    expect(exploreHighlights(assets).brands.map(({ id }) => id)).toEqual(['apple', 'coca-cola', 'tesla', 'nike'])
    expect(exploreHighlights(assets.slice(0, 4)).brands).toEqual([])
  })
})

describe('catalog display', () => {
  it('uses one display convention while retaining the listing identity', () => {
    const alibaba = { id: 'alibaba', name: 'Alibaba - ADR', symbol: 'baba Stock', quote: null }
    expect(catalogDisplay(alibaba)).toEqual({ ...alibaba, symbol: 'BABA' })
    expect(catalogDisplay({ id: 'strategy-pp-variable', name: 'Strategy PP Variable', symbol: 'STRC' }).name).toBe(
      'Strategy Stretch Preferred',
    )
    expect(catalogDisplay({ id: 'groupon', name: 'Groupon Inc Common Stock', symbol: 'GRPN' }).name).toBe('Groupon Inc')
  })
})

describe('chart geometry', () => {
  it('maps points into the viewBox and reports the range', () => {
    const geometry = chartGeometry(
      [
        { p: 10, t: 0 },
        { p: 20, t: 10 },
      ],
      100,
      50,
    )
    expect(geometry?.points).toHaveLength(2)
    expect(geometry?.points[0]).toEqual({ x: 3, y: 47 })
    expect(geometry?.points[1]).toEqual({ x: 97, y: 3 })
    expect(geometry?.label).toBe('10.00 to 20.00')
  })

  it('includes the displayed quote at the right edge and in the price range', () => {
    const history = [
      { p: 354.28, t: 1000 },
      { p: 341.29, t: 2000 },
    ]
    const points = chartWithQuote(history, { price: 340.63, updatedAt: '1970-01-01T00:00:01.000Z' })
    expect(points.at(-1)).toEqual({ p: 340.63, t: 2000 })
    expect(history).toHaveLength(2)
    const geometry = chartGeometry(points, 100, 50)
    expect(geometry?.points.at(-1)).toEqual({ x: 97, y: 47 })
    expect(geometry?.label).toBe('340.63 to 354.28')
  })

  it('keeps incomplete history incomplete and ignores unavailable quotes', () => {
    const history = [{ p: 10, t: 1000 }]
    expect(chartWithQuote(history, { price: 12, updatedAt: '1970-01-01T00:00:02.000Z' })).toBe(history)
    const fullHistory = [...history, { p: 11, t: 2000 }]
    expect(chartWithQuote(fullHistory, { price: 0, updatedAt: '1970-01-01T00:00:02.000Z' })).toBe(fullHistory)
  })

  it('centres a flat series instead of dividing by zero', () => {
    const geometry = chartGeometry(
      [
        { p: 5, t: 0 },
        { p: 5, t: 10 },
      ],
      100,
      50,
    )
    expect(geometry?.points.every((point) => point.y === 25)).toBe(true)
  })

  it('refuses to draw a trend from fewer than two points', () => {
    expect(chartGeometry([{ p: 5, t: 0 }], 100, 50)).toBeNull()
    expect(chartGeometry([], 100, 50)).toBeNull()
    expect(
      chartGeometry(
        [
          { p: 1, t: 0 },
          { p: 2, t: 1 },
        ],
        0,
        50,
      ),
    ).toBeNull()
  })

  it('computes the change across the window', () => {
    expect(
      chartChange([
        { p: 100, t: 0 },
        { p: 110, t: 1 },
      ]),
    ).toBeCloseTo(10)
    expect(
      chartChange([
        { p: 0, t: 0 },
        { p: 110, t: 1 },
      ]),
    ).toBeUndefined()
    expect(chartChange([{ p: 100, t: 0 }])).toBeUndefined()
  })
})

describe('ETF holdings and fund facts', () => {
  const catalog = catalogById(catalogItems)

  it('sorts holdings by weight and labels the buyable ones', () => {
    const rows = sortedHoldings(qqqProfile, catalog)
    expect(rows.map((row) => row.symbol)).toEqual(['AAPL', 'NVDA', 'MSFT'])
    expect(rows.map((row) => row.weightLabel)).toEqual(['8.63%', '6.16%', '5.96%'])
    expect(rows[0].status).toBe('buyable')
    expect(rows[0].statusLabel).toBe('Buyable on Solana')
    // Microsoft has no catalog id, so the row says so instead of guessing a listing.
    expect(rows[2].status).toBe('not-in-catalog')
    expect(rows[2].statusLabel).toBe('Not in the Moneta catalog yet')
  })

  it('never calls a holding buyable when the quote is not buyable or the price is zero', () => {
    const profile = {
      ...qqqProfile,
      holdings: [
        { symbol: 'AAPL', name: 'Apple Inc', weight: 0.5, assetId: 'apple' },
        { symbol: 'NVDA', name: 'Nvidia Corp', weight: 0.5, assetId: 'nvidia' },
      ],
    }
    const apple = catalog.get('apple')!
    const nvidia = catalog.get('nvidia')!
    const overrides = new Map([
      ['apple', { ...apple, quote: { ...apple.quote!, buyable: false } }],
      ['nvidia', { ...nvidia, quote: { ...nvidia.quote!, price: 0 } }],
    ])
    const rows = sortedHoldings(profile, overrides)
    expect(rows[0].status).toBe('thin-liquidity')
    expect(rows[0].statusLabel).toBe('Not enough Solana liquidity yet')
    expect(rows[1].status).toBe('no-price')
    expect(rows[1].statusLabel).toBe('No price right now, buying is paused')
  })

  it('sorts sectors and formats fractions as percentages with two decimals', () => {
    const sectors = sortedSectors(qqqProfile)
    expect(sectors[0]).toEqual({ sector: 'Information Technology', weight: 0.521, weightLabel: '52.1%' })
    expect(sectors[sectors.length - 1].sector).toBe('Health Care')
  })

  it('formats fund facts and reads leverage from either the catalog or the profile', () => {
    const facts = fundFacts(qqqProfile)
    expect(facts.expenseRatio).toBe('0.18%')
    expect(facts.dividendYield).toBe('0.45%')
    expect(facts.topHoldingsShare).toBe('20.75%')
    const qqq = catalog.get('invesco-qqq-etf')
    expect(isLeveraged(qqq, qqqProfile)).toBe(false)
    expect(isLeveraged({ leveraged: true }, qqqProfile)).toBe(true)
    expect(isLeveraged(qqq, { ...qqqProfile, leveraged: true })).toBe(true)
    expect(isLeveraged(undefined, qqqProfile)).toBe(false)
  })
})
