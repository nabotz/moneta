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

Prettier flags the decision log's table on both the base commit and this branch. The added row follows the existing format.

## Android QA

The Android API 36 debug app ran on `Moneta_T1_API36` (`emulator-5582`) in Demo with the existing Fake Wallet and the production proxy. The command runner rejected the initial Metro start. Claude started Metro for this worktree on port 8094 with `--clear` and dotenv disabled. The loaded bundle displayed live CoinGecko prices and company logos.

| Review path                                 | Dark 100%                        | Dark 200%                                                            | Light 100%                        | Light 200%                                                             |
| ------------------------------------------- | -------------------------------- | -------------------------------------------------------------------- | --------------------------------- | ---------------------------------------------------------------------- |
| [Jar tab Save now](01-jar-save-entry.png)   | [Review](02-jar-dark-100.png)    | [Top](06-jar-dark-200-top.png), [mix](07-jar-dark-200-mix.png)       | [Review](14-jar-light-100.png)    | [Top](10-jar-light-200-top.png), [mix](11-jar-light-200-mix.png)       |
| [Widget Save now](03-widget-save-entry.png) | [Review](04-widget-dark-100.png) | [Top](08-widget-dark-200-top.png), [mix](09-widget-dark-200-mix.png) | [Review](15-widget-light-100.png) | [Top](12-widget-light-200-top.png), [mix](13-widget-light-200-mix.png) |

Both entry points opened the same $5.25 Apple reservation. Apple changed from 49% to 67% and Tesla from 51% to 33% in the estimate. The Jar tab showed Continue $5.25 save after the initial reservation. The widget retained Save now. Review demo amount opened the quoted Demo summary and exposed the separate Sign Demo message action. QA stopped before signing. [Confirmation step](16-separate-sign-action.png)

One widget tap immediately after changing Android text from 100% to 200% with Buy review open landed on Explore and showed an unhandled Expo Router `NAVIGATE` action for `__root`. With the configuration settled, the next widget tap reached the review at 200%. The failing transition remains open. The launcher widget's own attribution was outside the visible 4 × 2 tile at 200%, while attribution remained readable in the review. [Transition warning](05-widget-font-change-warning.png)

The reserved review stayed open from 10:17 to 10:20 WIB. The estimate was visible at 10:19:19 and gone by 10:20:21 as the selected quote aged out. The $5.25 reservation, separate confirmation and attribution were still visible. The device was returned to Dark and font scale 1.0. The QA widget remains pinned for retest. [Hidden estimate](17-quote-expired-mix-hidden.png)

## Anti-slop pre-flight

1. The paired company shares are the focal element. They show what the reserved contribution changes in this Jar.
2. The app has one gradient in the Scan camera scrim. The explanation adds zero card wrappers and one existing accent, gold for the rail markers and the existing primary action.
3. The new strings use English sentence case. The source scan found zero em dashes, middle dots, uppercase UI labels or emoji.
4. Muted body text against the page measures 6.32:1 in Light and 5.86:1 in Dark. The explanation adds no tap targets. The existing Buy actions have a 48 dp minimum.
5. At 25% scale the company marks and paired rails still identify each comparison next to one gold action. At Android font scale 2.0 the explanation, both companies and attribution fit after scrolling. The Android accessibility tree exposed each company followed by its current and estimated shares. The emulator has no TalkBack package.
