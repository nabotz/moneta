/**
 * Per-request service wiring.
 *
 * Everything that touches upstream data hangs off one `ProxyServices` object, created once per
 * request from the Worker `env`. One object per request keeps a single `StaleTracker`, so if any
 * upstream call falls back to the cache the response can say `meta.stale = true` exactly once.
 *
 * The Coingecko client is created lazily: `GET /health` must answer on a deploy where the secret has
 * not been set yet, and only the routes that need Coingecko should fail with `ConfigError`.
 */
import type { Env } from './env';
import { ConfigError } from './errors';
import { CoingeckoClient, type PnlRow, type WalletBalancesRow } from './coingecko';
import { TTL, cacheKey, swr, createCache, EdgeCache, MemoryCache, StaleTracker, type CacheStore } from './cache';
import { Converter } from './currency';
import { QuoteService } from './quotes';
import { RiskService } from './risk';
import { RateLimiter } from './limits';
import { activeMultiplier, loadScaledUiConfig } from './solana';

export interface ServiceOptions {
  /** Test-only `fetch` replacement (mocked with `docs/samples/*.json`). */
  fetchImpl?: typeof fetch;
  /** Test-only cache; defaults to the Workers Cache API when available. */
  cache?: CacheStore;
  /** Test-only clock, for rate-limit windows. */
  now?: () => number;
}

export class ProxyServices {
  readonly stale = new StaleTracker();
  readonly cache: CacheStore;
  readonly limiter: RateLimiter;
  private coingecko?: CoingeckoClient;
  private converter?: Converter;
  private quoteService?: QuoteService;
  private riskService?: RiskService;

  constructor(
    private readonly env: Env,
    private readonly options: ServiceOptions = {},
  ) {
    this.cache = options.cache ?? (options.fetchImpl ? new MemoryCache() : createCache());
    this.limiter = new RateLimiter(env.RATE_LIMIT, options.now);
  }

  /** Throws `ConfigError` when `COINGECKO_API_KEY` is missing — mapped to 500 `internal`. */
  get client(): CoingeckoClient {
    if (!this.coingecko) {
      const apiKey = this.env.COINGECKO_API_KEY?.trim();
      if (!apiKey) throw new ConfigError('COINGECKO_API_KEY is not set on this Worker');
      this.coingecko = new CoingeckoClient({ apiKey, fetchImpl: this.options.fetchImpl });
    }
    return this.coingecko;
  }

  get currency(): Converter {
    if (!this.converter) this.converter = new Converter(this.client, this.cache, this.stale);
    return this.converter;
  }

  get quotes(): QuoteService {
    if (!this.quoteService) this.quoteService = new QuoteService(this.client, this.cache, this.currency, this.stale);
    return this.quoteService;
  }

  get risk(): RiskService {
    if (!this.riskService) this.riskService = new RiskService(this.client, this.cache, this.stale);
    return this.riskService;
  }

  /** Wallet balances, 30 s cache (spec TTL). */
  async walletBalances(address: string): Promise<WalletBalancesRow> {
    const result = await swr(
      this.cache,
      cacheKey('wallet', 'balances', address),
      TTL.wallet,
      () => this.client.walletBalances(address),
      this.stale,
    );
    return result.value;
  }

  /** Cost basis per token, same 30 s window as balances. Failures are the caller's business. */
  async walletPnl(address: string): Promise<PnlRow[]> {
    const result = await swr(
      this.cache,
      cacheKey('wallet', 'pnl', address),
      TTL.wallet,
      () => this.client.walletPnl(address),
      this.stale,
    );
    return result.value;
  }

  async walletMultiplier(mint: string): Promise<number> {
    const result = await swr(
      this.cache,
      cacheKey('wallet', 'scaled-ui', mint),
      TTL.wallet,
      () => loadScaledUiConfig(mint, this.options.fetchImpl ?? fetch, this.env.SOLANA_RPC_URL),
      this.stale,
    );
    return activeMultiplier(result.value, (this.options.now ?? Date.now)());
  }

  /** The raw bindings, handed to `handleScan` (T3) so it can read `VISION_*` without re-plumbing. */
  get envForScan(): Env {
    return this.env;
  }

  /** Instantiate without side effects (tests reuse this to prime a cache). */
  static memory(env: Env): { services: ProxyServices; cache: MemoryCache } {
    const cache = new MemoryCache();
    return { services: new ProxyServices(env, { cache }), cache };
  }
}

export { EdgeCache, MemoryCache };
export type { CacheStore };
