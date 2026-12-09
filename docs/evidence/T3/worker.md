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
