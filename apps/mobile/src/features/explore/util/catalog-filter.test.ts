import { describe, expect, it } from 'vitest'

import { catalogItems } from '@moneta/shared/fixtures'

import { compareCatalogText, createCatalogSearchIndex, filterCatalog, MAX_EXPLORE_RESULTS } from './catalog-filter'

describe('catalog search index', () => {
  it('matches normalized ticker, name and aliases within the selected category', () => {
    const index = createCatalogSearchIndex(catalogItems)
    const apple = catalogItems.find((item) => item.symbol === 'AAPL')!

    expect(filterCatalog(catalogItems, { filter: 'stocks', query: 'aapl' }, index)).toContain(apple)
    expect(filterCatalog(catalogItems, { filter: 'stocks', query: 'APPLE' }, index)).toContain(apple)
    expect(filterCatalog(catalogItems, { filter: 'etfs', query: 'aapl' }, index)).not.toContain(apple)
  })

  it('caps catalog results before handing them to the list', () => {
    const stock = catalogItems.find((item) => item.type === 'stock')!
    const items = Array.from({ length: MAX_EXPLORE_RESULTS + 50 }, (_, id) => ({
      ...stock,
      id: `stock-${id}`,
      name: `Company ${id}`,
      symbol: `C${id}`,
    }))

    expect(filterCatalog(items, { filter: 'stocks', query: '' })).toHaveLength(MAX_EXPLORE_RESULTS)
  })
})

describe('catalog text order', () => {
  it('sorts English names case-insensitively without Intl', () => {
    expect(['nvidia', 'Apple', 'apple', 'Microsoft'].sort(compareCatalogText)).toEqual([
      'Apple',
      'apple',
      'Microsoft',
      'nvidia',
    ])
    expect(compareCatalogText('Tesla', 'Tesla')).toBe(0)
  })
})
