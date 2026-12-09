import type { AssetQuote, CatalogItem, Recap, WalletSummary } from '@moneta/shared'

import { BASIS_POINTS, isJarCents, usdToCents, type JarTarget } from './jar-plan'
import type { JarBuyReceipt } from './jar-receipts'

const MAX_WALLET_AGE_MS = 5 * 60_000
const MAX_QUOTE_AGE_MS = 15 * 60_000
const CLOCK_SKEW_MS = 60_000

type ValuationBasis = 'wallet' | 'demo-quote' | 'demo-cost'
type BalanceStatus = 'ready' | 'loading' | 'error' | 'stale-holdings' | 'unpriced-holdings'

export type JarMixRow = JarTarget & {
  symbol: string
  name: string
  quantityUi: number
  valueCents: number | null
  currentWeightBps: number | null
  basis: ValuationBasis | null
}

export type JarValuation = { status: BalanceStatus; totalCents: number | null; rows: JarMixRow[] }
export type JarRemote<T> = {
  data?: { data: T; meta: { stale?: boolean; attribution?: string } }
  isError?: boolean
}

function isFresh(updatedAt: string, now: Date, maxAge: number) {
  const age = now.getTime() - Date.parse(updatedAt)
  return age >= -CLOCK_SKEW_MS && age <= maxAge
}

export function getUsdQuote(item: CatalogItem | undefined, now: Date, sampleQuotes = false): AssetQuote | null {
  const quote = item?.quote
  return quote &&
    quote.currency === 'usd' &&
    Number.isFinite(quote.price) &&
    quote.price > 0 &&
    (sampleQuotes || isFresh(quote.updatedAt, now, MAX_QUOTE_AGE_MS))
    ? quote
    : null
}

type Holding = { quantityUi: number; valueCents: number | null; basis: ValuationBasis }

function makeValuation(
  targets: readonly JarTarget[],
  catalog: ReadonlyMap<string, CatalogItem>,
  holdings: ReadonlyMap<string, Holding>,
  status: BalanceStatus,
  known: boolean,
): JarValuation {
  const rows = targets.map((target) => {
    const asset = catalog.get(target.assetId)
    const holding = holdings.get(target.assetId)
    return {
      ...target,
      name: asset?.name ?? target.assetId,
      symbol: asset?.symbol ?? target.assetId,
      quantityUi: holding?.quantityUi ?? 0,
      valueCents: holding ? holding.valueCents : known ? 0 : null,
      currentWeightBps: null,
      basis: holding?.basis ?? null,
    }
  })
  const total = rows.reduce((sum, row) => sum + (row.valueCents ?? 0), 0)
  if (rows.some((row) => row.valueCents === null) || !isJarCents(total)) {
    return { status: status === 'ready' ? 'unpriced-holdings' : status, rows, totalCents: null }
  }
  return {
    status,
    totalCents: total,
    rows: rows.map((row) => ({
      ...row,
      currentWeightBps: total > 0 ? Math.round(((row.valueCents ?? 0) / total) * BASIS_POINTS) : 0,
    })),
  }
}

export function valueMainnetJar(
  targets: readonly JarTarget[],
  catalog: ReadonlyMap<string, CatalogItem>,
  wallet: JarRemote<WalletSummary>,
  address: string,
  now: Date,
): JarValuation {
  const walletData = wallet.data?.data
  const holdings = new Map<string, Holding>()
  if (!walletData || walletData.address !== address) {
    const status = wallet.isError || walletData ? 'error' : 'loading'
    return makeValuation(targets, catalog, holdings, status, false)
  }

  const ids = new Set(targets.map(({ assetId }) => assetId))
  const seenMints = new Set<string>()
  for (const holding of walletData.holdings) {
    if (!ids.has(holding.assetId) || seenMints.has(holding.mint)) continue
    seenMints.add(holding.mint)
    const previous = holdings.get(holding.assetId)
    const valueCents = usdToCents(holding.valueUsd)
    const sum = (previous?.valueCents ?? 0) + (valueCents ?? 0)
    const unpriced = valueCents === null || (holding.amount > 0 && holding.valueUsd === 0)
    holdings.set(holding.assetId, {
      quantityUi: (previous?.quantityUi ?? 0) + holding.amount,
      valueCents: unpriced || previous?.valueCents === null || !isJarCents(sum) ? null : sum,
      basis: 'wallet',
    })
  }
  const stale = wallet.isError || wallet.data?.meta.stale || !isFresh(walletData.updatedAt, now, MAX_WALLET_AGE_MS)
  return makeValuation(targets, catalog, holdings, stale ? 'stale-holdings' : 'ready', true)
}

