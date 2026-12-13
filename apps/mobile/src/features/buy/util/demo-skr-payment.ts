import { isSkrPriceFresh, SKR_PRICE_MAX_AGE_MS, type SkrPrice } from '@moneta/shared'

import { BuyError, demoSkrAmount } from './buy-values'

export const SKR_PRICE_CHANGED_MESSAGE = 'The SKR price changed. Review the purchase again.'

export type DemoSkrPayment = Readonly<SkrPrice & { amount: string }>
type SkrClock = Readonly<{ monotonicMs: number; wallMs: number }>
export type SkrPriceTiming = Readonly<{ startedAt: SkrClock; validForMs: number }>
export type TimedSkrPrice = Readonly<{ price: SkrPrice; timing: SkrPriceTiming }>
export type DemoSkrQuote = Readonly<{ payment: DemoSkrPayment; timing: SkrPriceTiming }>

export function readSkrClock(): SkrClock {
  return { monotonicMs: performance.now(), wallMs: Date.now() }
}

export function skrPriceTiming(
  updatedAt: string,
  serverDate: string | null,
  startedAt: SkrClock,
): SkrPriceTiming | undefined {
  if (serverDate === null) return
  const serverTime = Date.parse(serverDate)
  if (!isSkrPriceFresh(updatedAt, serverTime)) return
  const sourceAge = serverTime - Date.parse(updatedAt)
  // HTTP Date has second precision. Starting at request dispatch also accounts for transit time.
  return { startedAt, validForMs: SKR_PRICE_MAX_AGE_MS - sourceAge - 999 }
}

export function skrPriceRemainingMs({ startedAt, validForMs }: SkrPriceTiming, now = readSkrClock()): number {
  const monotonicElapsed = now.monotonicMs - startedAt.monotonicMs
  const wallElapsed = now.wallMs - startedAt.wallMs
  // The Android monotonic timer can pause in deep sleep. A wall-clock rollback also expires the quote.
  if (wallElapsed < 0 || monotonicElapsed < 0) return 0
  return Math.max(0, validForMs - Math.max(monotonicElapsed, wallElapsed))
}

export function quoteDemoSkr(cents: number, { price, timing }: TimedSkrPrice): DemoSkrQuote | undefined {
  const amount = demoSkrAmount(cents, price.priceUsd)
  return amount === undefined ? undefined : { payment: { ...price, amount }, timing }
}

export function requireFreshSkrQuote(quote: DemoSkrQuote | undefined, now = readSkrClock()) {
  if (!quote || !(skrPriceRemainingMs(quote.timing, now) > 0)) {
    throw new BuyError(SKR_PRICE_CHANGED_MESSAGE, true)
  }
  return quote
}

export function formatSkrTime(updatedAt: string) {
  return new Date(updatedAt).toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
    timeZone: 'UTC',
    timeZoneName: 'short',
  })
}
