# Slimmer Explore home Android QA

Verified on the existing Moneta T1 dev client on Android API 36. The catalog fixture used 1,092 catalog records with synthetic quotes, and Explore identified them as sample market data. The Android navigation inset in the screenshots comes from the existing dev client.

| Capture | Observed |
|---|---|
| [Startup](slim/startup.png) | Search, three equal-width mover cards, categories, CoinGecko attribution and the Companies list appear in one scroll. Tapping Nvidia opens its asset detail. Scan is in the center tab. |
| [Search](slim/search.png) | Searching Apple hides weekly movers and shows the matching stock. |
| [Offline](slim/offline.png) | A simulated transport error keeps cached movers and rows dimmed. The banner shows the load time, and Retry restores the normal display. |
| [200% text](slim/large-text.png) | The three mover cards occupy their own full-width rows. The ticker, signed change and price remain readable, including Nvidia's “−14.0%”. |
| [ETFs](slim/etfs.png) | One tap changes the Companies rows to ETFs. The three movers stay in place and CoinGecko attribution stays visible. |

The cards measured 318 pixels each on the emulator at 420 dpi, or about 121 dp. Their outer edges aligned with the 16 dp content gutters. The measured vertical gaps were 28 dp from Search to the movers header, 10 dp from the header to the cards, and 28 dp from the cards to the category track.

On a 360 dp screen, each column has about 84 dp of usable width after padding. Measured with Geist 600 and tabular figures, “−14.0%” uses about 70 dp at default text size and 84 dp at 120%. The layout switches to rows at 120% to leave room for the signed value. The emulator's original font scale was restored.

Pulling down to refresh triggered a simulated catalog transport error. Automatic retries were disabled for that pass so the app displayed the error, and tapping Retry restored the catalog. The verification used bundled market data.

## Catalog samples

| Asset | Sample token price | Sample weekly change | Sample liquidity |
|---|---:|---:|---:|
| Nvidia (NVDA) | $33.92 | -14.0% | $4,017,216.48 |
| Tesla (TSLA) | $212.02 | +8.3% | $2,023,647.31 |
| Amazon (AMZN) | $127.08 | -5.6% | $497,690.67 |

## Pre-flight

- The weekly moves are the focal point. Neutral cards contain individual tappable assets beside a plain list with hairlines. Signed values carry direction alongside color, and pin gold identifies the selected category.
- Geist keeps prices and percentages tabular. The cards scale with Android text and carry an accessibility label with the company, ticker, signed move and price. Cards and categories are at least 48 dp high.
- Search, empty results, skeleton, stale data and recoverable offline states have distinct copy. Visible strings were checked for em dashes, middle dots, emoji and ornamental capitals. The tickers and 7D time range retain their established labels.
- The automated checks passed with 340 tests across 25 files, mobile typecheck, Expo lint and formatting on the changed source files. Tests cover liquidity ordering with missing quotes, mover eligibility and ranking, and the requirement for three eligible movers.

This change adds no dependencies and requires no contract change. APK build, signing, live Scan and logo Worker deployment remain gated.

## Earlier layout at `1619f91`

These captures show the layout before the owner requested a slimmer screen. [Startup](home-dark.png), [scrolled list](home-list.png), [search](home-search.png), [offline](home-offline.png), [200% text](home-200-percent.png), [200% list](home-200-percent-list.png).
