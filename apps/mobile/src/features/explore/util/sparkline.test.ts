import { describe, expect, it } from 'vitest'

import { sparklinePath } from './chart'

describe('sparklinePath', () => {
  it('centers a flat series vertically', () => {
    const points = [0, 1, 2].map((t) => ({ t, p: 42 }))

    expect(sparklinePath(points, 100, 30)).toBe('M3.00,15.00 L50.00,15.00 L97.00,15.00')
  })

  it('draws a line between two points with room for the stroke', () => {
    expect(
      sparklinePath(
        [
          { t: 0, p: 2 },
          { t: 1, p: 1 },
        ],
        100,
        30,
      ),
    ).toBe('M3.00,3.00 L97.00,27.00')
  })

  it('leaves wider horizontal space across gaps in the timestamps', () => {
    const points = [0, 1, 2, 8].map((t) => ({ t, p: t === 2 ? NaN : t }))

    expect(sparklinePath(points, 86, 30)).toBe('M3.00,27.00 L13.00,24.00 L83.00,3.00')
  })

  it('returns no path until two usable points and a layout width are available', () => {
    expect(sparklinePath([{ t: 0, p: 1 }], 100, 30)).toBeNull()
    expect(
      sparklinePath(
        [
          { t: 0, p: 1 },
          { t: 1, p: 2 },
        ],
        0,
        30,
      ),
    ).toBeNull()
  })
})
