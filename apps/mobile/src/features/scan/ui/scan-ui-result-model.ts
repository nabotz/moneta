/**
 * Pure display model for the scan results screen: one ScanResult in, plain rows and overlay tags out.
 *
 * Contract v1 carries no object coordinates (`seen` labels have no boxes), so tags follow the order of
 * `companies` and are laid out in fixed slots of the photo frame. The row list, not the tag position,
 * is what states the relationship, so nothing here implies a detected location. No React imports:
 * Vitest covers this file directly.
 */
import type { ScanCompany, ScanResult } from '@moneta/shared'

export type ScanRowView = {
  assetId: string
  symbol: string
  name: string
  /** `Apple designs and sells the iPhone.` The plain sentence behind the ticker. */
  why: string
  /** `Makes`, `Supplies parts`, ... Sentence case, no colon: the row already has a hairline. */
  relationLabel: string
  /** `$347.51`, or `Price unavailable` when the proxy returned a null quote. */
  priceLabel: string
  /** `Up 2.1% this week`, or `No change this week` / `Change unavailable`. */
  changeLabel: string
  changeDirection: ScanChangeView['direction']
  /** The number alone, so the row colours only that part. */
  changeAmount?: string
  /** `Up` / `Down`. */
  changeLead?: string
  /** `this week`. */
  changeTrail?: string
  /** True when the result has a positive price and can be bought on Solana. */
  isBuyable: boolean
  canReviewDemo: boolean
  /** Price caption so the user can see where the number came from. */
  priceCaption: string
}

export type ScanResultsView = {
  /** `Behind this photo` with a counted sentence underneath. */
  headline: string
  summary: string
  rows: ScanRowView[]
  /** Overlay tag text, at most five, in company order. `name` is only spoken, never drawn. */
  tags: { assetId: string; symbol: string; name: string }[]
  /** True when the proxy returned no matched company and only a theme fallback. */
  isFallback: boolean
  /** The theme sentence from the contract, or a plain sentence when the field is missing. */
  fallbackReason?: string
  /** Asset ids the fallback points at, which the screen opens through `onOpenAsset`. */
  fallbackAssetIds: string[]
}

export type ScanResultsOptions = {
  /** True when the result is sample data, so price captions never claim CoinGecko. */
  isSampleData?: boolean
}

// `Relation` is a zod enum in the contract, so the label map keys off the field type itself.
const RELATION_LABELS: Record<ScanCompany['relation'], string> = {
  makes: 'Makes',
  'brand-owner': 'Owns the brand',
  supplier: 'Supplies parts',
  platform: 'Platform',
  retailer: 'Sells it',
  theme: 'Theme',
}

/** `$347.51`. Prices under a cent keep their small decimals so they never read as `$0.00`. */
export function formatScanPrice(price: number, currency: string) {
  if (!Number.isFinite(price) || price < 0) return 'Price unavailable'
  const digits = price > 0 && price < 0.01 ? 8 : 2
  try {
    return new Intl.NumberFormat('en-US', {
      currency: currency.toUpperCase(),
      maximumFractionDigits: digits,
      minimumFractionDigits: 2,
      style: 'currency',
    }).format(price)
  } catch {
    return `${price.toFixed(2)} ${currency.toUpperCase()}`
  }
}

/**
 * `Up 2.1% this week`. `label` is the whole sentence for the accessibility label; `lead`, `amount`
 * and `trail` are the same words split so the row can colour the number and keep the rest in ink.
 */
export type ScanChangeView = {
  direction: 'up' | 'down' | 'flat' | 'unknown'
  label: string
  /** `Up` or `Down`. Absent for a flat week or a missing quote. */
  lead?: string
  /** The number on its own, e.g. `2.1%`. */
  amount?: string
  /** `this week`. */
  trail?: string
}

