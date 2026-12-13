# Moneta v4 Android comparison

14 December 2026 WIB. **Keep Explore, Jar and Buy review.** Two low-severity text regressions at 320 dp need follow-up. The sample prices, simulated amounts, reservation and approval step agreed across both revisions. This is an emulator QA recommendation.

| Screen | Call | What changed on the device |
| --- | --- | --- |
| Explore | Keep | The wallet balance and schedule are visible together. [Hide balance](after/dark-100-hidden.png) conceals both. At 100% two movers fit and [a horizontal swipe reveals Apple](after/light-100-explore-more.png). At 200% all three stack. Nvidia is the only fixture with a weekly series. |
| Jar | Keep | The $10 total fits inside the ring at 100% and moves above it at 200%. [Tapping Nvidia](after/light-100-jar-focus.png) highlights the matching row and shows $5 and 50%. Tapping the centre brings back the total. At 200% the two rows stack and Continue moves below the fold. One scroll exposes the action at 411 dp. The [credit and recap](after/light-100-jar-credit.png) remain reachable. |
| Buy review | Keep | The $5 Apple save projects Apple from 50% to 67% and Nvidia from 50% to 33% against targets of 90% and 10%. The new bars show each projection and label the target. The reviewed quantity stays 0.01438807 AAPL at $347.51. USDC remains selected when SKR is unavailable. The disclosure and credit scroll into view above the separate Sign Demo message button. |

## Capture matrix

The before bundle is main `711b784`. The after bundle is `99512ec`, including merge `c663c25` (parents `be3576f` and `711b784`) and the subsequent secondary-button typography commit. Both used the same debug APK, native tabs, Android gesture navigation and Moneta appearance controls. Buy captures show the prepared review before wallet approval. Details and mix links show scroll positions on that review.

| Appearance and font | Revision | Explore | Jar | Buy review |
| --- | --- | --- | --- | --- |
| Dark 100% | before | [Top](before/dark-100-explore.png) | [Top](before/dark-100-jar.png) | [Top](before/dark-100-buy.png) / [details](before/dark-100-buy-end.png) |
| Dark 100% | after | [Top](after/dark-100-explore.png) | [Top](after/dark-100-jar.png) | [Top](after/dark-100-buy.png) / [details](after/dark-100-buy-end.png) |
| Dark 200% | before | [Top](before/dark-200-explore.png) | [Top](before/dark-200-jar.png) | [Top](before/dark-200-buy.png) / [mix](before/dark-200-buy-mix.png) / [details](before/dark-200-buy-end.png) |
| Dark 200% | after | [Top](after/dark-200-explore.png) / [list](after/dark-200-explore-list.png) | [Top](after/dark-200-jar.png) / [save](after/dark-200-jar-save.png) | [Top](after/dark-200-buy.png) / [mix](after/dark-200-buy-mix.png) / [details](after/dark-200-buy-end.png) |
| Light 100% | before | [Top](before/light-100-explore.png) | [Top](before/light-100-jar.png) | [Top](before/light-100-buy.png) / [details](before/light-100-buy-end.png) |
| Light 100% | after | [Top](after/light-100-explore.png) | [Top](after/light-100-jar.png) | [Top](after/light-100-buy.png) / [details](after/light-100-buy-end.png) |
| Light 200% | before | [Top](before/light-200-explore.png) | [Top](before/light-200-jar.png) | [Top](before/light-200-buy.png) / [mix](before/light-200-buy-mix.png) / [details](before/light-200-buy-end.png) |
| Light 200% | after | [Top](after/light-200-explore.png) / [list](after/light-200-explore-list.png) | [Top](after/light-200-jar.png) / [save](after/light-200-jar-save.png) | [Top](after/light-200-buy.png) / [mix](after/light-200-buy-mix.png) / [details](after/light-200-buy-end.png) |

## Narrow-screen findings

At 320 dp, Dark, 200% text, two strings that fit on main end in ellipses on v4. Both fit in the 411 dp matrix. No app source was edited during this QA pass.

