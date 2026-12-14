import { describe, expect, it, vi } from 'vitest'
import { attemptMarkArrival, rememberMarkOrigin, type MarkOrigin } from './discovery-mark-arrival'

const validOrigin: MarkOrigin = { id: 'apple', x: 10, y: 20, size: 40, time: 1000 }

function runArrival({
  origin = validOrigin,
  mounted = true,
  width = 50,
  now = 1100,
}: {
  origin?: MarkOrigin | null
  mounted?: boolean
  width?: number
  now?: number
} = {}) {
  const state = { started: false }
  const animate = vi.fn()
  const measure = vi.fn((callback: (x: number, y: number, width: number) => void) => callback(30, 40, width))
  let currentOrigin = origin === null ? undefined : origin
  const attempt = () =>
    attemptMarkArrival({
      state,
      arrivalId: 'apple',
      readOrigin: () => currentOrigin,
      consumeOrigin: () => {
        currentOrigin = undefined
      },
      isMounted: () => mounted,
      reduceMotion: false,
      measure,
      now,
      animate,
    })
  return { attempt, animate, measure, state }
}

describe('DiscoveryMark arrival safety', () => {
  it('skips an arrival with no origin', () => {
    const { attempt, measure, animate } = runArrival({ origin: null })
    expect(() => attempt()).not.toThrow()
    expect(measure).not.toHaveBeenCalled()
    expect(animate).not.toHaveBeenCalled()
  })

  it('skips and consumes a stale matching origin', () => {
    const { attempt, measure, animate } = runArrival({ origin: { ...validOrigin, time: 1 }, now: 2000 })
    expect(() => attempt()).not.toThrow()
    expect(measure).not.toHaveBeenCalled()
    expect(animate).not.toHaveBeenCalled()
  })

  it('skips zero target width', () => {
    const { attempt, animate } = runArrival({ width: 0 })
    expect(() => attempt()).not.toThrow()
    expect(animate).not.toHaveBeenCalled()
  })

  it('does not measure an unmounted target', () => {
    const { attempt, measure, animate } = runArrival({ mounted: false })
    expect(() => attempt()).not.toThrow()
    expect(measure).not.toHaveBeenCalled()
    expect(animate).not.toHaveBeenCalled()
  })

  it('runs at most once when onLayout repeats', () => {
    const { attempt, measure, animate } = runArrival()
    attempt()
    attempt()
    expect(measure).toHaveBeenCalledTimes(1)
    expect(animate).toHaveBeenCalledTimes(1)
  })

  it('rejects missing or invalid measured origins', () => {
    expect(rememberMarkOrigin({ ...validOrigin, size: 0 })).toBeUndefined()
    expect(rememberMarkOrigin({ ...validOrigin, x: Number.NaN })).toBeUndefined()
    expect(rememberMarkOrigin(validOrigin)).toEqual(validOrigin)
  })

  it('does not propagate exceptions from a native measurement callback', () => {
    const state = { started: false }
    const animate = vi.fn(() => {
      throw new Error('animation failed')
    })
    const measure = (callback: (x: number, y: number, width: number) => void) => callback(30, 40, 50)
    expect(() =>
      attemptMarkArrival({
        state,
        arrivalId: 'apple',
        readOrigin: () => validOrigin,
        consumeOrigin: () => undefined,
        isMounted: () => true,
        reduceMotion: false,
        measure,
        now: 1100,
        animate,
      }),
    ).not.toThrow()
  })
})
