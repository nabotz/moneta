# T2 — Proxy core: evidence

Date: 8 Dec 2026 · Agent: Pi / DeepSeek · Branch: `nabotz/t2-proxy` · Review: Codex
Scope: `apps/proxy/**` (except `src/scan/**`, owned by T3) + this directory.

The [Codex review](./review.md) records the current behavior, verification, and live NVDAx findings.
The implementation notes and command output below are the original Pi / DeepSeek handoff.

Cloudflare Worker for the Moneta API contract v1: Hono routes, zod-validated responses, Coingecko Pro
client, two-level cache with stale-on-error, currency conversion, and KV rate limits. **No deploy**
(the coordinator deploys with real secrets) and **no API keys were used or looked for** — everything
below runs against the recorded responses in `docs/samples/`.

## Commands and results

```
$ npx vitest run apps/proxy
 Test Files  6 passed (6)
      Tests  77 passed (77)
   Duration  480ms

$ npx tsc --noEmit            # in apps/proxy, tsconfig includes src + tests + vitest.config.ts
tsc exit code: 0

$ npx vitest run packages/shared      # contract untouched, still green
 Test Files  1 passed (1)
      Tests  8 passed (8)

$ npx wrangler deploy --dry-run --outdir /tmp/wrangler-out
Total Upload: 891.73 KiB / gzip: 151.55 KiB
Your Worker has access to the following bindings:
env.RATE_LIMIT (REPLACE_WITH_RATE_LIMIT_KV_ID)       KV Namespace
env.ENVIRONMENT ("production")                       Environment Variable
--dry-run: exiting now.
```

Test files and what each pins down:

| File | Covers |
|---|---|
| `tests/routes.test.ts` (22) | every route answers with a body that passes its `@moneta/shared` schema; `?type`/`?range`/`?currency` handling; 404 on unknown id; degraded parts do not 502 |
| `tests/cache.test.ts` (12) | fresh hit, TTL expiry, **stale-on-error**, 429 treated as transient, 4xx *not* masked, `meta.stale` end to end |
| `tests/limits.test.ts` (11) | 30 scans/day and 300 calls/hour, per install id **and** per IP, window rollover, 429 body + `retry-after`, 413 body cap |
| `tests/coingecko.test.ts` (16) | wire format: Pro base URL, key in a header (never the URL), query params, ≤30-mints batch rule, response normalisation |
| `tests/catalog.test.ts` (9) | `data/*.json` parsing and the fixture fallback when the files are absent/malformed |
| `tests/cache-store.test.ts` (7) | Workers Cache API adapter round-trip, TTL/stale reporting, corrupt-entry tolerance |

## Route list and example bodies

Full literal JSON for each: [`route-responses.md`](./route-responses.md), regenerated with
`npx tsx apps/proxy/scripts/collect-evidence.ts` against the samples.

| Route | Success body | Upstream | Cache TTL |
|---|---|---|---|
| `GET /health` | `{ ok, version, contractVersion }` | — | — |
| `GET /catalog?type=&currency=` | `{ data: CatalogItem[], meta }` | `/rwas/markets?ids=…` (+ `tokens/multi` price fallback) | 60 s |
| `GET /assets/:id?range=&currency=` | `{ data: AssetDetail, meta }` | `/rwas/markets?ids=`, `/rwas/{id}/market_chart`, `/insights`, `holders_chart`, `tokens/{mint}/info` | 60 s / 15 min / 30 min / 6 h / 24 h |
| `GET /etf/:id` | `{ data: { assetId, profile, quote }, meta }` | `data/etf_profiles.json` + `/rwas/markets?ids=` | static / 60 s |
| `GET /wallet/:address?currency=` | `{ data: WalletSummary, meta }` | `/onchain/wallets/{a}/balances`, `/pnl` | 30 s |
| `GET /recap/:address` | `{ data: Recap, meta }` | `/rwas/markets?ids=`, `/insights` | 60 s / 30 min |
| `POST /scan` | **501 stub** until T3 | — | — |

Errors (one shape for everything): `{ error: { code, message, retryable } }` with
`code ∈ bad_request | not_found | rate_limited | upstream_error | vision_failed | image_too_large | internal`.
Examples in `route-responses.md`: `404 not_found` (unknown id), `400 bad_request` (bad currency),
`429 rate_limited` (+ `retry-after`), `413 image_too_large`, `502 upstream_error` (retryable),
`501 internal` "scan not implemented".

## The one question the spec asked: raw or multiplier-adjusted wallet amounts?

