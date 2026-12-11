# Explore phone QA fixes

The owner reported unreliable category taps, an empty Why it moved section and an Android DNS exception in Explore on the signed `b2a3f25` QA APK.

The QA emulator reproduced the DNS exception in the catalog and chart on signed `de3a51e`. The affected Explore, Jar editor and API sources are identical from that build through `62915a9`. The old category targets were about 32 to 33 dp wide and shifted when the selected text style changed.

- Category and range tabs now use 48 dp minimum height, padding within each target and the same typography across selection states. Selecting an Explore category returns its list to the top. Tapping a tab dismisses the keyboard after handling the selection.
- Asset detail displays Why it moved when it has a sourced story. QA observed zero stories for Apple, QQQ, AMD, COPX and Microsoft, and three each for Nvidia, SPY and Tesla through the production Moneta proxy. The chart and price facts remain available according to their own data states.
- Explore, wallet tools and Cluster settings map offline, timeout, cancellation and unexpected exceptions to fixed app copy. The real `MonetaApiError` class retains the proxy message and retry flag. Cluster settings keeps the existing validation message for removing the last RPC URL.

## Source verification

- Vitest with Vite environment files disabled: 23 files passed, 320 tests passed.
- ESLint passed for Explore, API, the Cluster settings screen and the wallet formatter. Prettier passed for all changed source files.
- Full typecheck in the Explore checkout encountered pre-existing missing Expo modules and stale typed routes. Verify the combined candidate in a checkout with the existing, complete workspace dependencies.
- Anti-slop pre-flight: the company detail remains the focal point, and the fixes add no gradients, color accents or card wrappers. The category control keeps the existing underline with 48 dp targets and the accessibility selected state. Check target behavior, large text and screen appearance on Android.

This candidate has no new dependencies. On-device verification must still cover the first tap with the keyboard open, assets with and without stories, and a refresh in airplane mode with safe copy and recovery.
