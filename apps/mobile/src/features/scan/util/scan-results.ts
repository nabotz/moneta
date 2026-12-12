import type { CatalogItem, ScanResult } from '@moneta/shared'

import { parseBuyRoute, type BuyMode } from '../../buy/util/buy-values'
import { normalizeWeights } from '../../jar/ui/jar-ui-validation'

type AssetId = ScanResult['companies'][number]['assetId']

const MINIMUM_JAR_MATCH_CONFIDENCE = 0.5

export function scanAssetRoute(result: ScanResult, assetId: AssetId) {
  if (result.companies.some((company) => company.assetId === assetId) || result.fallback?.assetIds.includes(assetId)) {
    return { pathname: '/explore/[assetId]' as const, params: { assetId } }
  }
}

export function scanJarRoute(result: ScanResult, catalog: readonly CatalogItem[]) {
  const buyableIds = new Set(catalog.filter(({ solana }) => solana?.buyable).map(({ id }) => id))
  const matches = result.companies
    .filter(
      ({ assetId, confidence, quote }) =>
        confidence >= MINIMUM_JAR_MATCH_CONFIDENCE && quote?.buyable && quote.price > 0 && buyableIds.has(assetId),
    )
    .sort((left, right) => right.confidence - left.confidence)
  const assetIds = [...new Set(matches.map(({ assetId }) => assetId))]
  if (assetIds.length === 0) return

  const targets = normalizeWeights(assetIds.map((assetId) => ({ assetId, weightBps: 1 })))
  return { pathname: '/jar' as const, params: { targets: JSON.stringify(targets) } }
}

export function scanDemoRoute(result: ScanResult, mode: BuyMode | undefined, assetId: AssetId) {
  if (mode !== 'demo') return
  const quote = result.companies.find((company) => company.assetId === assetId)?.quote
  const params = { assetId, amountCents: '500' }
  if (quote?.buyable && quote.currency === 'usd' && quote.price > 0 && parseBuyRoute(params)) {
    return { pathname: '/buy' as const, params }
  }
}
