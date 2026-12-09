# T3 scan evaluation

9 December 2026

## Results

The coordinator selected **`gemini-3.1-flash-lite`** for the demo. It found every labeled company within the first three results, scored 95.7% precision among returned companies, and had the lowest measured cost. It cleared the 5 s local p50 target. Its p95 reached 8.82 s, including an 11.61 s scan of the Bose headphones. Live Worker latency with quotes is pending.

| Model                   | Successful scans | Fixed precision@3 | Precision among returned top 3 | Company hit rate, labeled scenes | Company hit rate, all scans | Non-catalog IDs | Local p50 / p95 | Mean paid-equivalent USD per metered scan |
| ----------------------- | ---------------: | ----------------: | -----------------------------: | -------------------------------: | --------------------------: | --------------: | --------------: | ----------------------------------------: |
| `gemini-3.5-flash-lite` |            27/29 |             29.0% |                          78.3% |                    19/23 (82.6%) |               19/29 (65.5%) |               0 | 2.13 s / 3.41 s |                      $0.000790 (27 scans) |
| `gemini-3.1-flash-lite` |            29/29 |             34.8% |                          95.7% |                     23/23 (100%) |               23/29 (79.3%) |               0 | 2.04 s / 8.82 s |                      $0.000614 (29 scans) |

Both models returned a valid fallback for all three no-company scenes and included the expected commodity in all three commodity fallbacks. Gemini 3.5 returned HTTP 503 for the Pepsi and Tesla photos and missed the direct Nike and Visa matches. Those four company scenes count as misses. Both models also returned Intel and Microsoft for the Dell laptop and American Express for the card acceptance sign. The sign visibly displays American Express. The frozen labels count these extra IDs against precision.

The fixed precision@3 gate of 0.8 remains unmet. Gemini 3.1 reached the dataset ceiling of 34.8% and exceeded 0.8 on precision among returned companies. The coordinator retained the frozen labels and kept Workers AI untested. The two pinned IDs were available via `GET /models` and returned valid scans. The moving `gemini-flash-lite-latest` alias added no coverage and was unused. The scored run made 59 requests including model discovery, with a measured maximum of 15 requests in any rolling 60-second window. Every scan made one completion request. See [per-scene results](results.json) and [three scan responses](examples.md).

An exploratory six-scene replay reported identical matches at similarity thresholds of 0.80, 0.88, 0.94, and 1.00. The replay outputs were not archived. The matcher keeps 0.88, with unit coverage for the typo path and rejection.

## Dataset and method

The [public dataset at `3ba85e9`](../../../data/eval/photos.json) contains 30 Wikimedia Commons photos. The evaluated manifest SHA-256 was `53d611ec14b2081cb3511938da2d83776b304d639880339b8d61ca4cb8e35ba0`. All 30 files decoded as JPEG, matched the reviewed hashes and license metadata, and measured at most 1,024 pixels on the long edge and 270,667 bytes. All expected asset IDs exist in the embedded catalog. The scored set contains 23 company scenes, three commodity scenes, and three scenes with no expected catalog company.

I excluded `generic-cardboard-01` after visual review. The photo shows the back of a moving truck containing several boxes, including a branded U-Haul box. Its expected scene was a blank unlabeled shipping box. I kept the Nike shoe as a difficult branded example because the source identifies it as Nike and the photo matches the item. I kept the Bose headphones as an out-of-catalog brand check. [Moving boxes photo](https://commons.wikimedia.org/wiki/File:An_Overview_of_Moving_Companies_and_Their_Use_of_Moving_Boxes.jpg) · [Nike running shoes photo](https://commons.wikimedia.org/wiki/File:Nike_Running_Shoes.jpg)

The runner interleaved the two pinned models over identical JPEGs and used the production scan handler, prompt, and embedded catalog. Model discovery and every completion attempt shared a 4.1-second minimum dispatch interval. The local latency measurement includes request parsing, Gemini, matching, and response validation. It excludes pacing delays, the deployed network hop, and live CoinGecko quotes. Cost uses returned usage tokens and Google's Standard paid rates per million tokens. The requests ran on the free tier. [Gemini OpenAI compatibility](https://ai.google.dev/gemini-api/docs/openai) · [Gemini pricing](https://ai.google.dev/gemini-api/docs/pricing)

Fixed precision@3 divides correct company IDs among the first three results by three on each company-labeled scene. The ceiling here is 24 correct labels in 69 slots, or 34.8%. Precision among returned top-three companies divides by the number of returned companies up to three and scores a company scene with zero results as zero. The company hit rate checks all returned companies. The fallback checks use the contract's `fallback.assetIds` for commodity and no-company scenes.

## Verification

`npm test`

```text
Test Files  10 passed (10)
     Tests  129 passed (129)
```

`tsc -p apps/proxy --noEmit` and `tsc -p scripts/eval-scan --noEmit` both exited 0. Prettier passed for the scan implementation, scan tests, and eval runner. `git diff --check` passed. The tests exercise the registered route, decoded size cap, catalog matching, quote attachment and failure, provider output validation, retry, timeout, and safe error responses. The run used the existing dependencies from the main checkout through a local, ignored junction. No dependencies were added.

## Worker integration

The scan code reuses the registered T2 route, embedded data, and CoinGecko quote service. The only T2 test edit replaces the obsolete stub response assertion with a credential-free `vision_failed` check. API contract v1 still governs the request, response, and error bodies. A future live Worker check needs `VISION_MODEL=gemini-3.1-flash-lite`, `VISION_BASE_URL=https://generativelanguage.googleapis.com/v1beta/openai`, and `VISION_API_KEY` entered by the owner in their terminal. Worker deployment, Workers AI, and T5 mobile UI are outside this evidence.

## Reproduce

Run the existing proxy embed script, then inventory the versioned dataset using explicit paths. Supply the public dataset and review manifest paths through `DATASET`.

```bash
node apps/proxy/scripts/embed-data.mjs
node --import tsx scripts/eval-scan/index.ts --inventory \
  --manifest "$DATASET/photos.json" --photos-dir "$DATASET/verified" --review "$DATASET/review.json"
```

For an authorized live run, point `GEMINI_ENV_FILE` at the designated local key file. The runner uses the public Gemini endpoint and pins model IDs in code.

```bash
node --env-file="$GEMINI_ENV_FILE" --import tsx scripts/eval-scan/index.ts \
  --manifest "$DATASET/photos.json" --photos-dir "$DATASET/verified" --review "$DATASET/review.json" \
  --exclude generic-cardboard-01 --examples phone-apple-01,console-playstation-01,generic-mug-01 \
  --output scan-results.json
```
