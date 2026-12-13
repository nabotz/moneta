# Jar widget credit and font-size transition

13 December 2026 WIB. Branch `nabotz/widget-fixes` starts from the Task W merge `3cbe1cb`.

## Before

- At 200% Android text size, the old 4 × 2 launcher tile ran out of vertical space before the CoinGecko credit. The header, Save now and both quote columns were visible. Captured before the in-place update on API 36. [100% text](01-before-light-100.png), [200% text](02-before-light-200.png)

## Widget credit

The widget places the credit in a full-width wrapping line above the price timestamp. The footer reserves its height before the weighted area for the header and quotes. Smaller gaps and font padding leave more room for the system text scale. Single-line quote fields can use a smaller font when they run out of width.

## Widget navigation during an Android activity relaunch

1. On the API 36 debug client, use the existing Demo Jar and pin its 4 × 2 launcher widget.
2. At 100% Android text, tap the widget's **Save now** and leave the **Review demo buy** screen open.
3. Set Android text to 200% while Moneta is foregrounded with `adb shell settings put system font_scale 2.0`. Press Home and tap the widget's **Save now** again as soon as it is available.
4. In the original failure Moneta landed on Explore. Expo Router logged overlapping mounts for the deep-link handler at 10:13:22 WIB, then rejected the widget `NAVIGATE` action addressed to `__root` at 10:13:36. The payload retained `/buy?source=widget&mode=demo`. Another widget tap after the UI settled opened the review. [Original Android capture](../../T14/05-widget-font-change-warning.png), [Device log](initial-navigation-warning.txt)

Android recreates the single-task MainActivity for a font-size change. Its generated `MainActivity` calls `super.onCreate(null)`. Expo Router can receive the widget's `ACTION_VIEW` while the handler and navigator are remounting. The device log confirms overlapping mounts and an unhandled action during that transition. [Android configuration changes](https://developer.android.com/guide/topics/manifest/activity-element.html#config)

The pre-freeze candidate defers warm `Save now` links in Expo Router's native intent hook. The pending request survives a navigator remount in the same JS process. The foreground app consumes it once when the active navigator is ready and calls the existing Buy route. A cold launch uses the initial URL. [Expo Router native intents](https://docs.expo.dev/router/advanced/native-intent/)

- Tapped `Save now` on the launcher at 100% text and reached the reserved Demo review for $5.25 of Apple. [Warm review](20-save-now-warm.png)
- Changed the foreground app from 100% to 200% text and dispatched the widget's Android intent immediately. The review opened with large text and the reserved mix. A subsequent launcher tap at 200% opened the same review. The React Native log did not report an unhandled navigation action for those checks. [Review after changing font size](21-save-now-after-font-change.png)
- The automated cases cover both Demo and Mainnet widget modes, repeated delivery, cold-link handling, price-alert links and malformed widget URLs.
- The debug launcher intercepted a cold `moneta://buy` launch before the JS bundle loaded. Check the cold widget entry again on the signed release APK.

## Rejected manifest candidate

`6c4d586` added `fontScale` to prevent recreation. On that APK, changing the font size from 100% to 200% while the application stayed in the foreground left Explore's Stocks text at 48 px high after eight seconds. On Jar, Your mix stayed at 48 px after ten seconds. Both checks kept the same MainActivity and process. Other renders sometimes picked up the new size, so the candidate could not reliably rescale an already settled screen. The rollback restores the original generated manifest. [Explore at 100%](03-explore-100.png), [Explore after switching to 200%](04-explore-candidate-system-200.png), [Jar at 100%](06-jar-100.png), [Jar after switching to 200%](07-jar-candidate-system-200.png)

## Verification of the original layout-only build

The layout-only x86_64 build installed over the existing debug app on `emulator-5582` at 12:32:48 WIB. The Fake Wallet, Demo Jar and pinned widget kept their data. The app used the production proxy through the existing Metro server on port 8094.

### Launcher widget

