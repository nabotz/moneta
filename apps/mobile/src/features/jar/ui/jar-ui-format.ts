/**
 * Formatting for the Jar screen. Every amount is an integer number of USD cents
 * so a rounding step can never change what the user sees between two rows.
 */

const usd = new Intl.NumberFormat('en-US', { currency: 'USD', style: 'currency' })
const dateWithWeekday = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', weekday: 'long' })

export const WEEKDAY_LABELS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const
export const WEEKDAY_SHORT_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const

export const MINIMUM_SAVE_CENTS = 100
export const MAXIMUM_WEEKLY_CENTS = 1_000_000

export function formatCents(cents: number): string {
  return usd.format(Math.round(cents) / 100)
}

/** Splits a formatted amount into currency and number so the sign can be styled. */
export function formatSignedCents(cents: number): { sign: '-' | '+' | ''; text: string } {
  if (cents === 0) return { sign: '', text: formatCents(0) }
  return { sign: cents > 0 ? '+' : '-', text: formatCents(Math.abs(cents)) }
}

/** A seven-day change in percent as plain text, for example "+2.1%" or "-4.2%". */
export function formatPercentChange(change: number): string {
  if (!Number.isFinite(change)) return '0%'
  const magnitude = trimTrailingZeros(Math.abs(change).toFixed(2))
  if (magnitude === '0') return '0%'
  return `${change > 0 ? '+' : '-'}${magnitude}%`
}

/** A weight in basis points as a percentage label, for example "60%" or "33.33%". */
export function formatWeightPercent(weightBps: number): string {
  return `${trimTrailingZeros((weightBps / 100).toFixed(2))}%`
}

export function formatSharePercent(shareBps: number): string {
  return `${Math.round(shareBps / 100)}%`
}

export function formatQuantity(quantityUi: number): string {
  return new Intl.NumberFormat('en-US', { maximumFractionDigits: 6 }).format(quantityUi)
}

export function formatWeekday(weekday: number): string {
  return WEEKDAY_LABELS[weekday] ?? 'the chosen day'
}

export function formatDateLabel(iso: string): string {
  const date = new Date(iso)
  return Number.isFinite(date.getTime()) ? dateWithWeekday.format(date) : 'the next save day'
}

/** Dollars text for a cents value, without a currency symbol, for text inputs. */
export function centsToAmountInput(cents: number): string {
  return (Math.round(cents) / 100).toFixed(2)
}

/**
 * Parses an amount typed in dollars into integer cents. Accepts "5", "5.5",
 * "5,50" and "5.55"; rejects more than two decimals and non-positive values.
 * A lone comma followed by one or two digits is read as a decimal separator.
 */
export function parseAmountInput(text: string): number | null {
  const trimmed = text.replace(/[\s$]/g, '')
  const normalized =
    !trimmed.includes('.') && /^\d+,\d{1,2}$/.test(trimmed) ? trimmed.replace(',', '.') : trimmed.replace(/,/g, '')
  if (!/^\d*(?:\.\d{0,2})?$/.test(normalized) || normalized === '' || normalized === '.') return null
  const value = Number(normalized)
  if (!Number.isFinite(value)) return null
  return Math.round(value * 100)
}

/** Percent typed in the target editor, for example "60" or "33.33", as basis points. */
export function parseWeightInput(text: string): number | null {
  const normalized = text.replace(/[\s%]/g, '')
  if (!/^\d*(?:\.\d{0,2})?$/.test(normalized) || normalized === '' || normalized === '.') return null
  const value = Number(normalized)
  if (!Number.isFinite(value)) return null
  return Math.round(value * 100)
}

export function weightInputText(weightBps: number): string {
  return trimTrailingZeros((weightBps / 100).toFixed(2))
}

function trimTrailingZeros(value: string) {
  return value.includes('.') ? value.replace(/0+$/, '').replace(/\.$/, '') : value
}
