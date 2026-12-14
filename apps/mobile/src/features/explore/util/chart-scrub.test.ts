import { describe, expect, it } from 'vitest'
import { nearestSample, priceSamples, priceSummary } from './chart-scrub'
describe('detail chart samples', () => {
  it('selects the nearest real point in an irregular series', () => {
    expect([-4, 9, 40, 81, 101].map((x) => nearestSample([0, 10, 100], x))).toEqual([0, 1, 1, 2, 2])
    expect(nearestSample([], 50)).toBe(-1)
  })
  it('sorts and deduplicates history without adding points or accepting invalid prices', () => {
    expect(
      priceSamples([
        { t: 2, p: 15 },
        { t: 4, p: 0 },
        { t: 1, p: 12 },
        { t: 2, p: 14 },
      ]),
    ).toEqual([
      { t: 1, p: 12 },
      { t: 2, p: 14 },
    ])
  })
  it('reports first, high, last and low from the same range', () => {
    expect(
      priceSummary([
        { t: 0, p: 5 },
        { t: 1, p: 1 },
        { t: 3, p: 6 },
        { t: 4, p: 4 },
      ]),
    ).toEqual({ first: 5, high: 6, last: 4, low: 1 })
    expect(priceSummary([{ t: 0, p: 5 }])).toBeUndefined()
  })
})
