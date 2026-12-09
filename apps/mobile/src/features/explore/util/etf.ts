/**
 * ETF profile presentation and eligibility. `weight` and `expenseRatio` in the contract are fractions
 * (0.0863, 0.0018), so every screen converts them through `formatFractionPercent`.
 */
import type { CatalogItem, EtfProfile } from '@moneta/shared'

import { buyabilityLabelForState, buyableState, type BuyableState } from './catalog-filter'
import { formatFractionPercent, formatMoney } from './format'

export interface HoldingRow {
  symbol: string
  name: string
  weight: number
  assetId?: string
  weightLabel: string
  status: BuyableState | 'not-in-catalog'
  statusLabel: string
}

/** Largest holdings first, then symbol, so two holdings with the same weight keep a stable order. */
export function sortedHoldings(profile: EtfProfile, catalog: Map<string, CatalogItem>): HoldingRow[] {
  return [...profile.holdings]
    .sort((a, b) => b.weight - a.weight || a.symbol.localeCompare(b.symbol, 'en'))
    .map((holding) => {
      const row = catalog.get(holding.assetId ?? '')
      const status = holdingStatus(row)
      return {
        assetId: holding.assetId,
        name: holding.name,
        status,
        statusLabel: holdingStatusLabel(status),
        symbol: holding.symbol,
        weight: holding.weight,
        weightLabel: formatFractionPercent(holding.weight),
      }
    })
}

/**
 * A holding's buyability is the catalog's buyability, not a second opinion: the same helper answers
 * the Explore row and the fund's holding row, so a quote with `buyable: false` or a zero price can
 * never read as buyable in one place and not in the other.
 */
function holdingStatus(item: CatalogItem | undefined): HoldingRow['status'] {
  if (!item) return 'not-in-catalog'
  return buyableState(item)
}

function holdingStatusLabel(status: HoldingRow['status']) {
  if (status === 'not-in-catalog') return 'Not in the Moneta catalog yet'
  return buyabilityLabelForState(status)
}

export interface SectorRow {
  sector: string
  weight: number
  weightLabel: string
}

export function sortedSectors(profile: EtfProfile): SectorRow[] {
  return [...profile.sectors]
    .sort((a, b) => b.weight - a.weight || a.sector.localeCompare(b.sector, 'en'))
    .map((sector) => ({ ...sector, weightLabel: formatFractionPercent(sector.weight) }))
}

/**
 * The leveraged-ETF warning is shown when the catalog entry or the profile says leveraged, so a
 * missing profile cannot hide a flag the catalog already carries.
 */
export function isLeveraged(entry: Pick<CatalogItem, 'leveraged'> | undefined, profile: EtfProfile | undefined) {
  return Boolean(entry?.leveraged || profile?.leveraged)
}

export const LEVERAGED_ETF_WARNING =
  'This is a leveraged fund. Losses can be larger than the index moves it tracks, and its return over ' +
  'more than one day can differ from the stated daily multiple because the fund resets its leverage every day.'

export function fundFacts(profile: EtfProfile) {
  const totalHoldingsWeight = profile.holdings.reduce((sum, holding) => sum + holding.weight, 0)
  return {
    dividendYield: profile.dividendYield === undefined ? undefined : formatFractionPercent(profile.dividendYield),
    expenseRatio: formatFractionPercent(profile.expenseRatio),
    netAssets: profile.netAssetsUsd === undefined ? undefined : formatMoney(profile.netAssetsUsd, 'usd', 0),
    topHoldingsShare: formatFractionPercent(totalHoldingsWeight),
  }
}
