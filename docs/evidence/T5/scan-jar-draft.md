# Scan to Jar draft

On a Scan result with eligible companies, **Open a Jar draft** opens the existing **Review suggested mix** action in Jar. The user can edit the suggested mix and save it explicitly. The route carries only catalog IDs and weights. The existing Demo buy remains the primary action when available.

Scan requires confidence of at least 0.50, a positive buyable Scan quote and an eligible listing in the non-stale catalog. Repeated catalog IDs contribute one target. The initial mix splits 10,000 basis points as evenly as possible and assigns leftover points in confidence order. Theme fallbacks stay on the Explore path.

## Android QA

API 36, existing Moneta debug dev client, bundled Scan and catalog fixtures, and an already connected Fake Wallet on an isolated emulator.

| Check | Result |
|---|---|
| Sample result | **Open a Jar draft** and the existing **Review $5 demo buy of Apple** were both visible. The result showed the sample label and CoinGecko credit. [Scan result](scan-jar-draft-results.png) |
| Open and review | Opening Jar left the prior plan in place. **Review suggested mix** showed Apple 33.34%, Broadcom 33.33% and Micron Technology 33.33%. The editor showed **Data by CoinGecko API** once. [Draft](scan-jar-draft-review.png) |
| Cancel and reopen | Cancel left the 90% Apple and 10% Tesla targets intact. The same Scan result opened the proposal again. [Plan after cancel](scan-jar-draft-cancel.png) |
| Save and reopen | **Save plan, $5.25 a week** updated the targets and kept the weekly amount. The same Scan result could be opened again after saving. |
| Large text | At font scale 2.0, the draft action remained usable and both footer actions fit above the tabs. The draft action measured at least 48 dp high. [Large text](scan-jar-draft-large-text.png) |

No live Scan, signed APK, transaction or wallet signature was needed for this handoff check.

## Checks

```text
Vitest: 31 files passed, 359 tests passed
Mobile and shared TypeScript: passed
Expo lint: passed
Changed app source Prettier and git diff --check: passed
```

The scan route tests verify duplicate IDs, an exact 10,000-basis-point split, the match-confidence boundary, missing or unbuyable quotes, unavailable listings and a theme fallback.

## Design pre-flight

The actual photo remains the focal point. The result retains the existing neutral surfaces, one gold accent and plain company rows. The new action uses the shared button treatment and reduced-motion behavior. The draft uses the existing editor, and the attribution uses the shared caption style. New copy uses plain verbs and sentence case. At reduced image scale, the photo and ticker tags still identify the Scan result.

The change is limited to the Scan handoff, its tests and the Jar route consumer. It adds no dependencies. Live recognition, a signed APK and a physical Seeker run remain separate verification steps.
