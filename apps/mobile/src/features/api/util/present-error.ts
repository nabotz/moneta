import { MonetaApiError } from './moneta-api-error'

export type PresentedError = { canRetry: boolean; message: string }

export const NETWORK_MESSAGE = 'Moneta cannot reach the network. Check your connection and try again.'
const TIMEOUT_MESSAGE = 'Moneta waited too long for an answer. Check your connection and try again.'
const ABORT_MESSAGE = 'Moneta stopped that request before it finished. Try again.'
const GENERIC_MESSAGE = 'Moneta could not finish that. Try again in a moment.'

const NETWORK_ERRORS = [
  /fetch failed|failed to fetch|network\s*request\s*failed|network\s*error|load failed/i,
  /unknown\s*host|unable to resolve host|no address associated with hostname/i,
  /connectexception|socketexception|connection (refused|reset|closed)|network is unreachable|no route to host/i,
  /\b(EHOSTUNREACH|ENETUNREACH|ENETDOWN|ECONNREFUSED|ECONNRESET|EAI_AGAIN|ECONNABORTED)\b/i,
]

export function presentError(error: unknown, fallback = GENERIC_MESSAGE): PresentedError {
  if (error instanceof MonetaApiError) {
    return { canRetry: error.retryable, message: error.message.trim() || fallback }
  }

  const detail = typeof error === 'object' && error !== null ? error : {}
  const name = 'name' in detail ? detail.name : undefined
  const value = 'message' in detail ? detail.message : error
  const message = typeof value === 'string' ? value.trim() : ''

  if (name === 'AbortError' || /^(the operation was |request )?aborted\.?$/i.test(message)) {
    return { canRetry: true, message: ABORT_MESSAGE }
  }
  if (name === 'TimeoutError' || /timed?\s*out|timeout|\bETIMEDOUT\b|deadline exceeded/i.test(message)) {
    return { canRetry: true, message: TIMEOUT_MESSAGE }
  }
  if (NETWORK_ERRORS.some((pattern) => pattern.test(message))) {
    return { canRetry: true, message: NETWORK_MESSAGE }
  }
  return { canRetry: true, message: fallback }
}
