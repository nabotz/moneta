# Explore phone QA fixes

The owner reported unreliable category taps, an empty Why it moved section and an Android DNS exception in Explore on the signed `b2a3f25` QA APK.

The QA emulator reproduced the DNS exception in the catalog and chart on signed `de3a51e`. The affected Explore, Jar editor and API sources are identical from that build through `62915a9`. The old category targets were about 32 to 33 dp wide and shifted when the selected text style changed.

- Category and range tabs now use equal-width targets with a 48 dp minimum height and the same typography across selection states. Selecting an Explore category returns its list to the top. Tapping a tab dismisses the keyboard after handling the selection.
- Asset detail displays Why it moved when it has a sourced story. QA observed zero stories for Apple, QQQ, AMD, COPX and Microsoft, and three each for Nvidia, SPY and Tesla through the production Moneta proxy. The chart and price facts remain available according to their own data states.
- Explore, wallet tools and Cluster settings map offline, timeout, cancellation and unexpected exceptions to fixed app copy. The real `MonetaApiError` class retains the proxy message and retry flag. Cluster settings keeps the existing validation message for removing the last RPC URL.

## Verification

- Android API 36, existing Moneta T1 dev client on `emulator-5554`, integrated JavaScript from Metro. A single tap in the padded area selected ETFs, Gold and Stocks with the search keyboard open. [ETFs](explore-one-tap-etfs.png) · [Stocks](explore-one-tap-stocks.png)
- Apple rendered the chart and token facts without an empty insights section. Nvidia rendered sourced insights. [Apple](explore-apple-no-insights.png) · [Nvidia](explore-nvidia-insights.png)
- In airplane mode, a catalog refresh showed the connection guidance and the cached Nvidia row. After restoring Wi-Fi and mobile data, retry recovered the catalog. [Offline](explore-offline-friendly.png) · [Recovered](explore-online-recovered.png)
- The baseline signed APK displayed the leverage warning and unavailable purchase action for SOXL and the partial fund profile for COPX. [SOXL](06-soxl-leverage.png) · [COPX](42-copx-missing-profile.png)
- Vitest with Vite environment files disabled passed 24 files and 330 tests on the combined candidate. Mobile typecheck, Expo lint and changed-file Prettier all passed.
- The company and its price remain the focal points. The controls retain the existing underline, add no color accents or card wrappers, and have a visible selected state. The browser-free Android check used the native app and its existing controls.

This candidate has no new dependencies. A signed build and a repeat on the owner's phone remain pending.
