/**
 * Asset quotes — the `AssetQuote` half of every card in the app.
 *
 * Prices come from one cached `/rwas/markets?ids=…&price_change_percentage=24h,7d` call for the
 * whole catalog (60 s TTL). `buyable` and `liquidityUsd` always come from the **catalog listing**,
 * never from a live price: "can I buy this on Solana" is a property of the mint's DEX liquidity as
 * recorded by T4, and it must not flicker with the price feed.
 *
 * If Coingecko has no RWA market row for an id (new listing, delisted), we fall back to the onchain
 * token price for the mint. Still no price → `quote: null`, which the contract allows.
 */
import { PulseQuote, type AssetQuote, type CatalogEntry, type Currency } from '@moneta/shared';
import { TTL, cacheKey, swr, type CacheStore, type StaleTracker } from './cache';
import type { CoingeckoClient, MarketRow, OnchainTokenRow } from './coingecko';
import type { Converter } from './currency';
import { logoPathFor } from './routes/logo';
import { chunk, nowIso, round } from './util';

/**
 * Cache keys must stay short (edge cache URLs and KV keys are bounded), but a 32-bit hash of the id
 * set could collide and serve the wrong prices. So the key is a short hash *and* every cached value
 * carries the exact id list it belongs to; a mismatch is treated as a miss. Short keys, no collisions.
 */
function hashIds(ids: string[]): string {
  let hash = 5381;
  for (const id of ids) {
    for (let i = 0; i < id.length; i += 1) hash = ((hash << 5) + hash + id.charCodeAt(i)) | 0;
  }
  return `${ids.length}-${(hash >>> 0).toString(36)}`;
}

interface KeyedRows<T> {
  /** The exact, sorted id list this entry was fetched for. */
  ids: string[];
  rows: T[];
}

type MarketDetail = Pick<CatalogEntry, 'logoPath'> & { quote: AssetQuote | null };

/** True when a cached entry was stored for exactly this id set (see `hashIds`). */
function sameIds(stored: string[], wanted: string[]): boolean {
  return stored.length === wanted.length && stored.every((id, index) => id === wanted[index]);
}

export class QuoteService {
  constructor(
    private readonly client: CoingeckoClient,
    private readonly cache: CacheStore,
    private readonly converter: Converter,
    private readonly tracker?: StaleTracker,
  ) {}

  /** Market rows for a set of RWA ids, cached as one entry per (stable) id set. */
  private async markets(ids: string[]): Promise<Map<string, MarketRow>> {
    if (ids.length === 0) return new Map();
    const sorted = [...ids].sort();
    const key = cacheKey('quotes', 'rwa', hashIds(sorted));

    // Fast path only when the entry is still fresh *and* belongs to this id set; otherwise let
    // `swr` do its job (refetch, or serve stale on a transient upstream error).
    const cached = await this.cache.read<KeyedRows<MarketRow>>(key);
    if (cached?.fresh && sameIds(cached.value.ids, sorted)) {
      return new Map(cached.value.rows.map((row) => [row.id, row]));
    }

    const result = await swr<KeyedRows<MarketRow>>(
      this.cache,
      key,
      TTL.quotes,
      async () => ({
        ids: sorted,
        rows: await this.client.rwaMarkets({
          ids: sorted,
          currency: 'usd',
          priceChangePercentages: ['24h', '7d'],
          perPage: 250,
        }),
      }),
      this.tracker,
    );
    // A hash collision would make `swr` hand back another set's rows; fall back to a direct fetch.
    if (!sameIds(result.value.ids, sorted)) {
      const rows = await this.client.rwaMarkets({
        ids: sorted,
        currency: 'usd',
        priceChangePercentages: ['24h', '7d'],
        perPage: 250,
      });
      await this.cache.write(key, { ids: sorted, rows }, TTL.quotes);
      return new Map(rows.map((row) => [row.id, row]));
    }
    return new Map(result.value.rows.map((row) => [row.id, row]));
  }

