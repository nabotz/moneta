/**
 * `GET /etf/:id` — ETF profile (holdings, sectors, expense ratio) plus a live quote.
 *
 * Profiles live in `data/etf_profiles.json` (T4, from Alpha Vantage). No profile for the id →
 * `not_found`: guessing a fund's holdings is exactly the kind of thing this app must not do.
 */
import { EtfResponse } from '@moneta/shared';
import type { z } from 'zod';

type EtfBody = z.infer<typeof EtfResponse>;
import type { Context } from 'hono';
import type { ProxyServices } from '../deps';
import { findEntry, findEtfProfile } from '../catalog';
import { HttpError } from '../errors';
import { meta, sendContract } from '../http';
import { parseCurrency, parseId } from './params';

export async function etfRoute(c: Context, services: ProxyServices): Promise<Response> {
  const id = parseId(c.req.param('id') ?? '');
  const currency = parseCurrency(c.req.query('currency'));

  const profile = findEtfProfile(id);
  if (!profile) throw new HttpError(404, 'not_found', `No ETF profile for "${id}" yet.`);

  const entry = findEntry(id);
  if (!entry) throw new HttpError(404, 'not_found', `No asset with id "${id}" in the catalog.`);

  const quote = await services.quotes.quoteFor(entry, currency);
  const data: EtfBody['data'] = { assetId: entry.id, profile, quote };
  return sendContract(c, EtfResponse, { data, meta: meta(services.stale.isStale) });
}