| Android theme | 100% text                           | 200% text                           |
| ------------- | ----------------------------------- | ----------------------------------- |
| Light         | [Full tile](09-after-light-100.png) | [Full tile](10-after-light-200.png) |
| Dark          | [Full tile](18-after-dark-100.png)  | [Full tile](19-after-dark-200.png)  |

The next contribution, Save now, both quote columns, the complete credit and the timestamp fit in all four captures. [Accessibility bounds](final-widget-bounds.txt)

### Foreground font-size changes

- With Explore in the foreground, switching Android from 100% to 200% grew the Stocks label from 48 to 79 px and stacked the mover cards. Android relaunched the activity in the same process. QA issued no app relaunch. [Explore at 100%](13-final-explore-100.png), [Explore at 200%](14-final-explore-200.png)
- With Jar in the foreground, switching Android from 200% to 100% recreated the activity and reset the route to Explore. Tapping Jar again in the same process showed Your mix at 48 px, down from 79 px at 200%. The label scales after recreation. The Jar route does not remain selected through the change. [Jar at 200%](15-final-jar-200.png), [Route after the change](16-final-post-change-route.png), [Jar at 100%](17-final-jar-100.png)

### Build and checks

| Check                               | Result                                                     |
| ----------------------------------- | ---------------------------------------------------------- |
| Vitest                              | 392 tests passed across 35 files                           |
| Mobile typecheck                    | Passed                                                     |
| Expo lint                           | Passed                                                     |
| Prettier                            | App configuration and evidence README passed               |
| Git whitespace                      | Passed                                                     |
| Expo prebuild                       | Passed. MainActivity uses the baseline configuration flags |
| Android x86_64 debug build          | Passed in 3m 34s                                           |
| Android debug widget                | Four launcher cases passed                                 |
| Android debug navigation transition | Reproduced before the navigation repair                    |

The final local debug APK is `apps/mobile/android/app/build/outputs/apk/debug/app-debug.apk`. SHA-256 is `fde12c037014417b87199bd48113919801278ad7e864464064652f5290228a1f`.

The decision log keeps its existing table format, which Prettier also flags at the base commit. The debug build compiled both changed Android resources. No packages were added.

## Anti-slop pre-flight

1. The next contribution and the quoted companies are the tile's focal elements. The credit remains part of the footer.
2. The widget keeps one Save now action and adds no gradients or card wrappers.
3. English strings use the existing wording, including **Powered by CoinGecko API**.
4. Muted text remains the existing AA-contrast token on the charcoal background. The Save now container is at least 48 dp tall.
5. At 25% screenshot scale the next contribution and quote cells remain distinguishable, with the credit grouped above the timestamp.

## Peacock launcher layout

13 December 2026 WIB. The weekly contribution occupies the full width below the schedule and gold **Save now** action. A hairline separates the contribution from the market row. The native provider inflates one evenly sized column per available quote, up to three. The footer gives the CoinGecko credit its own wrapping line above the timestamp.

| Launcher capture             | Android API 36 debug result                                                |
| ---------------------------- | -------------------------------------------------------------------------- |
| [Before at 100%][widget-old] | Two quote cards occupy the left part of the widget                         |
| [After at 100%][widget-new]  | Two quote columns fill the row, and the weekly amount occupies one line    |
| [After at 200%][widget-big]  | Schedule wraps to two lines. The amount, action, quotes and footer all fit |
| [Three quotes][widget-three] | AAPL, TSLA and NVDA share the row with signed weekly changes               |

[widget-old]: 18-after-dark-100.png
[widget-new]: 22-peacock-launcher-100.png
[widget-big]: 23-peacock-launcher-200.png
[widget-three]: 24-peacock-launcher-three-quotes.png

The screenshots use Demo fixture data. A one-quote fixture occupied the full 718 px content width. The saved-this-week fixture hid **Save now** and kept both quotes. At 200%, tapping **Save now** dispatched `moneta://buy` and opened Jar because the existing Demo plan had already saved for the week. The action and quote tap targets measured at least 126 px tall at 420 dpi, equivalent to 48 dp.

