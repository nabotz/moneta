# Moneta v4 Android evidence matrix

The approved `c28695d` debug client ran on `emulator-5582` (`Moneta_T1_API36`, Android 36, 1080 × 2400 px, 420 dpi, gesture navigation). Screens affected by `1c49e3d` were recaptured after reloading Metro or installing the rebuilt widget APK. Theme was selected in Moneta Settings; Android's `font_scale` was read back as 1.0 or 2.0 for each group.

The app used bundled market fixtures and the Demo network. Fake Wallet signed the Apple purchases; no funds moved and no transactions were broadcast. The amounts and Jar totals vary because each capture group added a simulated purchase. The Scan camera shows the emulator's virtual feed, and Scan results show the bundled sample. Nvidia has fixture chart data; QQQ shows the fund overview without historical prices.

## App

| Screen | Dark 100% | Dark 200% | Light 100% | Light 200% |
| --- | --- | --- | --- | --- |
| Explore | [PNG](dark-100/explore.png) | [PNG](dark-200/explore.png) | [PNG](light-100/explore.png) | [PNG](light-200/explore.png) |
| Search | [PNG](dark-100/search.png) | [PNG](dark-200/search.png) | [PNG](light-100/search.png) | [PNG](light-200/search.png) |
| Company detail | [PNG](dark-100/company-detail.png) | [PNG](dark-200/company-detail.png) | [PNG](light-100/company-detail.png) | [PNG](light-200/company-detail.png) |
| ETF detail | [PNG](dark-100/etf-detail.png) | [PNG](dark-200/etf-detail.png) | [PNG](light-100/etf-detail.png) | [PNG](light-200/etf-detail.png) |
| Scan camera | [PNG](dark-100/scan-camera.png) | [PNG](dark-200/scan-camera.png) | [PNG](light-100/scan-camera.png) | [PNG](light-200/scan-camera.png) |
| Scan results | [PNG](dark-100/scan-results.png) | [PNG](dark-200/scan-results.png) | [PNG](light-100/scan-results.png) | [PNG](light-200/scan-results.png) |
| Buy review | [PNG](dark-100/buy-review.png) | [PNG](dark-200/buy-review.png) | [PNG](light-100/buy-review.png) | [PNG](light-200/buy-review.png) |
| Success | [PNG](dark-100/success.png) | [PNG](dark-200/success.png) | [PNG](light-100/success.png) | [PNG](light-200/success.png) |
| Receipt | [PNG](dark-100/receipt.png) | [PNG](dark-200/receipt.png) | [PNG](light-100/receipt.png) | [PNG](light-200/receipt.png) |
| Jar | [PNG](dark-100/jar.png) | [PNG](dark-200/jar.png) | [PNG](light-100/jar.png) | [PNG](light-200/jar.png) |
| Plan editor | [PNG](dark-100/plan-editor.png) | [PNG](dark-200/plan-editor.png) | [PNG](light-100/plan-editor.png) | [PNG](light-200/plan-editor.png) |
| Recap | [PNG](dark-100/recap.png) | [PNG](dark-200/recap.png) | [PNG](light-100/recap.png) | [PNG](light-200/recap.png) |
| Settings | [PNG](dark-100/settings.png) | [PNG](dark-200/settings.png) | [PNG](light-100/settings.png) | [PNG](light-200/settings.png) |
| Introduction | [PNG](dark-100/introduction.png) | [PNG](dark-200/introduction.png) | [PNG](light-100/introduction.png) | [PNG](light-200/introduction.png) |
| Wallet connect | [PNG](dark-100/wallet-connect.png) | [PNG](dark-200/wallet-connect.png) | [PNG](light-100/wallet-connect.png) | [PNG](light-200/wallet-connect.png) |

## Launcher widget

