import { describe, expect, it } from 'vitest'

import { nextSaveView } from './jar-ui-live-model'

describe('Jar next-save view', () => {
  it('reads a confirmed save from the logic lane receipt', () => {
    const next = {
      status: 'confirmed' as const,
      week: '2026-12-06',
      nextDate: new Date(2026, 11, 16, 9),
      availableCents: 0,
      receipt: {
        kind: 'confirmed' as const,
        assetId: 'apple',
        amountCents: 500,
        carryCents: 0,
        intentId: 'demo-receipt',
        signature: 'wallet-message-signature',
        confirmedAt: '2026-12-09T04:00:00.000Z',
      },
    }

    expect(
      nextSaveView(next, [{ assetId: 'apple', symbol: 'AAPL', name: 'Apple', buyable: true, leveraged: false }]),
    ).toMatchObject({ state: 'confirmed', assetId: 'apple', name: 'Apple', amountCents: 500 })
  })
})
