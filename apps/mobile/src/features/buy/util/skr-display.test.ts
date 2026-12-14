import { describe, expect, it } from 'vitest'

import { displaySkrAmount, displaySkrPrice, displaySkrTime } from './skr-display'

describe('SKR display formats', () => {
  it('rounds the amount for display and keeps an approximate sign', () => {
    expect(displaySkrAmount('595.701892')).toBe('≈ 595.7 SKR')
    expect(displaySkrAmount('1234.5678')).toBe('≈ 1,234.57 SKR')
  })

  it('falls back to the exact text when the amount is not numeric', () => {
    expect(displaySkrAmount('n/a')).toBe('n/a SKR')
  })

  it('shows the unit price with two significant digits', () => {
    expect(displaySkrPrice(0.00839346)).toBe('1 SKR = $0.0084')
    expect(displaySkrPrice(0)).toBe('')
  })

  it('shows the quote time in local time and hides invalid dates', () => {
    expect(displaySkrTime('2026-12-14T14:47:35Z')).toMatch(/^Price at \d{1,2}:\d{2} (AM|PM)$/)
    expect(displaySkrTime('not a date')).toBe('')
  })
})