The widget uses the same charcoal surface in both themes. These captures show a completed weekly save. Launcher3 resized 2 × 2 to 4 × 2 by gesture but snapped a height reduction back to two rows. To exercise the real 4 × 1 RemoteViews, the Moneta widget's launcher row was temporarily set to one row and Launcher3 was restarted. The widget was restored to 2 × 2 after capture.

| Size | 100% | 200% |
| --- | --- | --- |
| 2 × 2 | [PNG](widget/2x2-100.png) | [PNG](widget/2x2-200.png) |
| 4 × 2 | [PNG](widget/4x2-100.png) | [PNG](widget/4x2-200.png) |
| 4 × 1 | [PNG](widget/4x1-100.png) | [PNG](widget/4x1-200.png) |

## Findings

| Status | Screen and finding |
| --- | --- |
| Fixed | [Introduction and Wallet Connect](../../../../../apps/mobile/src/features/wallet/ui/welcome.tsx#L21-L25): at 200%, the decorative orbit pushed the final introduction copy and the wallet network and funds disclosures below the footer's fold. The orbit now shrinks as text scales, leaving the full copy visible in both themes. |
| Fixed | [Scan camera](../../../../../apps/mobile/src/features/scan/ui/scan-ui-camera.tsx#L71-L75): Light theme drew dark Android status indicators on the dark camera surface at both scales. Scan now uses light indicators while focused. |
| Fixed | [2 × 2 widget and picker](../../../../../apps/mobile/modules/moneta-widget/android/src/main/res/values/moneta_widget.xml#L53-L58): at 200%, the completed square truncated `$5.25`. The full amount now fits in both the pinned widget and picker, without changing body text scaling. |
| Scroll needed at 200% | [Explore list](../../../../../apps/mobile/src/features/explore/ui/explore-feature-entry.tsx#L204), [asset details](../../../../../apps/mobile/src/features/explore/ui/explore-asset-screen.tsx#L132-L139), [Scan results](../../../../../apps/mobile/src/features/scan/ui/scan-ui-results.tsx#L98-L117), [receipt](../../../../../apps/mobile/src/features/buy/ui/receipt.tsx#L118-L121), and [plan editor](../../../../../apps/mobile/src/features/jar/ui/jar-plan-editor.tsx#L240-L260): the initial viewport can cut through content at its bottom edge. Scroll to read the following lines. Lower Jar and recap rows also require scrolling. |
| Launcher, not Moneta | The Gallery icon label truncates to `Gall…` at 200%. |
| Fixed | During the matrix, an Android font-scale change detached the plan editor's native dialog. The app's `AndroidRuntime` crash stack went from `SurfaceMountingManager.onViewStateDeleted` through `ReactModalHostView.dismiss` to `Dialog.dismissDialog` (`DecorView … not attached to window manager`). Isolated attempts did not repeat the crash, and `725b60d` did not crash with its inline editor. The [plan editor](../../../../../apps/mobile/src/features/jar/ui/jar-plan-editor.tsx) and picker now render in the activity's view hierarchy, without changing Android configuration flags. |

## Verification

- `npx vitest run`: 486 passed across 43 files. Mobile TypeScript, Expo lint and Prettier checks passed.
- `:app:assembleDebug`: passed; the rebuilt APK installed in place on the same emulator.
- Inspected all four appearance and font-scale groups and the launcher matrix. Quarter-scale silhouettes distinguish the camera, price chart, Jar ring, purchase amount and welcome screens. Gold action colors are unchanged.
- At Light 200%, scrolled to Walmart, Nvidia's news, QQQ sector allocation, Micron in Scan results, Jar activity, the plan's company search and recap's Last payment. Verified Android status icons return to dark when leaving the camera for Light Explore.
- After the editor fix, changed the font scale from 1.0 to 2.0 with the editor open in Dark, Light, and after opening Jar from the pinned widget. In all three cases, the process stayed alive and the editor heading grew from 90 to 110 pixels when reopened after activity recreation. Android Back returned from the picker and schedule to the mix, then to Jar. The widget Buy link returned to Jar for an already-completed week.
