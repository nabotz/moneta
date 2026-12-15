import { responses } from '@moneta/shared/fixtures'
import { QueryClient, QueryObserver } from '@tanstack/react-query'
import { afterEach, describe, expect, it, vi } from 'vitest'

import {
  CATALOG_STALE_TIME_MS,
  catalogQueryOptions,
  catalogResumeQueryFilters,
} from '../../api/data-access/use-moneta-api'
import { JAR_PULSE_REFRESH_INTERVAL_MS, mergeJarPulseRefreshForce, shouldRefreshJarPulse } from './resume-refresh'
vi.mock('../../api/data-access/install-id', () => ({ getInstallId: () => 'test-install' }))

describe('catalog refresh on resume', () => {
  afterEach(() => vi.useRealTimers())

  it('keeps catalog data fresh for 60 seconds', () => {
    expect(catalogQueryOptions({ currency: 'usd' }).staleTime).toBe(CATALOG_STALE_TIME_MS)
    expect(CATALOG_STALE_TIME_MS).toBe(60_000)
  })

  it('refetches only stale active catalog queries', async () => {
    vi.useFakeTimers()
    const fetchCatalog = vi.fn(async () => responses.catalog)
    const options = {
      ...catalogQueryOptions({ currency: 'usd' }),
      queryFn: fetchCatalog,
    }
    const client = new QueryClient()
    client.setQueryData(options.queryKey, responses.catalog)
    const observer = new QueryObserver(client, options)
    const unsubscribe = observer.subscribe(() => undefined)

    await client.refetchQueries(catalogResumeQueryFilters)
    expect(fetchCatalog).not.toHaveBeenCalled()

    client.setQueryData(options.queryKey, responses.catalog, { updatedAt: Date.now() - CATALOG_STALE_TIME_MS - 1 })
    expect(observer.getCurrentResult().isStale).toBe(true)
    await client.refetchQueries(catalogResumeQueryFilters)
    expect(fetchCatalog).toHaveBeenCalledTimes(1)

    unsubscribe()
    client.clear()
  })

  it('preserves a forced purchase refresh when it joins a scheduled resume refresh', () => {
    expect(mergeJarPulseRefreshForce(false, true)).toBe(true)
    expect(mergeJarPulseRefreshForce(true, false)).toBe(true)
    expect(mergeJarPulseRefreshForce(false, false)).toBe(false)
  })

  it('throttles Jar pulse refreshes to the same interval', () => {
    const startedAt = 10_000
    expect(shouldRefreshJarPulse(undefined, startedAt)).toBe(true)
    expect(shouldRefreshJarPulse(startedAt, startedAt + JAR_PULSE_REFRESH_INTERVAL_MS - 1)).toBe(false)
    expect(shouldRefreshJarPulse(startedAt, startedAt + JAR_PULSE_REFRESH_INTERVAL_MS)).toBe(true)
  })
})
