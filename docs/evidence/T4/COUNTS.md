# T4 — data builders: evidence

Generated 2026-12-08T11:46:55.181Z by `npx tsx scripts/data/collect-evidence.ts`.

## Counts

| Metric | Value |
|---|---|
| Assets in `docs/samples/rwas_universe.json` (offline universe) | 743 |
| Entries in `data/catalog.json` | 743 |
| Stocks | 500 |
| ETFs | 241 |
| Commodities | 2 |
| Leveraged / inverse ETFs | 47 |
| Assets with a Solana listing | 5 |
| Buyable on Solana (≥ $100,000) | 4 |
| Aliases in `data/aliases.json` | 248 |
| Assets covered by aliases | 153 |
| Themes in `data/themes.json` | 16 |
| Theme keywords | 186 |
| ETF profiles in `data/etf_profiles.json` | 1 |
| Eval scenes in `data/eval/photos.json` | 30 |

### Solana issuers (among listed assets)

| Issuer | Assets |
|---|---|
| xStocks | 2 |
| Backpack Securities | 2 |
| Ondo Finance | 1 |

### Token programs

| Program | Assets |
|---|---|
| token-2022 | 5 |

## Sample rows — `data/catalog.json`

```json
{"id":"1-800-flowers-com","symbol":"FLWS","name":"1-800-Flowers.Com","type":"stock","aliases":[],"solana":null}
{"id":"2x-bitcoin-strategy-etf","symbol":"BITX","name":"2x Bitcoin Strategy ETF","type":"etf","aliases":[],"solana":null,"leveraged":true}
{"id":"2x-ether-etf","symbol":"ETHU","name":"2x Ether ETF","type":"etf","aliases":[],"solana":null,"leveraged":true}
```

Buyable rows (what the demo can actually buy):

```json
{"id":"nvidia","symbol":"NVDA","name":"Nvidia","type":"stock","aliases":["CUDA","GeForce","NVIDIA","RTX 5090"],"solana":{"mint":"Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh","issuer":"xStocks","coinId":"nvidia-xstock","liquidityUsd":3901517,"buyable":true,"tokenProgram":"token-2022","decimals":8},"sector":"Semiconductors"}
{"id":"roundhill-memory-etf","symbol":"DRAM","name":"Roundhill Memory ETF","type":"etf","aliases":[],"solana":{"mint":"DRAMjSWR7HRfJKjRkvQWYL2bcaejaVhuxEcjf4pAY4Cw","issuer":"Backpack Securities","coinId":"roundhill-memory-etf-backpack-securities","liquidityUsd":139008,"buyable":true,"tokenProgram":"token-2022","decimals":6},"leveraged":false}
{"id":"sandisk","symbol":"SNDK","name":"SanDisk","type":"stock","aliases":["SanDisk"],"solana":{"mint":"SNDKbwMUQvZhnLnxLduradgLHG5KrPuKwpnrkkGRhfH","issuer":"Backpack Securities","coinId":"sandisk-backpack-securities","liquidityUsd":276202,"buyable":true,"tokenProgram":"token-2022","decimals":6},"sector":"Semiconductors"}
```

## Sample rows — `data/aliases.json`

```json
"AAPL": "apple"
"AirPods": "apple"
"Apple Watch": "apple"
"iPad": "apple"
"iPhone": "apple"
"MacBook": "apple"
```

## Sample rows — `data/themes.json`

```json
{"theme":"tech-gadgets","keywords":["phone","laptop","computer","tablet","headphones","earbuds","smartwatch","charger","monitor","keyboard","mouse","router","usb","camera","drone","tv","television","speaker"],"assetIds":["invesco-qqq-etf","apple","microsoft","nvidia","amd"]}
{"theme":"everyday-shopping","keywords":["supermarket","groceries","shopping cart","receipt","store","mall","checkout","barcode","price tag","shelf","carton","detergent","toothpaste"],"assetIds":["spdr-s-p-500-etf-trust","walmart","costco","procter-gamble"]}
{"theme":"jewelry","keywords":["jewelry","jewellery","necklace","bracelet","ring","earring","gold chain","gold bar","bullion","silver coin","watch band"],"assetIds":["gold","silver"]}
```

## Sample rows — `data/etf_profiles.json`

