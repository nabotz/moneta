/**
 * `GET /catalog?type=&currency=` — the whole asset universe with quotes for buyable assets.
 *
 * The catalog itself is static and bundled (`data/catalog.json`, T4); only prices are live.
 * One request from the app is what fills the Explore screen, so we pay at most one batched
 * `/rwas/markets` call (60 s cache) plus, when the RWA row is missing, a batched onchain price call.
 */
import { CatalogResponse, type CatalogItem } from '@moneta/shared';
import type { Context } from 'hono';
import type { ProxyServices } from '../deps';
import { loadCatalog } from '../catalog';
import { meta, sendContract } from '../http';
import { parseAssetType, parseCurrency } from './params';

export async function catalogRoute(c: Context, services: ProxyServices): Promise<Response> {
  const currency = parseCurrency(c.req.query('currency'));
  const type = parseAssetType(c.req.query('type'));

  const entries = loadCatalog().filter((entry) => (type ? entry.type === type : true));
  const buyable = entries.filter((entry) => entry.solana?.buyable);
  const quotes = buyable.length
    ? await services.quotes.quotesFor(buyable, currency)
    : new Map<string, CatalogItem['quote']>();

  const data: CatalogItem[] = entries.map((entry) => ({ ...entry, quote: quotes.get(entry.id) ?? null }));
  return sendContract(c, CatalogResponse, { data, meta: meta(services.stale.isStale) });
}
