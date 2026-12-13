# Android QA for the Jar ring and gold actions

13 December 2026 WIB. Moneta debug client on Android API 36 (`Moneta_T1_API36`, `emulator-5582`), using the production Moneta proxy and the connected Fake Wallet in Demo. Metro was started with `--clear` after the percentage change, with dotenv loading disabled.

## Screenshots

| State or action                                     | Evidence                                                                                                       |
| --------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Jar with two simulated holdings, Dark, default text | [Tesla 51%, Apple 49%, and Save $5.25 now](01-jar-dark.png)                                                    |
| Same Jar at Android font scale 2.0                  | [Ring and save action](02-jar-200-percent.png), [scrolled mix with both companies](03-jar-200-percent-mix.png) |
| Same Jar in Light, default text                     | [Light ring and gold action](04-jar-light.png)                                                                 |
| Empty Jar with the wallet still connected           | [Neutral ring and setup action](05-jar-empty.png)                                                              |
| Jar with a plan before its first save               | [Muted Apple 90% and Tesla 10% arcs, $0.00 total, and Save $5.00 now](06-jar-planned-mix.png)                  |
| Asset detail                                        | [Buy $5 of Apple](07-asset-detail-buy.png)                                                                     |
| Scan footer                                         | [Review $5 demo buy of Apple](08-scan-demo-buy.png)                                                            |
| Demo amount                                         | [Review demo amount](09-review-demo-amount.png)                                                                |
| Demo preview                                        | [Sign Demo message](10-sign-demo-message.png)                                                                  |

Android’s accessibility tree exposed “Jar total $9.81, simulated. Mix: Tesla 51%, Apple 49%.” at both font settings and in Light. The preview exposed “Jar total $0.00, simulated. Planned mix: Apple 90%, Tesla 10%.” The total fits inside the fixed ring, and the enlarged mix and save text remain reachable by scrolling at 200%. The original Demo holdings and plan, font scale, Dark theme and network were restored.

The saved Scan result was opened with airplane mode on, Wi-Fi and mobile data off, and no default network. Connectivity was restored after the bundled Apple result rendered. The Buy flow ended at the **Sign Demo message** button, before any wallet request.

## Light-mode contrast review

The updated captures use the same production-proxy debug client after a fresh Metro start with `--clear`. Pixel sampling confirmed the Light rest fill on [Jar Save now](04-jar-light.png), [asset Buy](11-light-asset-buy.png), [the saved Scan footer](12-light-scan-buy.png), [Review demo amount](13-light-review-demo-amount.png) and [Sign Demo message](14-light-sign-demo-message.png). Clearing the amount returned the review button to its [disabled neutral style](15-light-disabled-review.png). Holding the enabled button used the [pressed gold fill](16-light-pressed-review.png).

| Light state | Fill      | To the white page `#ffffff` | To the Jar card `#f4f4f5` | To the label `#0a0a0b` |
| ----------- | --------- | --------------------------- | ------------------------- | ---------------------- |
| Rest        | `#b47d14` | 3.57:1                      | 3.25:1                    | 5.55:1                 |
| Pressed     | `#a87512` | 4.02:1                      | 3.66:1                    | 4.92:1                 |

Both Light fills meet the 3:1 control and 4.5:1 label thresholds. The Dark gold label contrast is 10.46:1 at rest and 8.44:1 when pressed. Disabled actions use the existing neutral styles, including the neutral spinner when a Shell action is busy. Connectivity and Dark mode were restored after capture.

## Jar preview review

Regression tests verify that a ready or stale empty holdings read previews the plan. The ring uses a plain track while holdings are loading, unavailable or in error. Its accessibility label omits mix percentages in those states. A fresh Android build of the JavaScript bundle confirmed the [populated Light Jar](04-jar-light.png) still shows both holdings, their shares and the gold save action.

## Anti-slop pre-flight

1. The Jar’s focal point is the balance in a ring shaped by the companies’ shares. The two dark-screen arcs, the muted before-save preview and the neutral empty track read distinctly at 25% scale.
2. The Scan camera scrim is the app’s sole gradient. Gold is the single action accent. The owner-approved company colors encode the mix. The populated and planned Jar each use one Next save card, and the mix is a plain list with hairlines.
3. Visible copy on the changed screens uses sentence case and plain verbs. The copy scan found zero em dashes, middle-dot metadata or emoji in the changed screen components. Company tickers and chart ranges retain their conventional uppercase forms. The app shows CoinGecko attribution on market-data screens.
4. The muted text colors measure at least 5.45:1 on their Jar surfaces. Gold and label contrast is measured above. The checked gold action targets are 48dp or taller, and Edit plan is 44dp. The plan shares are available as text as well as color.
5. At 25% scale the Jar still reads top to bottom as a company mix around the total, followed by one save action and company rows. The Apple photo and tag lead Scan. No motion was added to the Jar ring.

## Checks

- `npm test` returned `Test Files 33 passed (33)` and `Tests 374 passed (374)`, including the whole-percent formatter and six ring-state tests.
- `npm exec --workspace @moneta/mobile -- tsc --noEmit` and `npm run lint:check --workspace @moneta/mobile` exited 0.
- `prettier --check` passed for the changed mobile source and QA Markdown. It flagged the existing decision log table formatting. The decision log changes only add decision rows.
- `git diff --check` exited 0.

No dependencies were added. The [signed reminder follow-up](../../T13/signed-f8f3054/release-runtime.md#sunday-reminder-investigation) records the separate scheduler investigation.
