# T7 Jar UI: resume report

Branch `nabotz/t7-jar-ui`, resumed at `4530658` ("chore(jar): preserve UI checkpoint after host shutdown").
The 16 files committed there are kept; nothing was reset or replaced.

## What changed

| File | Change | Why |
|---|---|---|
| `ui/jar-ui-demo.ts` (new) | `demoHoldings`, `demoRecap`, `demoReceiptsFor`, `jarModeForCluster` | A confirmed Demo purchase now produces Jar holdings with no plan and no devnet transaction. Reads T6 receipts structurally so this lane compiles before `features/buy` lands. |
| `ui/jar-ui-demo.test.ts` (new) | 15 tests | Scoping, deduplication, invalid receipts, summing, empty wallet, missing catalog entry, recap window. |
| `ui/jar-ui-adapter.ts` (new) | Logic-lane to panel translation: `nextSaveFromLogic`, `holdingsFromValuation`, `reminderFromStatus`, `occurrenceId` | The coordinator can swap `useJar` in without editing the panel. Every logic status maps to one panel state; `review`/`confirmed` carry the reserved occurrence so a resume cannot reserve a second week. |
| `ui/jar-ui-adapter.test.ts` (new) | 16 tests | Every save status, occurrence preservation, valuation states. |
| `ui/jar-ui-fixtures.test.ts` (new) | 6 tests | Proves "Demo purchase before a plan" is a valid panel state and that all ten next-save states are expressible. |
| `ui/jar-feature-entry.tsx` | Demo holdings/recap from receipts, mode from cluster, Mainnet wallet read gated on live mode, review reservation state, `occurrenceFor()`, retry only refetches live queries | Demo is the judge path; Mainnet should not hit `/wallet` in Demo. |
| `ui/jar-plan-panel.tsx` | Demo copy: "Simulated holdings. Demo money has no real value and no onchain transaction." | Owner decision on 9 Dec: Demo is an MWA message signature plus a local simulated receipt. |
| `ui/jar-ui-next-save.tsx` | Dedicated `in-review` block: "Continue your $5.00 save of Apple" with the same occurrence; stale/error/unpriced keep "Check again" | Resuming after cancellation or restart must not create a second reservation. |
| `ui/jar-ui-recap.tsx` | Leveraged-ETF warning per row, "not financial advice" line | System design §213 asks for both on recap screens. |
| `ui/jar-ui-types.ts` | `jarOccurrenceId` documented on `in-review`/`confirmed`, `leveraged` on recap items, Demo comment on `isSimulated` | Panel contract for integration. |
| `ui/jar-ui-model.test.ts` | Fixed one wrong expectation, added two calendar-boundary tests | The old "zero holding over a funded one" case actually had both holdings at zero, so the heavier weight was correct. |
| `app/(tabs)/jar/index.tsx` | Route comment naming the receipt source | Integration hint only, no behaviour change. |

Copy changes are limited to the Demo story ("Simulated holdings", "no onchain transaction") and the resume wording. No amounts, layout or navigation changed.

## Checks

```text
$ npx tsc --noEmit -p apps/mobile
(exit 0, no diagnostics)

$ npx vitest run                      # whole repo
Test Files  13 passed (13)
     Tests  181 passed (181)

$ npx vitest run apps/mobile/src/features/jar
Test Files  6 passed (6)
     Tests  72 passed (72)

$ npx expo lint                        # apps/mobile
(exit 0, 0 errors, 0 warnings)

$ npx prettier --check src             # apps/mobile
All matched files use Prettier code style!
```

Vitest coverage in this lane: gap formula (zero holdings, funded tie-break by catalog id), empty plan, below minimum, no eligible asset, no positive gap, missing quotes, stale catalog/holdings, unpriced holdings, invalid saved plan, loading/error, calendar boundaries (chosen weekday at 09:00, roll past the hour), Demo receipt scoping and deduplication, Demo holding sum, recap window, and every adapter mapping.

## Anti-slop pre-flight

1. **Bold element.** The Jar total is the only hero (`typography.hero`); it is the money, not decoration.
2. **Gradients / accents / cards.** 0 gradients in `features/jar`, 0 `Card` wrappers, 1 accent (`text-moneta-gold` on the mix bar).
3. **String grep.** No `—`, no ` · `, no ALL-CAPS labels, no emoji in `features/jar`.
4. **Contrast and targets.** Secondary text uses `text-muted` (AA on the v2 palette, verified in D1). Every action is `min-h-12` or `min-h-11` with `hitSlop` on the icon-sized remove control.
5. **Squint test.** Hairlines and whitespace group the screen; only the holdings list is enlarged. It reads as a ledger, not a card feed.

## Dependencies

