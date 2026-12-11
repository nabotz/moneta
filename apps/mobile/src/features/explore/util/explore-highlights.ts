import type { CatalogItem } from '@moneta/shared'

import { buyableState, isValidCatalogEntry } from './catalog-filter'

export type WeeklyMover = CatalogItem & { quote: NonNullable<CatalogItem['quote']> }

export function exploreHighlights(items: readonly CatalogItem[]) {
  const movers = items
    .filter(isValidCatalogEntry)
    .filter(
      (item): item is WeeklyMover =>
        item.quote !== null &&
        Number.isFinite(item.quote.change7d) &&
        !item.leveraged &&
        buyableState(item) === 'buyable',
    )
    .sort((a, b) => Math.abs(b.quote.change7d) - Math.abs(a.quote.change7d) || a.name.localeCompare(b.name, 'en'))
    .slice(0, 3)

  return movers.length === 3 ? movers : []
}
