/**
 * Pure display helpers for Explore. No React or API imports so Vitest can cover them directly.
 *
 * Funds and quotes express weights as fractions (0.0018 = 0.18%). Users read percentages, so every
 * conversion happens here with one rounding rule instead of being re-invented per screen.
 */

const moneyFormatters = new Map<string, Intl.NumberFormat>()

function moneyFormatter(currency: string, maximumFractionDigits: number) {
  const key = `${currency}:${maximumFractionDigits}`
  const cached = moneyFormatters.get(key)
  if (cached) return cached
  const formatter = new Intl.NumberFormat('en-US', {
    currency: currency.toUpperCase(),
    maximumFractionDigits,
    minimumFractionDigits: maximumFractionDigits,
    style: 'currency',
  })
  moneyFormatters.set(key, formatter)
  return formatter
}

/** Drop trailing zeros so 52.10% reads 52.1% while 0.18% keeps its digits. */
function trimFixed(value: number, maxDigits: number) {
  const fixed = value.toFixed(maxDigits)
  const trimmed = fixed.includes('.') ? fixed.replace(/0+$/, '').replace(/\.$/, '') : fixed
  return trimmed === '-0' ? '0' : trimmed
}

/** `0.0018` → `0.18%`. Used for expense ratios, dividend yields, fund weights and sector splits. */
export function formatFractionPercent(fraction: number, maxDigits = 2) {
  if (!Number.isFinite(fraction)) return 'Not available'
  return `${trimFixed(fraction * 100, maxDigits)}%`
}

/** `3550` → `35.5%`. Basket weights are integer basis points by contract with T7. */
export function formatBpsPercent(weightBps: number) {
  if (!Number.isFinite(weightBps)) return 'Not available'
  return `${trimFixed(weightBps / 100, 2)}%`
}

/** `2.148` → `2.15%`, unsigned. Screens add the up/down words and color themselves. */
export function formatPercentChange(change: number, maxDigits = 2) {
  if (!Number.isFinite(change)) return 'Not available'
  return `${trimFixed(Math.abs(change), maxDigits)}%`
}

/** `formatMoney(653.29)` → `$653.29`. Token prices use two decimals; liquidity uses none. */
export function formatMoney(value: number, currency = 'usd', maximumFractionDigits = 2) {
  if (!Number.isFinite(value)) return 'Not available'
  return moneyFormatter(currency, maximumFractionDigits).format(value)
}

/** Unix milliseconds → `7 Dec 2026`. Chart captions and fund dates stay locale-stable (en-GB day-first). */
export function formatDate(unixMs: number) {
  if (!Number.isFinite(unixMs)) return 'Date unavailable'
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(unixMs))
}

/** ISO timestamp → `4 Dec 2026`. An unparsable timestamp says so instead of printing "Invalid Date". */
export function formatIsoDate(iso: string) {
  const parsed = Date.parse(iso)
  return Number.isFinite(parsed) ? formatDate(parsed) : 'Date unavailable'
}

/**
 * Sources are shown the way the design asks: `Coingecko, 2 days ago`. Anything older than two
 * weeks keeps an absolute date so a stale article never pretends to be fresh.
 */
export function formatSourceAge(iso: string, now: number = Date.now()) {
  const posted = Date.parse(iso)
  if (!Number.isFinite(posted)) return 'CoinGecko, date unavailable'
  const elapsed = now - posted
  const day = 24 * 60 * 60 * 1000
  if (elapsed < 0) return 'CoinGecko, scheduled'
  if (elapsed < 60 * 60 * 1000) return 'CoinGecko, just now'
  if (elapsed < day) {
    const hours = Math.max(1, Math.floor(elapsed / (60 * 60 * 1000)))
    return `CoinGecko, ${hours} ${hours === 1 ? 'hour' : 'hours'} ago`
  }
  const days = Math.floor(elapsed / day)
  if (days < 14) return `CoinGecko, ${days} ${days === 1 ? 'day' : 'days'} ago`
  return `CoinGecko, ${formatDate(posted)}`
}

/**
 * Plain-English error text. The proxy hooks throw `MonetaApiError` for contract and HTTP failures
 * and the platform fetch error for a dead connection, so both are recognised without importing them.
 */
export function describeError(error: unknown): { message: string; canRetry: boolean } {
  if (error instanceof TypeError || (error instanceof Error && /network request failed/i.test(error.message))) {
    return { canRetry: true, message: 'Moneta cannot reach the network. Check your connection and try again.' }
  }
  if (error instanceof Error) {
    const retryable = (error as Error & { retryable?: unknown }).retryable
    return {
      canRetry: typeof retryable === 'boolean' ? retryable : true,
      message: error.message.trim() || 'Moneta could not load this data. Try again.',
    }
  }
  return { canRetry: true, message: 'Moneta could not load this data. Try again.' }
}

/** `"35.5"` → `3550` bps. Manual basket edits keep basis points as integers for the T7 handoff. */
export function parseWeightPercentInput(
  text: string,
): { ok: true; weightBps: number } | { ok: false; problem: string } {
  const trimmed = text.trim().replace('%', '')
  if (!trimmed) return { ok: false, problem: 'Enter a weight.' }
  if (!/^\d{1,3}(\.\d{1,2})?$/.test(trimmed)) {
    return { ok: false, problem: 'Use a number from 0 to 100 with up to two decimals.' }
  }
  const percent = Number(trimmed)
  if (!Number.isFinite(percent)) return { ok: false, problem: 'Enter a weight.' }
  if (percent > 100) return { ok: false, problem: 'A weight cannot be above 100%.' }
  return { ok: true, weightBps: Math.round(percent * 100) }
}

/** Basis points back into the editable text field: `3550` → `"35.5"`. */
export function formatWeightInput(weightBps: number) {
  if (!Number.isFinite(weightBps)) return ''
  return trimFixed(weightBps / 100, 2)
}
