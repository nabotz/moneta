# T3 live scan reliability

9 December 2026

Production keeps `gemini-3.1-flash-lite` first. The proposed fallback is `@cf/google/gemma-4-26b-a4b-it`. Cloudflare lists the model as hosted, vision-capable and zero-data-retention. It is available within the Workers Free allocation and uses Apache 2.0. The model currently lists 9,091 Neurons per million input tokens and 27,273 per million output tokens against the account's 10,000 daily free Neurons. [Model and license](https://developers.cloudflare.com/workers-ai/models/gemma-4-26b-a4b-it/) · [Free-plan availability](https://developers.cloudflare.com/changelog/post/2026-07-28-models-require-workers-paid/) · [Pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/)

## Live results

| Path         | HTTP 200 | Gemma attempts recovered | Fixed precision@3 | Precision among returned top 3 | Company hit rate on labeled scenes | Successful p50 / p95 | All requests p50 / p95 |
| ------------ | -------: | -----------------------: | ----------------: | -----------------------------: | ---------------------------------: | -------------------: | ---------------------: |
| Whole path   |    21/30 |                     8/17 |             17.4% |                          52.2% |                      12/23 (52.2%) |      4.24 s / 9.85 s |       7.69 s / 10.01 s |
| Forced Gemma |    25/30 |                    25/30 |             23.2% |                          60.9% |                      15/23 (65.2%) |      4.47 s / 8.88 s |       5.10 s / 10.01 s |

All 30 photos count toward HTTP and latency metrics. The runner uses nearest-rank percentiles, with percentile `p` at rank `ceil(n × p)` in the sorted observations. `generic-cardboard-01` was replayed separately and returned HTTP 504 in 10,009 ms on the whole path and HTTP 200 in 8,513 ms with forced fallback. The 29 scored scenes retain their original labels. Both passes returned zero non-catalog IDs, hit all three commodity themes and produced fallbacks on all three labeled no-company scenes. Fixed precision@3 remains below the 34.8% ceiling of the frozen labels. [Per-photo results](live-fallback-results.json) · [Baseline and scoring method](eval.md)

Gemini completed 13 scans and Gemma rescued eight more. The whole path made 50 live Gemini calls with a rolling peak of 15 in 60 seconds. The forced pass made 60 simulated Gemini calls. Completed Gemma responses reported approximately 294 Neurons across both passes, averaging $0.000102 per forced scan with returned usage at paid-equivalent rates. The ten Gemini scans with complete usage averaged $0.000604 at paid-equivalent rates. Timed-out attempts may also consume allocation.

All 14 non-200 responses were deadline expirations. Forced Gemma still timed out five times with almost the full 10 seconds available. When Gemini consumed most of its two attempt windows, Gemma received about 4.8 seconds in the local run. The forced successful p95 of 8.88 seconds shows why the remaining window frequently expired. Successful forced calls varied from 1.84 to 9.06 seconds even with the same prompt and reasoning disabled. The 33 metered Gemma completions used at most 462 output tokens. Lowering the 1,024-token cap alone would leave those responses unchanged. The remote binding measurements include transport and inference together. They cannot isolate provider queue time. The slowest caller response was 10,016 ms.

Gemma 4 is a best-effort fallback under the current budget. The evaluated whole path still missed 9 of 30 scans, and its all-request p50 exceeded the 5-second target. Use the reviewed code for an edge smoke test before deciding on the demo rollout. Production Worker latency, live CoinGecko quote timing and native binding cancellation remain unchecked by this corpus run.

| Whole-path example | Status |   Elapsed | Result                              |
| ------------------ | -----: | --------: | ----------------------------------- |
| Apple phone        |    200 |  9,894 ms | Gemma recovered `apple`             |
| PlayStation        |    200 |  1,380 ms | Gemini matched `sony-group`         |
| Dell laptop        |    504 | 10,013 ms | Gemma reached the response deadline |

## Verification

