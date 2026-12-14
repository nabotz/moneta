import { scanResult } from '@moneta/shared/fixtures'
import type { ScanResult } from '@moneta/shared'
import { describe, expect, it } from 'vitest'

import {
  TAG_SLOTS,
  formatScanChange,
  formatScanPrice,
  scanResultsView,
  scanRowFor,
  tagSlotFor,
} from './scan-ui-result-model'
import {
  TAG_TICKER_DURATION_MS,
  TAG_TICKER_STEP_MS,
  shouldAnimateTags,
  tagTickerDelays,
  tagTickerTotalMs,
} from './scan-ui-result-motion'

const appleRow = scanResult.companies[0]

describe('formatScanPrice', () => {
  it('shows two decimals for normal token prices', () => {
    expect(formatScanPrice(347.51, 'usd')).toBe('$347.51')
    expect(formatScanPrice(1234.5, 'usd')).toBe('$1,234.50')
  })

  it('keeps enough decimals for sub-cent prices instead of printing $0.00', () => {
    expect(formatScanPrice(0.004321, 'usd')).toBe('$0.004321')
  })

  it('says so when there is no usable price', () => {
    expect(formatScanPrice(Number.NaN, 'usd')).toBe('Price unavailable')
    expect(formatScanPrice(-1, 'usd')).toBe('Price unavailable')
  })
})

describe('formatScanChange', () => {
  it('names the direction in words and leaves the sign to the number', () => {
    expect(formatScanChange(2.1)).toEqual({
      amount: '2.1%',
      direction: 'up',
      label: 'Up 2.1% this week',
      lead: 'Up',
      trail: 'this week',
    })
    expect(formatScanChange(-4.2)).toEqual({
      amount: '4.2%',
      direction: 'down',
      label: 'Down 4.2% this week',
      lead: 'Down',
      trail: 'this week',
    })
  })

  it('treats a flat week and a missing quote as their own states', () => {
    expect(formatScanChange(0)).toEqual({ direction: 'flat', label: 'No change this week' })
    expect(formatScanChange(undefined)).toEqual({ direction: 'unknown', label: 'Change unavailable' })
    expect(formatScanChange(null)).toEqual({ direction: 'unknown', label: 'Change unavailable' })
  })

  it('keeps the split parts consistent with the whole sentence', () => {
    for (const change of [2.1, -4.2, 0.004, -0.004]) {
      const view = formatScanChange(change)
      expect(`${view.lead} ${view.amount} ${view.trail}`).toBe(view.label)
    }
    expect(formatScanChange(0.004).amount).toBe('less than 0.01%')
  })
})

describe('scanRowFor', () => {
  it('builds a plain row from a contract company', () => {
    const row = scanRowFor(appleRow)
    expect(row.assetId).toBe('apple')
    expect(row.symbol).toBe('AAPL')
    expect(row.relationLabel).toBe('Makes')
    expect(row.priceLabel).toBe('$347.51')
    expect(row.changeLabel).toBe('Up 2.1% this week')
    expect(row.changeDirection).toBe('up')
    expect(row.changeAmount).toBe('2.1%')
    expect(row.isBuyable).toBe(true)
    expect(row.why).toBe('Apple designs and sells the iPhone.')
  })

  it('keeps a company whose quote is missing, without inventing a price', () => {
    const row = scanRowFor({ ...appleRow, quote: null })
    expect(row.priceLabel).toBe('Price unavailable')
    expect(row.changeLabel).toBe('Price unavailable')
    expect(row.changeDirection).toBe('unknown')
    expect(row.isBuyable).toBe(false)
  })

  it('does not offer a demo review for a result the proxy marks unbuyable', () => {
    const row = scanRowFor({ ...appleRow, quote: { ...appleRow.quote!, buyable: false } })
    expect(row.isBuyable).toBe(false)
  })

  it('keeps Demo review disabled when an otherwise buyable quote has a zero price', () => {
    const row = scanRowFor({ ...appleRow, quote: { ...appleRow.quote!, buyable: true, price: 0 } })
    expect(row.isBuyable).toBe(false)
  })

  it('shows buyability but withholds the USD Demo action for a non-USD quote', () => {
    const row = scanRowFor({ ...appleRow, quote: { ...appleRow.quote!, currency: 'idr' } })
    expect(row.isBuyable).toBe(true)
    expect(row.canReviewDemo).toBe(false)
    expect(scanRowFor(appleRow).canReviewDemo).toBe(true)
  })

  it('labels a sample price as sample data instead of CoinGecko', () => {
    expect(scanRowFor(appleRow, { isSampleData: true }).priceCaption).toBe('Sample token price from bundled data')
    expect(scanRowFor(appleRow).priceCaption).toBe('CoinGecko token price')
  })
})

