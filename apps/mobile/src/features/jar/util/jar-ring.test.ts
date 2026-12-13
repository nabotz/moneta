import { describe, expect, it } from 'vitest'

import { hueDistance, oklchToHex, ringArcs, ringHues } from './jar-ring'

describe('jar ring', () => {
  it('converts OKLCH to sRGB hex', () => {
    expect(oklchToHex(0.74, 0.13, 129)).toBe('#91bb5e')
    expect(oklchToHex(0.74, 0.13, 319)).toBe('#ce8fdf')
  })

  it('keeps each logo hue and turns a later slice that would sit too close', () => {
    const hues = ringHues([
      { assetId: 'tesla', weight: 4000 },
      { assetId: 'coca-cola', weight: 6000 },
      { assetId: 'nvidia', weight: 1000 },
    ])
    expect(hues.get('coca-cola')).toBe(27)
    expect(hues.get('tesla')).toBe(70)
    expect(hues.get('nvidia')).toBe(129)
    const values = [...hues.values()]
    for (const [index, hue] of values.entries()) {
      for (const other of values.slice(index + 1)) expect(hueDistance(hue, other)).toBeGreaterThanOrEqual(32)
    }
  })

  it('gives neutral and unknown logos a stable fallback hue', () => {
    const first = ringHues([{ assetId: 'apple', weight: 1 }]).get('apple')
    expect(first).toBe(ringHues([{ assetId: 'apple', weight: 1 }]).get('apple'))
    expect(ringHues([{ assetId: 'listed-later', weight: 1 }]).get('listed-later')).toEqual(expect.any(Number))
  })

  it('splits the circumference by weight with a gap only between slices', () => {
    const arcs = ringArcs(
      [
        { assetId: 'nvidia', weight: 5500 },
        { assetId: 'circle-internet-group', weight: 3000 },
        { assetId: 'micron-technology', weight: 1500 },
      ],
      500,
      3,
      0.74,
    )
    expect(arcs.map((arc) => arc.length)).toEqual([272, 147, 72])
    expect(arcs.map((arc) => arc.offset)).toEqual([-0, -275, -425])
    expect(ringArcs([{ assetId: 'apple', weight: 10 }], 500, 3, 0.74)[0].length).toBe(500)
    expect(ringArcs([{ assetId: 'apple', weight: 0 }], 500, 3, 0.74)).toEqual([])
  })
})
