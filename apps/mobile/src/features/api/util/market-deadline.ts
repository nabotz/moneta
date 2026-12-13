import { MonetaTimeoutError } from './moneta-api-error'

const MARKET_TIMEOUT_MS = 15_000

export async function withMarketDeadline<T>(request: (signal: AbortSignal) => Promise<T>, signal?: AbortSignal) {
  const controller = new AbortController()
  const abort = () => controller.abort()
  const cancellation = () => signal?.reason ?? Object.assign(new Error('Aborted'), { name: 'AbortError' })
  if (signal?.aborted) throw cancellation()
  signal?.addEventListener('abort', abort, { once: true })
  const timer = setTimeout(abort, MARKET_TIMEOUT_MS)
  // Settle even if the transport ignores abort while reading the response body.
  const deadline = new Promise<never>((_, reject) => {
    const onAbort = () => reject(signal?.aborted ? cancellation() : new MonetaTimeoutError())
    controller.signal.addEventListener('abort', onAbort, { once: true })
  })
  try {
    return await Promise.race([deadline, request(controller.signal)])
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', abort)
  }
}
