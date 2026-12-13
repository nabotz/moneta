/**
 * Typed Coingecko Pro client.
 *
 * Plain `fetch` only — no Node-only libraries, so it runs in a Worker and in Vitest alike.
 * Every method returns *normalised* rows (numbers coerced with `num()`), never raw payloads, so
 * routes never have to remember that Coingecko mixes numbers and numeric strings.
 *
 * Only the endpoints the product actually uses are wrapped (T2 spec step 3). T3's scan handler and
 * T4's builders reuse this client.
 */
import { Currency, SkrPrice, type ChartRange } from '@moneta/shared';
import { ConfigError, UpstreamError } from './errors';
import { num } from './util';

export const COINGECKO_BASE_URL = 'https://pro-api.coingecko.com/api/v3';
const REQUEST_TIMEOUT_MS = 8_000;
/** `/onchain/networks/solana/tokens/multi/{mints}` accepts at most 30 mints per call. */
export const MAX_MINTS_PER_CALL = 30;

export const RANGE_TO_DAYS: Record<ChartRange, number> = { '7d': 7, '30d': 30, '1y': 365 };

// ---------- normalised row types ----------

export interface MarketRow {
  id: string;
  symbol: string;
  name: string;
  assetType: string;
  imageUrl?: string;
  price?: number;
  change24h?: number;
  change7d?: number;
  updatedAt?: string;
}

export interface RwaTokenRow {
  id: string;
  symbol: string;
  name: string;
  issuer?: string;
  platforms: Record<string, string>;
}

export interface RwaDetailRow {
  id: string;
  symbol: string;
  name: string;
  assetType: string;
  price?: number;
  change24h?: number;
  change7d?: number;
  updatedAt?: string;
  tokens: RwaTokenRow[];
}

export interface ChartPointRow {
  /** unix ms */
  t: number;
  /** price in the requested currency */
  p: number;
}

export interface OnchainTokenRow {
  address: string;
  symbol: string;
  name: string;
  decimals?: number;
  coinId?: string;
  priceUsd?: number;
  liquidityUsd?: number;
}

export interface TokenInfoRow {
  address: string;
  symbol: string;
  name: string;
  decimals?: number;
  coinId?: string;
  holdersCount?: number;
  freezeAuthority: boolean;
  mintAuthority: boolean;
  isHoneypot: boolean;
}

export interface HolderPointRow {
  t: number;
  count: number;
}

export interface InsightRow {
  title: string;
  summary: string;
  postedAt: string;
}

export interface BalanceRow {
  address: string;
  symbol: string;
  name: string;
  decimals: number;
  coinId?: string;
  balanceRaw?: number;
  /** CoinGecko applies mint decimals and leaves Token-2022 scaled UI conversion to clients. */
  balance: number;
  priceUsd?: number;
  valueUsd: number;
  change24h?: number;
}

export interface WalletBalancesRow {
  address: string;
  totalValueUsd: number;
  updatedAt?: string;
  balances: BalanceRow[];
}

export interface PnlRow {
  address: string;
  symbol: string;
  name: string;
  averageBuyPriceUsd?: number;
  realizedPnlUsd?: number;
  unrealizedPnlUsd?: number;
}

export interface MarketsQuery {
  ids?: string[];
  assetType?: 'stock' | 'etf' | 'commodity';
  currency?: string;
  priceChangePercentages?: Array<'1h' | '24h' | '7d' | '14d' | '30d' | '200d' | '1y'>;
  perPage?: number;
  page?: number;
}

export interface CoingeckoOptions {
  apiKey: string;
  /** Test-only override; production always uses the Pro API base URL. */
  baseUrl?: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

interface ExchangeRatesResponse {
  rates?: Record<string, { value?: number }>;
}

interface RawToken {
  id?: string;
  symbol?: string;
  name?: string;
  issuer_details?: { name?: string };
  platforms?: Record<string, string>;
}

interface RawRwaMarket {
  id?: string;
  symbol?: string;
  name?: string;
  asset_type?: string;
  image?: string;
  last_updated?: string;
  tokenized_market_data?: {
    current_price?: number;
    last_updated?: string;
    price_change_percentage_24h?: number;
    price_change_percentage_24h_in_currency?: number;
    price_change_percentage_7d_in_currency?: number;
  };
}

interface RawChartPoint extends Array<number> {}

interface RawOnchainToken {
  attributes?: {
    address?: string;
    symbol?: string;
    name?: string;
    decimals?: number;
    coingecko_coin_id?: string | null;
    price_usd?: string | null;
    total_reserve_in_usd?: string | null;
  };
}

export class CoingeckoClient {
  private readonly apiKey: string;
  private readonly baseUrl: string;
  private readonly fetchImpl: typeof fetch;
  private readonly timeoutMs: number;

