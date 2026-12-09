# T3 — Scan AI: vision + catalog matcher + eval (agent: Codex)

## Goal
`POST /scan` turns a photo into up to 5 **catalog-validated** companies with a relation and a one-sentence "why", fast and cheap. Pick the vision model by measurement, not by guess.

## Owned paths
`apps/proxy/src/scan/**`, `scripts/eval-scan/**`, `docs/evidence/T3/**`. Read (don't edit) `data/catalog.json`, `data/aliases.json`, `data/themes.json`, `data/eval/**` (T4 produces them; until then use `@moneta/shared/fixtures`).

## Secrets
Only the Codex eval process may load `VISION_API_KEY` from the main checkout via Node's `--env-file` at runtime. The rest of the task uses mocked responses and public settings. Never open, print, log, copy or commit secret files or values. Pi receives only the source and sanitized evidence. The owner enters `VISION_API_KEY` in their own terminal when the Worker needs it. The public setting `VISION_BASE_URL` is `https://generativelanguage.googleapis.com/v1beta/openai`. The eval determines `VISION_MODEL`.

## Steps
1. `vision.ts`: OpenAI-compatible `POST {VISION_BASE_URL}/chat/completions`, image as a `data:image/jpeg;base64,...` URL, `response_format` JSON schema when the model supports it (else strict JSON instructions + parse). Timeout 12 s, 1 retry on invalid JSON. Model output schema: `{ seen: [{label, confidence}], companies: [{name, ticker?, relation, why, confidence}] }` with `relation ∈ makes|brand-owner|supplier|platform|retailer|theme`.
2. Prompt: identify visible objects/brands, then the **listed** companies behind them (maker, brand owner, key suppliers, platform). Plain-English one-sentence `why`. No financial advice. Prefer fewer, confident answers.
3. `matcher.ts`: for each company → exact ticker in catalog → alias table → normalized-name fuzzy match (threshold tuned on the eval) → otherwise **drop**. Never return an id that isn't in the catalog. Dedupe, rank by `confidence × (buyable ? 1 : 0.6)`, max 5. If nothing matches → `fallback` from `data/themes.json`.
4. `index.ts`: `handleScan(request, env)` — validate `ScanRequest` (≤1 MB decoded), call vision, match, attach quotes (via the T2 Coingecko client if merged, else leave `quote: null`), return the `ScanResponse` envelope. Errors → `ApiError` (`image_too_large`, `vision_failed`, …).
5. Eval (`scripts/eval-scan/`): run the photo set in `data/eval/photos.json` (T4 drafts it; ~30 everyday items with expected asset ids) against **Gemini Flash-Lite on the free tier** (owner decision, 9 Dec): the current Flash-Lite models (around `gemini-3.5-flash-lite` and `gemini-3.1-flash-lite`; confirm exact ids with `GET {VISION_BASE_URL}/models`). Stay under the free-tier limit of 15 requests/min by pausing between calls. Only if Gemini misses the bar, also try Cloudflare Workers AI (`@cf/google/gemma-3-12b-it` through a Worker `[ai]` binding, no extra key) as a fallback. Do not use Surplus for user photos (no data-retention guarantee without ZDR). Report per model: precision@3, % scans with ≥1 correct company, non-catalog ids returned (must be 0 after matching), p50/p95 latency, cost per scan (usage tokens × listed price).
6. Unit tests (Vitest) for the matcher: exact ticker, alias, fuzzy, rejection, dedupe, fallback.

## Done when (evidence)
- Eval table in `docs/evidence/T3/eval.md` + recommended model (cheapest that reaches precision@3 ≥ 0.8; if none does, say which is closest and why).
- Matcher tests green; `tsc --noEmit` clean.
- 3 example `/scan` responses (photo name + JSON) in `docs/evidence/T3/`.
- Target: p50 < 5 s end-to-end.

## Demo model decision, 9 Dec 2026

The coordinator selected `gemini-3.1-flash-lite` under the closest-model criterion. The frozen company labels allow at most 24 correct results in 69 slots, so the 80% fixed precision@3 target remains unmet. Gemini 3.1 reached the 34.8% ceiling, found a correct company in all 23 labeled scenes, and scored 95.7% precision among returned top-three companies. It was the cheapest model measured. Workers AI was left untested because the same labels impose the same ceiling. The local p50 was 2.04 s. The deployed Worker still needs an end-to-end latency check with live quotes. [Eval results](../evidence/T3/eval.md) · [Decision log](../DECISIONS.md)

## Live scan reliability, 9 Dec 2026

The Worker keeps Gemini 3.1 Flash-Lite as primary. A 503 or attempt timeout allows one Gemini retry. Two consecutive eligible failures allow one `@cf/google/gemma-4-26b-a4b-it` attempt through the Workers AI binding. Invalid Gemini JSON and a Gemini 400 that explicitly rejects structured output can use the same single retry within Gemini. An explicit schema rejection uses prompt-only JSON on the retry. Redirects, configuration and auth errors do not allow provider failover.

The 10-second deadline covers the scan route, including rate limiting, body reading, inference, matching and quote enrichment. Quotes are optional and time-bounded. An isolated eval uses a live AI binding and reports timing for all 30 frozen photos. The pre-existing cardboard scene exclusion applies to match scoring. [Reliability evidence](../evidence/T3/live-fallback.md)

## Out of scope
App camera UI (T5), catalog building (T4), deployment.
