# Worker hardening for judging

The owner approved this Worker change for 16–22 December 2026. The local baseline was `47b571d`. Its proxy code matches the source deployed as `fd07def0`. [Production deployment record](worker.md#deploy-of-13-december-2026-hedged-scan-and-skr-price)

| Measure | Before | After |
| --- | --- | --- |
| Warm `GET /catalog`, Vitest mean and p99 | 1.8934 ms mean, 3.2463 ms p99 | 0.3117 ms mean, 1.8242 ms p99 |
| Limiter KV writes in the modeled judge session | 22, or two per rate-limited request | 11, or one per rate-limited request |
| CoinGecko 401/403 on `/catalog` and `/pulse` | HTTP 502 with or without retained quotes | HTTP 200 with cached quotes flagged stale for up to seven days. With no usable quotes, catalog quotes are `null` and pulse has zero rows. |
| Gemma `max_completion_tokens` | 1,024 | 512. Zero of 43 recorded completions would be cut. Recorded billable output stays at 6,574 tokens, for $0 in estimated savings on those completions. |

## Catalog benchmark

The benchmark drove the Hono route with the real bundled catalog, recorded CoinGecko fixtures, and an in-memory implementation of the Cache API. The full contract check before each benchmark run covered 1,092 rows and 304,724 response bytes. Vitest 5.1.2 measured 529 baseline and 3,209 hardened samples on Windows, Node 24.14.0 and an Intel Core i5-13500. Each run measured through response creation after warming the caches. The baseline already memoized the parsed static catalog per isolate. The new `EdgeCache` path serves the serialized healthy response for 60 seconds by normalized asset type and currency. The full outgoing schema runs in tests. The cold route checks the upstream-derived quotes before assembly. Production CPU and edge hit rates remain unmeasured.

Run `npm run embed` and `npx vitest bench --run --reporter=verbose tests/catalog.bench.ts` from `apps/proxy` to repeat the benchmark.

## KV estimate

The model assumes 11 accepted Worker requests with both an install ID and a client IP. It includes two catalog views, two scans, two asset details, one ETF detail, two wallet refreshes, one recap and one SKR price lookup. Catalog cache hits still reach the limiter. Pulse and logos bypass the limiter, so adding those requests contributes zero KV writes in either version. At 1,000 writes per day, this model fits 45 full sessions before and 90 after if the namespace has no other traffic.

The limiter uses the existing install key for identified clients, so the 30 scans per UTC day follow the install across IP changes. It uses the client IP for requests without a usable install ID. Identified clients sharing an IP now have independent quotas. KV consistency and per-key write limits still make the counters approximate.

## Provider errors and Gemma usage

The authorization fallback is scoped to catalog and pulse. An expired good snapshot can be reused inside the existing seven-day window. Catalog outage responses use `no-store`. Pulse retains its short outage retry window within the seven-day limit. Tests use simulated HTTP 401 and 403 with recorded quotes, verify expiry, and confirm that `/prices/skr` still returns HTTP 502 on either status once a fresh payment quote is unavailable.

The earlier run recorded 33 Gemma completions with a maximum of 462 and 5,244 output tokens total. The hedged run recorded 10 completions with a maximum of 220 and 1,330 tokens total. The counts come from per-photo `workersAiOutput` fields. Workers AI bills actual usage. The lower ceiling can save output tokens for a future completion that would have exceeded 512, and it can truncate such a completion. Metering for unfinished attempts and production billing remain unverified. [Fallback records](../T3/live-fallback-results.json) · [Hedged records](../T3/hedged-scan-results.json)

## Verification

```text
npm test --workspace @moneta/proxy          9 files passed, 106 tests passed
npx vitest run apps/proxy                   11 files passed, 158 tests passed, including 52 Scan tests
Vitest catalog benchmark                   1 benchmark passed on each revision
Proxy TypeScript --noEmit                  exit 0
ESLint on proxy src, tests and config       0 errors, 33 warnings
Wrangler deploy --dry-run                  exit 0, 1259.12 KiB upload, 230.53 KiB gzip
git diff --check                           exit 0
```

The proxy has no lint script, so ESLint used the repo's existing flat configuration. The same lint check found 36 warnings on the baseline. All 33 remaining warnings predate this change. The dry run used an explicit empty environment file and exited before deployment. All market and vision verification used unit tests or recorded fixtures. The change adds no dependencies.
