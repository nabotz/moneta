# T8 evidence, part 1: Explore list and asset detail

The Explore and ETF core was reviewed at `4be9dd7` and `ddad625` on `nabotz/t8-explore-etf`.
It changes the native Explore routes and feature code. The optional custom basket and Jar handoff stay on
the task branch at `d3a165a`. No dependency, lockfile, contract or proxy change.

## What this part adds

| Path | Purpose |
|---|---|
| `features/explore/util/format.ts` | Fraction → percent (`0.0018` → `0.18%`), basis points, money, dates, source age, plain-English errors, weight-field parsing |
| `features/explore/util/catalog-filter.ts` | Local name/ticker/alias search, Stocks/ETFs/Gold filters, buyability state, catalog entry validation |
| `features/explore/util/chart.ts` | Chart geometry and window change for the frameless sparkline |
| `features/explore/util/etf.ts` | Largest holdings, sector rows, fund facts, leveraged detection and the warning copy |
| `features/explore/data-access/use-explore.ts` | Catalog/detail/ETF reads through the existing proxy hooks, stale flags, refresh |
| `features/explore/ui/explore-feature-entry.tsx` | Virtualized v2 Explore list (search, underline filters, pull to refresh, empty/error/stale states) |
| `features/explore/ui/explore-asset-screen.tsx` | `/explore/[assetId]`: price, ranges, chart, “Why it moved”, token facts, fund overview, Buy footer |
| `features/explore/ui/explore-ui-atoms.tsx` | Underline tabs, 4 px gold weight bar, change line, facts, notices |
| `features/explore/ui/explore-ui-chart.tsx` | Existing `react-native-svg` line with the gold end dot |
| `app/(tabs)/explore/[assetId].tsx` | Route wrapper; empty parameter gets a plain message |
| `app/(tabs)/explore/_layout.tsx` | Registers the detail route on the existing native Explore stack with the native back affordance |

Reuse for T5: `ExploreAssetScreen` takes a catalog id and nothing else, so the camera/gallery path can push
`/explore/[assetId]` directly.

## Data path

Every read goes through `features/api/data-access/use-moneta-api.ts` (`useCatalog`, `useAssetDetail`, `useEtf`),
which call the T2 proxy (`/catalog`, `/assets/:id?range=`, `/etf/:id`). No screen calls CoinGecko, and no key
sits in the app. `assetId` from the route is looked up in the catalog index first, so an unknown id is answered
with "No asset with that id" instead of a guess. Chart ranges are the contract's `7d` / `30d` / `1y`.

`isMockApi` is true when `EXPO_PUBLIC_PROXY_URL` is unset; the screens then read `@moneta/shared` fixtures, and
both the list and the detail say "Sample market data".

## Buyability rule

`buyableState()` is the only thing that decides the label, and it returns `buyable` only when the catalog listing
clears the $100k liquidity threshold **and** a live quote exists with a positive price. Everything else gets a
plain reason:

| State | Label |
|---|---|
| buyable | Buyable on Solana |
| no-listing | Not on Solana yet |
| thin-liquidity | Not enough Solana liquidity yet |
| no-price | No price right now, buying is paused |

The footer Buy button is disabled in every non-buyable state and says "Buying is not open for this asset", so a
missing price never renders as a buyable listing. In the buyable state it pushes `/buy` with `assetId` (T6).

## Checks

```text
> npx vitest run apps/mobile
 Test Files  1 passed (1)
      Tests  22 passed (22)

> ../../node_modules/.bin/tsc --noEmit      (apps/mobile)
exit 0

> ../../node_modules/.bin/eslint src/features/explore "src/app/(tabs)/explore"
exit 0

> ../../node_modules/.bin/prettier --check src/features/explore "src/app/(tabs)/explore"
All matched files use Prettier code style!
```

Vitest here covers ETF percent formatting, catalog filtering, buyability state and chart geometry
(`util/format.test.ts`). Basket tests arrive with the optional commit.

## Data sample (three records, from the committed catalog and ETF profile)

These are the same records the app reads through the proxy; they are `data/catalog.json` and
`data/etf_profiles.json`, so the sample is offline and reproducible without a key.

| Asset ID | Symbol | Type | Issuer | Program | Decimals | Liquidity (USD) | Buyable |
|---|---|---|---|---|---:|---:|---|
| `nvidia` | NVDA | stock | xStocks | Token-2022 | 8 | 4,017,216 | yes |
| `invesco-qqq-etf` | QQQ | etf | xStocks | Token-2022 | 8 | 1,756,535 | yes |
| `gold` | XAU | commodity | Tether | SPL Token | 6 | 884,837 | yes |

Mints: NVDA `Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh`, QQQ `Xs8S1uUs1zvS2p7iwtsG3b6fkhpvmwz4GYU3gWAmWHZ`,
XAU `AymATz4TCL9sWNEEV9Kvyz45CHVhDZ6kUgjTJPzLpU9P`.

QQQ profile as stored: `expenseRatio: 0.0018` → shown as **0.18%**, `leveraged: false`,
`updatedAt: 2026-12-04T00:01:00.000Z` → shown as **4 Dec 2026**. Three largest holdings, stored as fractions and
shown as percentages: AAPL `0.0863` → 8.63%, NVDA `0.0616` → 6.16%, MSFT `0.0596` → 5.96%.
Three largest sectors: Information Technology `0.521` → 52.1%, Communication Services `0.154` → 15.4%,
Consumer Discretionary `0.115` → 11.5%.

## Live proxy state today

The deployed Worker returned 200 on `/health` and 500 on `/catalog` at merge verification. Its active version
reports the CoinGecko binding name, and the data route still returns a runtime configuration error. The Android
pass used the existing fixture path. [Proxy status](../../STATUS.md)

## Android

On the existing Android 16 dev client, the fixture-backed pass verified Stocks, ETFs and Gold, search and no-match,
Nvidia's chart and token facts, and QQQ's fee, sectors and holdings. The combined Phase 2a build opened T6's Nvidia
Demo review at $5. Offline retry, a leveraged fund and a fund with a missing profile still need device evidence.
[Explore and ETF screenshots](shots/) · [Integrated Buy check](core-integration.md)

## Anti-slop pre-flight

1. **Bold element.** On the list it is the price column, right-aligned and tabular, which is what a comparison
   screen is for. On the detail it is the 48 pt price, matching the v2 asset board. Both are the subject's own
   number, not a decoration.
2. **Counts.** Gradients: 0 on these screens (the app's single Solana gradient stays on the T6 receipt).
   Accents: 1, gold, and only on the weight bars and chart end dot. Card wrappers: 0, every group is a hairline
   section. No shadows.
3. **Copy scan.** No em dashes, no ` · ` meta strings, no ALL CAPS labels, no emoji. Tabs read Stocks, ETFs,
   Gold; ranges read 1W, 1M, 1Y, which are the design's own chart labels. Sources read
   "CoinGecko, 2 days ago", never "AI insights".
4. **Contrast and targets.** Secondary text is `--muted` (#5A6472 light, #A3ADB9 dark) on base, both above
   4.5:1. Every pressable is `min-h-11` (44 pt) or larger, and the footer button is 48 pt.
5. **Squint test.** The silhouette is a hairline list with a right-aligned number column and an underline filter
   row, then a single-large-number detail with a frameless line. It does not read as a card dashboard.

The chart uses the existing `react-native-svg` dependency.
