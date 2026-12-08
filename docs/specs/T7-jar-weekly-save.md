# T7 — Jar weekly save (Codex logic, Pi UI)

## Goal

Let a user set target weights and a weekly amount, see the next manual save, and buy the most-underweight eligible asset through T6. Show a factual, sourced recap. A reminder opens the Jar so the user can review and authorize the purchase.

## Owned paths

- **Codex logic:** `apps/mobile/src/features/jar/data-access/**`, `apps/mobile/src/features/jar/util/**`, and `docs/evidence/T7/logic/**`. Own the plan, persistence, quote and balance interpretation, scheduling adapter and trade reconciliation.
- **Pi UI:** `apps/mobile/src/features/jar/ui/**`, `apps/mobile/src/app/(tabs)/jar/**`, and `docs/evidence/T7/ui/**`. Preserve the existing wallet connect/disconnect, attribution and T1 devnet memo during this phase.
- Review across providers. The coordinator integrates the hook and view once both branches are available. Workers can build independently with the model below. Contract v1 and other modules stay outside both worktrees' edit scope.

## Steps

1. Use `JarTarget = { assetId: string; weightBps: number }` and `JarPlan = { targets: JarTarget[]; weeklyCents: number; weekday: number; reminderEnabled: boolean }`. Validate unique catalog IDs, positive weights summing to 10,000 bps, integer cents, and JS weekdays 0–6. Store a versioned plan and weekly save state in MMKV, isolated by wallet and Mainnet/Demo. Migrate safely or restore a usable empty plan for invalid saved data. Changes are applied only after explicit save. T8 passes a proposed basket as JSON `targets` in the `/jar` route. Parse it as an uncommitted draft, validate against the current catalog and confirm before replacing targets.
2. Compute the most-underweight asset using the post-deposit target. For each eligible target, `gap = weight * (V + D) - holdingValue`, where `V` is the current value of the Jar's target assets and `D` is this week's available contribution. Compare gaps with integer cent/bps arithmetic and pick a stable tie-break by catalog ID. Live mode uses validated `/wallet/:address` USD values and buyable catalog quotes. Demo uses confirmed simulated T6 receipts, with current demo quotes when available. Exclude off-Jar assets from `V`, and handle unavailable pricing, stale holdings and no eligible positive gap explicitly. Below the $1 minimum, carry the budget forward once for that local week.
3. Model one manual weekly occurrence per wallet and mode. Tapping “Save now” opens T6 `/buy` with `assetId`, integer `amountCents` and `jarOccurrenceId`. Record a contribution only once a matching T6 receipt confirms. Reconcile on launch and keep the same occurrence on cancellation, pending or retry. Never schedule or broadcast a transaction from the reminder or on an app resume.
4. Implement a replaceable reminder adapter. Only install and integrate `expo-notifications` after the owner's install approval. Schedule one local weekly reminder on the selected weekday, request permission in context, update or cancel when preferences change, and guard against duplicate scheduled notifications. Surface denied permissions and keep “Save now” usable. The notification is local and contains no wallet or holdings detail. If approval remains pending, finish and test the plan, calculator, receipt integration and manual workflow with a fake reminder adapter.
5. Render the v2 Jar total, next contribution, current mix and target editor, and “This week” recap. Keep cents and tabular values consistent. Use `/recap/:address` through the existing hook for real holdings, showing only relevant data and attributing it to CoinGecko. Demo uses clearly labeled simulation data. Cover loading, empty, disconnected, insufficient budget, no eligible asset, stale data, errors and retry. The UI branch exports a `JarPlanPanel` that takes plan/draft, holdings and recap view data, proposed next save, and callbacks for edit, commit and review buy. Use fixture props while logic is being built. Agree on any signature change with the coordinator before integration.

## Done when (evidence)

- Vitest covers the gap formula (including zero holdings and ties), malformed legacy state, out-of-scope holdings, missing quotes, below-minimum rollover, calendar boundaries and receipt deduplication. Typecheck, lint and format pass.
- Provide Android screenshots of editing a plan, selecting the most-underweight asset, recap, and the manual flow to T6. Once authorized, demonstrate local permission grant/denial, scheduling and tapping the reminder back to Jar. Record device-dependent notification behavior separately.
- Apply the anti-slop pre-flight. Document new dependencies and the approval state. Review branch boundaries before merging.

## Out of scope

Background purchases, push notifications, an automatic rebalance, custody, and buy execution inside Jar.
