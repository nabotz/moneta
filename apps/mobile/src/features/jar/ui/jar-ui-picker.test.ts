import { describe, expect, it } from 'vitest'

import { availablePickerOptions, pickerListMaxHeight } from './jar-ui-picker'
import type { JarUiAssetOption, JarUiTarget } from './jar-ui-types'

function option(assetId: string, overrides: Partial<JarUiAssetOption> = {}): JarUiAssetOption {
  return {
    assetId,
    symbol: assetId.toUpperCase(),
    name: `${assetId} name`,
    buyable: true,
    leveraged: false,
    ...overrides,
  }
}

describe('availablePickerOptions', () => {
  it('offers every buyable asset in catalog order', () => {
    const catalog = [option('apple'), option('nvidia'), option('coca-cola')]
    expect(availablePickerOptions(catalog, []).map((item) => item.assetId)).toEqual(['apple', 'nvidia', 'coca-cola'])
  })

  it('does not cap the list, so late eligible assets stay reachable', () => {
    const catalog = Array.from({ length: 52 }, (_unused, index) => option(`asset-${index}`))
    expect(availablePickerOptions(catalog, [])).toHaveLength(52)
    expect(availablePickerOptions(catalog, []).at(-1)?.assetId).toBe('asset-51')
  })

  it('drops assets that are already in the mix', () => {
    const catalog = [option('apple'), option('nvidia'), option('tesla')]
    const targets: JarUiTarget[] = [{ assetId: 'nvidia', weightBps: 10_000 }]
    expect(availablePickerOptions(catalog, targets).map((item) => item.assetId)).toEqual(['apple', 'tesla'])
  })

  it('hides assets that are not tradable on Solana', () => {
    const catalog = [option('apple'), option('private-co', { buyable: false })]
    expect(availablePickerOptions(catalog, []).map((item) => item.assetId)).toEqual(['apple'])
  })

  it('returns nothing when every asset is already selected', () => {
    const catalog = [option('apple')]
    const targets: JarUiTarget[] = [{ assetId: 'apple', weightBps: 10_000 }]
    expect(availablePickerOptions(catalog, targets)).toEqual([])
  })

  it('ignores a target that is missing from the catalog', () => {
    const catalog = [option('apple')]
    const targets: JarUiTarget[] = [{ assetId: 'delisted', weightBps: 10_000 }]
    expect(availablePickerOptions(catalog, targets).map((item) => item.assetId)).toEqual(['apple'])
  })
})

describe('pickerListMaxHeight', () => {
  it('bounds the list below the window height so the dropdown stays on screen', () => {
    expect(pickerListMaxHeight(800)).toBe(400)
    expect(pickerListMaxHeight(800)).toBeLessThan(800)
  })

  it('keeps a tall phone from covering the whole screen', () => {
    expect(pickerListMaxHeight(1400)).toBe(420)
  })

  it('keeps a short window usable instead of collapsing the list', () => {
    expect(pickerListMaxHeight(320)).toBe(200)
  })

  it('falls back to the minimum for a window that has not been measured', () => {
    expect(pickerListMaxHeight(0)).toBe(200)
    expect(pickerListMaxHeight(Number.NaN)).toBe(200)
  })
})
