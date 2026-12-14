import { describe, expect, it, vi } from 'vitest'

import { observeSystemReduceMotion, type ReduceMotionSource } from './shell-ui-reduce-motion'

function source(initial: boolean) {
  let listener: ((enabled: boolean) => void) | undefined
  const remove = vi.fn()
  const api: ReduceMotionSource = {
    isReduceMotionEnabled: vi.fn().mockResolvedValue(initial),
    addEventListener: vi.fn((_event, callback) => {
      listener = callback
      return { remove }
    }),
  }
  return { api, emit: (enabled: boolean) => listener?.(enabled), remove }
}

describe('system reduce-motion observer', () => {
  it('reads the current system value on subscription', async () => {
    const { api } = source(true)
    const onChange = vi.fn()
    observeSystemReduceMotion(api, onChange)
    await Promise.resolve()
    expect(api.isReduceMotionEnabled).toHaveBeenCalledOnce()
    expect(onChange).toHaveBeenCalledWith(true)
  })

  it('tracks changes and ignores updates after cleanup', async () => {
    const { api, emit, remove } = source(false)
    const onChange = vi.fn()
    const unsubscribe = observeSystemReduceMotion(api, onChange)
    await Promise.resolve()
    emit(true)
    unsubscribe()
    emit(false)
    expect(onChange.mock.calls.map(([value]) => value)).toEqual([false, true])
    expect(remove).toHaveBeenCalledOnce()
  })

  it('ignores a late initial read after cleanup', async () => {
    let resolve!: (value: boolean) => void
    const api: ReduceMotionSource = {
      isReduceMotionEnabled: () => new Promise((done) => (resolve = done)),
      addEventListener: () => ({ remove() {} }),
    }
    const onChange = vi.fn()
    const unsubscribe = observeSystemReduceMotion(api, onChange)
    unsubscribe()
    resolve(true)
    await Promise.resolve()
    expect(onChange).not.toHaveBeenCalled()
  })
})
