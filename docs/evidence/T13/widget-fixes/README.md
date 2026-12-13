# Jar widget credit and font-size transition

13 December 2026 WIB. Branch `nabotz/widget-fixes` starts from the Task W merge `3cbe1cb`.

## Before

- At 200% Android text size, the 4 × 2 launcher tile ran out of vertical space before the CoinGecko credit. The quote columns and the Save now action were visible. [Original T14 observation](../../T14/README.md#android-qa)
- With the Buy review open, changing the font size and immediately tapping the widget sent the app to Explore. The Expo Router development warning showed a `NAVIGATE` action for `__root` with the widget Buy route in its payload. [Original Android capture](../../T14/05-widget-font-change-warning.png)

## Changes

- The widget places the credit in a full-width wrapping line above the price timestamp. The footer reserves its height before the weighted area for the header and quotes. Smaller gaps and font padding leave more room for the system text scale. Single-line quote fields can use a smaller font when they run out of width.
- Expo prebuild adds `fontScale` to MainActivity's existing configuration flags. The old manifest let a font-size change recreate the single-task activity. Its generated `MainActivity` calls `super.onCreate(null)`, so the navigator can remount as Expo Router receives the widget's `ACTION_VIEW` event. Keeping MainActivity mounted removes that recreation window. React Native handles the configuration update and refreshes its reported font scale on resume. [Android configuration changes](https://developer.android.com/guide/topics/manifest/activity-element.html#config)

## Verification

| Check                               | Result                                       |
| ----------------------------------- | -------------------------------------------- |
| Vitest                              | 392 tests passed across 35 files             |
| Mobile typecheck                    | Passed                                       |
| Expo lint                           | Passed                                       |
| Prettier                            | App configuration and evidence README passed |
| Git whitespace                      | Passed                                       |
| Expo prebuild                       | Passed. Merged manifest contains `fontScale` |
| Android x86_64 debug build          | Passed in 5m 6s                              |
| Android debug widget                | Blocked by ADB and Metro                     |
| Android debug navigation transition | Blocked by ADB and Metro                     |

The local debug APK is `apps/mobile/android/app/build/outputs/apk/debug/app-debug.apk`. SHA-256 is `30aaa2fab3ae062eaa24735a36cce5f86bb292cd43f48f1ffe05e8013a05cb1a`. ADB accepted TCP connections but failed to answer `host:version` and device commands. The command runner also rejected the production-proxy Metro start with `blocked by policy`. The patched APK has not been installed. Device verification still needs the 4 × 2 tile in both system themes at 100% and 200%, and a widget tap during the font-size transition with Buy review open.

The decision log keeps its existing table format, which Prettier also flags at the base commit. The debug build compiled both changed Android resources. No packages were added.

## Anti-slop pre-flight

1. The next contribution and the quoted companies are the tile's focal elements. The credit remains part of the footer.
2. The widget keeps one gold action and adds no gradients or card wrappers.
3. English strings use the existing wording, including **Powered by CoinGecko API**.
4. Muted text remains the existing AA-contrast token on the charcoal background. The Save now container is at least 48 dp tall.
5. The 25% screenshot check and verification at both system text sizes are pending.