```json
{"id":"invesco-qqq-etf","expenseRatio":0.0018,"leveraged":false,"sectors":[{"sector":"Information Technology","weight":0.521},{"sector":"Communication Services","weight":0.154},{"sector":"Consumer Discretionary","weight":0.115}],"holdings":[{"symbol":"AAPL","name":"Apple Inc","weight":0.0863,"assetId":"apple"},{"symbol":"NVDA","name":"Nvidia Corp","weight":0.0616,"assetId":"nvidia"},{"symbol":"MSFT","name":"Microsoft Corp","weight":0.0596,"assetId":"microsoft"}],"updatedAt":"2026-12-04T00:01:00.000Z"}
```

## Sample rows — `data/eval/photos.json`

```json
{"id":"phone-apple-01","description":"Close-up of an iPhone standing on a desk, home screen lit","expectedAssetIds":["apple"],"license":"free (Wikimedia Commons or Unsplash; resolved at download time)","sourceUrl":"https://commons.wikimedia.org/w/index.php?search=iPhone+front+screen&title=Special:MediaSearch&type=image","searchQuery":"iPhone smartphone front","category":"phones-laptops"}
{"id":"phone-samsung-01","description":"Samsung Galaxy phone held in hand, back panel visible","expectedAssetIds":["samsung-electronics"],"license":"free (Wikimedia Commons or Unsplash; resolved at download time)","sourceUrl":"https://commons.wikimedia.org/w/index.php?search=Samsung+Galaxy+smartphone&title=Special:MediaSearch&type=image","searchQuery":"Samsung Galaxy smartphone","category":"phones-laptops"}
{"id":"laptop-apple-01","description":"MacBook laptop open on a table with the desktop showing","expectedAssetIds":["apple"],"license":"free (Wikimedia Commons or Unsplash; resolved at download time)","sourceUrl":"https://commons.wikimedia.org/w/index.php?search=MacBook+laptop&title=Special:MediaSearch&type=image","searchQuery":"MacBook laptop open","category":"phones-laptops"}
```

Scenes per category: phones-laptops 6 · games-consoles 2 · drinks-food 6 · cars 4 · shoes-apparel 4 · payment-cards 2 · jewelry 3 · generic-fallback 3

No-brand scenes (fallback path): 4

## Commands

Sample mode (no keys, no network):

```sh
npx tsx scripts/data/build-catalog.ts --from-samples
npx tsx scripts/data/validate-aliases.ts --from-samples
npx tsx scripts/data/validate-themes.ts --from-samples
npx tsx scripts/data/build-etf-profiles.ts --from-samples
npx tsx scripts/data/fetch-eval-photos.ts --check
npx vitest run scripts/data
```

Real runs (needs keys — Codex or the coordinator):

```sh
# 1. catalog: /rwas/markets → /rwas/{id}?tokens=true → /onchain solana tokens/multi → RPC token programs
COINGECKO_API_KEY=… npx tsx scripts/data/build-catalog.ts

# 2. validators now check against the real catalog
npx tsx scripts/data/validate-aliases.ts
npx tsx scripts/data/validate-themes.ts

# 3. ETF profiles (free tier = 25 calls/day; rerun on following days, cached symbols are skipped)
ALPHAVANTAGE_API_KEY=… npx tsx scripts/data/build-etf-profiles.ts

# 4. eval photos (Wikimedia Commons, openly licensed only)
npx tsx scripts/data/fetch-eval-photos.ts

# 5. refresh this evidence file
npx tsx scripts/data/collect-evidence.ts
```

## Notes

- `data/raw/rwas_asset_index.json` caches the paged `/rwas/markets` universe so `--details-only` resumes without refetching it.
- `data/raw/rwas_details/<id>.json` caches `/rwas/{id}?tokens=true` (≈800 calls on a full run, throttled to ≤ 240/min with 429 backoff).
- `data/raw/onchain_tokens_multi/` caches the 30-mint `/onchain` batches used for `total_reserve_in_usd` + `decimals`.
- `data/raw/solana_token_programs.json` caches mint → token program + decimals from the public Solana RPC.
- `data/raw/alphavantage/<SYMBOL>.json` caches raw ETF profiles so the 25/day free tier is enough.
- `data/raw/curation_report.md` lists every asset id and its Solana coverage — the file to read when adding aliases.

