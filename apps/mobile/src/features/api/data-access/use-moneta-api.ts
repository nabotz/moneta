import type { Currency } from '@moneta/shared'
import { queryOptions, useMutation, useQuery } from '@tanstack/react-query'

import { monetaApi, MonetaApiError, type AssetDetailParams, type CatalogParams } from './moneta-api'

function retry(failureCount: number, error: Error) {
  return failureCount < 2 && (!(error instanceof MonetaApiError) || error.retryable)
}

export function useHealth() {
  return useQuery({ queryKey: ['moneta', 'health'], queryFn: ({ signal }) => monetaApi.health(signal), retry })
}

// A market read gets one deadline. The user can retry immediately after a failure.
const marketOptions = { retry: false, networkMode: 'always' } as const
export const CATALOG_STALE_TIME_MS = 60_000
export const catalogResumeQueryFilters = {
  queryKey: ['moneta', 'catalog'] as const,
  stale: true,
  type: 'active' as const,
}

export function catalogQueryOptions(params: CatalogParams = {}) {
  return queryOptions({
    queryKey: ['moneta', 'catalog', params],
    queryFn: ({ signal }) => monetaApi.catalog(params, signal),
    staleTime: CATALOG_STALE_TIME_MS,
    ...marketOptions,
  })
}

export function useCatalog(params: CatalogParams = {}) {
  return useQuery(catalogQueryOptions(params))
}

export function useScan() {
  return useMutation({ mutationFn: monetaApi.scan })
}

export function useAssetDetail(id: string, params: AssetDetailParams = {}) {
  return useQuery({
    queryKey: ['moneta', 'asset', id, params],
    queryFn: ({ signal }) => monetaApi.asset(id, params, signal),
    enabled: Boolean(id),
    ...marketOptions,
  })
}

export function useEtf(id: string) {
  return useQuery({
    queryKey: ['moneta', 'etf', id],
    queryFn: ({ signal }) => monetaApi.etf(id, signal),
    enabled: Boolean(id),
    ...marketOptions,
  })
}

export function useWalletSummary(address: string, currency?: Currency) {
  return useQuery({
    queryKey: ['moneta', 'wallet', address, currency],
    queryFn: ({ signal }) => monetaApi.wallet(address, currency, signal),
    enabled: Boolean(address),
    retry,
  })
}

export function useRecap(address: string) {
  return useQuery({
    queryKey: ['moneta', 'recap', address],
    queryFn: ({ signal }) => monetaApi.recap(address, signal),
    enabled: Boolean(address),
    retry,
  })
}
