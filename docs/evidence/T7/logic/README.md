# T7 Jar logic

The Jar feature now has wallet- and mode-scoped MMKV persistence, plan and basket validation, deterministic allocation, weekly contribution reconciliation, and a local reminder adapter. The coordinator can connect the Pi screen and routes through these interfaces.

## Integration contract

- Use `useJar({ walletAddress, mode, receipts, proposedTargets, pendingOccurrenceId })` from `apps/mobile/src/features/jar/data-access/use-jar.ts`. Pass the connected address, the T6 mode (`'mainnet'` or `'demo'`), and the current reactive list from T6 `useBuyReceipts(walletAddress, mode)`. Pass T8’s raw `targets` route parameter as `proposedTargets`. If T6 reports a submitted, unresolved Jar intent, pass its `jarOccurrenceId` as `pendingOccurrenceId` to surface it across a local week boundary.
- Use the returned `plan` as the committed plan and keep edit state in the view. A successful `basketProposal` contains validated targets for user review. Merge those targets into the draft on confirmation and call `commitPlan(draft)` on explicit save. Plan and basket validation return `{ ok: true, value }` or `{ ok: false, error }`. The editor can use `catalog`, `catalogStatus`, and `planError` for the available assets, query state, and a saved plan whose catalog IDs have changed.
- Read `valuation` for `totalCents`, a status, and mix rows with target and current basis points, display quantity, value in cents, and valuation basis. Demo rows may have `demo-quote` or `demo-cost` basis. Label both as simulated and label receipt cost where used. Mainnet recap contains only held Jar targets. Its aggregate change is available when the proxy recap covers exactly those targets. Demo recap lists confirmed simulated receipts from the current local week for current targets. Display the existing CoinGecko attribution wherever the screen uses CoinGecko data, including Demo market quotes.
- Read `nextSave.status` for the current state and `nextSave.nextDate` for the next scheduled local save date. The `ready` and `review` states include the selected asset and amount. Call `reviewBuy()` only from the Save now action and pass a non-null return value to the router. It persists a stable review before returning the T6 route. Pending or cancelled reviews reuse the same occurrence and amount. Only a matching confirmed receipt credits an occurrence. `retry()` refreshes the relevant proxy queries.
- Saving a newly enabled reminder requests notification permission. Use `reminderStatus` and optionally call `requestReminderPermission()` from a retry action. At the app shell, mount `useJarReminderNavigation(open)` from `expo-jar-reminders.ts` with a stable callback that navigates to the returned `/jar` path. The hook handles the default notification tap on warm and cold launches. The adapter owns a single Android reminder and uses generic copy and a feature marker in the notification.

### Sample input and output

```ts
const plan = {
  targets: [
    { assetId: 'apple', weightBps: 6000 },
    { assetId: 'nvidia', weightBps: 4000 },
  ],
  weeklyCents: 500,
  weekday: 3,
  reminderEnabled: true,
}
```

On Wednesday, December 9, 2026, assume fresh buyable USD quotes and wallet holdings of $53.00 in Apple, $40.00 in Nvidia, and $1,000.00 in Micron. The Jar displays $93.00 and selects Apple for the $5.00 save. The post-deposit target values are $58.80 and $39.20, giving gaps of $5.80 and −$0.80. The mix is 5,699 and 4,301 basis points.

```ts
// reviewBuy(), using the shared fixture wallet for this example
{
  pathname: '/buy',
  params: {
    assetId: 'apple',
    amountCents: '500',
    jarOccurrenceId: 'jar:mainnet:MoNeTaDemoWa11et1111111111111111111111111111:2026-12-06',
  },
}
```

The T6 receipt must match the wallet, mode, occurrence ID, asset ID, and 500 cents. The contribution then becomes `confirmed` with the stored intent ID, signature, and confirmation timestamp. The example uses fixtures.

## Local behavior

- Weeks start Sunday in the device’s local calendar. The reminder is set for 9:00 a.m. local time on the saved weekday. The weekday controls the planned date while Save now is available earlier in the week.
- The first evaluation of a saved, current plan below $1 carries its weekly contribution forward once for that local week. Later reviews reserve the carry they use. A review with reserved carry stays resumable beyond its original week, which keeps those cents reserved until its receipt confirms. Weeks when the app never evaluates the plan accrue no contribution.
- Mainnet allocation requires a matching wallet response, a wallet timestamp within five minutes, and buyable USD quotes within fifteen minutes. Stale proxy envelopes block new reviews. Demo can value a position at confirmed receipt cost if a current quote is unavailable. Bundled sample data is usable for Demo quotes.
- Older records using the documented fractional weight and USD format migrate when their mode matches the already-scoped key. Invalid plans fall back to an empty editor and valid weekly records are retained.

## Verification

```text
Mobile TypeScript passed (exit 0).
Mobile ESLint passed (exit 0).
All matched files use Prettier code style!

Vitest 5.1.2, Jar suites at 11b1674
Test Files  2 passed (2)
     Tests  19 passed (19)

Android :app:assembleDebug
BUILD SUCCESSFUL in 5m 45s
586 actionable tasks: 586 executed
```

The suites cover the post-deposit formula, zero holdings and ties, off-Jar holdings, unavailable prices, stale data, legacy state, scope isolation, rollover, year and DST boundaries, and duplicate receipts. The fake notification adapter covers permission prompts, denial, scheduling, replacement, cancellation, and concurrent synchronization.

The owner approved `expo-notifications` and the debug dev client on December 9, 2026. The manifest uses the SDK’s `~58.1.9` compatibility range and the lockfile resolves 58.1.11. The package supplies local Android scheduling, permission status, and notification tap events. Android build commands used `EXPO_NO_DOTENV=1` with an isolated worktree install.

The debug dev client was built for the coordinator’s x86_64 emulator. The APK manifest identifies `app.moneta.own` and contains Android’s notification permission and the Expo notifications service. The dev client loads the integrated JavaScript through Metro.

```text
C:\Users\nabotz\orca\workspaces\Longtail\t7-jar-logic\apps\mobile\android\app\build\outputs\apk\debug\app-debug.apk
107141507 bytes
SHA-256 D6E659C00907B8F820F2DC9B80A9776AD93F80CEFC3424207FC6BCC9F8DEAD4B
```

The coordinator verified permission prompts, schedule updates and one-off notification taps on Android. The integrated Jar pass also covered manual saving and cancelling the alarm on disconnect. Weekly delivery at the scheduled time still needs verification. Android battery management can delay delivery. [Native reminder checks](../reminder-emulator.md) · [Integrated Jar checks](../integration/README.md)

The anti-slop pass covered the notification’s sentence case, plain English, and invitation to review the save. The Pi branch owns the visual pass, tap targets and on-device layout checks.
