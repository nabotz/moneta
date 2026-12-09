# T5 results UI lane (Pi) — evidence

Scope: `apps/mobile/src/features/scan/ui/scan-ui-results.tsx` and its `scan-ui-result-*` components only.
No route, no data-access, no native dependency and no contract change. Nothing here calls the network:
the screen renders the `ScanResult` it is handed, from fixtures in tests and from the integration in the app.

## Files

| File | Role |
|---|---|
| `scan-ui-results.tsx` | `ScanUiResults`, the screen: photo, headline, rows or fallback, attribution, scan-again footer |
| `scan-ui-result-photo.tsx` | The 4:3 photo frame and the tag overlay container |
| `scan-ui-result-tag.tsx` | One ticker tag: gold pin, ink pill, one-shot fade-and-settle |
| `scan-ui-result-row.tsx` | One plain company row: name, price, relation, change, reason, Demo review action |
| `scan-ui-result-fallback.tsx` | The no-match theme fallback: reason sentence plus the fallback asset rows |
| `scan-ui-result-model.ts` | Pure display model: rows, tags, summary wording, tag slots, price and change formatting |
| `scan-ui-result-motion.ts` | Pure ticker timing, including the reduced-motion rule |
| `scan-ui-result-use-reduce-motion.ts` | Reads and watches `AccessibilityInfo` reduce motion |
| `scan-ui-result-model.test.ts` | 25 Vitest cases over the model and the motion rule |

## Exact props

```ts
export type ScanUiResultsProps = {
  photoUri?: string                              // local URI of the scanned photo
  photoCredit?: ReactNode                        // credit for the bundled image
  result: ScanResult                             // contract v1, the `data` half of /scan
  isSampleData?: boolean                         // true → price captions say sample data
  onOpenAsset: (assetId: string) => void         // required: rows and fallback assets
  onBuyDemo?: (assetId: string) => void          // optional: $5 Demo review, buyable rows only
  onScanAgain: () => void                        // required: back to camera / gallery / sample
  catalogNames?: Record<string, string>          // optional: names for fallback asset ids
}
```

Every action is a callback. `onOpenAsset` and `onScanAgain` are required so the screen can never be
mounted without a way out; `onBuyDemo` is optional and, when absent, no Demo action is drawn.

## Behaviour in the spec's terms

- **Photo with ticker tags.** The photo takes a 4:3 frame at the top and up to five tags sit in fixed
  slots in company order. Contract v1 returns no object coordinates, so a tag never claims a detected
  location: it names a company behind the photo and the rows below carry the relation.
- **Reduced motion.** `AccessibilityInfo.isReduceMotionEnabled()` plus a `reduceMotionChanged`
  listener. When motion is on, tags fade and settle 4 px over 320 ms, staggered 260 ms apart (one
  fade-and-settle, no loop). When reduce motion is on, every delay is 0 and every tag is drawn at its
  final position with no animation. Until the platform answers, the tags are not drawn at all, so the
  ticker can never start for a user who asked for none. A failed read counts as "no motion".
- **Flat company rows.** Name and price, then ticker with the relation and the 7-day change, then the
  proxy's one-sentence `why`. Hairline separators, no cards. Only the change number is
  coloured (`text-moneta-up` / `text-moneta-down`); all other text is ink or muted.
- **Empty / theme fallback.** With no matched company the screen shows "No company matched this photo",
  the contract's `fallback.reason` sentence, and related assets labeled with their catalog names. Rows open
  through `onOpenAsset`. Sample companies are never shown for an unrecognised photo.
- **Attribution.** `Data by CoinGecko API` is visible above the company rows. The photo credit and "Not financial advice." appear below.
- **Asset opening.** Tapping a row calls `onOpenAsset(assetId)` with the catalog id, never a ticker.
- **Demo review.** A buyable row with a positive USD quote gets a separate "Review $5 demo buy"
  action, so a tap on the row itself can never start a purchase. It also appears as an
  `accessibilityAction` named "Review demo buy".
- **Sample labelling.** `isSampleData` adds "Sample result, built from bundled example data" and turns
  the per-row price caption into "Sample token price from bundled data" instead of CoinGecko.

## Original Pi checks (fixtures only)

```
$ npx vitest run                                   # repo root, includes the new T5 file
Test Files  19 passed (19)
     Tests  241 passed (241)                       # 218 before this lane, 23 new cases

$ cd apps/mobile && npx tsc --noEmit
(no output, exit 0)

$ cd apps/mobile && npx eslint .
(no output, exit 0)

$ cd apps/mobile && npx prettier --check .
All matched files use Prettier code style!
```

Vitest covers: price formatting including sub-cent prices and unusable values, the three change states
(up / down / flat) plus a missing quote, the change parts re-combining into the whole sentence, rows
built from a real fixture company, a null quote keeping the row without inventing a price, an
unbuyable quote withholding the Demo action, the sample-data price caption, proxy order preserved,
"all buyable" claimed only when every row is buyable, one-company wording, the five-tag contract cap,
the contract theme fallback, an empty result with no fallback field at all, tag slots staying inside
the frame and wrapping, and the reduced-motion rule (staggered delays, all-zero delays, totals,
negative and empty counts).

The coordinator later added tests for zero prices and non-USD quotes and verified the integrated view on Android. [Judge path](judge-path.md)

## Anti-slop pre-flight (`docs/ANTI_SLOP.md`)

1. **Bold element.** The user's photo with its ink ticker tags. It is the subject of the product and
   the only thing on the screen asking for attention; everything under it is a plain list.
2. **Gradients / accents / cards.** 0 gradients (the Solana rule belongs to T6's Confirmed receipt).
   1 accent, gold (`bg-moneta-gold`), used only as the tag pin. 0 card wrappers: the photo is the
   object, the rows are hairline-separated list items.
3. **Copy scan.** No `—`, no ` · `, no ALL CAPS labels, no emoji (checked by script over every file in
   the lane). Sentence case throughout: "Behind this photo", "Scan another photo", "Review $5 demo buy".
4. **Contrast and tap targets.** Muted `#5A6472` on white and `#A3ADB9` on `#0C0F14` are the D1 tokens
   already measured at AA. Every pressable is `min-h-11` (44 pt) or taller: rows, the Demo action and
   the footer button. The tag is not pressable, so it needs no target.
5. **Squint test.** Photo frame, one counted sentence, list of names and prices, ink footer button. It
   reads as "results for the thing I photographed", not as a generic feed.
6. **States.** Every data state in this lane exists: matched rows, no-match theme fallback, a null quote
   inside a matched row, sample data, and the footer always available to scan again.
7. **Motion.** One orchestrated moment (the tags), one-shot, honoring reduced motion, on the UI thread.

## Integrated screen

The native Scan entry mounts `ScanUiResults` with the current photo, sample credit when applicable, and typed callbacks for Explore and the $5 Demo review. The result view preserves proxy order and does not fetch. Only the no-match path reads catalog names through the existing catalog query. [Android and package evidence](integration.md)

## What this lane did not do

- No change to the Scan entry route, `features/scan/ui/scan-feature-entry.tsx`, `features/scan/data-access`,
  `features/scan/util`, `apps/mobile/assets/scan`, the proxy, the shared contract or any package manifest.
- No Android screenshot, no MWA proof, no emulator, no external service, no install. The coordinator
  arranges the Android capture.
- No new dependency: the lane uses `react-native` (`Animated`, `Image`, `AccessibilityInfo`),
  `heroui-native/button`, `react-native-safe-area-context` and the existing theme, all already present.