export function formatScanChange(change: number | null | undefined): ScanChangeView {
  if (change === null || change === undefined || !Number.isFinite(change)) {
    return { direction: 'unknown', label: 'Change unavailable' }
  }
  if (change === 0) return { direction: 'flat', label: 'No change this week' }
  const magnitude = Math.abs(change)
  const amount = magnitude < 0.01 ? 'less than 0.01%' : `${magnitude.toFixed(2).replace(/0+$/, '').replace(/\.$/, '')}%`
  const lead = change > 0 ? 'Up' : 'Down'
  return {
    amount,
    direction: change > 0 ? 'up' : 'down',
    label: `${lead} ${amount} this week`,
    lead,
    trail: 'this week',
  }
}

/**
 * `3 listed companies, all buyable on Solana`. The count is what the user scans first, and "all
 * buyable" is only claimed when every row can actually be bought, never as decoration.
 */
function summaryFor(rows: ScanRowView[]) {
  const count = rows.length
  if (count === 1) {
    return rows[0].isBuyable ? '1 listed company, buyable on Solana.' : '1 listed company behind it.'
  }
  const companies = `${count} listed companies`
  return rows.every((row) => row.isBuyable) ? `${companies}, all buyable on Solana.` : `${companies} behind it.`
}

export function scanRowFor(company: ScanCompany, options: ScanResultsOptions = {}): ScanRowView {
  const quote = company.quote
  const change = formatScanChange(quote?.change7d)
  const isBuyable = Boolean(quote?.buyable && quote.price > 0)
  return {
    assetId: company.assetId,
    symbol: company.symbol,
    name: company.name,
    why: company.why.trim(),
    relationLabel: RELATION_LABELS[company.relation] ?? 'Company',
    priceLabel: quote ? formatScanPrice(quote.price, quote.currency) : 'Price unavailable',
    changeLabel: quote ? change.label : 'Price unavailable',
    changeDirection: quote ? change.direction : 'unknown',
    changeAmount: quote ? change.amount : undefined,
    changeLead: quote ? change.lead : undefined,
    changeTrail: quote ? change.trail : undefined,
    isBuyable,
    canReviewDemo: isBuyable && quote?.currency === 'usd',
    priceCaption: !quote
      ? 'No market data for this asset'
      : options.isSampleData
        ? 'Sample token price from bundled data'
        : 'CoinGecko token price',
  }
}

/**
 * The screen's whole model. `result.companies` is already sorted by the proxy (confidence x buyable),
 * so the only ordering rule here is "keep the proxy's order" and never invent a company.
 */
export function scanResultsView(result: ScanResult, options: ScanResultsOptions = {}): ScanResultsView {
  const rows = result.companies.map((company) => scanRowFor(company, options))
  const count = rows.length
  const isFallback = count === 0
  const summary = isFallback ? 'No single company matched this photo.' : summaryFor(rows)

  return {
    headline: 'Behind this photo',
    summary,
    rows,
    tags: result.companies.slice(0, 5).map(({ assetId, name, symbol }) => ({ assetId, name, symbol })),
    isFallback,
    fallbackReason: isFallback
      ? (result.fallback?.reason?.trim() ?? 'No specific company matched the catalog. Try a clearer photo.')
      : undefined,
    fallbackAssetIds: isFallback ? (result.fallback?.assetIds ?? []) : [],
  }
}

/**
 * Tag positions over the photo. Five fixed slots keep the overlay inside the frame whatever the
 * image, and every tag stays clear of the wordmark and the bottom control band.
 */
export const TAG_SLOTS = [
  { left: 6, top: 14 },
  { left: 44, top: 34 },
  { left: 10, top: 53 },
  { left: 48, top: 71 },
  { left: 18, top: 86 },
] as const satisfies readonly { left: number; top: number }[]

export function tagSlotFor(index: number) {
  const slot = TAG_SLOTS[index % TAG_SLOTS.length] ?? TAG_SLOTS[0]
  return { left: `${slot.left}%`, top: `${slot.top}%` } as const
}
