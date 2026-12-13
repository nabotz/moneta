# Jar and Buy review UI polish

13 December 2026 WIB. Android API 36 on `emulator-5582` at 1080 × 2400 and 420 dpi. The comparison uses the installed Android dev client and production-mode, minified JavaScript bundles from `f8db3cd` and `ece761c`. Metro served each bundle with `--clear --dev-client --no-dev --minify` and dotenv loading disabled. The installed native APK matched the widget lane build by SHA-256.

The Demo plan uses a $5 Wednesday save with Apple at 90% and Tesla at 10%. The shared emulator already held confirmed Demo receipts for the current week. Both QA bundles used isolated Jar plan storage and omitted the prior Demo occurrence IDs from the in-memory receipt view so the existing holdings could support a new review. The normal purchase ledger stayed intact. Market data came from the production Moneta proxy. The temporary QA changes are absent from the committed source.

## Captures

| Surface    | Appearance and Android font scale | Before                                                                         | After                                                                        |
| ---------- | --------------------------------- | ------------------------------------------------------------------------------ | ---------------------------------------------------------------------------- |
| Jar        | Dark 1.0                          | [Top](before-jar-dark-100.png), [mix and recap](before-jar-dark-100-mix.png)   | [Top](after-jar-dark-100.png), [mix and recap](after-jar-dark-100-mix.png)   |
| Jar        | Dark 2.0                          | [Top](before-jar-dark-200.png), [mix](before-jar-dark-200-mix.png)             | [Top](after-jar-dark-200.png), [mix](after-jar-dark-200-mix.png)             |
| Jar        | Light 1.0                         | [Top](before-jar-light-100.png), [mix and recap](before-jar-light-100-mix.png) | [Top](after-jar-light-100.png), [mix and recap](after-jar-light-100-mix.png) |
| Jar        | Light 2.0                         | [Top](before-jar-light-200.png), [mix](before-jar-light-200-mix.png)           | [Top](after-jar-light-200.png), [mix](after-jar-light-200-mix.png)           |
| Buy review | Dark 1.0                          | [Top](before-buy-dark-100.png), [mix](before-buy-dark-100-mix.png)             | [Top](after-buy-dark-100.png), [mix](after-buy-dark-100-mix.png)             |
| Buy review | Dark 2.0                          | [Top](before-buy-dark-200.png), [mix](before-buy-dark-200-mix.png)             | [Top](after-buy-dark-200.png), [mix](after-buy-dark-200-mix.png)             |
| Buy review | Light 1.0                         | [Top](before-buy-light-100.png), [mix](before-buy-light-100-mix.png)           | [Top](after-buy-light-100.png), [mix](after-buy-light-100-mix.png)           |
| Buy review | Light 2.0                         | [Top](before-buy-light-200.png), [mix](before-buy-light-200-mix.png)           | [Top](after-buy-light-200.png), [mix](after-buy-light-200-mix.png)           |

## Android review

Jar groups use spacing through the next-save summary, Your mix, This week and the wallet controls. In Buy review, the read-only amount, estimate and action footer sit on the page. The editable amount keeps its input border. Review demo amount showed the simulated holding, CoinGecko token price and separate Sign Demo message action. QA stopped at that action.

At 420 dpi the rendered target ticks measured 8 × 42 pixels, about 3 × 16 dp. Each crossed the center of the 6 dp rail at its target. The gold action token rendered `#E9B44C` in Dark and `#B47D14` in Light. Android's accessibility tree exposed all four amounts and targets. For example, Apple read `Current mix, 66%, target 90%` and Tesla read `After this save, 25%, target 10%`. The emulator had no TalkBack package, so the check used the accessibility tree.

### Anti-slop pre-flight

1. The Jar balance and company ring anchor Jar. The reserved amount and Apple and Tesla shares anchor the $5 review.
2. The Scan scrim remains the app's one gradient. Gold is the action accent, and the ring uses the companies' own mark colors. The two screens use plain groups for static content.
3. The legend still reads “Gold marks each target share.” The changes introduce no visible uppercase labels, punctuation dividers or emoji.
4. Muted text measures 5.86:1 on the Dark page and 6.32:1 on the Light page. The gold action label measures 10.46:1 and 5.55:1 respectively. The existing actions meet the 44 dp touch minimum.
5. At 25% screenshot scale the Jar ring, company rows and paired review rails remain identifiable. At font scale 2.0 both comparison columns, the company names and the legend remain readable in the scrolled review.