`npm test` passed with 20 files and 275 tests. `tsc -p apps/proxy --noEmit`, `tsc -p scripts/eval-scan --noEmit`, Prettier for the changed scan and eval files, and `git diff --check` passed. `wrangler deploy --dry-run` exited 0 and listed `env.AI` as an AI binding. The dry-run used an explicit empty `--env-file` and made no deployment.

Tests cover healthy Gemini, retry recovery after a 503 or stall, schema and JSON recovery, terminal errors and redirects, missing bindings, contract validation, sanitized logging, no-store responses, an ignored AI abort, cancellation of a stalled upload, a slow rate limiter, and successful, failing, skipped and slow quote enrichment. The worktree reused the main checkout's installed dependencies. No dependencies or setup hooks were added.

## Request budget

The Worker begins the 10-second clock before the scan rate-limit check. The stream reader enforces the existing 1.5 MB request cap and 1,000,000-byte decoded JPEG cap. Gemini gets up to 3.2 seconds for its first call, including reading the completion body, and up to 2 seconds for one retry. The caps shrink if earlier scan work took time, leaving at least 4.5 seconds for Workers AI when the fallback can start. A pair of immediate 503s leaves almost the full deadline for Gemma. Both providers cap generation at 1,024 tokens. Gemma runs with thinking disabled.

An explicit Gemini `response_format` rejection or invalid model JSON can spend the same retry within Gemini. A retry after an explicit schema rejection uses the prompt-only format. Only a 503 or an expired attempt on **both** Gemini calls can start Workers AI. The catalog matcher and contract validate results from both providers. Redirects are returned by manual fetch handling and rejected. A missing AI binding produces a contract error after two transient failures. Scan responses use `Cache-Control: no-store` on success and errors, including quota and size rejections. Vision failure logs use the provider, failure kind and HTTP status.

The Worker aborts the incoming reader or Gemini fetch when its timer expires. The native `Ai.run` receives an `AbortSignal`. An independent timer bounds the response even if inference continues and uses allocation after cancellation. The Wrangler eval bridge cannot pass the signal through its RPC, so the Node runner enforces the same response deadline and discards late results. Quote enrichment uses the existing quote service and waits up to 700 ms only if at least 200 ms are available before the 100 ms response reserve. Late or failed quotes return `null`. Quote work can continue briefly under the quote client's existing timeout. [Workers AI binding](https://developers.cloudflare.com/workers-ai/configuration/bindings/) · [Cloudflare runtime implementation](https://github.com/cloudflare/workerd/blob/main/src/cloudflare/internal/ai-api.ts)

## Reproduce

From the repository root, embed the catalog, then designate the Node process that may load the local Gemini key. The installed Wrangler library uses its existing login with `envFiles: []`, an isolated temporary config and the remote AI binding. The harness runs the production scan handler directly, outside the production route, KV and live CoinGecko quote service. Both passes use the same public Wikimedia JPEGs. The forced pass substitutes exactly two local Gemini 503 responses per scan and calls actual Gemma. The whole-path pass sends actual Gemini requests and calls Gemma only when the production policy allows it. Each pass measures `generic-cardboard-01` but excludes it from frozen-label accuracy.

```bash
node apps/proxy/scripts/embed-data.mjs
node --env-file="$GEMINI_ENV_FILE" --import tsx scripts/eval-scan/index.ts \
  --live-reliability --photos-dir data/eval/verified --review data/eval/review.json \
  --output scan-live-results.json
```

`--forced-only` can run the forced pass without a Gemini key. `--ids generic-cardboard-01` replays the timing-only scene.

The archived JSON combines the two original runner outputs. The first invocation measured 29 photos in both modes. The second invocation measured `generic-cardboard-01` in both modes. The archive appends each replay row unchanged, carries over the original 29-scene accuracy metrics under descriptive field names, and recalculates status, latency and metered-cost summaries from the 30 rows in each mode. The command above now emits both sets of rows in a single run. The archive uses its own summary field names.
