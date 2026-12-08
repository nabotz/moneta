/**
 * `GET /recap/:address` — the weekly notification's payload: how each holding moved over 7 days and
 * the single most useful insight behind it. Cached 1 h (this is not a live screen).
 *
 * `weekChangePct` is the value-weighted 7-day change of the holdings we return: a stock that is 90 %
 * of the jar must dominate the number, otherwise the "your jar is down 1 %" line would not match the
 * balances the user sees.
 */
import { RecapResponse, type Insight, type Recap } from '@moneta/shared';
import type { z } from 'zod';

/** `RecapItem` is exported as a schema only; derive the type from the contract. */
type RecapItem = z.infer<typeof RecapResponse>['data']['items'][number];
import type { Context } from 'hono';
import type { ProxyServices } from '../deps';
import { catalogByMint } from '../catalog';
import { TTL, cacheKey, swr } from '../cache';
import { meta, sendContract } from '../http';
import { round } from '../util';
import { parseAddress } from './params';

export async function recapRoute(c: Context, services: ProxyServices): Promise<Response> {
  const address = parseAddress(c.req.param('address') ?? '');
  const result = await swr(
    services.cache,
    cacheKey('recap', address),
    TTL.recap,
    () => loadRecap(address, services),
    services.stale,
    () => !services.stale.isStale,
  );
  return sendContract(c, RecapResponse, { data: result.value, meta: meta(services.stale.isStale) });
}

async function loadRecap(address: string, services: ProxyServices): Promise<Recap> {
  const balances = await services.walletBalances(address);
  const catalog = catalogByMint();

  const held = balances.balances.flatMap((balance) => {
    const entry = catalog.get(balance.address);
    if (!entry) return [];
    return [{ entry, balance }];
  });

  // One cached markets call for every held asset (60 s); then one insight call per asset (30 min).
  const quotes = await services.quotes.quotesFor(
    held.map((item) => item.entry),
    'usd',
  );

  const items: RecapItem[] = await Promise.all(
    held.map(async ({ entry }) => ({
      assetId: entry.id,
      symbol: entry.symbol,
      change7d: round(quotes.get(entry.id)?.change7d ?? 0, 4),
      topInsight: await topInsight(services, entry.solana?.coinId),
    })),
  );

  const totalValue = held.reduce((sum, item) => sum + item.balance.valueUsd, 0);
  const weighted = held.reduce((sum, item, index) => {
    const weight = totalValue > 0 ? item.balance.valueUsd / totalValue : 1 / Math.max(held.length, 1);
    return sum + weight * (items[index]?.change7d ?? 0);
  }, 0);

  return {
    address: balances.address || address,
    weekChangePct: round(held.length === 0 ? 0 : weighted, 4),
    items,
  };
}

/** Newest insight for one token; `null` when Coingecko has nothing to say. */
async function topInsight(services: ProxyServices, coinId: string | undefined): Promise<Insight | null> {
  if (!coinId) return null;
  const result = await swr(
    services.cache,
    cacheKey('insights', coinId),
    TTL.insights,
    () => services.client.insights(coinId),
    services.stale,
  );
  return [...result.value].sort((a, b) => Date.parse(b.postedAt) - Date.parse(a.postedAt))[0] ?? null;
}
