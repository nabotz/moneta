import {
  ApiError,
  AssetDetailResponse,
  CatalogResponse,
  EtfResponse,
  HealthResponse,
  INSTALL_ID_HEADER,
  PulseResponse,
  RecapResponse,
  ScanRequest,
  ScanResponse,
  SkrPriceResponse,
  WalletResponse,
  type AssetType,
  type ChartRange,
  type Currency,
} from '@moneta/shared'
import { responses } from '@moneta/shared/fixtures'

import { catalogDisplay } from '../util/catalog-display'
import { withMarketDeadline } from '../util/market-deadline'
import { MonetaApiError } from '../util/moneta-api-error'
import { getInstallId } from './install-id'

export { MonetaApiError } from '../util/moneta-api-error'

const baseUrl = process.env.EXPO_PUBLIC_PROXY_URL?.trim().replace(/\/+$/, '')
// The Worker gets 14 seconds. Leave time for the upload and response to travel.
const SCAN_TIMEOUT_MS = 20_000
export const isMockApi = !baseUrl

export function assetLogoUri(path?: string) {
  return baseUrl && path ? `${baseUrl}${path}` : undefined
}

type ResponseSchema<T> = { safeParse(value: unknown): { success: true; data: T } | { success: false } }
type Params = Record<string, string | undefined>
type RequestOptions = {
  params?: Params
  body?: ScanRequest
  signal?: AbortSignal
  onResponse?: (response: Response) => void
}

async function request<T>(
  path: string,
  schema: ResponseSchema<T>,
  fixture: () => unknown,
  options: RequestOptions = {},
) {
  let payload: unknown
  if (baseUrl) {
    const search = new URLSearchParams()
    for (const [key, value] of Object.entries(options.params ?? {})) {
      if (value !== undefined) search.set(key, value)
    }
    const query = search.toString()
    const response = await fetch(`${baseUrl}${path}${query ? `?${query}` : ''}`, {
      method: options.body ? 'POST' : 'GET',
      headers: {
        Accept: 'application/json',
        [INSTALL_ID_HEADER]: getInstallId(),
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: options.body ? JSON.stringify(options.body) : undefined,
      signal: options.signal,
    })
    options.onResponse?.(response)
    payload = await response.json().catch(() => undefined)

    if (!response.ok) {
      const result = ApiError.safeParse(payload)
      if (result.success) {
        throw new MonetaApiError(result.data.error.message, result.data.error.retryable, response.status)
      }
      throw new MonetaApiError(
        `Moneta could not complete the request (${response.status}).`,
        response.status === 429 || response.status >= 500,
        response.status,
      )
    }
  } else {
    payload = fixture()
  }

  const parsed = schema.safeParse(payload)
  if (!parsed.success) {
    throw new MonetaApiError('Moneta received an invalid response.', false)
  }
  return parsed.data
}

export type CatalogParams = { type?: AssetType; currency?: Currency }
export type AssetDetailParams = { range?: ChartRange; currency?: Currency }
export type ScanInput = Omit<ScanRequest, 'currency'> & { currency?: Currency }

function marketRequest<T>(path: string, schema: ResponseSchema<T>, fixture: () => unknown, options: RequestOptions) {
  return withMarketDeadline((signal) => request(path, schema, fixture, { ...options, signal }), options.signal)
}

function missingFixture() {
  throw new MonetaApiError('No sample data is available for this asset.', false, 404)
}

export function getSampleScan() {
  return ScanResponse.parse(responses.scan).data
}

export const monetaApi = {
  health: (signal?: AbortSignal) => request('/health', HealthResponse, () => responses.health, { signal }),
  skrPrice: async (signal?: AbortSignal) => {
    let serverDate: string | null = null
    const price = await marketRequest('/prices/skr', SkrPriceResponse, missingFixture, {
      signal,
      onResponse: (response) => {
        serverDate = response.headers.get('date')
      },
    })
    return { ...price, serverDate }
  },
  pulse: (ids: readonly string[], signal?: AbortSignal) =>
    request(
      '/pulse',
      PulseResponse,
      () => ({
        ...responses.catalog,
        data: responses.catalog.data.flatMap(({ id, quote }) =>
          ids.includes(id) && quote ? [{ ...quote, assetId: id, updatedAt: new Date().toISOString() }] : [],
        ),
      }),
      { params: { ids: ids.join(','), currency: 'usd' }, signal },
    ),

  catalog: ({ type, currency }: CatalogParams = {}, signal?: AbortSignal) =>
    marketRequest(
      '/catalog',
      CatalogResponse,
      () => ({
        ...responses.catalog,
        data: responses.catalog.data.filter((item) => !type || item.type === type),
      }),
      { params: { type, currency }, signal },
    ).then((catalog) => ({ ...catalog, data: catalog.data.map(catalogDisplay) })),

  async scan(input: ScanInput) {
    const body = ScanRequest.parse(input)
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), SCAN_TIMEOUT_MS)
    try {
      return await request('/scan', ScanResponse, () => responses.scan, { body, signal: controller.signal })
    } catch (error) {
      if (controller.signal.aborted) throw new MonetaApiError('The scan connection timed out. Please try again.', true)
      throw error
    } finally {
      clearTimeout(timer)
    }
  },

  asset: (id: string, { range, currency }: AssetDetailParams = {}, signal?: AbortSignal) =>
    marketRequest(
      `/assets/${encodeURIComponent(id)}`,
      AssetDetailResponse,
      () => (id === responses.assetNvidia.data.id ? responses.assetNvidia : missingFixture()),
      { params: { range, currency }, signal },
    ).then((asset) => ({ ...asset, data: catalogDisplay(asset.data) })),

  etf: (id: string, signal?: AbortSignal) =>
    marketRequest(
      `/etf/${encodeURIComponent(id)}`,
      EtfResponse,
      () => (id === responses.etfQqq.data.assetId ? responses.etfQqq : missingFixture()),
      { signal },
    ),

  wallet: (address: string, currency?: Currency, signal?: AbortSignal) =>
    request(
      `/wallet/${encodeURIComponent(address)}`,
      WalletResponse,
      () => ({ ...responses.wallet, data: { ...responses.wallet.data, address } }),
      { params: { currency }, signal },
    ),

  recap: (address: string, signal?: AbortSignal) =>
    request(
      `/recap/${encodeURIComponent(address)}`,
      RecapResponse,
      () => ({ ...responses.recap, data: { ...responses.recap.data, address } }),
      { signal },
    ),
}
