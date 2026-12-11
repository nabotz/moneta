import { describe, expect, it } from 'vitest'

import { MonetaApiError } from './moneta-api-error'
import { presentError } from './present-error'

const OFFLINE = 'Moneta cannot reach the network. Check your connection and try again.'
const TIMEOUT = 'Moneta waited too long for an answer. Check your connection and try again.'
const ABORT = 'Moneta stopped that request before it finished. Try again.'
const FALLBACK = 'Moneta could not save that change. Try again.'

describe('presentError', () => {
  it.each([
    new TypeError('Network request failed'),
    new Error('fetch failed: java.net.UnknownHostException: Unable to resolve host "moneta-proxy.example"'),
    new Error('connect ECONNREFUSED 127.0.0.1:443'),
    new Error('Network is unreachable'),
  ])('shows friendly offline guidance for %s', (error) => {
    expect(presentError(error, FALLBACK)).toEqual({ canRetry: true, message: OFFLINE })
  })

  it('shows timeout and abort separately', () => {
    expect(presentError(new Error('SocketTimeoutException: waited 20 seconds'))).toEqual({
      canRetry: true,
      message: TIMEOUT,
    })
    expect(presentError(new DOMException('The operation was aborted.', 'AbortError'))).toEqual({
      canRetry: true,
      message: ABORT,
    })
  })

  it('preserves real API messages and retryability', () => {
    expect(presentError(new MonetaApiError('This asset is not listed on Solana yet.', false, 404))).toEqual({
      canRetry: false,
      message: 'This asset is not listed on Solana yet.',
    })
    expect(presentError(new MonetaApiError('   ', false), FALLBACK)).toEqual({
      canRetry: false,
      message: FALLBACK,
    })
  })

  it.each([
    new Error('The native client refused the configured endpoint.'),
    Object.assign(new Error('Unexpected wallet response.'), { name: 'MonetaApiError', retryable: false }),
    'Arbitrary error string from the platform.',
    undefined,
  ])('uses fixed app copy for an unrecognized error %s', (error) => {
    expect(presentError(error, FALLBACK)).toEqual({ canRetry: true, message: FALLBACK })
  })
})
