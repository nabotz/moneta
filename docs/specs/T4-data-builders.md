# T4 — Data builders, aliases, themes, eval photo list (agent: Pi / DeepSeek; real runs: Codex or coordinator)

## Goal
Static data the proxy bundles: which assets exist, which are buyable on Solana and where, how brands map to companies, what's inside the main ETFs, and an eval photo set for the scan model. **You have no API keys and must not look for any** — write the scripts so they run against `docs/samples/` with `--from-samples`; someone with keys runs them for real.

## Owned paths
`scripts/data/**`, `data/**`, `docs/evidence/T4/**`.

## Outputs (all validated with zod from `@moneta/shared` where a schema exists)
1. **`data/catalog.json`** — `CatalogEntry[]` (no quotes). Script `scripts/data/build-catalog.ts`:
   - `GET /rwas/markets?asset_type=stock|etf|commodity&per_page=250&page=N` (all pages) → ids, symbols, names, types.
   - For each asset `GET /rwas/{id}?tokens=true` → tokens with `platforms.solana` mint + `issuer_details.name`. (~800 calls: throttle to ≤ 300/min, retry on 429.)
   - Solana mints in batches of 30: `GET /onchain/networks/solana/tokens/multi/{mints}` → `total_reserve_in_usd` (liquidity), `decimals`.
   - Token program per mint: public Solana RPC `getMultipleAccounts` (owner `TokenzQd…` = token-2022, `Tokenkeg…` = spl-token). No key needed.
   - `solana` = the listing with the **highest liquidity**; `buyable = liquidity ≥ BUYABLE_MIN_LIQUIDITY_USD`; `null` if no Solana mint. ETFs: `leveraged` from the ETF list (step 4) or name patterns ("2x", "3x", "Ultra", "Bull", "Bear").
   - Env: `COINGECKO_API_KEY` from `process.env` only. `--from-samples` reads `docs/samples/` instead.
2. **`data/aliases.json`** — `{ "<brand or product>": "<asset id>" }` for ~150 consumer-facing brands/products of companies in the catalog (e.g. "iPhone" → `apple`, "Instagram" → `meta-platforms`, "GeForce" → `nvidia`, "Starbucks" → `starbucks`). Script `scripts/data/validate-aliases.ts` fails on any id not in `catalog.json` and prints the bad ones.
3. **`data/themes.json`** — ~15 fallback themes `{ theme, keywords[], assetIds[] }` (e.g. tech gadgets → QQQ, everyday shopping → SPY, jewelry → gold, cars → TSLA + SPY). Validate ids.
4. **`data/etf_profiles.json`** — `Record<assetId, EtfProfile>` for every **buyable** ETF in the catalog (expect ~3–13). Script `scripts/data/build-etf-profiles.ts` calls Alpha Vantage `function=ETF_PROFILE&symbol=…&apikey=$ALPHAVANTAGE_API_KEY` (free tier 25/day → cache raw responses under `data/raw/alphavantage/`, skip ones already cached). Map holdings symbols → catalog ids where possible.
5. **[PAUSED with T3 — skip unless the coordinator re-enables it]** **`data/eval/photos.json`** — 30 everyday scenes for the scan eval: `{ id, sourceUrl, license, description, expectedAssetIds[] }` using **openly licensed images** (Wikimedia Commons or Unsplash, license stated) + a downloader `scripts/data/fetch-eval-photos.ts` saving JPEGs to `data/eval/photos/` (≤1024 px). Mix: phones/laptops, drinks/food brands, cars, shoes/apparel, games/consoles, payment cards, gold jewelry, generic objects with no brand (to test fallback).

## Done when (evidence in `docs/evidence/T4/`)
- `--from-samples` runs of every script succeed; outputs validate.
- Counts: assets per type, Solana-listed, buyable; aliases count + validation result; themes count; ETF profiles count.
- 3 sample rows of each output.
- Exact command lines for the real runs (`COINGECKO_API_KEY=… npx tsx scripts/data/build-catalog.ts`, etc.) for the person with keys.

## Out of scope
Proxy routes (T2), vision (T3), running scripts with real keys.