  /** Onchain price for mints, used only when `/rwas/markets` has no row. */
  private async onchainPrices(mints: string[]): Promise<Map<string, number>> {
    const prices = new Map<string, number>();
    for (const batch of chunk(mints, 30)) {
      try {
        const sorted = [...batch].sort();
        const key = cacheKey('quotes', 'onchain', hashIds(sorted));
        const cached = await this.cache.read<KeyedRows<OnchainTokenRow>>(key);
        const rows = cached?.fresh && sameIds(cached.value.ids, sorted)
          ? cached.value.rows
          : (
              await swr<KeyedRows<OnchainTokenRow>>(
                this.cache,
                key,
                TTL.quotes,
                async () => ({ ids: sorted, rows: await this.client.tokenMulti(batch) }),
                this.tracker,
              )
            ).value.rows;
        for (const token of rows) {
          if (token.priceUsd !== undefined && token.priceUsd > 0) prices.set(token.address, token.priceUsd);
        }
      } catch {
        // A missing price is not worth failing the whole catalog for.
        console.warn('quotes: onchain price fallback failed');
      }
    }
    return prices;
  }

  /** Quotes and logos from the same market batch, keyed by catalog id. */
  async marketDetailsFor(entries: CatalogEntry[], currency: Currency): Promise<Map<string, MarketDetail>> {
    const markets = await this.markets([...new Set(entries.map((entry) => entry.id))]);

    const needOnchain = entries
      .filter((entry) => entry.solana && markets.get(entry.id)?.price === undefined)
      .map((entry) => entry.solana!.mint);
    const onchain = needOnchain.length > 0 ? await this.onchainPrices([...new Set(needOnchain)]) : new Map<string, number>();

    const rate = await this.converter.rateFor(currency);
    const details = new Map<string, MarketDetail>();

    for (const entry of entries) {
      const row = markets.get(entry.id);
      const logoPath = logoPathFor(row?.imageUrl);
      const priceUsd = row?.price ?? (entry.solana ? onchain.get(entry.solana.mint) : undefined);
      if (priceUsd === undefined) {
        details.set(entry.id, { quote: null, logoPath });
        continue;
      }
      const liquidityUsd = entry.solana?.liquidityUsd ?? 0;
      const quote: AssetQuote = {
        price: round(priceUsd * rate),
        currency,
        // Coingecko occasionally omits a change figure; 0 is the honest "we do not know" for a
        // percent field the contract requires to be a number.
        change24h: round(row?.change24h ?? 0, 4),
        change7d: round(row?.change7d ?? 0, 4),
        buyable: entry.solana?.buyable ?? false,
        liquidityUsd: round(liquidityUsd, 2),
        updatedAt: row?.updatedAt ?? nowIso(),
      };
      details.set(entry.id, { quote, logoPath });
    }
    return details;
  }

  async quotesFor(entries: CatalogEntry[], currency: Currency): Promise<Map<string, AssetQuote | null>> {
    const details = await this.marketDetailsFor(entries, currency);
    return new Map(Array.from(details, ([id, { quote }]) => [id, quote]));
  }

  async quoteFor(entry: CatalogEntry, currency: Currency): Promise<AssetQuote | null> {
    const details = await this.marketDetailsFor([entry], currency);
    return details.get(entry.id)?.quote ?? null;
  }

  /** Pulse requires a real weekly change and source time. Onchain fallback supplies neither. */
  async pulseQuotesFor(entries: CatalogEntry[], currency: Currency): Promise<PulseQuote[]> {
    const rate = await this.converter.rateFor(currency);
    const quotes: PulseQuote[] = [];
    for (const ids of chunk(entries.map(({ id }) => id).sort(), 250)) {
      const markets = await this.markets(ids);
      for (const assetId of ids) {
        const row = markets.get(assetId);
        if (row?.price === undefined || row.change7d === undefined) continue;
        const quote = PulseQuote.safeParse({
          assetId,
          price: round(row.price * rate),
          change7d: round(row.change7d, 4),
          currency,
          updatedAt: row.updatedAt,
        });
        if (quote.success) quotes.push(quote.data);
      }
    }
    return quotes;
  }
}
