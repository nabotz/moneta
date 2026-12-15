/**
 * Local Explore search and filters over the validated catalog. The catalog arrives in one request
 * (T2 caches the quote fan-out), so search and the Stocks/ETFs/Gold tabs never touch the network.
 */
import type { AssetType, CatalogItem } from '@moneta/shared'

export type ExploreFilter = 'stocks' | 'etfs' | 'gold'

export const EXPLORE_FILTERS: readonly { id: ExploreFilter; label: string; type: AssetType }[] = [
  { id: 'stocks', label: 'Stocks', type: 'stock' },
  { id: 'etfs', label: 'ETFs', type: 'etf' },
  { id: 'gold', label: 'Gold', type: 'commodity' },
]

export type BuyableState = 'buyable' | 'no-listing' | 'thin-liquidity' | 'no-price'

export const MAX_EXPLORE_RESULTS = 100
export type CatalogSearchIndex = readonly { item: CatalogItem; terms: readonly string[] }[]

/**
 * A row may only say "Buyable on Solana" when the catalog listing clears the liquidity threshold
 * **and** a live quote marks it buyable. A missing price never becomes a buyable listing.
 */
export function buyableState(item: CatalogItem): BuyableState {
  const listing = item.solana
  if (!listing) return 'no-listing'
  if (!listing.buyable) return 'thin-liquidity'
  if (item.quote?.buyable === false) return 'thin-liquidity'
  if (!item.quote || !Number.isFinite(item.quote.price) || item.quote.price <= 0) return 'no-price'
  return 'buyable'
}

export function buyabilityLabel(item: CatalogItem) {
  return buyabilityLabelForState(buyableState(item))
}

/** The label for a state already computed, so a row that has the state does not re-derive it. */
export function buyabilityLabelForState(state: BuyableState) {
  switch (state) {
    case 'buyable':
      return 'Buyable on Solana'
    case 'no-listing':
      return 'Not on Solana yet'
    case 'thin-liquidity':
      return 'Not enough Solana liquidity yet'
    case 'no-price':
      return 'No price right now, buying is paused'
  }
}

/**
 * Guard against a hand-edited or future contract that ships a half-filled entry: an Explore row
 * with no mint, no decimals or a negative liquidity would be worse than an omitted row.
 */
export function isValidCatalogEntry(item: CatalogItem) {
  if (!item.id?.trim() || !item.symbol?.trim() || !item.name?.trim()) return false
  if (!Number.isFinite(item.quote?.liquidityUsd ?? 0) || !Number.isFinite(item.quote?.price ?? 0)) return false
  if (!item.solana) return true
  const { decimals, liquidityUsd, mint } = item.solana
  if (mint.trim().length < 32) return false
  if (!Number.isInteger(decimals) || decimals < 0 || decimals > 18) return false
  return Number.isFinite(liquidityUsd) && liquidityUsd >= 0
}

/**
 * Compare English catalog text without Intl. Hermes on Android routes localeCompare and
 * toLocaleLowerCase through JNI, and thousands of calls per catalog refresh froze the JS thread.
 */
export function compareCatalogText(a: string, b: string) {
  const x = a.toLowerCase()
  const y = b.toLowerCase()
  if (x !== y) return x < y ? -1 : 1
  return a < b ? -1 : a > b ? 1 : 0
}

/** Precompute the normalized fields once per catalog snapshot instead of lowercasing every keystroke. */
export function createCatalogSearchIndex(items: readonly CatalogItem[]): CatalogSearchIndex {
  return items.map((item) => ({
    item,
    terms: [item.symbol, item.name, ...item.aliases].map((value) => value.toLowerCase()),
  }))
}

/** Name, ticker or alias, case-insensitive. An empty query keeps every row in the current filter. */
export function matchesQuery(item: CatalogItem, query: string) {
  const needle = query.trim().toLowerCase()
  if (!needle) return true
  if (item.symbol.toLowerCase().includes(needle)) return true
  if (item.name.toLowerCase().includes(needle)) return true
  return item.aliases.some((alias) => alias.toLowerCase().includes(needle))
}

function compareRows(a: CatalogItem, b: CatalogItem) {
  const liquidityDelta = (b.quote?.liquidityUsd ?? -1) - (a.quote?.liquidityUsd ?? -1)
  return liquidityDelta || compareCatalogText(a.name, b.name) || compareCatalogText(a.id, b.id)
}

export function filterCatalog(
  items: readonly CatalogItem[],
  { filter, query }: { filter: ExploreFilter; query: string },
  index: CatalogSearchIndex = createCatalogSearchIndex(items),
) {
  const wanted = EXPLORE_FILTERS.find((option) => option.id === filter)?.type ?? 'stock'
  const needle = query.trim().toLowerCase()
  return index
    .filter(
      ({ item, terms }) =>
        isValidCatalogEntry(item) && item.type === wanted && (!needle || terms.some((term) => term.includes(needle))),
    )
    .map(({ item }) => item)
    .sort(compareRows)
    .slice(0, MAX_EXPLORE_RESULTS)
}

/** Look a catalog row up by id without another request. */
export function catalogById(items: readonly CatalogItem[]) {
  return new Map(items.map((item) => [item.id, item]))
}

/** Only assets with a supported, buyable Solana listing can be bought or added to a basket. */
export function isBasketCandidate(item: CatalogItem) {
  return item.solana !== null && item.solana.buyable
}