/** Receipts enter here after confirmedJarReceipts scopes and deduplicates the T6 list. */
export function valueDemoJar(
  targets: readonly JarTarget[],
  catalog: ReadonlyMap<string, CatalogItem>,
  receipts: readonly JarBuyReceipt[],
  now: Date,
  allowQuotes: boolean,
  sampleQuotes = false,
): JarValuation {
  const holdings = demoHoldings(catalog, receipts, now, allowQuotes, sampleQuotes)
  return makeValuation(targets, catalog, holdings, 'ready', true)
}

export function valueDemoPortfolio(
  catalog: ReadonlyMap<string, CatalogItem>,
  receipts: readonly JarBuyReceipt[],
  now: Date,
  allowQuotes: boolean,
  sampleQuotes = false,
) {
  const holdings = demoHoldings(catalog, receipts, now, allowQuotes, sampleQuotes)
  const rows = Array.from(holdings, ([assetId, holding]) => ({
    assetId,
    name: catalog.get(assetId)?.name ?? assetId,
    symbol: catalog.get(assetId)?.symbol ?? assetId,
    ...holding,
  }))
  const sum = rows.reduce((total, row) => total + (row.valueCents ?? 0), 0)
  const totalCents = rows.every((row) => row.valueCents !== null) && isJarCents(sum) ? sum : null
  return { rows, totalCents }
}

function demoHoldings(
  catalog: ReadonlyMap<string, CatalogItem>,
  receipts: readonly JarBuyReceipt[],
  now: Date,
  allowQuotes: boolean,
  sampleQuotes: boolean,
) {
  const lots = new Map<string, { quantityUi: number; costCents: number }>()
  for (const receipt of receipts) {
    const lot = lots.get(receipt.assetId) ?? { quantityUi: 0, costCents: 0 }
    lot.quantityUi += Number(receipt.quantityUi)
    lot.costCents += receipt.spentCents
    lots.set(receipt.assetId, lot)
  }
  const holdings = new Map<string, Holding>()
  for (const [id, { quantityUi, costCents }] of lots) {
    const quote = allowQuotes ? getUsdQuote(catalog.get(id), now, sampleQuotes) : null
    holdings.set(id, {
      quantityUi,
      valueCents: quote ? usdToCents(quantityUi * quote.price) : isJarCents(costCents) ? costCents : null,
      basis: quote ? 'demo-quote' : 'demo-cost',
    })
  }
  return holdings
}

export function chooseJarAsset(
  valuation: JarValuation,
  availableCents: number,
  eligible: ReadonlySet<string>,
): string | null {
  if (valuation.status !== 'ready' || valuation.totalCents === null || !isJarCents(availableCents)) return null
  const afterDeposit = BigInt(valuation.totalCents) + BigInt(availableCents)
  let assetId: string | null = null
  let bestGap = BigInt(0)
  for (const row of valuation.rows) {
    if (!eligible.has(row.assetId) || row.valueCents === null) continue
    const gap = BigInt(row.weightBps) * afterDeposit - BigInt(row.valueCents) * BigInt(BASIS_POINTS)
    if (gap > bestGap || (assetId !== null && gap === bestGap && row.assetId < assetId)) {
      assetId = row.assetId
      bestGap = gap
    }
  }
  return assetId
}

export function scopeJarRecap(recap: JarRemote<Recap>, valuation: JarValuation, address: string) {
  const data = recap.data?.data
  if (!data || data.address !== address) return null
  const heldIds = new Set(valuation.rows.filter((row) => row.quantityUi > 0).map((row) => row.assetId))
  const items = data.items.filter((item) => heldIds.has(item.assetId))
  const coversJar = heldIds.size > 0 && new Set(items.map((item) => item.assetId)).size === heldIds.size
  return {
    items,
    weekChangePct: coversJar && items.length === data.items.length ? data.weekChangePct : null,
    stale: Boolean(recap.isError || recap.data?.meta.stale || valuation.status !== 'ready'),
  }
}
