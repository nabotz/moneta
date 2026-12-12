import { expect, it } from 'vitest'
import { parsePriceAlertBuy } from './price-alert-buy'

it('requires a single asset and the fixed amount and mode on price-alert links', () => {
  const valid = { source: 'price-alert', mode: 'demo', assetId: 'apple', amountCents: '500' }
  expect(parsePriceAlertBuy(valid, 'demo')).toEqual({ assetId: 'apple', cents: 500, jarOccurrenceId: undefined })
  expect(parsePriceAlertBuy(valid, 'mainnet')).toBeNull()
  expect(parsePriceAlertBuy(valid, undefined)).toBeNull()
  for (const invalid of [
    { source: ['price-alert', 'other'] },
    { mode: ['demo', 'demo'] },
    { assetId: ['apple', 'nvidia'] },
    { assetId: '../apple' },
    { amountCents: undefined },
    { amountCents: '525' },
    { amountCents: ['500', '500'] },
    { jarOccurrenceId: 'jar:demo:apple:2026-12-13' },
  ])
    expect(parsePriceAlertBuy({ ...valid, ...invalid }, 'demo')).toBeNull()
})
