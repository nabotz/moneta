/**
 * Explore data access. Everything goes through the existing proxy hooks in `features/api`; no screen
 * in this feature talks to CoinGecko or any upstream directly.
 *
 * The three reads are deliberately separate:
 *   catalog      the full validated universe, searched and filtered locally
 *   asset detail  quote + chart + sourced insights + issuer risk for one asset
 *   ETF profile   holdings, sectors and fees, falling back to the profile embedded in an asset detail
 */
import type { AssetDetail, CatalogItem, ChartRange, EtfProfile } from '@moneta/shared'
import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useMemo } from 'react'

import { useAssetDetail, useCatalog, useEtf } from '@/features/api/data-access/use-moneta-api'
import { catalogById } from '@/features/explore/util/catalog-filter'

export type { ChartRange }

export function useExploreCatalog() {
  const catalog = useCatalog()
  const index = useMemo(() => catalogById(catalog.data?.data ?? []), [catalog.data])
  return { ...catalog, index }
}

/**
 * Asset detail for the `/explore/[assetId]` route. The route id is the catalog id, so an unknown id
 * resolves to a clean "no such asset" state instead of a guessed asset.
 */
export function useExploreAsset(assetId: string, range: ChartRange, catalogIndex: Map<string, CatalogItem>) {
  const entry = catalogIndex.get(assetId)
  const detail = useAssetDetail(assetId, { range })
  return {
    detail,
    entry,
    /** The catalog row is enough to render the header while the detail request is still in flight. */
    header: entry,
    isUnknownAsset: catalogIndex.size > 0 && !entry,
  }
}

/**
 * ETF composition. `/etf/:id` is the authoritative profile; when it is missing (an ETF without a
 * profile yet) the component falls back to `detail.data.etf` and then shows a partial state.
 *
 * `isEtf` guards the request: a stock id has no ETF profile, and asking anyway would log a 404 on
 * every stock the user opens.
 */
export function useExploreEtf(assetId: string, isEtf: boolean, embedded: EtfProfile | undefined) {
  const etf = useEtf(isEtf ? assetId : '')
  const profile = etf.data?.data.profile ?? embedded
  return {
    ...etf,
    /** True when the dedicated profile call failed but the asset detail carried one. */
    isFromAssetDetail: !etf.data && Boolean(embedded),
    /** True when no profile exists at all, which the screen shows as an honest partial state. */
    isProfileMissing: isEtf && !profile && !etf.isPending,
    profile,
  }
}

/** Pull-to-refresh has to invalidate both the catalog and the open asset, otherwise prices disagree. */
export function useExploreRefresh(assetId?: string) {
  const client = useQueryClient()
  return useCallback(async () => {
    const jobs: Promise<unknown>[] = [client.invalidateQueries({ queryKey: ['moneta', 'catalog'] })]
    if (assetId) {
      jobs.push(client.invalidateQueries({ queryKey: ['moneta', 'asset', assetId] }))
      jobs.push(client.invalidateQueries({ queryKey: ['moneta', 'etf', assetId] }))
    }
    await Promise.all(jobs)
  }, [assetId, client])
}

/** Stale data is surfaced, never hidden: a cached catalog plus `meta.stale` must say so on screen. */
export function responseIsStale(meta: { stale?: boolean } | undefined) {
  return meta?.stale === true
}

export function detailHasEtfProfile(detail: AssetDetail | undefined): EtfProfile | undefined {
  return detail?.etf
}
