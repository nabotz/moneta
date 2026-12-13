# Explore mover sparklines on Android

Captured in the existing Moneta debug client on the API 36 emulator at 1080 × 2400 and 420 dpi. Both captures use the deployed Moneta proxy. Android font scale and airplane mode were restored after QA.

- [Default text](default.png) shows three equal-width cards. Each has a company mark, ticker, signed change, seven-day line and token price.
- [200% text](text-200-percent.png) shows three full-width cards with the same information. The longest ticker, the three-digit change and the CoinGecko credit all fit.
- Tapping Roblox opened its 1W chart. Opening OpenAI for the first time in airplane mode still showed its 1W chart after Explore had loaded it.
- The bundled samples showed Nvidia's red line and monogram. Two cards with unavailable sample histories kept their chart space blank and matched Nvidia's card height.

| Mover                          | Seven-day change | Token price |
| ------------------------------ | ---------------: | ----------: |
| Cypherpunk Technologies (CYPH) |          +460.1% |       $9.91 |
| Roblox (RBLX)                  |           +29.4% |      $77.53 |
| OpenAI (OPENAI)                |           +27.7% |     $954.82 |

## Data and scope

`/assets/:id?range=7d` is the only existing route that returns chart points. On a typical cold cache, one detail request can read the quote, chart, insights, holders and token info from CoinGecko. The catalog quote cache is keyed by the asset batch. Explore requests detail for the three rendered movers and shares those query entries with the asset screen. React Query can revalidate the data in the background.

The card uses the displayed quote as the chart endpoint. No packages, contract changes or Worker changes were needed.

## Anti-slop pre-flight

- The signed weekly moves lead the screen. At 25% scale, the logos and lines read as company price histories above Moneta's plain catalog list.
- Explore uses three tappable card wrappers, zero gradients and one pin-gold accent on the category control. The Scan scrim remains the app's sole gradient. The sparkline uses the same market direction colors as the signed value.
- The visible string review found no em dashes, middle dots, emoji or ornamental capitals. Tickers and `7D` keep their existing market notation.
- Card text colors reach at least 4.95:1 against the card surface across both themes. The Android accessibility tree showed one tappable label per mover with the name, ticker, change and price. The cards measured about 130 dp high at default text and 127 dp at 200%.

## Checks

- `npm test` passed, 32 files and 363 tests.
- Mobile TypeScript check and Expo lint exited 0.
- Prettier passed on the changed TypeScript files and this README. The decision row follows the existing table style in `docs/DECISIONS.md`, which already fails a whole-file Prettier check.
- `git diff --check` passed.
