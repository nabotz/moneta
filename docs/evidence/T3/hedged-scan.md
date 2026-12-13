# T3 hedged live Scan

13 December 2026

## Live results

| Policy | HTTP 200 | Successful p50 / p95 | All requests p50 / p95 | Company hit rate | Gemma starts / selected |
| --- | ---: | ---: | ---: | ---: | ---: |
| Previous whole path | 21/30 | 4.24 s / 9.85 s | 7.69 s / 10.01 s | 12/23 (52.2%) | 17 / 8 |
| Previous forced Gemma | 25/30 | 4.47 s / 8.88 s | 5.10 s / 10.01 s | 15/23 (65.2%) | 30 / 25 |
| 2.8 s hedge, 14 s deadline | 30/30 | 2.85 s / 6.36 s | 2.85 s / 6.36 s | 22/23 (95.7%) | 16 / 5 |

The before and after runs used the same 30 reviewed Wikimedia JPEGs, pinned models, frozen company labels, and nearest-rank percentiles. The local runner invokes the Worker scan handler with live Gemini and the live Workers AI binding. It measures parsing, inference, matching and response validation. Network transfer to production, KV rate limiting, edge cache hits, and CoinGecko quotes are outside the corpus timing. `generic-cardboard-01` counts toward HTTP and latency only, following the reviewed exclusion. Gemini took 39 calls with a rolling peak of 15 in 60 seconds, down from 50 calls. The runs took place on different days under differing provider conditions, so the table measures the whole outcome with the new policy. [Before](live-fallback-results.json) · [After](hedged-scan-results.json) · [Scoring method](eval.md)

The hedge returned the expected fallback in all three commodity scenes and all three labeled no-company scenes. It returned zero non-catalog IDs. Fixed precision@3 reached 33.3% and precision among returned top-three companies reached 91.3%. The one labeled miss, the NIO photo, returned a theme fallback. The longest response took 6.68 s.

| Example | Previous whole path | Hedged whole path |
| --- | --- | --- |
| Apple phone | 200 in 9,894 ms, Apple via Gemma | 200 in 1,993 ms, Apple via Gemini |
| Dell laptop | 504 in 10,013 ms | 200 in 2,280 ms, Intel, Microsoft and Dell via Gemini |
| Camera | 504 in 10,007 ms | 200 in 6,678 ms, Sony via Gemma |

## Timing and daily allocation

Eight prior Gemini results with a match completed within 2.8 s. The hedge skips a Gemma call for cases like those and starts one before Gemini's 3.2 s first attempt and 2 s retry finish. If Gemini settles without a match before 2.8 s, Gemma starts immediately. This gives Gemma about 11.1 s of inference time when dispatched on the timer and the preceding route work is negligible. Its previous forced successful p95 was 8.88 s.

The first validated result with a catalog match wins and aborts the outstanding provider call. An empty result stays eligible while the other provider runs. When both have no match, a specific theme outranks a broad fallback, followed by the matcher score for the theme or the highest seen-label confidence for a broad fallback. Ties go to Gemini. The Worker deadline includes quota checks, the upload and quote enrichment. Recognition yields 100 ms before the response deadline. Quotes use their existing service and can take up to 700 ms when enough time remains.

