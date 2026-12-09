# T3 production Worker check

9 December 2026

With the owner's authorization, Claude set the `COINGECKO_API_KEY` and `VISION_API_KEY` Worker secrets without printing their values. The coordinator verified both binding names and deployed the reviewed T3 Worker as `5fd4b728-6117-43ac-9c27-d5ded92f4606`. The deploy set `VISION_BASE_URL` to Gemini's OpenAI-compatible endpoint and selected `gemini-3.1-flash-lite` in Wrangler's public variables. The build embedded the catalog, profiles, aliases and themes.

- [`/health`](https://moneta-proxy.kelavosy.workers.dev/health) returned HTTP 200, Worker version `0.1.0`, contract `1.0.0`.
- [`/catalog`](https://moneta-proxy.kelavosy.workers.dev/catalog) returned HTTP 200 with 1,092 entries, including 52 with positive live quotes.
- All five `/scan` requests returned HTTP 502 with `vision_failed`. Each request used a different verified JPEG and calls started at least 4.3 seconds apart. Time includes the network and reading the response. Successful latency with quotes could not be measured.

| Photo | HTTP | Elapsed |
| --- | ---: | ---: |
| Apple phones | 502 | 1,263 ms |
| Tesla car | 502 | 846 ms |
| Coca-Cola drink | 502 | 846 ms |
| McDonald's food | 502 | 808 ms |
| PlayStation console | 502 | 761 ms |

The follow-up Apple request returned 502 with `retryable: true`. The approved local runtime check with the same image, model and payload received HTTP 200 from Gemini in 5,001 ms and returned one company. The active Worker version lists both key bindings and both vision settings. These checks isolate the failure to the deployed vision call. Its upstream status is still unknown. [Local evaluation](eval.md)

## Redirect fix and production retest

The reviewed diagnostic in `eaa8ed4` reported `kind: upstream` with no upstream status on the first deploy. Claude traced this to `redirect: 'error'` in the Worker fetch call and replaced it with `'manual'` in `0b15c6e`. Claude reported one Tesla scan at HTTP 200 in 3.6 s with a current quote on deployment `10a7b505`. The request ran from the Singapore colo.

Pi passed the cross-provider review in `ctx_b8640797160b`. The host stays pinned. A redirect response fails before a request can reach its destination with the key or photo. The coordinator added a mocked 302 regression that asserts one call and the manual redirect setting.

In the coordinator's later five-photo retest, `/health` and `/catalog` still returned 200 with 1,092 assets and 52 prices. All five scans returned 502 in 4.42–8.80 s. Further traced calls identified one Gemini 503 and two 12-second vision timeouts. A fresh local Apple control also returned HTTP 503 from Gemini in 3.49 s. The local control and Worker both saw the upstream failure. Successful latency across a fresh sample still depends on upstream availability.

The production retest during T5 merge verification used three verified JPEGs. Apple returned HTTP 200 in 8.47 s with a fresh `apple` quote. Coca-Cola returned HTTP 200 in 3.39 s with a fresh `coca-cola` quote. Tesla returned HTTP 504 in 12.79 s. These three calls document the live response and its variability.

## Reviewed Gemma 4 fallback rollout

Pi passed the cross-provider review in `ctx_cb38756850c2`. The change is on `main` at `b41c834`. The coordinator reran 275 Vitest tests, the app, Worker and eval typechecks, and mobile lint. [30-photo evaluation](live-fallback.md)

The production-configured Version URL for `7c72221a-4331-4e35-88d0-9955a98c836f` returned HTTP 200 for health and catalog with 1,092 assets and 52 positive quotes. The test IP had already used its daily production Scan quota. Three photo requests there returned HTTP 429 with `Cache-Control: no-store`. The coordinator tested the same reviewed bundle in `c22f3897` using the pre-existing KV preview namespace so it would have a separate quota. That version had the same provider settings and AI binding. The HTTP 200 response does not expose which vision provider succeeded.

| KV preview photo | HTTP | Host elapsed | Result |
| --- | ---: | ---: | --- |
| Apple phone | 200 | 5.99 s | AAPL, USD 353.12, live quote at 14:30:40 UTC, `no-store` |
| Tesla car | 504 | 10.66 s | Contract `vision_failed`, `no-store` |
| Coca-Cola drink | 500 | 0.53 s | Cloudflare returned an HTML Worker exception |

The KV-preview version also returned intermittent Cloudflare 1101 exceptions for health and catalog. The production-configured version answered both routes successfully on every smoke pass. The exact cause of the KV-preview exceptions remains unverified.

Wrangler promoted `7c72221a-4331-4e35-88d0-9955a98c836f` to 100% production traffic on December 9. The production URL returned health HTTP 200 in 1.10 s and catalog HTTP 200 in 0.87 s, with 1,092 assets and 52 live quotes. The one production Apple request returned HTTP 429 in 0.96 s with `Retry-After: 33986`, so a fresh photo on the production URL is still due after the UTC quota reset. The 10-second limit applies inside the Worker. Host timing includes network transfer. The prior version `10a7b505-9ba5-4409-b519-72b57724d501` remains available in case the production health or catalog regresses.
