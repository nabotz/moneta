import { afterEach, describe, expect, it } from 'vitest'
import { redirectSystemPath } from '../../../app/+native-intent'
import { takeWidgetSave, widgetSaveLink } from './widget-save-link'

afterEach(() => takeWidgetSave())

describe('widget Save now link', () => {
  it.each(['demo', 'mainnet'] as const)('queues one %s review across overlapping handlers', (mode) => {
    const path = widgetSaveLink(mode)
    expect(redirectSystemPath({ initial: false, path })).toBeNull()
    expect(redirectSystemPath({ initial: false, path })).toBeNull()
    expect(takeWidgetSave()).toBe(mode)
    expect(takeWidgetSave()).toBeNull()
  })

  it('preserves cold launches, other app links, and malformed widget links', () => {
    const widgetPath = widgetSaveLink('demo')
    expect(redirectSystemPath({ initial: true, path: widgetPath })).toBe(widgetPath)

    for (const path of [
      'moneta://jar',
      'moneta://explore/apple',
      'moneta://buy?assetId=apple&amountCents=500&mode=demo&source=price-alert',
      `${widgetPath}&mode=mainnet`,
    ]) {
      expect(redirectSystemPath({ initial: false, path })).toBe(path)
    }
    expect(takeWidgetSave()).toBeNull()
  })
})
