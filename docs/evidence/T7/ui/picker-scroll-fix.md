# T7 Jar company picker scroll fix

Branch `nabotz/t7-jar-ui`, based on `62915a9`. Owner-reported pre-freeze bug 1: the company picker does not scroll on Android and hides later eligible assets.

## What the user sees

In the plan editor, tap `Add a company`. The dropdown lists buyable catalog assets. On Android the list neither scrolls nor fits the screen, and the last eligible assets cannot be added at all, so a mix that needs them cannot be completed.

## Root cause

Two independent defects, both in `features/jar/ui/jar-plan-editor.tsx`.

1. **The list was capped in code.** `available.slice(0, 40)` rendered at most 40 rows. The bundled catalog has 52 buyable assets (`data/catalog.json`, `solana.buyable === true`), so 12 were never rendered: RKLB, DRAM, SNDK, SKHY, SPCX, SPACEX, GLD, SPY, STRC, TTWO, TSLA, DJT. No scroll behaviour could reveal rows that were not in the tree.

2. **The dropdown had no height bound, so there was nothing to scroll.** HeroUI Native `Select.Content` with `presentation="popover"` renders into a portal and is positioned from its own measured height (`use-relative-position.ts`). For `placement="bottom"` the computed style sets `top` and `maxWidth` only, never `maxHeight`. A 40-row list measures roughly 2600 dp; on an 800 dp window `top` clamps to a negative value, so the first rows sit above the screen and the later rows sit below it. The popup is not a scroll container, so the overflow is simply unreachable. Nothing in our tree was scrollable: the dropdown lives in the portal, not in the screen `ScrollView` from `ShellUiPage`.

A third, smaller hazard: the weekly amount `Input` uses `decimal-pad`, and the picker can be opened while that keyboard is up. Without `keyboardShouldPersistTaps`, the first row tap is spent dismissing the keyboard.

## Fix

Minimal, inside the owned Jar UI paths. Targets, weights, weekly plan semantics, save-day row, validation, commit and cancel are untouched.

| File | Change |
|---|---|
| `ui/jar-ui-picker.ts` (new) | `availablePickerOptions(catalog, targets)` returns every buyable, not-yet-selected asset in catalog order, with no cap. `pickerListMaxHeight(windowHeight)` returns a bounded list height: 50 percent of the window, clamped to 200 to 420 dp, with a 200 dp fallback before the window is measured. |
| `ui/jar-plan-editor.tsx` | The row list is wrapped in a `ScrollView` whose `maxHeight` comes from `pickerListMaxHeight(useWindowDimensions().height)` and whose `flexGrow` is pinned to 0 so it keeps its content height under that bound, with `keyboardShouldPersistTaps="handled"` and `accessibilityLabel="Companies you can add"`. `slice(0, 40)` is gone; the option filter now calls `availablePickerOptions`. |
| `ui/jar-ui-picker.test.ts` (new) | 10 tests on the two rules. |

Why bound the list instead of the content: the popup's position is derived from its measured height, so a bounded child makes the measured height correct and the popup lands inside the window, where Android dispatches touches to the `ScrollView`. The library's own portal wrapper (absolute fill, `pointerEvents="box-none"`) exists for exactly this case; its comment notes that a zero-height wrapper breaks native scrolling in the content.

Height choice: 50 percent of the window leaves the trigger and the surrounding form visible, so the user keeps their place. 420 dp caps a tall phone from turning the picker into a full-screen sheet, which would be a redesign. 200 dp is about three rows and keeps short windows usable. `flexGrow: 0` is pinned because React Native's vertical `ScrollView` base style sets `flexGrow: 1`; inside an auto-height popover that has no free space to claim, and pinning it keeps the measured height equal to the content height.

## Checks

Run with Expo dotenv loading disabled (`EXPO_NO_DOTENV=1`); no secret file was opened.

```text
$ npx vitest run apps/mobile/src/features/jar
Test Files  7 passed (7)
     Tests  63 passed (63)

$ npx vitest run
Test Files  22 passed (22)
     Tests  313 passed (313)

$ cd apps/mobile && npx tsc --noEmit
(exit 0, no diagnostics)

$ cd apps/mobile && npx expo lint
(exit 0, no errors, no warnings)

$ cd apps/mobile && npx prettier --check src/features/jar/ui/jar-plan-editor.tsx \
    src/features/jar/ui/jar-ui-picker.ts src/features/jar/ui/jar-ui-picker.test.ts
All matched files use Prettier code style!
```

Vitest coverage added: full option set (no cap, last asset reachable), selection exclusion, non-buyable exclusion, delisted target ignored, empty result, and the four height bounds (normal window, tall phone, short window, unmeasured window).

## Anti-slop pre-flight

1. **Bold element.** Unchanged. The Jar total remains the only hero; the picker adds no new emphasis.
2. **Gradients, accents, cards.** 0 gradients, 0 cards, 1 accent, unchanged. The `ScrollView` has no styling beyond a height bound, so no new surface appears.
3. **String grep.** The only new visible string is `Companies you can add`. No em dash, no middle-dot meta string, no ALL-CAPS label, no emoji, sentence case.
4. **Contrast and tap targets.** No colour or type change, so no contrast change. Rows keep their existing `Select.Item` padding; the trigger keeps `min-h` from the library and the 12 dp row padding puts each row above 44 dp.
5. **Squint test.** The dropdown silhouette is unchanged at rest; it now stops above the bottom of the screen instead of running off it.

## Decision for `docs/DECISIONS.md`

The coordinator owns that file, so this row is proposed here rather than appended on this branch:

| 11 Dec | The Jar company picker lists every buyable catalog asset and scrolls inside a window-bounded height instead of rendering a capped, unbounded list. The bug came from `slice(0, 40)` plus an unbounded popover list: 12 of the 52 buyable assets were unreachable and the rest overflowed the screen. [Fix evidence](evidence/T7/ui/picker-scroll-fix.md) | T7 picker worker |

## Not done

- **No Android screenshot or recording.** The coordinator's Pi QA worker owns the existing emulator, and this task forbids driving it concurrently, so there is no on-device baseline reproduction or after-fix capture from this branch. Acceptance of the fix needs one dev-client pass: open the editor, tap `Add a company`, scroll to the last row, add TSLA, confirm the mix keeps 100 percent semantics.
- **No physical device or logcat.** Out of scope for this task.
- **The `Add a company` trigger is not hidden when the mix is full.** Unchanged behaviour, and outside this bug.

## Reproduction step for the owner-facing check

The twelve assets that were unreachable are the last twelve in catalog order among the 52 buyable. Before the fix, none of them could appear in the picker; after it, all twelve appear and are reachable by scrolling the bounded list.