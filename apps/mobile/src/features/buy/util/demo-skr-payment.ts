import { isSkrPriceFresh, SKR_PRICE_MAX_AGE_MS, type SkrPrice } from '@moneta/shared'

import { BuyError, demoSkrAmount } from './buy-values'

export type DemoSkrPayment = Readonly<SkrPrice & { amount: string }>
export type TimedSkrPrice = Readonly<{ price: SkrPrice; expiresAt: number }>
export type DemoSkrQuote = Readonly<{ payment: DemoSkrPayment; expiresAt: number }>

export function skrPriceDeadline(updatedAt: string, serverDate: string | null, requestStartedAt: number) {
  if (serverDate === null) return
  const serverTime = Date.parse(serverDate)
  if (!isSkrPriceFresh(updatedAt, serverTime)) return
  const sourceAge = serverTime - Date.parse(updatedAt)
  // HTTP Date has second precision. Starting at request dispatch also accounts for transit time.
  return requestStartedAt + SKR_PRICE_MAX_AGE_MS - sourceAge - 999
}

export function quoteDemoSkr(cents: number, { price, expiresAt }: TimedSkrPrice): DemoSkrQuote | undefined {
  const amount = demoSkrAmount(cents, price.priceUsd)
  return amount === undefined ? undefined : { payment: { ...price, amount }, expiresAt }
}

export function requireFreshSkrQuote(quote: DemoSkrQuote | undefined, now = performance.now()) {
  if (!quote || !(now < quote.expiresAt)) {
    throw new BuyError('The SKR price expired. Review the purchase again.', true)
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
