# T4 review and live catalog · 8 December 2026

The CoinGecko Pro snapshot contains **1,092 assets, 783 Solana listings, and 52 buyable assets**. It used **1,135 CoinGecko calls** across 6 market pages, 1,092 asset details, and 37 onchain batches. Stock pagination returned 250 + 250 + 250 + 99 rows. ETFs returned 241 and commodities returned 2.

| Asset type | Catalog | Solana listing | Buyable |
|---|---:|---:|---:|
| Stock | 849 | 646 | 46 |
| ETF | 241 | 136 | 5 |
| Commodity | 2 | 1 | 1 |
| **Total** | **1,092** | **783** | **52** |

CoinGecko returned onchain data for all 1,100 distinct candidate mints. I recomputed the highest-liquidity listing per asset from the committed detail and liquidity caches and checked all 783 selected addresses against mainnet in eight independent `getMultipleAccounts` requests. Every selected account was a mint, all programs and decimals matched, and every `buyable` flag matched the $100,000 threshold. The catalog contains 782 Token-2022 listings, one SPL Token listing, and 43 flagged leveraged or inverse ETFs. [CoinGecko RWA data](https://www.coingecko.com/learn/tokenized-rwa-data-api-guide), [Solana getMultipleAccounts](https://solana.com/developers/docs/rpc/http/getmultipleaccounts).

### Top 15 buyable by liquidity

| Rank | Symbol | Asset ID | Issuer | Liquidity (USD) |
|---:|---|---|---|---:|
| 1 | SPCX | `spacex` | Backpack Securities | 4,385,768.24 |
| 2 | NVDA | `nvidia` | xStocks | 4,017,216.48 |
| 3 | MU | `micron-technology` | Backpack Securities | 3,005,703.92 |
| 4 | SPY | `spdr-s-p-500-etf-trust` | xStocks | 2,542,683.97 |
| 5 | CRCL | `circle-internet-group` | xStocks | 2,438,219.82 |
| 6 | ANTHROPIC | `anthropic-pre-ipo` | PreStocks | 2,374,134.85 |
| 7 | TSLA | `tesla` | xStocks | 2,023,647.31 |
| 8 | QQQ | `invesco-qqq-etf` | xStocks | 1,756,535.06 |
| 9 | GOOGL | `alphabet-class-a` | xStocks | 1,517,122.32 |
| 10 | TTWO | `take-two-interactive-software` | Backpack Securities | 1,398,474.62 |
| 11 | META | `meta-platforms` | Backpack Securities | 1,211,647.35 |
| 12 | GLD | `spdr-gold-shares` | xStocks | 973,804.86 |
| 13 | MSTR | `microstrategy` | xStocks | 895,652.02 |
| 14 | XAU | `gold` | Tether | 884,837.48 |
| 15 | SKHY | `sk-hynix` | Backpack Securities | 762,451.94 |

Buyable issuer counts were 23 Backpack Securities, 21 xStocks, five PreStocks, two Tessera Tokenized Pre-IPO Assets, and one Tether. These are CoinGecko reserve and mint checks. Swap routes were outside this review.

### Three catalog rows

| Asset ID | Mint | Issuer | Program | Decimals | Buyable |
|---|---|---|---|---:|---|
| `nvidia` | `Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh` | xStocks | Token-2022 | 8 | Yes |
| `invesco-qqq-etf` | `Xs8S1uUs1zvS2p7iwtsG3b6fkhpvmwz4GYU3gWAmWHZ` | xStocks | Token-2022 | 8 | Yes |
| `gold` | `AymATz4TCL9sWNEEV9Kvyz45CHVhDZ6kUgjTJPzLpU9P` | Tether | SPL Token | 6 | Yes |

### Findings fixed

- `scripts/data/lib/http.ts` and `coingecko.ts` now use the same limiter and Pro header on each request attempt. The previous path sent first attempts without delay and retried without the header. The defaults are 240 requests/minute overall and 180 requests/minute for onchain requests. Retries honor `Retry-After` and diagnostics omit request URLs and response bodies. Pagination runs through the final page and reports repeated full pages.
- `scripts/data/build-catalog.ts` and `lib/solana.ts` fail when a required upstream request or contract check fails. The previous flow could publish reduced coverage after a request failure. Catalog rows keep the full reserve value used for the threshold and require a recognized mint program and decimals. The refresh flag replaces cached detail and liquidity responses for a new snapshot.
- `scripts/data/lib/names.ts` keeps inverse ETF warnings and excludes short-duration funds such as TBLL, NEAR and YEAR and the short-tenor ETN VXX from the name-based warning. The ETF builder honors an explicit leverage value, caps Alpha Vantage attempts at 25 per run, and omits upstream error text.
- `scripts/data/validate-aliases.ts` now enforces strict name-collision checks. `validate-themes.ts` validates theme slugs. `data/themes.json` drops GE Aerospace from cars and uses Walmart in place of Nike in furniture.
- `data/catalog.json`, the 1,092 asset-detail responses, 37 onchain batches, market index, mint facts, and curation report contain the live snapshot. Runtime matching and a credential-pattern scan found zero matches in the reviewed paths. No dependencies were added.

### Checks

```text
npm install                       changed 3 installed packages, audited 1082
npx tsc -p scripts/data --noEmit  exit 0, no diagnostics
npx vitest run                    Test Files 2 passed (2), Tests 33 passed (33)
data:aliases -- --strict          248 aliases, 153 target assets, all IDs exist
data:themes                       16 themes, 186 keywords, all IDs exist
```

An isolated sample build produced 743 catalog entries, five listed, four buyable, and one QQQ profile. The sample validators and evidence collector passed. Both catalog-only validators exited with code 1 and named the deliberately invalid ID in isolated copies. The photo check reported 30 scenes in eight categories with four empty brand expectations. All referenced photo asset IDs also exist in the live catalog.

### Alias and theme spot-checks

| Company | Verified aliases |
|---|---|
| Apple | iPhone, AirPods, MacBook |
| Meta | Instagram, WhatsApp |
| Nvidia | GeForce |
| Starbucks | Starbucks |
| Sony | PlayStation |
| Microsoft | Xbox |
| Alphabet Class A | YouTube, Waymo |
| Coca-Cola | Coca-Cola, Fanta |
| PepsiCo | Gatorade, Doritos |
| Visa | Visa |
| Disney | Pixar, Marvel |
| Amazon | Kindle, AWS |

Tech gadgets points first to QQQ, everyday shopping to SPY, jewelry to gold and silver, and cars to Tesla, SPY, Ford and Toyota.

### Open items and scope

- The reviewed branch already changed `package.json` (npm script entries) and `docs/DECISIONS.md` (two entries). Both paths sit outside the T4 spec's owned list. The review changes stay within the stated owned paths.
- The main checkout supplied no Alpha Vantage key at runtime, so I skipped the live ETF profile build. QQQ has the sample profile. Live profiles for SPY, GLD, DRAM and COPX remain pending.
- The photo manifest has 30 search queries and placeholder licenses, with zero pinned source images or resolved licenses. Evaluation requires a fixed, visually reviewed set with file-level provenance. The downloader can save PNG or WebP content under a `.jpg` name when ImageMagick is unavailable, and a width-only thumbnail can exceed 1024 px in height. I ran the offline manifest check and left photo resolution and download for separate work.
- `npm install` reported three moderate audit findings in the existing dependency tree. The review included no package upgrades.

### Reproduction

```powershell
node --env-file=F:/Hackathon/Longtail/.env node_modules/tsx/dist/cli.mjs scripts/data/build-catalog.ts --rpc-url=https://api.mainnet-beta.solana.com
node node_modules/tsx/dist/cli.mjs scripts/data/build-catalog.ts --offline
npm run data:aliases -- --strict
npm run data:themes
```

The first command populated an empty live cache. The offline rebuild applied the final ETF name rules to those same inputs and used zero additional CoinGecko calls. Add `--refresh` to the live command for a new snapshot.
