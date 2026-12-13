# T15 simulated SKR payments

## Verified on December 13, 2026

- The Worker serves the canonical Seeker USD quote through `GET /prices/skr`. Its single edge cache key has a 60-second freshness window. The Worker checks the CoinGecko source age against its own clock on every request and serves an error when the price is unavailable or over 120 seconds old.
- Demo starts with USDC. The SKR review, verified wallet message, and stored receipt share one amount, USD price per SKR, and source timestamp. Unit tests confirm the original USD cost survives storage alongside the SKR payment details.
- The app derives its remaining freshness budget from the HTTP Date header. It tracks both monotonic and wall-clock elapsed time from request dispatch, including the time the phone spends asleep. Tests cover clocks ten minutes ahead and behind, normal expiry, Android suspension with a frozen monotonic clock, and a wall-clock rollback. An expired review cannot open a wallet signature request.
- A local Worker with a mocked CoinGecko feed returned HTTP 200 for valid and soon-to-expire quotes, and HTTP 503 for missing and stale quotes. The responses included the HTTP Date used by the client. The $5 example at the mock price of $0.00831234 per SKR gives 601.515337 SKR.

```text
npm test                                36 files, 409 tests passed
vitest run packages/shared              1 file, 8 tests passed
npm run test --workspace @moneta/proxy   9 files, 99 tests passed
npm run typecheck:shared                exit 0
npm run typecheck --workspace @moneta/proxy  exit 0
tsc -p apps/mobile --noEmit              exit 0
npm run lint:check --workspace @moneta/mobile  exit 0
npm run format:check --workspace @moneta/mobile  All matched files use Prettier code style
git diff --check                        exit 0
wrangler 4.171.1 deploy --dry-run         exit 0, 1258.54 KiB / gzip 229.12 KiB
```

These checks were rerun after rebasing onto `20f5eb4` and fixing expiry across Android sleep. The dry-run used a tracked-only copy with isolated Wrangler configuration. The coordinator reported a passing review of Worker commit `5a610b5`. It is retained on `nabotz/skr-worker-reviewed` and has an identical patch in the rebased branch. The task introduced no dependencies.

## Android debug QA pending

The branch includes the weekly-save Buy review from main at `20f5eb4`. The rebuilt debug client was handed over on `emulator-5582`, but ADB stopped responding before Moneta could load the candidate bundle. After the coordinator restarted ADB, the first port-forward command timed out at 18 seconds. The timed-out client was terminated and device testing stopped. The mocked and live Android passes remain open.

| Check               | Required evidence                                                                                                                                                                                                   |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Demo review         | USDC starts selected. SKR shows 601.515337 SKR, the precise mocked rate, the UTC source time, and the linked CoinGecko credit. Verify in Dark and Light at 100% and 200% text.                                      |
| Weekly save review  | Start a reserved $5 Demo save from Jar. Capture the SKR picker and **Why this $5?** together, then select SKR and check that the amount, plan estimate and review action remain legible and reachable at 200% text. |
| Fake Wallet         | Decline leaves no local receipt. Approval shows the SKR amount, rate, price time and simulated intent in the signed message.                                                                                        |
| Receipt and Jar     | Match the signed SKR amount across both screens, verify the receipt's timestamp and message signature, and reopen the receipt after an app restart. This simulated flow uses a wallet message signature.            |
| Unavailable price   | A missing or expired price hides the SKR control and explains why. USDC can still be reviewed.                                                                                                                      |
| Resume after expiry | Open the SKR review using the short-lived fixture, lock Android until the quote expires, and unlock. The SKR option disappears and the app requires a new review before signing.                                    |
| Mainnet             | The review shows USDC without an SKR control or quote request.                                                                                                                                                      |

The $5 amount is the review's focal point. The new choice uses the existing segmented control, including its selection mark and 48 dp targets. The source review found no additional gradients, card wrappers, decorative icons or accent colors. Check wrapping, contrast and the 25% silhouette on the Android captures before accepting the feature.

The coordinator reported deployment `fd07def0` and a successful SKR route check. An independent GET returned HTTP 200 on December 13 at 08:19:29 UTC, with a CoinGecko source time of 08:19:11 UTC and a price of $0.00850015 per SKR. This check confirms the live response and its Date header. The app's live review, Fake Wallet approval, receipt and Jar still require device evidence.
