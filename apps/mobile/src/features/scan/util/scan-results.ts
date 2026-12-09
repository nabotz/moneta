import type { ScanResult } from '@moneta/shared'

import { parseBuyRoute, type BuyMode } from '../../buy/util/buy-values'

type AssetId = ScanResult['companies'][number]['assetId']

export function scanAssetRoute(result: ScanResult, assetId: AssetId) {
  if (result.companies.some((company) => company.assetId === assetId) || result.fallback?.assetIds.includes(assetId)) {
    return { pathname: '/explore/[assetId]' as const, params: { assetId } }
  }
}

export function scanDemoRoute(result: ScanResult, mode: BuyMode | undefined, assetId: AssetId) {
  if (mode !== 'demo') return
  const quote = result.companies.find((company) => company.assetId === assetId)?.quote
  const params = { assetId, amountCents: '500' }
  if (quote?.buyable && quote.currency === 'usd' && quote.price > 0 && parseBuyRoute(params)) {
    return { pathname: '/buy' as const, params }
  }
}
