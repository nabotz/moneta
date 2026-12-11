import { describe, expect, it } from 'vitest'
import type { Insight } from '@moneta/shared'

import { isSourcedInsight, sourcedInsights } from './insights'

function insight(overrides: Partial<Insight> = {}): Insight {
  return {
    postedAt: '2026-12-10T08:00:00.000Z',
    summary: 'A short sourced summary.',
    title: 'Nvidia wins an order',
    ...overrides,
  }
}

describe('isSourcedInsight', () => {
  it('keeps an item that has a title and a date we can print', () => {
    expect(isSourcedInsight(insight())).toBe(true)
    // A summary is nice, not required: CoinGecko sometimes posts a headline only.
    expect(isSourcedInsight(insight({ summary: '' }))).toBe(true)
  })

  it('drops an item that cannot be shown with its source', () => {
    expect(isSourcedInsight(null)).toBe(false)
    expect(isSourcedInsight(undefined)).toBe(false)
    expect(isSourcedInsight(insight({ title: '   ' }))).toBe(false)
    expect(isSourcedInsight(insight({ postedAt: 'not a date' }))).toBe(false)
  })
})

describe('sourcedInsights', () => {
  it('returns nothing for the assets CoinGecko has no insights for', () => {
    // Production: the proxy answered 200 with `whyItMoved: []` for Apple, Microsoft, QQQ and Gold.
    expect(sourcedInsights([])).toEqual([])
    expect(sourcedInsights(null)).toEqual([])
    expect(sourcedInsights(undefined)).toEqual([])
  })

  it('keeps every sourced item when the asset has them', () => {
    const rows = sourcedInsights([insight(), insight({ title: 'Second story' })])
    expect(rows).toHaveLength(2)
    expect(rows.map((row) => row.title)).toEqual(['Nvidia wins an order', 'Second story'])
  })

  it('drops unusable rows but keeps the good ones beside them', () => {
    const rows = sourcedInsights([insight({ title: '' }), insight(), insight({ postedAt: '' })])
    expect(rows).toHaveLength(1)
    expect(rows[0].title).toBe('Nvidia wins an order')
  })

  it('trims whitespace and removes a story repeated across coins', () => {
    const rows = sourcedInsights([
      insight({ summary: '  padded  ', title: '  Nvidia wins an order  ' }),
      insight({ summary: 'padded', title: 'Nvidia wins an order' }),
    ])
    expect(rows).toHaveLength(1)
    expect(rows[0]).toEqual({
      postedAt: '2026-12-10T08:00:00.000Z',
      summary: 'padded',
      title: 'Nvidia wins an order',
    })
  })

  it('never changes what the source said', () => {
    const original = insight({ summary: 'Robotaxi fleet in Texas surpasses Waymo.' })
    const [kept] = sourcedInsights([original])
    expect(kept.summary).toBe(original.summary)
    expect(kept.postedAt).toBe(original.postedAt)
  })
})
