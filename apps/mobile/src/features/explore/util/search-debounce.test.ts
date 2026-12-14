import { afterEach, describe, expect, it, vi } from 'vitest'

import { scheduleDebouncedSearch } from './search-debounce'

describe('scheduleDebouncedSearch', () => {
  afterEach(() => vi.useRealTimers())

  it('waits 150 ms before applying a query and cancels superseded input', () => {
    vi.useFakeTimers()
    const onDebounced = vi.fn()
    const cancelOld = scheduleDebouncedSearch('app', onDebounced)
    cancelOld()
    scheduleDebouncedSearch('apple', onDebounced)

    vi.advanceTimersByTime(149)
    expect(onDebounced).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(onDebounced).toHaveBeenCalledExactlyOnceWith('apple')
  })
})
