# T7 — Jar weekly save (Codex logic, Pi UI)

## Goal

Let a user set target weights and a weekly amount, see the next manual save, and buy the most-underweight eligible asset through T6. The [Seeker judge path](../WIN_PLAN.md) ends in Jar, where a judge sees the $5 simulated holding immediately after the confirmed Demo receipt. A reminder opens Jar so the user can review and authorize the next purchase.

## Owned paths

- **Codex logic:** `apps/mobile/src/features/jar/data-access/**`, `apps/mobile/src/features/jar/util/**`, and `docs/evidence/T7/logic/**`. Own the plan, persistence, quote and balance interpretation, scheduling adapter and trade reconciliation.
- **Pi UI:** `apps/mobile/src/features/jar/ui/**`, `apps/mobile/src/app/(tabs)/jar/**`, and `docs/evidence/T7/ui/**`. Preserve the existing wallet connect/disconnect, attribution and T1 devnet memo during this phase.
- Review across providers. The coordinator integrates the hook and view once both branches are available. Workers can build independently with the model below. Contract v1 and other modules stay outside both worktrees' edit scope.

## Steps

1. Use `JarTarget = { assetId: string; weightBps: number }` and `JarPlan = { targets: JarTarget[]; weeklyCents: number; weekday: number; reminderEnabled: boolean }`. Validate unique catalog IDs, positive weights summing to 10,000 bps, integer cents, and JS weekdays 0–6. Store a versioned plan and weekly save state in MMKV, isolated by wallet and Mainnet/Demo. Migrate safely or restore a usable empty plan for invalid saved data. Changes are applied only after explicit save. If the optional T8 custom basket ships, accept its JSON `targets` parameter as an uncommitted draft, validate against the current catalog and confirm before replacing targets. The manual Jar flow works independently.
2. Compute the most-underweight asset using the post-deposit target. For each eligible target, `gap = weight * (V + D) - holdingValue`, where `V` is the current value of the Jar's target assets and `D` is this week's available contribution. Compare gaps with integer cent/bps arithmetic and pick a stable tie-break by catalog ID. Live mode uses validated `/wallet/:address` USD values and buyable catalog quotes. Demo uses confirmed simulated T6 receipts, with current demo quotes when available. Exclude off-Jar assets from `V`, and handle unavailable pricing, stale holdings and no eligible positive gap explicitly. Below the $1 minimum, carry the budget forward once for that local week.
3. Model one manual weekly occurrence per wallet and mode. Tapping “Save now” opens T6 `/buy` with `assetId`, integer `amountCents` and `jarOccurrenceId`. Record a contribution only once a matching T6 receipt confirms. Reconcile on launch and keep the same occurrence on cancellation, pending or retry. Never schedule or broadcast a transaction from the reminder or on an app resume.
4. Implement a replaceable reminder adapter. Only install and integrate `expo-notifications` after the owner's install approval. Schedule one local weekly reminder on the selected weekday, request permission in context, update or cancel when preferences change, and guard against duplicate scheduled notifications. Surface denied permissions and keep “Save now” usable. The notification is local and contains no wallet or holdings detail. If approval remains pending, finish and test the plan, calculator, receipt integration and manual workflow with a fake reminder adapter.
5. Render the v2 Jar total, next contribution, current mix and target editor. Show the connected wallet's `.skr` name with an address fallback and keep the existing Genesis badge. In Demo, show the confirmed simulated purchase in holdings even before the judge creates a weekly plan. Keep the purchase visibly marked “Simulated” and separate from the plan's target mix. Cover loading, empty, disconnected, insufficient budget, no eligible asset, stale data, errors and retry. Export a `JarPlanPanel` with plan, holdings, proposed next save and the edit, commit and review callbacks. Use fixture props while the lanes are separate and agree on signature changes before integration.
6. Add a factual “This week” recap only after the judge path and core Jar pass. If included, use `/recap/:address` for real holdings and clearly labeled simulated receipts for Demo. Keep “Data by CoinGecko API” where market data appears. If time runs short, defer the recap immediately after the T8 custom basket. Keep the basic holdings and weekly save flows.

## Done when (evidence)

- Vitest covers the gap formula (including zero holdings and ties), malformed legacy state, out-of-scope holdings, missing quotes, below-minimum rollover, calendar boundaries and receipt deduplication. Typecheck, lint and format pass.
- Provide Android evidence of the first signed Demo purchase appearing in Jar before setup, `.skr` and address fallback, plan editing, the most-underweight selection and the manual flow to T6. Include the recap if it ships. Demonstrate local permission grant/denial, scheduling and tapping the reminder back to Jar. Record device-dependent notification behavior separately.
- Apply the anti-slop pre-flight. Document new dependencies and the approval state. Review branch boundaries before merging.

## Out of scope

Background purchases, push notifications, an automatic rebalance, custody, and buy execution inside Jar.
