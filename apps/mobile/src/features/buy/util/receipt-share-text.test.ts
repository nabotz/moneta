import { describe, expect, it } from 'vitest'

import { receiptShareText } from './receipt-share-text'

describe('receipt share text', () => {
  it('uses exactly the three approved lines for a Demo purchase', () => {
    expect(receiptShareText('demo', 'Apple')).toBe('Moneta receipt\nSimulated Demo buy of Apple.\nSeeker verified')
  })

  it('identifies a real buy and keeps whitespace in the asset name on one line', () => {
    expect(receiptShareText('mainnet', ' Micron\r\nTechnology ')).toBe(
      'Moneta receipt\nReal Mainnet buy of Micron Technology.\nSeeker verified',
    )
  })
})
