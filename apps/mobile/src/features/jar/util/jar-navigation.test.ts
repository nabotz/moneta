import { describe, expect, it } from 'vitest'

import { isExploreOrigin } from './jar-navigation'

describe('isExploreOrigin', () => {
  it('returns to Explore only for an explicit Explore origin', () => {
    expect(isExploreOrigin('explore')).toBe(true)
    expect(isExploreOrigin(undefined)).toBe(false)
    expect(isExploreOrigin('jar')).toBe(false)
    expect(isExploreOrigin(['explore'])).toBe(false)
  })
})
