import { describe, expect, it } from 'vitest'

import { exploreNeedsAttribution } from './explore-attribution'

describe('Explore attribution visibility', () => {
  it('shows credit for catalog market values', () => {
    expect(exploreNeedsAttribution({ hasCatalogData: true, hasJarValuation: false })).toBe(true)
  })

  it('shows credit for a Jar valuation before the catalog loads', () => {
    expect(exploreNeedsAttribution({ hasCatalogData: false, hasJarValuation: true })).toBe(true)
  })

  it('does not require credit before any backed values are shown', () => {
    expect(exploreNeedsAttribution({ hasCatalogData: false, hasJarValuation: false })).toBe(false)
  })
})
