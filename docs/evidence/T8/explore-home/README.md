# Explore home Android QA

Verified on the existing Moneta T1 dev client on Android API 36. The catalog fixture used the 1,092 catalog records with synthetic quotes, and the screen identified them as sample market data. The nav inset in these screenshots comes from the existing dev client.

| Capture | Observed |
|---|---|
| [Dark startup](home-dark.png) | Explore opens with Search, Scan, weekly movers, everyday brands and Companies in one scroll. The Scan shortcut opens Scan. Tapping Nvidia in movers or Apple in brands opens the matching asset. |
| [Companies list](home-list.png) | The catalog scrolls below the highlights. CoinGecko attribution stays above the list. Switching to ETFs from this position changes the rows and keeps the scroll position. |
| [Search](home-search.png) | Searching Apple hides the Scan shortcut, movers and brands, and shows the matching stock. |
| [Offline](home-offline.png) | A simulated catalog transport error after loading the fixture keeps the cached sections and rows dimmed. The banner shows the load time. Tapping Retry clears the banner and restores normal contrast. |
| [200% text](home-200-percent.png) and [list](home-200-percent-list.png) | The Scan text wraps, mover cards grow, and names, prices and percentages remain readable. The Companies rows are accessible by scrolling. Android font scale was restored to 100%. |

The offline pass injected a failing catalog refetch through TanStack Query and disabled automatic retries for that pass. The app's presentation logic and Retry button handled the error and recovery. The verification used bundled data and performed no live Scan calls.

## Catalog samples

| Asset | Sample token price | Sample weekly change | Sample liquidity |
|---|---:|---:|---:|
| Nvidia (NVDA) | $33.92 | -9.4% | $4,017,216.48 |
| Apple (AAPL) | $209.28 | +2.1% | $428,456.90 |
| Coca-Cola (KO) | $107.90 | +1.9% | $106,964.01 |

## Pre-flight

- The Scan shortcut is the primary action on Explore. Neutral cards contain individual tappable assets and the catalog keeps its hairlines. The viewfinder uses pin gold, and market direction uses signed values with color. There are no new gradients or brand colors.
- Geist keeps prices and percentages tabular. The decorative monograms have fixed bounds and the separate ticker labels scale with Android text. Section headers and cards have accessibility labels, and touch targets are at least 48 dp.
- Search, empty results, skeleton, stale data and recoverable offline states have distinct copy. Visible strings were checked for em dashes, middle dots, emoji and ornamental capitals. The tickers and 7D time range retain their established labels.
- The automated checks passed with 340 tests across 25 files, a clean mobile typecheck, Expo lint and formatting on the changed source files. Tests cover liquidity ordering with missing quotes, weekly mover eligibility and ranking, and the minimum visible brand and mover counts.

This change adds no dependencies and requires no contract change. The logo Worker stays undeployed. The screenshots use the existing dev client. A new signed APK and phone haptic verification still require owner clearance.