describe('scanResultsView', () => {
  it('keeps the proxy order and one tag per company', () => {
    const view = scanResultsView(scanResult)
    expect(view.isFallback).toBe(false)
    expect(view.rows.map((row) => row.assetId)).toEqual(['apple', 'broadcom', 'micron-technology'])
    expect(view.tags.map((tag) => tag.symbol)).toEqual(['AAPL', 'AVGO', 'MU'])
    expect(view.tags.map((tag) => tag.name)).toEqual(['Apple', 'Broadcom', 'Micron Technology'])
    expect(view.headline).toBe('3 companies behind this photo')
  })

  it('only claims "all buyable" when every row is buyable', () => {
    const result: ScanResult = {
      ...scanResult,
      companies: [scanResult.companies[0], { ...scanResult.companies[1], quote: null }],
    }
    expect(scanResultsView(result).headline).toBe('2 companies behind this photo')
  })

  it('words a single result as one company', () => {
    const result: ScanResult = { ...scanResult, companies: [scanResult.companies[0]] }
    expect(scanResultsView(result).headline).toBe('1 company behind this photo')
  })

  it('never carries more than five tags, which is the contract cap', () => {
    const many = Array.from({ length: 8 }, (_, index) => ({
      ...appleRow,
      assetId: `asset-${index}`,
      symbol: `T${index}`,
    }))
    const view = scanResultsView({ ...scanResult, companies: many })
    expect(view.rows).toHaveLength(8)
    expect(view.tags).toHaveLength(5)
  })

  it('shows the contract theme fallback when no company matched', () => {
    const result: ScanResult = {
      scanId: 'scan_fallback',
      seen: [{ label: 'ceramic mug', confidence: 0.9 }],
      companies: [],
      fallback: {
        reason: 'No specific company matched the catalog. Explore assets related to what the photo shows.',
        assetIds: ['invesco-qqq-etf', 'apple'],
      },
    }
    const view = scanResultsView(result)
    expect(view.isFallback).toBe(true)
    expect(view.tags).toEqual([])
    expect(view.fallbackAssetIds).toEqual(['invesco-qqq-etf', 'apple'])
    expect(view.fallbackReason).toContain('No specific company matched the catalog.')
    expect(view.headline).toBe('No company matched this photo')
  })

  it('still explains itself when the proxy sends no fallback at all', () => {
    const view = scanResultsView({ scanId: 'scan_empty', seen: [], companies: [] })
    expect(view.isFallback).toBe(true)
    expect(view.fallbackAssetIds).toEqual([])
    expect(view.fallbackReason).toBe('No specific company matched the catalog. Try a clearer photo.')
  })
})

describe('tag slots', () => {
  it('keeps every slot inside the photo frame', () => {
    for (const slot of TAG_SLOTS) {
      expect(slot.left).toBeGreaterThanOrEqual(0)
      expect(slot.top).toBeGreaterThanOrEqual(0)
      expect(slot.left).toBeLessThan(80)
      expect(slot.top).toBeLessThan(92)
    }
  })

  it('returns a percentage position and wraps for extra indices', () => {
    expect(tagSlotFor(0)).toEqual({ left: '6%', top: '28%' })
    expect(tagSlotFor(TAG_SLOTS.length)).toEqual(tagSlotFor(0))
  })
})

describe('tag ticker motion', () => {
  it('animates only when the platform allows motion', () => {
    expect(shouldAnimateTags(false)).toBe(true)
    expect(shouldAnimateTags(true)).toBe(false)
  })

  it('staggers tags by a fixed step', () => {
    expect(tagTickerDelays(3, false)).toEqual([0, TAG_TICKER_STEP_MS, 2 * TAG_TICKER_STEP_MS])
  })

  it('collapses every delay to zero under reduced motion', () => {
    expect(tagTickerDelays(3, true)).toEqual([0, 0, 0])
    expect(tagTickerTotalMs(3, true)).toBe(0)
  })

  it('reports no length for an empty tag set and never returns a negative delay', () => {
    expect(tagTickerDelays(0, false)).toEqual([])
    expect(tagTickerTotalMs(0, false)).toBe(0)
    expect(tagTickerDelays(-4, false)).toEqual([])
    expect(tagTickerDelays(2, false).every((delay) => delay >= 0)).toBe(true)
  })

  it('finishes the last tag after its own duration', () => {
    expect(tagTickerTotalMs(3, false)).toBe(2 * TAG_TICKER_STEP_MS + TAG_TICKER_DURATION_MS)
    expect(tagTickerDelays(5, false)).toEqual([0, 65, 130, 195, 260])
    expect(tagTickerTotalMs(5, false)).toBe(380)
  })
})
