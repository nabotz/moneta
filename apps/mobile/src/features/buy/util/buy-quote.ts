import type { QueryState } from '@tanstack/react-query'

import type { monetaApi } from '../../api/data-access/moneta-api'
import { MonetaTimeoutError } from '../../api/util/moneta-api-error'
import { BuyError, catalogBuyChanged, requireCatalogBuy, type BuyMode, type CatalogBuy } from './buy-values'

type CatalogState = Pick<
  QueryState<Awaited<ReturnType<typeof monetaApi.catalog>>>,
  'status' | 'fetchStatus' | 'data' | 'error'
>

// A failed refetch can still have data from the previous successful request.
export function readBuyQuote(catalog: CatalogState, assetId: string, sample: boolean) {
  if (catalog.status === 'pending') return {}
  if (catalog.status === 'error' || !catalog.data) {
    return { error: catalog.error instanceof MonetaTimeoutError ? 'The quote timed out.' : 'Could not load the quote.' }
  }
  const asset = catalog.data.data.find((entry) => entry.id === assetId)
  try {
    const buy = requireCatalogBuy(asset, { stale: catalog.data.meta.stale, sample })
    return catalog.fetchStatus === 'idle' ? { buy } : {}
  } catch (error) {
    return { error: error instanceof BuyError ? error.message : 'Could not load the quote.' }
  }
}

export function assertSigningQuote(reviewed: CatalogBuy, catalog: CatalogState | undefined, mode: BuyMode) {
  const current = catalog && readBuyQuote(catalog, reviewed.asset.id, reviewed.sample).buy
  if (!current || catalogBuyChanged(reviewed, current, mode)) {
    throw new BuyError('Review the latest quote before signing.', true)
  }
  // The reviewed price can expire while the wallet is opening, even after a successful refresh.
  requireCatalogBuy(reviewed.asset, { sample: reviewed.sample })
}
