import { MAX_PULSE_IDS, PulseAssetId, PulseResponse, type Currency, type PulseQuote } from '@moneta/shared';
import type { Context } from 'hono';
import { loadCatalog } from '../catalog';
import { isPermanentUpstreamError, HttpError } from '../errors';
import type { ProxyServices } from '../deps';
import { meta, sendContract } from '../http';
import { parseCurrency } from './params';

const PULSE_TTL_SECONDS = 5 * 60;
type Snapshot = { quotes: PulseQuote[]; stale: boolean };

/** A fixed market snapshot per currency bounds cache keys and upstream traffic across all ID sets. */
export function createPulseRoute() {
  const inflight = new Map<Currency, Promise<Snapshot>>();
  const getSnapshot = async (currency: Currency, services: ProxyServices): Promise<Snapshot> => {
    const key = `pulse:v1:${currency}`;
    const cached = await services.cache.read<PulseQuote[]>(key);
    if (cached?.fresh) return { quotes: cached.value, stale: false };
    const pending = inflight.get(currency);
    if (pending) return pending;
    const refresh = async (): Promise<Snapshot> => {
      try {
        const entries = loadCatalog().filter((entry) => entry.solana?.buyable);
        const quotes = await services.quotes.pulseQuotesFor(entries, currency);
        const stale = services.stale.isStale;
        if (!stale) await services.cache.write(key, quotes, PULSE_TTL_SECONDS);
        return { quotes: stale && !quotes.length && cached ? cached.value : quotes, stale };
      } catch (error) {
        if (cached && !isPermanentUpstreamError(error)) return { quotes: cached.value, stale: true };
        throw error;
      }
    };
    const flight = refresh().finally(() => inflight.delete(currency));
    inflight.set(currency, flight);
    return flight;
  };

  return async (c: Context, services: ProxyServices) => {
    const input = c.req.queries('ids');
    const ids = input?.length === 1 ? input[0].split(',') : [];
    if (!ids.length || ids.length > MAX_PULSE_IDS || ids.some((id) => !PulseAssetId.safeParse(id).success)) {
      throw new HttpError(400, 'bad_request', 'Supply 1 to 10 catalog IDs in ids, separated by commas.');
    }
    const currency = parseCurrency(c.req.query('currency'));
    const known = new Set(loadCatalog().filter((entry) => entry.solana?.buyable).map(({ id }) => id));
    const wanted = new Set(ids.filter((id) => known.has(id)));
    if (!wanted.size) return sendContract(c, PulseResponse, { data: [], meta: meta() });
    const { quotes, stale } = await getSnapshot(currency, services);
    return sendContract(c, PulseResponse, { data: quotes.filter(({ assetId }) => wanted.has(assetId)), meta: meta(stale) });
  };
}
