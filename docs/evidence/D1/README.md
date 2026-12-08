# D1 theme verification

The Android shell and fixture screens use the Moneta v2 palette in `apps/mobile/src/theme/tokens.css` and the Android system typeface. Settings, the tab bar, attribution, fixture lists, and Jar amounts share those styles. The Android work uses the installed T1 dev client and a Metro bundle from the D1 branch. The changes required no new dependencies.

## Android screenshots

- [Scan sample results in light mode](scan-light.png)
- [Explore in light mode](explore-light.png) and [Explore in dark mode](explore-dark.png)
- [Connected Jar in dark mode](jar-dark.png)
- [Appearance settings in dark mode](settings-dark.png)

Checked on the API 36 emulator. Explicit Light used `#FFFFFF` and explicit Dark used `#0C0F14`. With System selected, changing Android night mode switched the app to `#0C0F14`, then back to `#FFFFFF`. The original emulator preference was restored. The fixture Scan returned three companies, Explore showed prices and seven-day changes, and the connected Jar showed two holdings totaling $84.12. All three screens displayed CoinGecko attribution.

## Native tabs follow-up

The API 36 dev client ran the `60683bd` bundle with the Expo Router native tab bar. Scan opened in the middle by default. Android Back from Jar returned to Scan and kept the sample results. Settings opened from the header, and the theme switch immediately updated the native tab background and glyphs. The last Explore row was reachable above the bar after scrolling. The Android system navigation bar followed the OS appearance.

- [Native tabs and Scan in Light](native-tabs-scan-light.png)
- [Native tabs and Explore in Dark](native-tabs-explore-dark.png)
- [Native tabs and connected Jar in Dark](native-tabs-jar-dark.png)

Explore and Jar render static, accessible skeletons while their initial queries are pending. The existing error, retry and empty states remain. The fixture requests completed too quickly to capture a pending-state screenshot. No new dependencies were added.

```text
Mobile tsc --noEmit: exit 0
Mobile npm run lint:check: exit 0
Mobile Prettier check: all files pass
Vitest: 8 files, 115 tests passed
```

## Automated checks

```text
> npm exec --workspace @moneta/mobile -- tsc --noEmit
Exit code 0

> npm run lint:check --workspace @moneta/mobile
> expo lint
Exit code 0

> npx --no-install vitest run packages/shared
Test Files  1 passed (1)
     Tests  8 passed (8)
```

## Design pre-flight

- The fixture Scan has a gold coin in its wordmark. Photo tags are the primary visual for the camera flow, which is scheduled separately.
- No gradient was added. Explore and Scan use plain rows. The connected Jar shows two template surfaces for the wallet account and devnet memo. Price direction uses signed numbers and color.
- Reviewed the fixture and settings copy for em dashes, middle-dot separators, all-caps labels and emoji. Tickers use their official symbols.
- The light-mode gain token is `#0F8242` for a 4.89:1 ratio on white. The secondary text and gain and loss colors pass 4.5:1 on the base background in both themes. Settings, tab, Scan, and retry controls have at least 48 dp targets. The Jar wallet disconnect control has expanded hit bounds.
- Reviewed all five screenshots at 25% scale. Scan opens with Moneta's wordmark, Explore reads as a price list, and Jar puts the amount first. Scan's final photo and tag silhouette awaits T5.

## Penpot

Authorized Penpot in Codex, verified its tool inventory, and created `Moneta` → `Moneta v2 colors` in the connected workspace. Read back both token sets from Penpot after saving. Each set contains nine colors and is bound to its matching appearance theme. The [local token file](../../design/moneta-v2-colors.json) preserves the same values.

The Penpot project also contains `Moneta — D1 Design System & Key Screens` imported from the [Figma export](../../design/README.md). The Scan, Results, Asset, Jar, Explore, and Confirmed boards each render at 360 × 800. Their layer and photo counts match the archive, with 293 editable layers across the six boards. Both older pages are present.

The import reproduced the original square tab icons. Clearing nine wrapper fills in the three TabBar variants fixed all three affected boards through component inheritance. A pixel comparison verified that the render differences were confined to the tab bars. See the [six verified Penpot boards](penpot-v2-boards.png).

Camera, swaps, Jar targets, Explore detail, and native wallet regression testing remain with their feature and integration tasks. The existing wallet connect and memo code was exercised in [T1](../T1/README.md).
