# T2 — Proxy core (agent: Pi / DeepSeek; review: Codex)

## Goal
A Cloudflare Worker that serves the contract in `packages/shared/src/schemas.ts`, backed by the Coingecko Pro API with caching, stale-on-error and rate limits. **You have no API keys and must not look for any** — build and test entirely against the recorded samples in `docs/samples/`.

## Owned paths
`apps/proxy/**` **except** `apps/proxy/src/scan/**` (owned by T3), and `docs/evidence/T2/**`.

## Stack
Cloudflare Workers + Hono + zod (import schemas from `@moneta/shared`), TypeScript, Wrangler, Vitest. Package name `@moneta/proxy`. No Node-only libraries (Workers runtime).

## Steps
1. Scaffold `apps/proxy` (package.json, `wrangler.toml` with `name = "moneta-proxy"`, `main = "src/index.ts"`, a KV binding `RATE_LIMIT`, **no account id or secrets in the file**), tsconfig, vitest config.
2. Env bindings (typed): `COINGECKO_API_KEY`, `VISION_API_KEY`, `VISION_BASE_URL`, `VISION_MODEL` (secrets, set later by the coordinator), `RATE_LIMIT` (KV).
3. Coingecko client (`src/coingecko.ts`): base `https://pro-api.coingecko.com/api/v3`, header `x-cg-pro-api-key`. Typed wrappers only for what we use:
   - `/rwas/markets` (prices for catalog ids), `/rwas/{id}?tokens=true&tokenized_market_data=true`, `/rwas/{id}/market_chart?vs_currency=usd&days=7|30|365`
   - `/onchain/networks/solana/tokens/multi/{mints}` (≤30 per call), `/onchain/networks/solana/tokens/{mint}/info`, `/onchain/networks/solana/tokens/{mint}/holders_chart`
   - `/insights?coin_id={coinId}`
   - `/onchain/wallets/{address}/balances?networks=solana`, `/onchain/wallets/{address}/pnl?networks=solana&per_page=100`
   - `/simple/price` or `/exchange_rates` for currency conversion
4. Cache (`src/cache.ts`) with the Workers Cache API. TTLs: quotes 60 s · charts 15 min · insights 30 min · holders 6 h · token info/risk 24 h · wallet 30 s · recap 1 h. On upstream error serve the last cached value with `meta.stale = true`; if none, return the `ApiError` shape with `upstream_error`.
5. Routes (`src/index.ts`), every success body = `{ data, meta: { attribution, contractVersion } }`, validated with the shared zod schemas before sending:
   - `GET /health`
   - `GET /catalog?type=&currency=` — catalog from `data/catalog.json` if it exists, else `catalogItems` from `@moneta/shared/fixtures`; add quotes for buyable assets.
   - `GET /assets/:id?range=7d|30d|1y&currency=` — `AssetDetail`.
   - `GET /etf/:id` — from `data/etf_profiles.json` (404 `not_found` if missing).
   - `GET /wallet/:address?currency=` — keep only catalog mints; amounts are UI amounts.
   - `GET /recap/:address` — 7d change per holding + top insight.
   - `POST /scan` — mount `handleScan` from `src/scan/index.ts`. Create that file as a stub returning `ApiError` `internal` "scan not implemented"; T3 replaces it.
6. Rate limits (`src/limits.ts`, KV counters): per install id (header `x-moneta-install-id`) and per IP — 30 scans/day, 300 other calls/hour. Exceeded → 429 + `ApiError` `rate_limited`, `retryable: true`. Request body cap 1.5 MB.
7. Currency: convert USD prices to the requested currency (one cached rates call).
8. Tests (Vitest, mock `fetch` with `docs/samples/*.json`): every route returns a body that passes its zod schema; stale-on-error; rate limit; unknown id → 404.

## Done when (evidence)
- `npx vitest run apps/proxy` output (all green) and `tsc --noEmit` for the proxy.
- Route list + one example response body per route in `docs/evidence/T2/`.
- **No deploy** — the coordinator deploys with the real secrets.
- Note in your report: does `/onchain/wallets/{a}/balances` return raw or multiplier-adjusted amounts for Token-2022 xStocks? You can't verify without a key — leave a clearly marked TODO in the code and say so.

## Out of scope
Vision/scan logic (T3), data builders (T4), deployment.
