/**
 * A `fetch` replacement that answers like the Coingecko Pro API, using the recorded responses in
 * `docs/samples/`. No keys, no network: T2 must be testable before the coordinator sets secrets.
 *
 * Routing is by URL shape, not by call order, so a test can assert on *what was asked* (e.g.
 * "30 mints per call") as well as on the answer. Anything unexpected throws, which turns a typo in a
 * path into a failing test instead of a silent fixture.
 */
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, '../../..');
export const SAMPLES_DIR = join(repoRoot, 'docs', 'samples');

export function sample<T = unknown>(name: string): T {
  return JSON.parse(readFileSync(join(SAMPLES_DIR, `${name}.json`), 'utf8')) as T;
}

export interface MockCall {
  url: string;
  pathname: string;
  params: URLSearchParams;
}

export interface MockFetchOptions {
  /** Force this HTTP status for every call (simulates a provider outage). */
  failWith?: number;
  /** Fail only calls whose pathname matches. */
  failWhen?: (call: MockCall) => boolean;
  /** Start counting from a preset number of calls already made (to force "unexpected"). */
  extra?: (call: MockCall) => Response | undefined;
}

export interface MockFetch {
  fetch: typeof fetch;
  calls: MockCall[];
}

/** Mints whose data lives in `onchain_tokens_multi.json`. */
function loadMultiTokens() {
  const raw = sample<{ data: Array<{ attributes: Record<string, unknown> }> }>('onchain_tokens_multi');
  return raw;
}

const RWA_MARKETS: Record<string, () => unknown> = {
  stock: () => sample('rwas_markets_stock'),
  etf: () => sample('rwas_markets_etf'),
};

function marketsByIds(ids: string[]): unknown[] {
  // `rwas_markets_ids.json` is the recorded answer for nvidia,apple,invesco-qqq-etf,gold.
  const recorded = sample<Array<{ id: string }>>('rwas_markets_ids');
  const pool = [
    ...recorded,
    ...(sample<Array<{ id: string }>>('rwas_markets_stock')),
    ...(sample<Array<{ id: string }>>('rwas_markets_etf')),
  ];
  // First writer wins: the recorded `ids=` answer is the most specific fixture, so it must not be
  // overwritten by the broader `asset_type=` lists.
  const byId = new Map<string, { id: string }>();
  for (const row of pool) if (!byId.has(row.id)) byId.set(row.id, row);
  const out = ids.map((id) => byId.get(id)).filter((row) => row !== undefined);
  if (ids.includes('nvidia') && !out.some((row) => (row as { id: string }).id === 'nvidia')) {
    out.unshift(sample('rwas_id_nvidia'));
  }
  return out;
}

export function createMockFetch(options: MockFetchOptions = {}): MockFetch {
  const calls: MockCall[] = [];

  const fetchImpl = (async (input: RequestInfo | URL): Promise<Response> => {
    const url = new URL(typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url);
    const call: MockCall = { url: url.toString(), pathname: url.pathname, params: url.searchParams };
    calls.push(call);

    const forced = options.extra?.(call);
    if (forced) return forced;

    const shouldFail = options.failWith !== undefined && (!options.failWhen || options.failWhen(call));
    if (shouldFail) {
      return new Response(JSON.stringify({ error: 'mock outage' }), { status: options.failWith });
    }

    const path = url.pathname.replace(/^\/api\/v3/, '');
    const json = (body: unknown) =>
      new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } });

    if (url.hostname === 'solana-rpc.publicnode.com') {
      return json({ result: { value: { data: { parsed: { type: 'mint', info: {} } } } } });
    }

    if (path === '/rwas/markets') {
      const ids = url.searchParams.get('ids');
      if (ids) return json(marketsByIds(ids.split(',')));
      const type = url.searchParams.get('asset_type') ?? 'stock';
      const loader = RWA_MARKETS[type];
      if (!loader) throw new Error(`mock: unknown asset_type ${type}`);
      return json(loader());
    }

    const rwaDetail = path.match(/^\/rwas\/([^/]+)$/);
    if (rwaDetail) {
      const id = decodeURIComponent(rwaDetail[1] as string);
      if (id !== 'nvidia') return new Response('{"error":"not found"}', { status: 404 });
      return json(sample('rwas_id_nvidia'));
    }

    const chart = path.match(/^\/rwas\/([^/]+)\/market_chart$/);
    if (chart) return json(sample('rwas_market_chart_nvidia_7d'));

    const multi = path.match(/^\/onchain\/networks\/solana\/tokens\/multi\/(.+)$/);
    if (multi) {
      const mints = decodeURIComponent(multi[1] as string).split(',');
      if (mints.length > 30) {
        return new Response('{"error":"too many addresses"}', { status: 400 });
      }
      const all = loadMultiTokens();
      const wanted = new Set(mints);
      return json({ data: all.data.filter((row) => wanted.has(row.attributes.address as string)) });
    }

    const info = path.match(/^\/onchain\/networks\/solana\/tokens\/([^/]+)\/info$/);
    if (info) return json(sample('onchain_token_info_nvdax'));

    const holders = path.match(/^\/onchain\/networks\/solana\/tokens\/([^/]+)\/holders_chart$/);
    if (holders) return json(sample('onchain_holders_chart_nvdax'));

    if (path === '/insights') {
      // The recorded answer is for one coin only; anything else has no insights.
      const coinId = url.searchParams.get('coin_id');
      return json(coinId === 'nvidia-xstock' ? sample('insights_nvidia_xstock') : []);
    }

    const walletBalances = path.match(/^\/onchain\/wallets\/([^/]+)\/balances$/);
    if (walletBalances) return json(sample('onchain_wallet_balances'));

    const walletPnl = path.match(/^\/onchain\/wallets\/([^/]+)\/pnl$/);
    if (walletPnl) return json(sample('onchain_wallet_pnl'));

    if (path === '/exchange_rates') return json(sample('exchange_rates'));

    throw new Error(`mock fetch: no fixture for ${path}`);
  }) as typeof fetch;

  return { fetch: fetchImpl, calls };
}
