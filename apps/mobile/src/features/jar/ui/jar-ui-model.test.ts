import { describe, expect, it } from 'vitest'

import { deriveJarRingMix, deriveJarRows, describeTargets, hasSimulatedValue, isEmptyPlan } from './jar-ui-model'
import type { JarUiAssetOption, JarUiHoldings, JarUiPlan } from './jar-ui-types'

const catalog: JarUiAssetOption[] = [
  { assetId: 'apple', symbol: 'AAPL', name: 'Apple', buyable: true, leveraged: false },
  { assetId: 'nvidia', symbol: 'NVDA', name: 'Nvidia', buyable: true, leveraged: false },
  { assetId: 'coca-cola', symbol: 'KO', name: 'Coca-Cola', buyable: true, leveraged: false },
  { assetId: 'gold', symbol: 'XAU', name: 'Gold', buyable: false, leveraged: false },
]

function plan(overrides: Partial<JarUiPlan> = {}): JarUiPlan {
  return {
    targets: [
      { assetId: 'apple', weightBps: 6000 },
      { assetId: 'nvidia', weightBps: 4000 },
    ],
    weeklyCents: 500,
    weekday: 3,
    reminderEnabled: true,
    ...overrides,
  }
}

function holdings(overrides: Partial<JarUiHoldings> = {}): JarUiHoldings {
  return {
    state: 'ready',
    totalCents: 9300,
    items: [
      { assetId: 'apple', symbol: 'AAPL', name: 'Apple', valueCents: 5300 },
      { assetId: 'nvidia', symbol: 'NVDA', name: 'Nvidia', valueCents: 4000 },
    ],
    ...overrides,
  }
}

describe('deriveJarRingMix', () => {
  it.each(['ready', 'stale'] as const)('previews the planned mix after an empty %s read', (state) => {
    expect(deriveJarRingMix(plan().targets, holdings({ state, totalCents: 0, items: [] }))).toEqual({
      preview: true,
      slices: [
        { assetId: 'apple', weight: 6000 },
        { assetId: 'nvidia', weight: 4000 },
      ],
    })
  })

  it.each(['loading', 'unavailable', 'error'] as const)('uses a plain track when holdings are %s', (state) => {
    expect(deriveJarRingMix(plan().targets, holdings({ state, totalCents: null, items: [] }))).toEqual({
      preview: false,
      slices: [],
    })
  })

  it('uses holding values for a known mix', () => {
    expect(deriveJarRingMix(plan().targets, holdings())).toEqual({
      preview: false,
      slices: [
        { assetId: 'apple', weight: 5300 },
        { assetId: 'nvidia', weight: 4000 },
      ],
    })
  })
})

describe('deriveJarRows', () => {
  it('lists holdings by value with their share of the Jar total', () => {
    const rows = deriveJarRows(plan().targets, catalog, holdings())
    expect(rows.map((row) => [row.assetId, row.shareBps, row.valueCents])).toEqual([
      ['apple', 5699, 5300],
      ['nvidia', 4301, 4000],
    ])
  })

  it('previews the planned shares before the first save', () => {
    const rows = deriveJarRows(plan().targets, catalog, { state: 'ready', totalCents: 0, items: [] })
    expect(rows.map((row) => [row.assetId, row.shareBps, row.valueCents])).toEqual([
      ['apple', 6000, null],
      ['nvidia', 4000, null],
    ])
  })

  it('keeps a holding outside the plan and adds planned companies not bought yet', () => {
    const rows = deriveJarRows(
      [{ assetId: 'nvidia', weightBps: 10_000 }],
      catalog,
      holdings({
        totalCents: 5300,
        items: [{ assetId: 'apple', symbol: 'AAPL', name: 'Apple', valueCents: 5300 }],
      }),
    )
    expect(rows.map((row) => [row.assetId, row.shareBps, row.valueCents])).toEqual([
      ['apple', 10_000, 5300],
      ['nvidia', 0, null],
    ])
  })

  it('carries catalog names and logo paths', () => {
    const rows = deriveJarRows(
      plan().targets,
      [{ ...catalog[0], name: 'Apple Inc.', logoPath: '/logos/1/large/apple.png' }, ...catalog.slice(1)],
      holdings(),
    )
    expect(rows[0]).toMatchObject({ name: 'Apple Inc.', logoPath: '/logos/1/large/apple.png' })
  })
})

describe('hasSimulatedValue and isEmptyPlan', () => {
  it('detects a simulated holding and an empty plan', () => {
    expect(hasSimulatedValue(holdings())).toBe(false)
    expect(
      hasSimulatedValue(
        holdings({ items: [{ assetId: 'apple', symbol: 'AAPL', name: 'Apple', valueCents: 1, simulated: true }] }),
      ),
    ).toBe(true)
    expect(isEmptyPlan(plan({ targets: [] }))).toBe(true)
    expect(isEmptyPlan(plan())).toBe(false)
  })
})

describe('describeTargets', () => {
  it('joins names for a sentence', () => {
    expect(describeTargets([], catalog)).toBe('no companies')
    expect(describeTargets([{ assetId: 'apple', weightBps: 10_000 }], catalog)).toBe('Apple')
    expect(describeTargets(plan().targets, catalog)).toBe('Apple and Nvidia')
    expect(
      describeTargets(
        [
          { assetId: 'apple', weightBps: 4000 },
          { assetId: 'nvidia', weightBps: 3000 },
          { assetId: 'coca-cola', weightBps: 3000 },
        ],
        catalog,
      ),
    ).toBe('Apple, Nvidia and Coca-Cola')
  })
})
