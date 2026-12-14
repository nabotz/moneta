# Worker hardening for judging

The owner approved this Worker change for 16–22 December 2026. The local baseline was `47b571d`. Its proxy code matches the source deployed as `fd07def0`. [Production deployment record](worker.md#deploy-of-13-december-2026-hedged-scan-and-skr-price)

| Measure | Before | After |
| --- | --- | --- |
| Warm `GET /catalog`, Vitest mean and p99 | 1.8934 ms mean, 3.2463 ms p99 | 0.3117 ms mean, 1.8242 ms p99 |
| Limiter KV writes in the modeled two-scan judge session | 22, or two per rate-limited request | 13, or one per standard request and two per scan |
| CoinGecko 401/403 on `/catalog` and `/pulse` | HTTP 502 with or without retained quotes | HTTP 200 with cached quotes flagged stale for up to seven days. With no usable quotes, catalog quotes are `null` and pulse has zero rows. |
| Gemma `max_completion_tokens` | 1,024 | 512. Zero of 43 recorded completions would be cut. Recorded billable output stays at 6,574 tokens, for $0 in estimated savings on those completions. |

## Catalog benchmark

The benchmark drove the Hono route with the real bundled catalog, recorded CoinGecko fixtures, and an in-memory implementation of the Cache API. The full contract check before each benchmark run covered 1,092 rows and 304,724 response bytes. Vitest 5.1.2 measured 529 baseline and 3,209 hardened samples on Windows, Node 24.14.0 and an Intel Core i5-13500. Each run measured through response creation after warming the caches. The baseline already memoized the parsed static catalog per isolate. The new `EdgeCache` path serves the serialized healthy response for 60 seconds by normalized asset type and currency. The full outgoing schema runs in tests. The cold route checks the upstream-derived quotes before assembly. Production CPU and edge hit rates remain unmeasured.

Run `npm run embed` and `npx vitest bench --run --reporter=verbose tests/catalog.bench.ts` from `apps/proxy` to repeat the benchmark.

## KV estimate

The model assumes 11 requests admitted by the limiter with both an install ID and a client IP. It includes two catalog views, two scans, two asset details, one ETF detail, two wallet refreshes, one recap and one SKR price lookup. The baseline writes twice for all 11 requests. The final version writes once for each of nine standard requests and twice for each of two scans, for 13 writes. The first hardening commit used 11 writes for the same session. Removing one scan from the model gives 20 baseline writes and 11 final writes. Catalog cache hits still reach the limiter. Pulse and logos bypass the limiter and contribute zero KV writes. At 1,000 writes per day with no other traffic, the two-scan model fits 45 full sessions on the baseline and 76 on the final version.

The daily Scan quota is 30 per install ID and 30 per IP when both are present. The limiter checks both counters before it writes, so rejection at either quota uses zero writes. A route test rotates the install ID on a single IP and gets HTTP 429 on the 31st request without invoking inference. Standard routes use the install ID when present and the IP otherwise. KV consistency and per-key write limits make the counters approximate in production.

## Provider errors and Gemma usage

The authorization fallback is scoped to catalog and pulse. An expired good snapshot can be reused inside the existing seven-day window. Catalog outage responses use `no-store`. Pulse retains its short outage retry window within the seven-day limit. Tests use simulated HTTP 401 and 403 with recorded quotes, verify expiry, and confirm that `/prices/skr` still returns HTTP 502 on either status once a fresh payment quote is unavailable.

The earlier run recorded 33 Gemma completions with a maximum of 462 and 5,244 output tokens total. The hedged run recorded 10 completions with a maximum of 220 and 1,330 tokens total. The counts come from per-photo `workersAiOutput` fields. Workers AI bills actual usage. The lower ceiling can save output tokens for a future completion that would have exceeded 512, and it can truncate such a completion. Metering for unfinished attempts and production billing remain unverified. [Fallback records](../T3/live-fallback-results.json) · [Hedged records](../T3/hedged-scan-results.json)

## Verification

```text
npm test --workspace @moneta/proxy          9 files passed, 107 tests passed
npx vitest run apps/proxy                   11 files passed, 159 tests passed, including 52 Scan tests
Vitest catalog benchmark                   1 benchmark passed on each revision
Proxy TypeScript --noEmit                  exit 0
ESLint on proxy src, tests and config       0 errors, 33 warnings
Wrangler deploy --dry-run                  exit 0, 1259.82 KiB upload, 230.69 KiB gzip
git diff --check                           exit 0
```

The proxy has no lint script, so ESLint used the repo's existing flat configuration. The same lint check found 36 warnings on the baseline. All 33 remaining warnings predate this change. The dry run used an explicit empty environment file and exited before deployment. All market and vision verification used unit tests or recorded fixtures. The change adds no dependencies.

## Deployment

Claude deployed `e7ea0d1` from a clean checkout on 13 Dec at 19:35 WIB with owner approval. The active Worker version is `f8c33880-b7fa-4723-8bd0-194868b2c70b`, and the rollback target is `fd07def0-beb8-4dc0-b4d0-41eb3a93ea44`. The 159 proxy tests and typecheck passed before the deploy.

Post-deploy checks:

- `/health` returned HTTP 200.
- `/catalog` returned 1,092 assets with `cache-control: public, max-age=60`.
- `/pulse?ids=apple,nvidia` returned both quotes.
- A catalog logo returned `image/png`.
- `/.well-known/assetlinks.json` returned HTTP 200.
- `/prices/skr` returned a current CoinGecko price.

No live `/scan` call was made.

## Latency fix deployment, 14 Dec

The limiter now reads counters with a 60 second KV cache and schedules counter writes with `waitUntil`, so responses no longer wait on a remote KV write. `/health`, logos and `/.well-known/assetlinks.json` skip the limiter. Scan limits per install ID and IP are unchanged. Claude deployed `7888ba7` with owner approval as Worker version `67940bed-58dc-4d3b-86a6-723988773215`; rollback target `f8c33880`. 162 proxy tests and the typecheck passed before the deploy.

Time to first byte from Indonesia, before and after:

| Route | Before | After, warm |
| --- | --- | --- |
| `/health` | 0.56 to 0.89 s | 0.17 to 0.20 s |
| `/pulse` | 0.51 to 0.62 s | 0.16 s |
| `/prices/skr` | 0.66 to 0.74 s | 0.14 s |
| `/catalog` | 0.78 to 1.53 s | 0.20 s warm, about 1 s on a cold edge cache |

All checked routes returned HTTP 200, including a catalog logo.
