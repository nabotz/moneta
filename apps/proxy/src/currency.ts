/**
 * Currency conversion.
 *
 * Every price in the contract is in the requested `Currency`. Coingecko quotes RWAs in USD and
 * `/exchange_rates` gives one BTC-denominated table; one cached call is enough to convert.
 *
 * We use Coingecko's rates (not a second vendor) so a converted price is still "Data by CoinGecko
 * API" and there is no extra key or outage to reason about.
 */
import type { Currency } from '@moneta/shared';
import type { CoingeckoClient } from './coingecko';
import { TTL, cacheKey, swr, type CacheStore, type StaleTracker } from './cache';
import { UpstreamError } from './errors';
import { round } from './util';

export class Converter {
  constructor(
    private readonly client: CoingeckoClient,
    private readonly cache: CacheStore,
    private readonly tracker?: StaleTracker,
  ) {}

  /** Units of `currency` per 1 USD. USD is always 1. */
  async rates(): Promise<Record<string, number>> {
    const result = await swr(
      this.cache,
      cacheKey('rates', 'usd'),
      TTL.rates,
      () => this.client.exchangeRates(),
      this.tracker,
    );
    const table = result.value;
    const usdPerBtc = table.usd ?? 1;
    const out: Record<string, number> = { usd: 1 };
    for (const [code, perBtc] of Object.entries(table)) {
      if (code === 'usd') continue;
      const rate = perBtc / usdPerBtc;
      if (Number.isFinite(rate) && rate > 0) out[code] = rate;
    }
    return out;
  }

  async rateFor(currency: Currency): Promise<number> {
    if (currency === 'usd') return 1;
    const rates = await this.rates();
    const rate = rates[currency];
    if (rate === undefined) throw new UpstreamError(`No exchange rate for ${currency}`);
    return rate;
  }

  /**
   * Convert a USD price list in one round trip. Accepts/returns arrays so callers can convert a
   * whole catalog or wallet with a single rates lookup.
   */
  async convertAll(values: Array<number | undefined>, currency: Currency): Promise<Array<number | undefined>> {
    const rate = await this.rateFor(currency);
    if (rate === 1) return values.map((value) => (value === undefined ? undefined : round(value)));
    return values.map((value) => (value === undefined ? undefined : round(value * rate)));
  }

  async convert(value: number | undefined, currency: Currency): Promise<number | undefined> {
    if (value === undefined) return undefined;
    const [converted] = await this.convertAll([value], currency);
    return converted;
  }
}
