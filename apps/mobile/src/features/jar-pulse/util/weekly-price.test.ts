import { expect, it } from 'vitest'
import { weeklyPriceCopy, weeklyPriceOccurrence } from './weekly-price'

it('uses the live line only when the quote will still be fresh for the scheduled time', () => {
  const now = new Date(2026, 11, 16, 8, 30)
  const save = { day: 'Wednesday', amountCents: 525, name: 'Apple', mode: 'demo' as const }
  const copy = weeklyPriceCopy(save, now, {
    assetId: 'apple',
    price: 209.28,
    change7d: -2.1,
    currency: 'usd',
    updatedAt: now.toISOString(),
  })
  expect(weeklyPriceOccurrence(copy, 3, now)).toEqual({
    date: new Date(2026, 11, 16, 9).getTime(),
    title: 'Wednesday save: $5.25 of Apple',
    body: 'Apple $209.28, down 2.1% this week.',
    subtitle: 'Powered by CoinGecko API',
    mode: 'demo',
  })
  expect(weeklyPriceOccurrence(copy, 3, new Date(2026, 11, 16, 9, 1))).toBeNull()
  expect(weeklyPriceOccurrence(copy, 4, now)).toBeNull()
  expect(weeklyPriceOccurrence(weeklyPriceCopy(save, now), 3, now)).toBeNull()
})