  constructor(options: CoingeckoOptions) {
    if (!options.apiKey) throw new ConfigError('COINGECKO_API_KEY is not configured');
    this.apiKey = options.apiKey;
    this.baseUrl = options.baseUrl ?? COINGECKO_BASE_URL;
    this.fetchImpl = options.fetchImpl ?? ((input, init) => fetch(input, init));
    this.timeoutMs = options.timeoutMs ?? REQUEST_TIMEOUT_MS;
  }

  private async get<T>(path: string, params: Record<string, string | number | undefined> = {}): Promise<T> {
    const url = new URL(`${this.baseUrl}${path}`);
    for (const [key, value] of Object.entries(params)) {
      if (value === undefined || value === '') continue;
      url.searchParams.set(key, String(value));
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    try {
      const response = await this.fetchImpl(url.toString(), {
        // The key travels in a header, so it can never end up in a log line that prints the URL.
        headers: { 'x-cg-pro-api-key': this.apiKey, accept: 'application/json' },
        signal: controller.signal,
      });
      if (!response.ok) {
        throw new UpstreamError(`Coingecko responded ${response.status} for ${path}`, response.status);
      }
      return (await response.json()) as T;
    } catch (error) {
      if (error instanceof UpstreamError) throw error;
      const message = error instanceof Error ? error.message : 'unknown error';
      throw new UpstreamError(`Coingecko request failed for ${path}: ${message}`);
    } finally {
      clearTimeout(timer);
    }
  }

  async skrPrice(): Promise<SkrPrice | undefined> {
    const raw = await this.get<{ seeker?: { usd?: unknown; last_updated_at?: unknown } } | null>(
      '/simple/price',
      { ids: 'seeker', vs_currencies: 'usd', include_last_updated_at: 'true' },
    );
    const timestamp = raw?.seeker?.last_updated_at;
    if (typeof timestamp !== 'number' || !Number.isSafeInteger(timestamp) || timestamp <= 0) return undefined;
    const date = new Date(timestamp * 1_000);
    if (!Number.isFinite(date.getTime())) return undefined;
    const price = SkrPrice.safeParse({ priceUsd: raw?.seeker?.usd, updatedAt: date.toISOString() });
    return price.success ? price.data : undefined;
  }

  /** `GET /rwas/markets` — prices, 24h/7d change for a set of RWA ids. */
  async rwaMarkets(query: MarketsQuery = {}): Promise<MarketRow[]> {
    const raw = await this.get<RawRwaMarket[]>('/rwas/markets', {
      ids: query.ids?.join(','),
      asset_type: query.assetType,
      vs_currency: query.currency ?? 'usd',
      price_change_percentage: query.priceChangePercentages?.join(','),
      per_page: query.perPage,
      page: query.page,
    });
    if (!Array.isArray(raw)) throw new UpstreamError('/rwas/markets returned a non-array body');
    return raw.map(normaliseMarketRow).filter((row): row is MarketRow => row !== undefined);
  }

  /** `GET /rwas/{id}?tokens=true&tokenized_market_data=true` — one asset plus its tokens. */
  async rwaDetail(id: string): Promise<RwaDetailRow | undefined> {
    const raw = await this.get<RawRwaMarket & { tokens?: RawToken[] }>(`/rwas/${encodeURIComponent(id)}`, {
      tokens: 'true',
      tokenized_market_data: 'true',
    });
    const market = normaliseMarketRow(raw);
    if (!market) return undefined;
    const tokens = Array.isArray(raw.tokens) ? raw.tokens.map(normaliseTokenRow) : [];
    return { ...market, tokens };
  }

  /** `GET /rwas/{id}/market_chart?vs_currency=…&days=…` — hourly/daily price points. */
  async rwaMarketChart(id: string, range: ChartRange, currency = 'usd'): Promise<ChartPointRow[]> {
    const raw = await this.get<{ tokenized_prices?: RawChartPoint[] }>(
      `/rwas/${encodeURIComponent(id)}/market_chart`,
      { vs_currency: currency, days: RANGE_TO_DAYS[range] },
    );
    const points = Array.isArray(raw.tokenized_prices) ? raw.tokenized_prices : [];
    return points
      .filter((point) => Array.isArray(point) && point.length >= 2)
      .map((point) => ({ t: num(point[0]), p: num(point[1]) }))
      .filter((point): point is ChartPointRow => point.t !== undefined && point.p !== undefined)
      .map((point) => ({ t: Math.round(point.t), p: point.p }));
  }

  /** `GET /onchain/networks/solana/tokens/multi/{mints}` — metadata + liquidity for ≤ 30 mints. */
  async tokenMulti(mints: string[]): Promise<OnchainTokenRow[]> {
    if (mints.length === 0) return [];
    if (mints.length > MAX_MINTS_PER_CALL) {
      throw new RangeError(`tokenMulti accepts at most ${MAX_MINTS_PER_CALL} mints, got ${mints.length}`);
    }
    const raw = await this.get<{ data?: RawOnchainToken[] }>(
      `/onchain/networks/solana/tokens/multi/${mints.map(encodeURIComponent).join(',')}`,
      { include: 'top_pools' },
    );
    const rows = Array.isArray(raw.data) ? raw.data : [];
    return rows.flatMap((row) => {
      const attributes = row?.attributes;
      if (!attributes?.address) return [];
      return [
        {
          address: attributes.address,
          symbol: attributes.symbol ?? '',
          name: attributes.name ?? '',
          decimals: num(attributes.decimals),
          coinId: attributes.coingecko_coin_id ?? undefined,
          priceUsd: num(attributes.price_usd),
          liquidityUsd: num(attributes.total_reserve_in_usd),
        },
      ];
    });
  }

  /** `GET /onchain/networks/solana/tokens/{mint}/info` — decimals, holders, risk authorities. */
  async tokenInfo(mint: string): Promise<TokenInfoRow | undefined> {
    const raw = await this.get<{
      data?: {
        attributes?: {
          address?: string;
          symbol?: string;
          name?: string;
          decimals?: number;
          coingecko_coin_id?: string | null;
          freeze_authority?: string;
          mint_authority?: string;
          is_honeypot?: string;
          holders?: { count?: number };
        };
      };
    }>(`/onchain/networks/solana/tokens/${encodeURIComponent(mint)}/info`);
    const attributes = raw.data?.attributes;
    if (!attributes?.address) return undefined;
    return {
      address: attributes.address,
      symbol: attributes.symbol ?? '',
      name: attributes.name ?? '',
      decimals: num(attributes.decimals),
      coinId: attributes.coingecko_coin_id ?? undefined,
      holdersCount: num(attributes.holders?.count),
      freezeAuthority: attributes.freeze_authority === 'yes',
      mintAuthority: attributes.mint_authority === 'yes',
      isHoneypot: attributes.is_honeypot === 'yes',
    };
  }

  /** `GET /onchain/networks/solana/tokens/{mint}/holders_chart` — holder count over time. */
  async holdersChart(mint: string, days: 'max' | number = 'max'): Promise<HolderPointRow[]> {
    const raw = await this.get<{ data?: { attributes?: { token_holders_list?: RawChartPoint[] } } }>(
      `/onchain/networks/solana/tokens/${encodeURIComponent(mint)}/holders_chart`,
      { days },
    );
    const points = raw.data?.attributes?.token_holders_list;
    if (!Array.isArray(points)) return [];
    const out: HolderPointRow[] = [];
    for (const point of points) {
      if (!Array.isArray(point) || point.length < 2) continue;
      const t = typeof point[0] === 'string' ? Date.parse(point[0]) : num(point[0]);
      const count = num(point[1]);
      if (t === undefined || count === undefined || Number.isNaN(t)) continue;
      out.push({ t, count });
    }
    return out;
  }

  /** `GET /insights?coin_id=…` — AI "why it moved" notes for one token. */
  async insights(coinId: string): Promise<InsightRow[]> {
    const raw = await this.get<Array<{ title?: string; description?: string; posted_at?: string }>>('/insights', {
      coin_id: coinId,
    });
    if (!Array.isArray(raw)) return [];
    return raw.flatMap((item) => {
      if (!item?.title || !item.posted_at) return [];
      return [{ title: item.title, summary: item.description ?? '', postedAt: item.posted_at }];
    });
  }

  /** `GET /onchain/wallets/{address}/balances?networks=solana`. */
  async walletBalances(address: string): Promise<WalletBalancesRow> {
    const raw = await this.get<{
      data?: {
        attributes?: {
          wallet_address?: string;
          total_value_usd?: string;
          balances?: Array<{
            address?: string;
            symbol?: string;
            name?: string;
            decimals?: number;
            coingecko_coin_id?: string | null;
            balance_raw?: string;
            balance?: string;
            price_usd?: string | null;
            value_usd?: string | null;
            h24_price_change_percentage?: string | null;
          }>;
          networks?: Array<{ network?: string; last_updated_at?: string }>;
        };
      };
    }>(`/onchain/wallets/${encodeURIComponent(address)}/balances`, { networks: 'solana' });
    const attributes = raw.data?.attributes;
    const balances: BalanceRow[] = [];
    for (const balance of attributes?.balances ?? []) {
      if (!balance?.address) continue;
      const uiAmount = num(balance.balance);
      const valueUsd = num(balance.value_usd);
      if (uiAmount === undefined || valueUsd === undefined) continue;
      balances.push({
        address: balance.address,
        symbol: balance.symbol ?? '',
        name: balance.name ?? '',
        decimals: num(balance.decimals) ?? 0,
        coinId: balance.coingecko_coin_id ?? undefined,
        balanceRaw: num(balance.balance_raw),
        balance: uiAmount,
        priceUsd: num(balance.price_usd),
        valueUsd,
        change24h: num(balance.h24_price_change_percentage),
      });
    }
    return {
      address: attributes?.wallet_address ?? address,
      totalValueUsd: num(attributes?.total_value_usd) ?? 0,
      updatedAt: attributes?.networks?.find((network) => network.network === 'solana')?.last_updated_at,
      balances,
    };
  }

  /** `GET /onchain/wallets/{address}/pnl?networks=solana&per_page=100` — cost basis per token. */
  async walletPnl(address: string): Promise<PnlRow[]> {
    const raw = await this.get<{
      data?: {
        attributes?: {
          token_stats?: Array<{
            address?: string;
            symbol?: string;
            name?: string;
            average_buy_price_usd?: string | null;
            realized_pnl_usd?: string | null;
            unrealized_pnl_usd?: string | null;
          }>;
        };
      };
    }>(`/onchain/wallets/${encodeURIComponent(address)}/pnl`, {
      networks: 'solana',
      per_page: 100,
      sort: 'realized_pnl_usd_desc',
    });
    const stats = raw.data?.attributes?.token_stats ?? [];
    return stats.flatMap((stat) => {
      if (!stat?.address) return [];
      return [
        {
          address: stat.address,
          symbol: stat.symbol ?? '',
          name: stat.name ?? '',
          averageBuyPriceUsd: num(stat.average_buy_price_usd),
          realizedPnlUsd: num(stat.realized_pnl_usd),
          unrealizedPnlUsd: num(stat.unrealized_pnl_usd),
        },
      ];
    });
  }

  /**
   * `GET /exchange_rates` — one BTC-denominated table. We only need the USD cross-rate:
   * `units of currency per 1 USD = rates[c].value / rates.usd.value`.
   */
  async exchangeRates(): Promise<Record<string, number>> {
    const raw = await this.get<ExchangeRatesResponse>('/exchange_rates');
    const rates: Record<string, number> = {};
    for (const [code, entry] of Object.entries(raw.rates ?? {})) {
      const value = num(entry?.value);
      if (value !== undefined && value > 0) rates[code.toLowerCase()] = value;
    }
    if (Currency.options.some((currency) => !rates[currency])) {
      throw new UpstreamError('/exchange_rates omitted one or more supported currencies');
    }
    return rates;
  }
}

function normaliseMarketRow(raw: RawRwaMarket | undefined): MarketRow | undefined {
  if (!raw?.id) return undefined;
  const market = raw.tokenized_market_data;
  return {
    id: raw.id,
    symbol: (raw.symbol ?? '').toUpperCase(),
    name: raw.name ?? '',
    assetType: raw.asset_type ?? 'stock',
    ...(typeof raw.image === 'string' ? { imageUrl: raw.image } : {}),
    price: num(market?.current_price),
    // Prefer the currency-scoped field when Coingecko sends one; both mean the same thing in USD.
    change24h: num(market?.price_change_percentage_24h_in_currency) ?? num(market?.price_change_percentage_24h),
    change7d: num(market?.price_change_percentage_7d_in_currency),
    updatedAt: market?.last_updated ?? raw.last_updated,
  };
}

function normaliseTokenRow(raw: RawToken): RwaTokenRow {
  return {
    id: raw.id ?? '',
    symbol: (raw.symbol ?? '').toUpperCase(),
    name: raw.name ?? '',
    issuer: raw.issuer_details?.name,
    platforms: raw.platforms ?? {},
  };
}