## Mobile checks

```text
npm test -- apps/mobile
Test Files  24 passed (24)
     Tests  247 passed (247)

npm exec --workspace @moneta/mobile -- tsc --noEmit
Exit 0, no diagnostics.

EXPO_NO_DOTENV=1 npm run lint:check --workspace @moneta/mobile
Exit 0, no diagnostics.

Prettier and Git whitespace checks passed for the changed mobile files.
```

The 13 December owner decision is in [DECISIONS.md](../../../DECISIONS.md). No dependencies were added.

The emulator returned to font scale 1.0 and its original Android night-mode setting. The QA stores and port reversal were removed, and Metro on port 8096 was stopped.

## Remaining dividers

These are the source locations for the app's remaining dividing rules.

- Settings rows [`settings-feature-entry.tsx:27`](../../../../apps/mobile/src/features/settings/settings-feature-entry.tsx#L27), [`settings-feature-entry.tsx:44`](../../../../apps/mobile/src/features/settings/settings-feature-entry.tsx#L44) and [`network.tsx:39`](../../../../apps/mobile/src/app/settings/network.tsx#L39).
- Explore Companies heading and rows [`explore-feature-entry.tsx:139`](../../../../apps/mobile/src/features/explore/ui/explore-feature-entry.tsx#L139), [`explore-feature-entry.tsx:227`](../../../../apps/mobile/src/features/explore/ui/explore-feature-entry.tsx#L227).
- Explore asset news, footer, fund overview and token facts [`explore-asset-screen.tsx:208`](../../../../apps/mobile/src/features/explore/ui/explore-asset-screen.tsx#L208), [`explore-asset-screen.tsx:251`](../../../../apps/mobile/src/features/explore/ui/explore-asset-screen.tsx#L251), [`explore-asset-screen.tsx:301`](../../../../apps/mobile/src/features/explore/ui/explore-asset-screen.tsx#L301), [`explore-asset-screen.tsx:404`](../../../../apps/mobile/src/features/explore/ui/explore-asset-screen.tsx#L404).
- Explore loading rows, empty chart and shared action footer [`shell-ui-list-skeleton.tsx:13`](../../../../apps/mobile/src/features/shell/ui/shell-ui-list-skeleton.tsx#L13), [`explore-ui-chart.tsx:26`](../../../../apps/mobile/src/features/explore/ui/explore-ui-chart.tsx#L26), [`explore-ui-atoms.tsx:121`](../../../../apps/mobile/src/features/explore/ui/explore-ui-atoms.tsx#L121).
- Scan results row, fallback row and footer [`scan-ui-result-row.tsx:32`](../../../../apps/mobile/src/features/scan/ui/scan-ui-result-row.tsx#L32), [`scan-ui-result-fallback.tsx:42`](../../../../apps/mobile/src/features/scan/ui/scan-ui-result-fallback.tsx#L42), [`scan-ui-results.tsx:106`](../../../../apps/mobile/src/features/scan/ui/scan-ui-results.tsx#L106).
- Jar plan editor target rows [`jar-plan-editor.tsx:220`](../../../../apps/mobile/src/features/jar/ui/jar-plan-editor.tsx#L220).
- Purchase confirmation and receipt footers and the receipt's gold rule [`buy-feature-entry.tsx:318`](../../../../apps/mobile/src/features/buy/ui/buy-feature-entry.tsx#L318), [`buy-feature-entry.tsx:423`](../../../../apps/mobile/src/features/buy/ui/buy-feature-entry.tsx#L423), [`buy-feature-entry.tsx:462`](../../../../apps/mobile/src/features/buy/ui/buy-feature-entry.tsx#L462). Both use the ruled row style at [`buy-ui.tsx:60`](../../../../apps/mobile/src/features/buy/ui/buy-ui.tsx#L60).
- Launcher widget section and quote dividers, including the picker preview [`moneta_widget.xml:79`](../../../../apps/mobile/modules/moneta-widget/android/src/main/res/layout/moneta_widget.xml#L79), [`moneta_widget_gap.xml:8`](../../../../apps/mobile/modules/moneta-widget/android/src/main/res/layout/moneta_widget_gap.xml#L8), [`moneta_widget_preview.xml:20`](../../../../apps/mobile/modules/moneta-widget/android/src/main/res/layout/moneta_widget_preview.xml#L20).
