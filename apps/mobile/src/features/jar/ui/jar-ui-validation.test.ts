import { describe, expect, it } from 'vitest'

import type { JarUiPlan } from './jar-ui-types'
import {
  addAssetToMix,
  canCommitJarDraft,
  normalizeWeights,
  remainingWeightBps,
  totalWeightBps,
  validateJarDraft,
} from './jar-ui-validation'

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

function fields(draft: JarUiPlan, catalogIds?: ReadonlySet<string>) {
  return validateJarDraft(draft, catalogIds).map((issue) => issue.field)
}

describe('addAssetToMix', () => {
  it('adds the first asset and leaves an existing draft intact', () => {
    expect(addAssetToMix([], 'apple')).toEqual([{ assetId: 'apple', weightBps: 10000 }])
    const targets = plan().targets
    expect(addAssetToMix(targets, 'tesla')).toEqual([
      { assetId: 'apple', weightBps: 5000 },
      { assetId: 'nvidia', weightBps: 4000 },
      { assetId: 'tesla', weightBps: 1000 },
    ])
    expect(targets[0].weightBps).toBe(6000)
  })

  it('prevents a duplicate and keeps the smallest existing target positive', () => {
    expect(addAssetToMix(plan().targets, 'apple')).toBeUndefined()
    const targets = [
      { assetId: 'first', weightBps: 9999 },
      { assetId: 'tiny', weightBps: 1 },
    ]
    const proposed = addAssetToMix(targets, 'new')!
    expect(totalWeightBps(proposed)).toBe(10000)
    expect(proposed[1].weightBps).toBe(1)
  })
})

describe('validateJarDraft', () => {
  it('accepts a complete draft', () => {
    expect(validateJarDraft(plan())).toEqual([])
    expect(canCommitJarDraft(plan())).toBe(true)
  })

  it('rejects a weekly amount below one dollar and above the ceiling', () => {
    expect(fields(plan({ weeklyCents: 0 }))).toContain('weekly')
    expect(fields(plan({ weeklyCents: 99 }))).toContain('weekly')
    expect(fields(plan({ weeklyCents: 500.5 }))).toContain('weekly')
    expect(fields(plan({ weeklyCents: 1_000_001 }))).toContain('weekly')
    expect(fields(plan({ weeklyCents: 100 }))).not.toContain('weekly')
  })

  it('rejects a weekday outside 0 through 6', () => {
    expect(fields(plan({ weekday: 7 }))).toContain('weekday')
    expect(fields(plan({ weekday: -1 }))).toContain('weekday')
    expect(fields(plan({ weekday: 0 }))).not.toContain('weekday')
    expect(fields(plan({ weekday: 6 }))).not.toContain('weekday')
  })

  it('requires at least one target', () => {
    expect(fields(plan({ targets: [] }))).toContain('targets')
    expect(canCommitJarDraft(plan({ targets: [] }))).toBe(false)
  })

  it('rejects a repeated company and a non-positive share', () => {
    expect(
      fields(
        plan({
          targets: [
            { assetId: 'apple', weightBps: 5000 },
            { assetId: 'apple', weightBps: 5000 },
          ],
        }),
      ),
    ).toContain('targets')
    expect(
      fields(
        plan({
          targets: [
            { assetId: 'apple', weightBps: 10_000 },
            { assetId: 'nvidia', weightBps: 0 },
          ],
        }),
      ),
    ).toContain('targets')
  })

  it('rejects a company that left the catalog', () => {
    expect(fields(plan(), new Set(['apple']))).toContain('targets')
    expect(fields(plan(), new Set(['apple', 'nvidia']))).not.toContain('targets')
  })

  it('reports the shortfall and the excess separately', () => {
    const short = validateJarDraft(
      plan({
        targets: [
          { assetId: 'apple', weightBps: 3000 },
          { assetId: 'nvidia', weightBps: 3000 },
        ],
      }),
    )
    expect(short.map((issue) => issue.field)).toEqual(['total'])
    expect(short[0].message).toContain('40%')

    const over = validateJarDraft(
      plan({
        targets: [
          { assetId: 'apple', weightBps: 8000 },
          { assetId: 'nvidia', weightBps: 4000 },
        ],
      }),
    )
    expect(over[0].message).toContain('20%')
  })

  it('reports a missing mix before arithmetic on it', () => {
    const issues = validateJarDraft(plan({ targets: [], weeklyCents: 0 }))
    expect(issues.map((issue) => issue.field)).toEqual(['weekly', 'targets'])
  })
})

describe('normalizeWeights', () => {
  it('scales a mix to exactly one hundred percent', () => {
    const normalized = normalizeWeights([
      { assetId: 'apple', weightBps: 5000 },
      { assetId: 'nvidia', weightBps: 3000 },
    ])
    expect(totalWeightBps(normalized)).toBe(10_000)
    expect(normalized).toEqual([
      { assetId: 'apple', weightBps: 6250 },
      { assetId: 'nvidia', weightBps: 3750 },
    ])
  })

  it('distributes the remainder so nothing is lost to rounding', () => {
    const normalized = normalizeWeights([
      { assetId: 'a', weightBps: 1 },
      { assetId: 'b', weightBps: 1 },
      { assetId: 'c', weightBps: 1 },
    ])
    expect(totalWeightBps(normalized)).toBe(10_000)
    expect(normalized.filter((target) => target.weightBps === 3334)).toHaveLength(1)
  })

  it('leaves an all-zero mix alone instead of dividing by zero', () => {
    const zero = normalizeWeights([
      { assetId: 'apple', weightBps: 0 },
      { assetId: 'nvidia', weightBps: 0 },
    ])
    expect(zero).toEqual([
      { assetId: 'apple', weightBps: 0 },
      { assetId: 'nvidia', weightBps: 0 },
    ])
  })
})

describe('weight totals', () => {
  it('adds weights and reports what is left', () => {
    expect(totalWeightBps(plan().targets)).toBe(10_000)
    expect(remainingWeightBps(plan().targets)).toBe(0)
    expect(remainingWeightBps([{ assetId: 'apple', weightBps: 2500 }])).toBe(7500)
  })
})
