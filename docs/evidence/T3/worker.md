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
