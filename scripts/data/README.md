# `scripts/data` — Moneta data builders

Static data the proxy bundles: which assets exist, which are buyable on Solana
and where, how brands map to companies, what is inside the main ETFs, and the
scan-eval photo set. Everything here writes into `data/`.

Every script runs **without any key** via `--from-samples`, which reads the
recorded responses in `docs/samples/` and the caches in `data/raw/` and makes
**no network calls at all**. People with keys run the live versions.

## Quick start (offline)

```sh
npx tsx scripts/data/build-catalog.ts --from-samples
npx tsx scripts/data/validate-aliases.ts --from-samples
npx tsx scripts/data/validate-themes.ts --from-samples
npx tsx scripts/data/build-etf-profiles.ts --from-samples
npx tsx scripts/data/fetch-eval-photos.ts --check
npx tsx scripts/data/collect-evidence.ts
npx vitest run scripts/data
```

Or via npm scripts: `npm run typecheck:data`, `npm run test:data`,
`npm run data:validate:samples`.

## Live runs (need keys)

```sh
COINGECKO_API_KEY=…        npx tsx scripts/data/build-catalog.ts
ALPHAVANTAGE_API_KEY=…     npx tsx scripts/data/build-etf-profiles.ts
                           npx tsx scripts/data/fetch-eval-photos.ts
```

Keys are read from the environment only — never hardcoded, never logged, and
never written into `data/`.

On Windows, use Node to load the main checkout's environment directly:

```powershell
node --env-file=F:/Hackathon/Longtail/.env node_modules/tsx/dist/cli.mjs scripts/data/build-catalog.ts --rpc-url=https://api.mainnet-beta.solana.com
```

Run again with `--details-only` to resume against the cached asset index after
an interrupted run. Use `--refresh` when starting a new snapshot so the
builder refetches the cached issuer lists and liquidity.

## Files

| Output | Builder | Source |
|---|---|---|
| `data/catalog.json` | `build-catalog.ts` | `/rwas/markets` → `/rwas/{id}?tokens=true` → `/onchain/networks/solana/tokens/multi` → Solana RPC |
| `data/aliases.json` | hand-written, checked by `validate-aliases.ts` | brand/product → asset id |
| `data/themes.json` | hand-written, checked by `validate-themes.ts` | fallback themes → ETF/commodity |
| `data/etf_profiles.json` | `build-etf-profiles.ts` | Alpha Vantage `ETF_PROFILE` |
| `data/eval/photos.json`, `data/eval/verified/` and `data/eval/review.json` | `fetch-eval-photos.ts`, followed by visual review and curation | Wikimedia Commons, openly licensed only |
| `docs/evidence/T4/COUNTS.md` | `collect-evidence.ts` | summary of the above |

### Scan evaluation photos

Use `data/eval/photos.json` as the manifest, `data/eval/verified/` as the photo directory, and `data/eval/review.json` as the visual review and SHA-256 inventory. Each image's author, license and original Commons file page are recorded in the manifest. The committed files are Wikimedia thumbnails. Some were resized again to keep the long side at 1,024 pixels or less.

`npm run data:photos` creates candidate photos and updates the manifest. Run it when rebuilding the dataset and review the results before scoring them. `npm run data:photos:check` validates the manifest without network calls or writes.

### Caches (`data/raw/`, safe to delete)

| Path | Contents |
|---|---|
| `rwas_asset_index.json` | the paged `/rwas/markets` universe |
| `rwas_details/<id>.json` | `/rwas/{id}?tokens=true` per asset |
| `onchain_tokens_multi/<hash>.json` | 30-mint `/onchain` batches (liquidity + decimals) |
| `solana_token_programs.json` | mint → token program + decimals, from the public Solana RPC |
| `alphavantage/<SYMBOL>.json` | raw ETF profiles (free tier is 25 calls/day) |
| `curation_report.md` | every asset id with its Solana coverage — read this when adding aliases |

## How `catalog.json` picks the Solana listing

1. Every issuer token with a `platforms.solana` mint is a candidate
   (`/rwas/{id}?tokens=true`).
2. Liquidity comes from `total_reserve_in_usd` in the 30-mint `/onchain` batch.
3. The candidate with the **highest liquidity** wins; `buyable` is
   `liquidityUsd >= BUYABLE_MIN_LIQUIDITY_USD` (from `@moneta/shared`).
4. Token program + decimals come from the public Solana RPC
   (`getMultipleAccounts`, `jsonParsed`): the account owner is the token
   program (`TokenzQd…` = Token-2022, `Tokenkeg…` = SPL Token), and
   `parsed.info.decimals` is the mint's decimals — they differ by issuer
   (xStocks 8, Backpack 6), so never hardcode them.

If the token program cannot be resolved, the entry is emitted with
`solana: null` rather than a listing with a wrong program — a wallet that trusts
a wrong program id builds a failing instruction.

## Rate limits

- CoinGecko requests share a 240 req/min limiter with
  exponential backoff on 429 and `Retry-After` support (`scripts/data/lib/http.ts`).
- `/onchain/*` also has a 180 req/min limit.
- Alpha Vantage free tier allows 25 calls/day: cached symbols are skipped, so
  rerunning on the next day continues where the previous run stopped.
- Wikimedia Commons throttles anonymous bursts: `fetch-eval-photos.ts` spaces
  searches 1.5 s apart and backs off on 429.

## Adding aliases

`data/aliases.json` maps consumer-facing brand/product names to Coingecko RWA
asset ids. An id must exist in `data/catalog.json` (or, with `--from-samples`,
in `docs/samples/rwas_universe.json`). Open `data/raw/curation_report.md` to find
the right id, add the alias, then run `validate-aliases.ts`.
