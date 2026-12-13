# T14 Why this $5?

13 December 2026 WIB. Task W ports `2028bad` onto the Jar ring and gold-action baseline `5c4a25c`.

## Implementation

- `buy-feature-entry.tsx` mounts the explanation before quote details only for a Jar occurrence on the active wallet and network.
- `weekly-save-mix.tsx` reads the existing Jar and buy ledger in observe-only mode. Company marks, whole-percent labels and paired mix rails show where the reserved contribution goes. Gold marks the target on each rail. Buy review already supplies CoinGecko attribution and a separate signing action.
- `weekly-save-mix-model.ts` checks the reservation, plan, ready valuation and Buy quote eligibility. It adds the full integer-cent amount to the reserved company and the plan total. The selected quote ages out while the review is open. Other valuation freshness follows the Jar's existing refresh clock.
- `weekly-save-mix-model.test.ts` covers both prototype fixtures, carry, reservation continuity, plan scope, whole-percent rounding, a valid zero holding and invalid inputs.

No dependencies were added.

## Offline evidence

| Fixture         | Reserved company | Current mix A / B | Estimated mix A / B |
| --------------- | ---------------- | ----------------- | ------------------- |
| A $7, B $3      | B                | 70% / 30%         | 47% / 53%           |
| A $7, B $13     | A                | 35% / 65%         | 48% / 52%           |
| A $10, B unheld | B                | 100% / 0%         | 67% / 33%           |

Each fixture uses a $5 reservation. The first two include an off-plan $25 holding. A $4.50 weekly plan with $0.50 of carry projects the same $5 contribution. Eligibility tests exercise the five-minute boundary and stale prices for other held companies. Separate cases exercise missing and partial holdings, stale catalog or holdings, cost-only values, invalid cents and weights, and a different reservation or wallet.

```text
npm test
 Test Files  34 passed (34)
      Tests  385 passed (385)

npm exec --workspace @moneta/mobile -- tsc --noEmit
 Exit 0, no diagnostics.

EXPO_NO_DOTENV=1 npm run lint:check --workspace @moneta/mobile
 Exit 0, no diagnostics.

prettier --check <changed mobile files and this evidence README>
 All matched files use Prettier code style!

git diff --cached --check
 Exit 0, no whitespace errors.
```

The decision log retains its existing Markdown table formatting. Its one added row follows the table's existing style.

## Android QA

**Blocked.** The command runner rejected the production-proxy Metro start with `--clear`, reporting `blocked by policy` with no further reason. The production catalog returned healthy, fresh quotes during setup, and `Moneta_T1_API36` on `emulator-5582` had the Moneta debug client installed. The task branch could not be loaded for device verification. There are no T14 device screenshots.

| Required review path    | Dark 100% | Dark 200% | Light 100% | Light 200% |
| ----------------------- | --------- | --------- | ---------- | ---------- |
| Jar tab Save now        | Pending   | Pending   | Pending    | Pending    |
| Android widget Save now | Pending   | Pending   | Pending    | Pending    |

One native hidden state and live expiry are also pending. The signature action is outside this QA scope.

## Anti-slop pre-flight

1. The paired company shares are the focal element. They show what the reserved contribution changes in this Jar.
2. The app has one gradient in the Scan camera scrim. The explanation adds zero card wrappers and one existing accent, gold for the rail markers and the existing primary action.
3. The new strings use English sentence case. The source scan found zero em dashes, middle dots, uppercase UI labels or emoji.
4. Muted body text against the page measures 6.32:1 in Light and 5.86:1 in Dark. The explanation adds no tap targets. The existing Buy actions have a 48 dp minimum.
5. The component uses the Jar's company marks and whole shares with hairlines. The required 25% screenshot review, 200% text layout and native reading order are pending with Android QA.
