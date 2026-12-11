import type { CatalogItem } from '@moneta/shared'

import { buyableState, catalogById, isValidCatalogEntry } from './catalog-filter'

const DAILY_BRANDS = ['apple', 'coca-cola', 'mcdonald-s', 'tesla', 'amazon', 'netflix', 'pepsico', 'nike']

export type WeeklyMover = CatalogItem & { quote: NonNullable<CatalogItem['quote']> }

export function exploreHighlights(items: readonly CatalogItem[]) {
  const valid = items.filter(isValidCatalogEntry)
  const movers = valid
    .filter(
      (item): item is WeeklyMover =>
        item.quote !== null &&
        Number.isFinite(item.quote.change7d) &&
        !item.leveraged &&
        buyableState(item) === 'buyable',
    )
    .sort((a, b) => Math.abs(b.quote.change7d) - Math.abs(a.quote.change7d) || a.name.localeCompare(b.name, 'en'))
    .slice(0, 5)
  const byId = catalogById(valid)
  const brands = DAILY_BRANDS.map((id) => byId.get(id)).filter((item) => item !== undefined)

  return { movers: movers.length >= 3 ? movers : [], brands: brands.length >= 4 ? brands : [] }
}
