import { responses } from '@moneta/shared/fixtures'
import { QueryClient, QueryObserver } from '@tanstack/react-query'
import { afterEach, afterAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { monetaApi } from '../api/data-access/moneta-api'
import { catalogQueryOptions } from '../api/data-access/use-moneta-api'
import { MonetaTimeoutError } from '../api/util/moneta-api-error'
import { assertSigningQuote, readBuyQuote } from './util/buy-quote'
import { CATALOG_QUOTE_MAX_AGE_MS } from './util/buy-values'

vi.hoisted(() => vi.stubEnv('EXPO_PUBLIC_PROXY_URL', 'https://proxy.example'))
vi.mock('../api/data-access/install-id', () => ({ getInstallId: () => 'test-install' }))

const fetchMock = vi.fn<typeof fetch>()
const apple = responses.catalog.data.find((item) => item.id === 'apple')!
const price = { ...apple.quote!, updatedAt: '2026-12-14T01:00:00.000Z' }
const catalog = { ...responses.catalog, data: [{ ...apple, quote: price }] }

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date(price.updatedAt))
  vi.stubGlobal('fetch', fetchMock.mockReset())
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

afterAll(() => vi.unstubAllEnvs())

describe('market request deadlines', () => {
  it.each([
    ['catalog', () => monetaApi.catalog()],
    ['asset', () => monetaApi.asset('apple')],
    ['ETF', () => monetaApi.etf('invesco-qqq-etf')],
    ['SKR', () => monetaApi.skrPrice()],
  ] as const)('aborts the %s request after 15 seconds with a retryable timeout', async (_, request) => {
    fetchMock.mockImplementationOnce(() => new Promise(() => {}))
    const result = expect(request()).rejects.toBeInstanceOf(MonetaTimeoutError)
    const signal = fetchMock.mock.calls[0][1]!.signal!
    await vi.advanceTimersByTimeAsync(14_999)
    expect(signal.aborted).toBe(false)
    await vi.advanceTimersByTimeAsync(1)
    await result
    expect(signal.aborted).toBe(true)
  })

  it('includes the response body in the deadline', async () => {
    const response = Response.json(catalog)
    vi.spyOn(response, 'json').mockImplementation(() => new Promise(() => {}))
    fetchMock.mockResolvedValueOnce(response)
    const result = expect(monetaApi.catalog()).rejects.toMatchObject({ name: 'MonetaTimeoutError', retryable: true })
    await vi.advanceTimersByTimeAsync(15_000)
    await result
  })

  it('forwards cancellation without turning it into a timeout and releases the timer', async () => {
    const controller = new AbortController()
    fetchMock.mockImplementationOnce(() => new Promise(() => {}))
    const request = monetaApi.catalog({}, controller.signal)
    controller.abort()
    await expect(request).rejects.toMatchObject({ name: 'AbortError' })
    expect(fetchMock.mock.calls[0][1]!.signal!.aborted).toBe(true)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('leaves Scan on its own 20 second timeout', async () => {
    fetchMock.mockImplementationOnce(
      (_, options) =>
        new Promise((_, reject) => {
          options!.signal!.addEventListener('abort', () => reject(new Error('aborted')))
        }),
    )
    const result = expect(monetaApi.scan({ imageBase64: 'AA==', mimeType: 'image/jpeg' })).rejects.toThrow(
      /scan connection timed out/,
    )
    await vi.advanceTimersByTimeAsync(19_999)
    expect(fetchMock.mock.calls[0][1]!.signal!.aborted).toBe(false)
    await vi.advanceTimersByTimeAsync(1)
    await result
  })
})

describe('Buy quote recovery', () => {
  const options = catalogQueryOptions({ currency: 'usd' })
  const client = new QueryClient()
  const state = () => client.getQueryState(options.queryKey)!
  afterEach(() => client.clear())

  it('ends the initial wait at one deadline and enables review only after a successful manual retry', async () => {
    const observer = new QueryObserver(client, options)
    fetchMock.mockImplementationOnce(() => new Promise(() => {})).mockResolvedValueOnce(Response.json(catalog))
    const first = observer.refetch()
    await vi.advanceTimersByTimeAsync(15_000)
    expect(readBuyQuote(await first, 'apple', false)).toEqual({ error: 'The quote timed out.' })
    expect(fetchMock).toHaveBeenCalledTimes(1)
    const retry = observer.refetch()
    expect(readBuyQuote(state(), 'apple', false).buy).toBeUndefined()
    expect(readBuyQuote(await retry, 'apple', false).buy?.quote).toEqual(price)
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('ignores a late submit refresh after timeout and requires review of a changed quote', async () => {
    client.setQueryData(options.queryKey, catalog)
    const reviewed = readBuyQuote(state(), 'apple', false).buy!
    const observer = new QueryObserver(client, options)
    const late = Promise.withResolvers<Response>()
    fetchMock.mockReturnValueOnce(late.promise)
    const refresh = observer.refetch()
    await vi.advanceTimersByTimeAsync(15_000)
    expect((await refresh).error).toBeInstanceOf(MonetaTimeoutError)
    expect(() => assertSigningQuote(reviewed, state(), 'demo')).toThrow()
    const quote = { ...price, price: price.price * 1.1 }
    fetchMock.mockResolvedValueOnce(Response.json({ ...catalog, data: [{ ...apple, quote }] }))
    await observer.refetch()
    late.resolve(Response.json(catalog))
    await vi.advanceTimersByTimeAsync(1)
    expect(readBuyQuote(state(), 'apple', false).buy?.quote).toEqual(quote)
    expect(() => assertSigningQuote(reviewed, state(), 'demo')).toThrow()
    expect(() => assertSigningQuote(reviewed, state(), 'mainnet')).toThrow()
  })

  it('rejects cached data after a failed submit refresh and throughout retry', async () => {
    client.setQueryData(options.queryKey, catalog)
    const reviewed = readBuyQuote(state(), 'apple', false).buy!
    const observer = new QueryObserver(client, options)
    fetchMock
      .mockRejectedValueOnce(new TypeError('Network request failed'))
      .mockResolvedValueOnce(Response.json(catalog))
    const failed = await observer.refetch()
    expect(failed.data).toEqual(catalog)
    expect(readBuyQuote(failed, 'apple', false)).toEqual({ error: 'Could not load the quote.' })
    expect(() => assertSigningQuote(reviewed, state(), 'demo')).toThrow()
    const retry = observer.refetch()
    expect(() => assertSigningQuote(reviewed, state(), 'demo')).toThrow()
    await retry
    expect(() => assertSigningQuote(reviewed, state(), 'demo')).not.toThrow()
  })

  it.each([
    ['stale', { ...catalog, meta: { ...catalog.meta, stale: true } }],
    ['missing', { ...catalog, data: [{ ...apple, quote: null }] }],
    ['expired', { ...catalog, data: [apple] }],
  ] as const)('blocks review and signing when a retry returns a %s quote', async (_, response) => {
    client.setQueryData(options.queryKey, catalog)
    const reviewed = readBuyQuote(state(), 'apple', false).buy!
    fetchMock.mockResolvedValueOnce(Response.json(response))
    const refreshed = await new QueryObserver(client, options).refetch()
    expect(readBuyQuote(refreshed, 'apple', false).buy).toBeUndefined()
    expect(() => assertSigningQuote(reviewed, state(), 'demo')).toThrow()
    expect(() => assertSigningQuote(reviewed, state(), 'mainnet')).toThrow()
  })

  it('blocks an expired review even if the new price is identical', () => {
    client.setQueryData(options.queryKey, catalog)
    const reviewed = readBuyQuote(state(), 'apple', false).buy!
    vi.advanceTimersByTime(CATALOG_QUOTE_MAX_AGE_MS + 1)
    const quote = { ...price, updatedAt: new Date().toISOString() }
    client.setQueryData(options.queryKey, { ...catalog, data: [{ ...apple, quote }] })
    expect(() => assertSigningQuote(reviewed, state(), 'demo')).toThrow(/stale/)
  })
})
