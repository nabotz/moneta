/**
 * `GET /assets/:id?range=7d|30d|1y&currency=` — everything the asset screen needs in one call.
 *
 * Fan-out, each part independently cached (TTLs from the spec):
 *   quote       `/rwas/markets?ids=` via QuoteService                    60 s
 *   chart       `/rwas/{id}/market_chart`                                15 min
 *   whyItMoved  `/insights?coin_id=<listing coin id>`                    30 min
 *   holders     `/onchain/.../holders_chart`                             6 h
 *   risk        `/onchain/.../tokens/{mint}/info`                        24 h
 *   etf         `data/etf_profiles.json`                                 static
 *
 * A part that fails must not take the screen down: price is required (no price → the asset is
 * useless), the rest degrade to empty/omitted fields. Only the price error propagates — as
 * `upstream_error` (transient) or `not_found` (unknown id).
 */
import { AssetDetailResponse, type AssetDetail, type Insight } from '@moneta/shared';
import type { Context } from 'hono';
import type { ProxyServices } from '../deps';
import { findEntry, findEtfProfile } from '../catalog';
import { HttpError } from '../errors';
import { meta, sendContract } from '../http';
import { RANGE_TO_DAYS } from '../coingecko';
import { TTL, cacheKey, swr } from '../cache';
import { isPermanentUpstreamError } from '../errors';
import { parseCurrency, parseId, parseRange } from './params';

const MAX_INSIGHTS = 3;

export async function assetRoute(c: Context, services: ProxyServices): Promise<Response> {
  const id = parseId(c.req.param('id') ?? '');
  const range = parseRange(c.req.query('range'));
  const currency = parseCurrency(c.req.query('currency'));

  const entry = findEntry(id);
  if (!entry) throw new HttpError(404, 'not_found', `No asset with id "${id}" in the catalog.`);

  const quote = await services.quotes.quoteFor(entry, currency);

  const [chart, whyItMoved, holdersOnchain, risk] = await Promise.all([
    loadChart(services, entry.id, range, 'usd').then((points) => points),
    loadInsights(services, entry.solana?.coinId),
    services.risk.holderCount(entry).catch(() => undefined),
    services.risk.riskFor(entry),
  ]);

  // Chart points are USD from Coingecko; convert in one pass with the same cached rates call.
  const rate = await services.currency.rateFor(currency);
  const chartPoints = chart.map((point) => ({ t: point.t, p: Math.round(point.p * rate * 1e6) / 1e6 }));

  const etf = entry.type === 'etf' ? findEtfProfile(entry.id) : undefined;

  const data: AssetDetail = {
    ...entry,
    quote,
    chart: { range, points: chartPoints },
    whyItMoved,
    ...(holdersOnchain !== undefined ? { holdersOnchain } : {}),
    risk,
    ...(etf ? { etf } : {}),
  };

  return sendContract(c, AssetDetailResponse, { data, meta: meta(services.stale.isStale) });
}

async function loadChart(services: ProxyServices, id: string, range: '7d' | '30d' | '1y', currency: 'usd') {
  try {
    const result = await swr(
      services.cache,
      cacheKey('chart', id, currency, RANGE_TO_DAYS[range]),
      TTL.charts,
      () => services.client.rwaMarketChart(id, range, currency),
      services.stale,
    );
    return result.value;
  } catch (error) {
    if (isPermanentUpstreamError(error) || error instanceof HttpError) throw error;
    console.warn('assets: chart unavailable', error instanceof Error ? error.message : error);
    return [];
  }
}

async function loadInsights(services: ProxyServices, coinId: string | undefined): Promise<Insight[]> {
  if (!coinId) return [];
  try {
    const result = await swr(
      services.cache,
      cacheKey('insights', coinId),
      TTL.insights,
      () => services.client.insights(coinId),
      services.stale,
    );
    return result.value.slice(0, MAX_INSIGHTS).map((insight) => ({
      title: insight.title,
      summary: insight.summary,
      postedAt: insight.postedAt,
    }));
  } catch (error) {
    console.warn('assets: insights unavailable', error instanceof Error ? error.message : error);
    return [];
  }
}