The amount has the largest type. At 25% scale it remains distinct from the prices, with the gold action visible beside the schedule. The layout has one surface, one gold action accent and zero gradients. All English labels remain visible in the 200% capture. The lowest measured text contrast is 5.56:1 for negative changes. Secondary text measures 8.24:1 and the action label measures 10.46:1.

Android `:app:assembleDebug`, mobile `tsc --noEmit` and `expo lint` passed. Vitest reports `37 passed (37)` files and `431 passed (431)` tests. Android resource XML parsing and Git whitespace checks passed. Added dependencies total zero.

## Amount-first launcher layout

13 December 2026 WIB. The owner-approved layout shows the save amount above the company and day, with a gold **Save now** action on the right. Each quote shows the ticker, price and signed seven-day change on one row. Spacing separates the rows. The quote row and its **Source: CoinGecko, 5:07 PM** credit appeared together in the Demo fixture. A fixture with zero quotes hid both even when the snapshot included a source time.

The Android API 36 emulator uses a five-column home grid. The default 4×2 widget occupied 796 × 718 px. Enabling horizontal resize let Launcher3 expand it to 1,003 × 718 px across all five columns under the search bar, including the launcher's regular widget insets.

| Launcher placement                    | 100% Android text                             | 200% Android text                               |
| ------------------------------------- | --------------------------------------------- | ----------------------------------------------- |
| Default 4×2 with two quotes           | [Capture](25-amount-first-4x2-100.png)        | [Capture](30-amount-first-4x2-200.png)          |
| Full launcher width with two quotes   | [Capture](26-amount-first-full-width-100.png) | [Capture](27-amount-first-full-width-200.png)   |
| Full launcher width with three quotes | [Capture](28-amount-first-three-quotes.png)   | [Capture](29-amount-first-three-quotes-200.png) |

At 200%, **Apple on Wednesday** wrapped to two lines. The full **Save now** label, credit and inline quote values stayed visible in each capture. The action measured 335 × 126 px at 420 dpi, meeting the 48 dp minimum. The source includes a timestamp in the device's time format. Cached quotes that are out of date use a spoken stale-data label.

The save amount remains the first element at 25% image scale. The widget uses one peacock surface, one gold action accent, zero gradients and zero divider lines. Secondary text measures 8.24:1. The down and up colors measure 5.56:1 and 8.22:1, and the action label measures 10.46:1.

`npm test -- apps/mobile` passed 249 tests across 25 files. The full suite passed 433 tests across 38 files. Mobile typecheck, Expo lint, Android x86_64 debug assembly, Android resource XML parsing and Git whitespace checks passed. Added dependencies total zero.

## Weekly save wording

13 December 2026 WIB. The Demo fixture shows **Weekly save on Wednesday**, **$5.25**, and **into Apple stock**. The accessibility tree identifies the summary as “Weekly save on Wednesday. $5.25 into Apple stock. Open Jar.” and the action as “Save $5.25 into Apple stock now.” With no snapshot, the Android fallback title and accessibility label both read **Open Jar to plan your weekly save**.

| Full-width launcher fixture | Android text | Evidence                                       |
| --------------------------- | ------------ | ---------------------------------------------- |
| Two quotes                  | 100%         | [Capture](31-weekly-save-full-width-100.png)   |
| Two quotes                  | 200%         | [Capture](32-weekly-save-full-width-200.png)   |
| Three quotes                | 200%         | [Capture](33-weekly-save-three-quotes-200.png) |

The Android API 36 emulator showed the full schedule, amount, investment, action, quote row and credit. At 200%, the schedule used two lines and the amount remained the largest element. The action retained its 126 px height at 420 dpi. The 25% preview kept the amount and gold action visually distinct. The widget uses one surface and zero gradients or divider lines.

Unit coverage includes the scheduled weekday, **Weekly save today** on the plan day, **Weekly save is ready** from the following day or during an existing review, and the investment name for ETFs and baskets. Mobile tests passed 257 cases across 25 files, and the full suite passed 441 cases across 38 files. Mobile typecheck, Expo lint and Android x86_64 debug assembly passed. Added dependencies total zero.
