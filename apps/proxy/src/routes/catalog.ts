/**
 * `GET /catalog?type=&currency=` — the whole asset universe with quotes for buyable assets.
 *
 * The catalog itself is static and bundled (`data/catalog.json`, T4); only prices are live.
 * One request from the app is what fills the Explore screen, so we pay at most one batched
 * `/rwas/markets` call (60 s cache) plus, when the RWA row is missing, a batched onchain price call.
 */
import { AssetQuote, type CatalogItem, type CatalogResponse } from '@moneta/shared';
import type { Context } from 'hono';
import type { z } from 'zod';
import type { ProxyServices } from '../deps';
import { loadCatalog } from '../catalog';
import { cacheKey, EdgeCache, TTL } from '../cache';
import { isUpstreamAuthError } from '../errors';
import { meta } from '../http';
import { parseAssetType, parseCurrency } from './params';

export async function catalogRoute(c: Context, services: ProxyServices): Promise<Response> {
  const currency = parseCurrency(c.req.query('currency'));
  const type = parseAssetType(c.req.query('type'));
  const cache = services.cache instanceof EdgeCache ? services.cache : undefined;
  const key = cacheKey('catalog', 'response-v1', type ?? 'all', currency);
  const cached = await cache?.matchResponse(key);
  if (cached) return cached;

  const catalog = loadCatalog();
  const entries = type ? catalog.filter((entry) => entry.type === type) : catalog;
  const buyable = entries.filter((entry) => entry.solana?.buyable);
  services.stale.allowAuthFallback = true;
  let authUnavailable = false;
  const details = buyable.length
    ? await services.quotes.marketDetailsFor(buyable, currency).catch((error: unknown) => {
        if (!isUpstreamAuthError(error)) throw error;
        authUnavailable = true;
        return undefined;
      })
    : undefined;
  const data: CatalogItem[] = entries.map((entry) => {
    const detail = details?.get(entry.id);
    const quote = detail?.quote ? AssetQuote.safeParse(detail.quote).data ?? null : null;
    return { ...entry, ...detail, quote };
  });
  const stale = services.stale.isStale && data.some(({ quote }) => quote !== null);
  const cacheable = !services.stale.isStale && !authUnavailable;
  const body: z.infer<typeof CatalogResponse> = { data, meta: meta(stale) };
  const response = Response.json(body, {
    headers: { 'cache-control': cacheable ? `public, max-age=${TTL.quotes}` : 'no-store' },
  });
  if (cacheable && cache) await cache.putResponse(key, response.clone());
  return response;
}