`/onchain/wallets/{address}/balances` returns both `balance_raw` (smallest units) and `balance`
(decimals applied). `/wallet/:address` uses `balance` and never re-applies `decimals`.

**Unknown, and marked as such in code:** does `balance` already include the Token-2022
`scaledUiAmountConfig` multiplier that xStocks use for dividends? We cannot verify without a key, and
the recorded wallet sample only contains **Backpack** balances (spl-token, 6 decimals) — no xStock
rows. The `TODO(T2/T6)` block at the top of `src/routes/wallet.ts` states the consequence: if
Coingecko does *not* apply the multiplier, the app must multiply by the mint's current scaled-UI
multiplier read from Solana RPC before display.

Second, smaller unknown, also a TODO in `src/risk.ts`: `risk.pausable` is derived from
`mint_authority` (the closest issuer control Coingecko exposes), not from the Token-2022 *pausable*
extension, which the token-info endpoint does not report.

## Design notes worth a reviewer's attention

- **Stale-on-error needs a custom cache, not the edge TTL.** The Cache API forgets entries, but the
  contract wants the last good value served with `meta.stale = true`. So entries are stored with a
  7-day edge TTL and carry their own TTL (`cache.ts`); freshness is decided in code. Permanent 4xx
  errors are **not** masked with stale data — an unknown id must stay a 404, only 5xx/429/network do.
- **`buyable` comes from the catalog, never from a live price.** "Can I buy this on Solana" is a
  property of the mint's recorded DEX liquidity (T4), so it must not flicker with the price feed.
- **`data/*.json` is embedded at build time** (`scripts/embed-data.mjs` → `src/data.generated.ts`),
  because a Worker cannot read disk. Missing file → fixtures (`catalog`) or `not_found`
  (`etf_profiles`), which is exactly what runs today, before T4: `GET /etf/invesco-qqq-etf` answers
  from the `qqqProfile` fixture only while `data/etf_profiles.json` does not exist.
- **Rate limiter fails open** when the KV binding is absent (logs a warning). A demo that cannot
  answer because a namespace was not created is worse than one that cannot count.
- **`totalUsd` in `/wallet` is the sum of the returned holdings**, not Coingecko's whole-wallet total,
  so the number above the list always equals the list.

## New dependencies (and why)

| Package | Why |
|---|---|
| `hono@^4.13.24` | The stack named in the spec / `SYSTEM_DESIGN.md` §3; Workers-native router, no Node deps |
| `@cloudflare/workers-types@^5.20261207.1` | Types for `KVNamespace`, `ExecutionContext`, `caches` — dev-only |
| `wrangler@^4.171.1` | Build/deploy tool the spec names; used for `--dry-run` bundling here — dev-only |
| `zod@^4.6.7` | Already a `@moneta/shared` dependency; pinned to the same minor so schemas are shared instances |

No other production dependency. `tsx` and `vitest` come from the root `package.json`.

## Not done (deliberately out of scope)

- **No deploy**, no KV namespace created, no secrets set. `wrangler.toml` has placeholder KV ids and
  the exact two commands to replace them.
- **No real Coingecko call** — no key, by instruction. Every code path is exercised against
  `docs/samples/*.json` through a `fetch` mock (`tests/mock-fetch.ts`) that routes by URL shape.
- **`POST /scan` is a stub** (validation + size cap only), returning `501 internal`
  `"scan not implemented"`. T3 replaces the body of `src/scan/index.ts`; the signature
  `handleScan(request, env, context?)` and the router wiring are already in place.
- **No ESLint config for the proxy.** The root has no lint setup and the mobile app's Expo config
  does not apply here; adding one would have meant a config for one package. Formatting follows the
  repo style (2-space, single quotes, trailing commas, 120 cols).

## Risks

1. **xStock amount multiplier** (above) — the only correctness question that a real key would settle.
2. **Coingecko field drift.** `/rwas/markets` only returns `price_change_percentage_7d_in_currency`
   when the query asks for it; rows without it fall back to `0`, which is a visible "no change" rather
   than a missing field. Worth a glance on the first real deploy.
3. **KV is eventually consistent**, so the limits can overshoot slightly under parallel abuse. Accepted
   for abuse control; Durable Objects would cost more than this needs.
4. **`compatibility_date = "2026-12-01"`** and `nodejs_compat` are set deliberately for Vitest parity;
   the coordinator may want to bump the date when deploying.
5. **Chart points are converted from USD at response time** using the same cached rates call — a
   `?currency=idr` chart is rounded to 6 decimals of IDR, which is plenty for a line chart but means
   the y-axis is not the exact Coingecko figure.