Workers AI's free daily allocation is 10,000 Neurons. Ten of 16 Gemma requests returned usage, totaling 5,054 input and 1,330 output tokens, or about **82 Neurons** at the published rates. The previous whole-path pass returned about **62 Neurons** of usage from eight completions. The new pass dispatched Gemma for 53.3% of photos versus 56.7% before. Using the new metered mean of 8.22 Neurons per dispatch for all calls gives about 132 Neurons per 30 cold scans, or 1.32% of the daily allocation. At that rate, 10,000 Neurons covers roughly 2,280 cold scans per day if the account only runs Scan. This is a projection from one run. Late or aborted calls can still consume allocation, and the harness reports tokens returned before selection. The Wrangler bridge cannot forward the native binding's abort signal. Cold scans can each start one Gemma call. A recognition cache hit starts zero. [Cloudflare pricing and allocation](https://developers.cloudflare.com/workers-ai/platform/pricing/)

## Cache and Android

The Worker caches matched labels and company results in EdgeCache for 24 hours using a versioned SHA-256 key over the decoded JPEG bytes. Entries hold recognition fields and cache timing metadata. Each response gets a new scan ID and attaches quotes in the requested currency through the existing quote service and its 60-second freshness window. The public response keeps `Cache-Control: no-store`. Website privacy and the in-app notice describe the revised provider behavior. [Cloudflare Cache API behavior](https://developers.cloudflare.com/workers/reference/how-the-cache-works/)

Android allows 20 seconds for the Scan HTTP call, leaving six seconds beyond the Worker budget for network transfer. During an upload lasting at least five seconds, the screen shows “Still scanning. Hard photos can take about 15 seconds.” The device still uses the 1,024 px JPEG preprocessing path. This pass skipped the optional 768 px comparison.

On Android API 36, a 12-second in-process response fixture showed the initial scanning state at about 3 s, the new line at about 7 s, and the result with the line gone after 13 s. The temporary fixture was used only for this check. [Android waiting state](hedged-scan-wait.png)

Design pre-flight passed for the new state. The photo remains the focal point when viewed small. The wait message uses the existing high-contrast body treatment and a polite accessibility announcement. The screen adds no colors, wrappers, controls or motion, and the photo credit and result attribution remain visible in their existing states.

## Verification

```text
Repository Vitest: 35 files passed, 397 tests passed
Proxy Vitest:      10 files passed, 129 tests passed
Proxy TypeScript:  exit 0
Eval TypeScript:   exit 0
Mobile TypeScript: exit 0
Expo lint:         exit 0

Wrangler 4.171.1 deploy --dry-run
Total Upload: 1255.83 KiB / gzip: 229.61 KiB
env.RATE_LIMIT  KV Namespace
env.AI          AI
--dry-run: exiting now.
```

The tests cover fast Gemini, retry after a stalled body, a Gemma win before the retry, cancellation of either outstanding call, both providers stalling, no-match followed by a catalog match in either order, and fallback selection when both have no match. They also verify the SHA-256 key, the 24-hour TTL, no cache write for an unmatched photo, a new response ID, updated prices on a cache hit, rate limiting and upload cancellation. The dry-run used an explicitly empty env file.

Changes are in the Worker Scan flow and cache wiring, the Android Scan request and screen, the privacy policy, and the eval harness. The change uses existing dependencies. Production Worker timing, live CoinGecko enrichment and the provider's billing after native cancellation remain unmeasured. Claude owns the production deploy with the SKR route from its separate branch.

## Fallback selection follow-up

The first verification used the generated catalog and themes. On the clean checkout of `892a44e`, the fallback test received `invesco-qqq-etf` instead of `gold`. The checked-in generated module uses `themesJson = null` until the Worker build embeds the data. With that stub, both outputs had a broad fallback and the higher-confidence box label won. The test now loads the versioned theme JSON explicitly.

After an initial no-match, the Worker awaits both deadline-bounded outcomes and compares Gemini and Gemma in provider order. A valid match still takes precedence. The tests force Gemini first, Gemma first and both on the same timer tick. Each order covers a specific fallback on either provider, a higher specific score and equal scores for both specific and broad fallbacks. The existing stalled-provider case also verifies that a valid no-match survives to the deadline.

```text
Isolated Scan file, checked-in stub: 20/20 runs passed, 46 tests per run
Full repository, checked-in stub:     3/3 runs passed, 35 files and 411 tests per run
Proxy suite, embedded data:           10 files and 143 tests passed
Proxy and eval TypeScript:            exit 0
Wrangler 4.171.1 deploy --dry-run:     exit 0, 1255.69 KiB / 229.60 KiB gzip
```

## Reproduce

Use the explicitly designated Gemini file path with Node's `--env-file`, and the existing Wrangler login for the remote AI binding.

```bash
node apps/proxy/scripts/embed-data.mjs
node --env-file="$GEMINI_ENV_FILE" --import tsx scripts/eval-scan/index.ts \
  --whole-path-only --photos-dir data/eval/verified --review data/eval/review.json \
  --examples phone-apple-01,console-playstation-01,generic-mug-01 \
  --output docs/evidence/T3/hedged-scan-results.json
```
