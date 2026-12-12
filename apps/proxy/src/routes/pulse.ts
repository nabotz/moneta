import { MAX_PULSE_IDS, PulseAssetId, PulseResponse, type Currency, type PulseQuote } from '@moneta/shared';
import type { Context } from 'hono';
import { loadCatalog } from '../catalog';
import { isPermanentUpstreamError, HttpError } from '../errors';
import type { ProxyServices } from '../deps';
import { meta, sendContract } from '../http';
import { parseCurrency } from './params';

const PULSE_TTL_SECONDS = 5 * 60;
const STALE_RETRY_SECONDS = 60;
type Snapshot = { quotes: PulseQuote[]; stale: boolean };

/** A fixed market snapshot per currency bounds cache keys and upstream traffic across all ID sets. */
export function createPulseRoute() {
  const getSnapshot = async (currency: Currency, services: ProxyServices): Promise<Snapshot> => {
    const key = `pulse:v1:${currency}`;
    const cached = await services.cache.read<PulseQuote[]>(key);
    if (cached?.fresh) return { quotes: cached.value, stale: false };
    const backoffKey = `pulse-stale:v1:${currency}`;
    const backoff = await services.cache.read<PulseQuote[]>(backoffKey);
    if (backoff?.fresh) return { quotes: backoff.value, stale: true };
    try {
      const entries = loadCatalog().filter((entry) => entry.solana?.buyable);
      const quotes = await services.quotes.pulseQuotesFor(entries, currency);
      if (!services.stale.isStale) {
        await services.cache.write(key, quotes, PULSE_TTL_SECONDS);
        return { quotes, stale: false };
      }
      const fallback = quotes.length ? quotes : cached?.value ?? [];
      await services.cache.write(backoffKey, fallback, STALE_RETRY_SECONDS);
      return { quotes: fallback, stale: true };
    } catch (error) {
      if (!cached || isPermanentUpstreamError(error)) throw error;
      await services.cache.write(backoffKey, cached.value, STALE_RETRY_SECONDS);
      return { quotes: cached.value, stale: true };
    }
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