- **Explore, low severity.** [Before](before/narrow-200-explore.png) and [after](after/narrow-200-explore.png). The search hint stops at “Search compani…”. The field retains its accessible name. The wallet suffix also wraps onto a second line. See [explore-feature-entry.tsx:72–80](../../../apps/mobile/src/features/explore/ui/explore-feature-entry.tsx#L72) and [explore-jar-summary.tsx:41](../../../apps/mobile/src/features/explore/ui/explore-jar-summary.tsx#L41).
- **Buy review, low severity.** [Before](before/narrow-200-buy.png) and [after](after/narrow-200-buy.png). The centred title drops “buy” from “Review demo buy”. The [Demo explanation](after/narrow-200-buy-middle.png), [allocation rows](after/narrow-200-buy-mix.png), [price, disclosure, credit and wrapped action](after/narrow-200-buy-end.png) are readable on scroll. See [buy-feature-entry.tsx:34](../../../apps/mobile/src/features/buy/ui/buy-feature-entry.tsx#L34) and [line 117](../../../apps/mobile/src/features/buy/ui/buy-feature-entry.tsx#L117).
- **Jar.** [Before](before/narrow-200-jar.png) and [after](after/narrow-200-jar.png). The [baseline action](before/narrow-200-jar-save.png) and [v4 action](after/narrow-200-jar-save.png) both wrap. The v4 action comes after the [full legend](after/narrow-200-jar-mix.png), requiring more scrolling. No overlap or lost amount was observed.

## Reproduction and checks

- One API 36 x86_64 emulator, `emulator-5582`, 1080 × 2400 at 420 dpi (about 411 dp). The narrow check used 540 dpi. The APK installed with an in-place update matched the locally built file by SHA-256, `98a3acda7a32ccebdf8ccaf9501a459d0d6725291a67f017798c870a5beeb97b`. Only the isolated rebuild and fresh captures after the emulator restart are used here.
- Moneta used the shared sample catalog and Demo network. Two [Fake Wallet message approvals](setup/fake-demo.png) created $5 each of simulated Apple and Nvidia holdings. [The $5 weekly plan](setup/ready.png) was opened once and resumed for all comparisons. The weekly save remains unsigned. No funds moved and no transaction signature exists.
- [Retry on device](after/dark-100-retry.png) was exercised with an unlisted sample asset. Review remained disabled after tapping Retry. [BuyQuoteRetry](../../../apps/mobile/src/features/buy/ui/buy-feature-entry.tsx#L218) calls the retry handler and [review and submit](../../../apps/mobile/src/features/buy/ui/buy-feature-entry.tsx#L319) require a ready quote. The [15-second deadline](../../../apps/mobile/src/features/api/util/market-deadline.ts#L3), stalled body, late response, manual retry, stale price and submit checks passed in [automated tests](../../../apps/mobile/src/features/buy/buy-quote.test.ts#L38). The local execution policy blocked starting Metro with a delayed test endpoint. No on-device timeout duration was measured.
- Design preflight at quarter scale showed distinct focal points in the balance, allocation ring and payment amount. Gold marks the action. Explore has three tappable mover tiles, Jar has a plain legend, and Buy has two grouped panels. The v4 [chart wash](../../../apps/mobile/src/features/explore/ui/explore-home-highlights.tsx#L147) and [ring shading](../../../apps/mobile/src/features/jar/ui/jar-ui-ring.tsx#L89) exceed the older one-gradient rule alongside the Scan scrim. Both treatments appear in the approved Balance plan. The changed screens had no em dashes, middle-dot strings, emoji or uppercase prose labels in the copy scan.
- Checked text pairs meet 4.5:1. Muted text on panels measures 5.16:1 Dark and 5.75:1 Light. Action labels measure 10.46:1 Dark and 5.55:1 Light at rest. The checked balance toggle, search, movers, legend rows, Retry, credit and primary actions have minimum dimensions of at least 44 dp in their tap direction. This pass did not cover TalkBack, a physical Seeker, live quotes, Mainnet or a release-signed install.

### Check output

```text
vitest run apps/mobile
Test Files  26 passed (26)
Tests       278 passed (278)

vitest run apps/mobile/src/features/buy/buy-quote.test.ts
Tests       14 passed (14), included in the 278

tsc --noEmit -p apps/mobile              exit 0
npm run lint:check --workspace @moneta/mobile       exit 0
npm run format:check --workspace @moneta/mobile     exit 0
All matched files use Prettier code style!

:app:assembleDebug
BUILD SUCCESSFUL in 1m 21s
604 actionable tasks: 33 executed, 571 up-to-date
```

The build used the existing short junction, SDK CMake 3.31.6 and a temporary Gradle heap override. No dependency or build workaround was committed.
