import { describe, expect, it } from 'vitest'

import { deriveMixRows, describeTargets, hasSimulatedValue, isEmptyPlan } from './jar-ui-model'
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

describe('deriveMixRows', () => {
  it('measures current weight against the Jar total only', () => {
    const rows = deriveMixRows(plan().targets, catalog, holdings())
    expect(rows.map((row) => row.currentBps)).toEqual([5699, 4301])
    expect(rows.map((row) => row.targetBps)).toEqual([6000, 4000])
  })

  it('leaves current weight unknown while there is nothing to weigh', () => {
    const rows = deriveMixRows(plan().targets, catalog, { state: 'ready', totalCents: 0, items: [] })
    expect(rows.every((row) => row.currentBps === null)).toBe(true)
    expect(rows.every((row) => row.valueCents === null)).toBe(true)
  })

  it('never counts a holding outside the plan', () => {
    const rows = deriveMixRows(
      plan().targets,
      catalog,
      holdings({
        totalCents: 5300,
        items: [{ assetId: 'apple', symbol: 'AAPL', name: 'Apple', valueCents: 5300 }],
      }),
    )
    expect(rows.find((row) => row.assetId === 'nvidia')?.currentBps).toBe(0)
    expect(rows).toHaveLength(2)
  })

  it('carries the simulated flag from the holding', () => {
    const rows = deriveMixRows(
      plan().targets,
      catalog,
      holdings({
        totalCents: 500,
        items: [{ assetId: 'apple', symbol: 'AAPL', name: 'Apple', valueCents: 500, simulated: true }],
      }),
    )
    expect(rows.find((row) => row.assetId === 'apple')?.simulated).toBe(true)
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
