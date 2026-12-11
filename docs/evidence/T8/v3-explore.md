# Explore v3 on Android

The catalog uses compact company rows with an inset hairline, a company mark, token price and signed seven-day change. When a buy is unavailable, the row keeps its listing, liquidity or price reason. Leveraged funds keep their warning in asset detail. The chart uses the app's pin gold for its end point.

The optional `logoPath` is compatible with existing v1 responses. The proxy derives it from the CoinGecko image already supplied in the cached price batch. The app uses its own proxy to retrieve the image and shows a monogram when a path or image is unavailable. The logo route accepts raster images on the fixed CoinGecko CDN, uses a timeout and rejects redirects. The Android preview still uses the deployed catalog, so it shows monograms. The candidate Worker has not been deployed.

## Verification

- Explore showed the v3 list and the asset screen displayed a price, chart and actions for AMD. [List](v3-explore-list.png) and [Asset detail](v3-explore-asset.png)
- From asset detail, Add to Jar opened an explicit review. AMD appeared in the weekly plan draft. Cancel returned to the prior Jar state. [Jar draft](v3-explore-add-to-jar.png)
- Pulling to refresh in airplane mode displayed You’re offline, the cached catalog load time and Retry. The saved Apple row stayed visible. Retry recovered the catalog after reconnecting. [Offline catalog](v3-explore-offline.png)
- Stocks, ETFs and Gold stayed visible at Android font scale 2.0. The QA emulator was restored to its original font scale. [Large text](v3-explore-font-scale-200.png)
- The proxy tests verify the logo field from the existing market batch and that the image comes through the proxy with a safe content type. All 334 tests in 25 files passed, plus mobile and proxy typechecks and Expo lint.

The asset name and token price lead each list row. The pressed surface and logo support recognition while the signed percentage carries direction in text. Cached rows use 60 percent opacity with a contrast-preserving text color. CoinGecko attribution remains visible over the first set of rows and in asset detail.

## Data consistency follow-up

- Apple showed one seven-day move in the hero. The 1M chart still showed its own 30-day change. The endpoint uses the same price as the hero, including quotes outside the historical range. [Apple detail](v3-apple-aligned.png)
- BABA and GOOGL display their tickers without a repeated type label. Searching STRC shows Strategy Stretch Preferred. The known listing IDs stay intact. [STRC search](v3-strc-display.png), [issuer naming](https://www.strategy.com/strc/learn)
- The cached list stayed readable after a failed refresh with Wi-Fi and mobile data off. Its Retry banner retained the price load time. [Offline rows](v3-offline-cached-rows.png)
- Logo requests use the edge cache and skip the shared API quota. The tests cover the production route without a quota binding, chart bounds and endpoint, and display label normalization. The emulator used the deployed catalog, so logos continued to show their monograms.
