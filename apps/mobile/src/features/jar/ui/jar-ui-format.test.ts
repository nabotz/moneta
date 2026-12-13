import { describe, expect, it } from 'vitest'

import {
  centsToAmountInput,
  formatCents,
  formatDateLabel,
  formatPercentChange,
  formatQuantity,
  formatSharePercent,
  formatWeekday,
  formatWeightPercent,
  parseAmountInput,
  parseWeightInput,
  weightInputText,
  WEEKDAY_LABELS,
} from './jar-ui-format'

describe('formatCents', () => {
  it('formats whole and fractional cents as dollars', () => {
    expect(formatCents(0)).toBe('$0.00')
    expect(formatCents(500)).toBe('$5.00')
    expect(formatCents(9300)).toBe('$93.00')
    expect(formatCents(123456)).toBe('$1,234.56')
  })

  it('rounds a fractional cent rather than printing it', () => {
    expect(formatCents(499.6)).toBe('$5.00')
  })
})

describe('formatPercentChange', () => {
  it('keeps an explicit sign and drops trailing zeros', () => {
    expect(formatPercentChange(2.1)).toBe('+2.1%')
    expect(formatPercentChange(-4.2)).toBe('-4.2%')
    expect(formatPercentChange(0)).toBe('0%')
    expect(formatPercentChange(1.006)).toBe('+1.01%')
  })
})

describe('formatWeightPercent', () => {
  it('shows the weight as a percentage without trailing zeros', () => {
    expect(formatWeightPercent(10_000)).toBe('100%')
    expect(formatWeightPercent(6000)).toBe('60%')
    expect(formatWeightPercent(3333)).toBe('33.33%')
    expect(formatWeightPercent(1)).toBe('0.01%')
  })
})

describe('formatSharePercent', () => {
  it('rounds Jar shares to whole percentages', () => {
    expect([5097, 4903, 0, 10_000].map(formatSharePercent)).toEqual(['51%', '49%', '0%', '100%'])
  })
})

describe('parseAmountInput', () => {
  it('accepts dollars and cents typed by hand', () => {
    expect(parseAmountInput('5')).toBe(500)
    expect(parseAmountInput('5.5')).toBe(550)
    expect(parseAmountInput('5.55')).toBe(555)
    expect(parseAmountInput('$1,234.56')).toBe(123456)
    expect(parseAmountInput('5,50')).toBe(550)
  })

  it('rejects what the field cannot represent', () => {
    expect(parseAmountInput('')).toBeNull()
    expect(parseAmountInput('.')).toBeNull()
    expect(parseAmountInput('5.555')).toBeNull()
    expect(parseAmountInput('abc')).toBeNull()
    expect(parseAmountInput('-5')).toBeNull()
  })

  it('round trips through the input text', () => {
    expect(centsToAmountInput(500)).toBe('5.00')
    expect(parseAmountInput(centsToAmountInput(1234))).toBe(1234)
  })
})

describe('parseWeightInput', () => {
  it('reads a percentage as basis points', () => {
    expect(parseWeightInput('60')).toBe(6000)
    expect(parseWeightInput('60%')).toBe(6000)
    expect(parseWeightInput('33.33')).toBe(3333)
    expect(parseWeightInput('0.5')).toBe(50)
  })

  it('rejects empty and over-precise input', () => {
    expect(parseWeightInput('')).toBeNull()
    expect(parseWeightInput('12.345')).toBeNull()
  })

  it('round trips through the weight text', () => {
    expect(weightInputText(6000)).toBe('60')
    expect(weightInputText(3333)).toBe('33.33')
    expect(parseWeightInput(weightInputText(3333))).toBe(3333)
  })
})

describe('labels', () => {
  it('maps a JavaScript weekday to a name', () => {
    expect(WEEKDAY_LABELS).toHaveLength(7)
    expect(formatWeekday(0)).toBe('Sunday')
    expect(formatWeekday(3)).toBe('Wednesday')
    expect(formatWeekday(9)).toBe('the chosen day')
  })

  it('formats a date with its weekday', () => {
    expect(formatDateLabel('2026-12-09T09:00:00')).toContain('Wednesday')
    expect(formatDateLabel('not a date')).toBe('the next save day')
  })

  it('trims a quantity to six decimals', () => {
    expect(formatQuantity(0.1526)).toBe('0.1526')
    expect(formatQuantity(1)).toBe('1')
  })
})