None added. `demoHoldings` uses `Intl` and plain arithmetic; the adapter uses types only. `expo-notifications` stays out of this branch: the reminder is still a fixture (`scheduled`/`off`), and `useJar` owns the real adapter.

## Integration contract (exact props the coordinator needs)

`JarPlanPanel` is unchanged in shape and remains the panel entry point:

```ts
type JarPlanPanelProps = {
  plan: JarUiPlan                          // { targets: {assetId, weightBps}[], weeklyCents, weekday, reminderEnabled }
  draft: JarUiPlan | null                  // non-null opens the editor
  draftSource?: 'editor' | 'basket'
  catalog: JarUiAssetOption[]              // { assetId, symbol, name, buyable, leveraged }
  catalogState?: 'loading'|'ready'|'stale'|'unavailable'|'error'
  catalogMessage?: string
  holdings: JarUiHoldings                  // { state, totalCents, items: JarUiHolding[], message? }
  recap: JarUiRecap                        // { state, weekChangePct, items, message? }
  nextSave: JarUiNextSave                  // discriminated union, 10 states
  reminder: JarUiReminder                  // { state, canRequest?, message? }
  isSimulated?: boolean
  onEdit(): void
  onDraftChange(next: JarUiPlan): void
  onCommit(next: JarUiPlan): void
  onCancelEdit(): void
  onReviewBuy(next: JarUiNextSave): void
  onRetry(): void
  onRequestReminderPermission?(): void
}
```

Two additions only, both optional and backward compatible: `JarUiRecapItem.leveraged?: boolean` and `JarUiNextSave`'s `jarOccurrenceId` on `in-review`/`confirmed`.

Wiring:

```ts
const jar = useJar({ walletAddress: address, mode })            // T7 logic lane
const receipts = useBuyReceipts(address, mode)                  // T6, unchanged API
const holdings = mode === 'demo'
  ? demoHoldings(receipts, address, catalogOptions)             // jar-ui-demo.ts
  : holdingsFromValuation(jar.valuation, catalogState)          // jar-ui-adapter.ts
const nextSave = nextSaveFromLogic(jar.nextSave, { walletAddress: address, mode, catalog: catalogOptions })
const reminder = reminderFromStatus(jar.reminderStatus)
// onCommit: jar.commitPlan(next)
// onReviewBuy: router.push(jar.reviewBuy()!)   // preserves the occurrence
// onRequestReminderPermission: jar.requestReminderPermission
```

`nextSaveFromLogic` passes `occurrenceId(wallet, mode, save.week)` through on `review`, which is the same string T6 stores (`jar:<mode>:<wallet>:<yyyy-mm-dd>` of the Sunday). Cancelling the wallet prompt and returning therefore lands on the same week, and `prepareJarBuy` sees an existing `review` and returns it unchanged.

For T6's fee-free Demo: `useBuyReceipts(walletAddress, mode)` needs no change. Demo receipts must still carry `jarOccurrenceId` for the Jar to credit the week, and `mode: 'demo'`, `signature` (the MWA message signature) and `confirmedAt` are what the Jar validates. No devnet transaction or explorer link is expected.

## Not done / remaining

1. **Route still uses fixtures.** `jar-feature-entry.tsx` keeps `JAR_FIXTURE_PLAN` because `features/buy` does not exist on this branch and `useJar` lives on `nabotz/t7-jar-logic`. The adapter is written and tested so the swap is a few lines.
2. **No Android evidence in this branch.** Emulator use was not assigned, so there are no screenshots of the Demo holding before setup, `.skr`/address fallback or the reminder path. Requirement stands for the integrated build.
3. **Preview rule is a stand-in.** `jar-ui-preview.ts` mirrors the gap rule for the fixture route; `getNextJarSave` is authoritative and must replace it at integration (its header says so).
4. **Recap is kept but optional.** It renders only with a plan and degrades to nothing when `/recap` has no items. Deleting it is a one-line change in `jar-plan-panel.tsx` if the schedule slips.
5. **Reminder is a fixture.** `reminder` reads "scheduled"/"off" from `plan.reminderEnabled`; `expo-notifications` and permission handling arrive with `useJar`.

## Decisions

The fee-free Demo direction (MWA message signing plus a local simulated receipt, no devnet transaction) is already recorded in `docs/DECISIONS.md` at `0cdf6ff` on the coordinator's branch, which this branch predates. I did not add a second row here to avoid a duplicate at merge. The only new cross-lane contract detail is additive: `JarUiRecapItem.leveraged?: boolean`.

## Review notes

- `useWalletSummary`/`useRecap` are now only queried in live Mainnet mode, so Demo no longer spends proxy calls on a devnet wallet.
- The T1 devnet memo card is still rendered on devnet, as the spec requires for this phase.
- `.skr` and Seeker badge come from `JarUiAccountHeading`, which pre-dates this resume and already falls back to `ellipsify(address)`.