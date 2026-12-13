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

## Android debug QA

The original debug pass stopped when ADB hung on `emulator-5582`. After restoring the ADB server and port mappings, the API 36 debug client loaded the integrated pre-freeze source.

- Wallet QA began with a reserved $5.25 Apple save from the launcher widget. USDC was the default. Selecting SKR showed 631.591104 SKR at the $0.00831234 fixture price, its UTC source time, the CoinGecko credit, and **Why this $5.25?** at 200% text. [Weekly review](01-widget-skr-review-200.png)
- Declining the first MWA prompt returned to the review and required reviewing the amount again. Approving the next Fake Wallet message opened the Demo receipt for 631.591104 SKR. The same save appeared in Jar after force-stopping and relaunching the app. [Wallet prompt](02-fake-wallet-skr-message.png) [Receipt](03-skr-demo-receipt-200.png) [Jar after restart](04-skr-jar-after-restart-200.png)
- The deployed Worker quote reached the Android Demo review with the price, source time and linked credit. The local QA gateway forwarded the SKR price read to production and served the remaining catalog data from fixtures. [Light at 100%](05-live-skr-review-light-100.png) [Light at 200%](06-live-skr-review-light-200.png)
- A short-lived fixture reached the signing review before Android was locked. After the quote expired and Android resumed, the signing action reverted to **Review demo amount**, the SKR control disappeared, and USDC remained available. [Dark at 100%](07-skr-review-dark-100.png) [After Android sleep](08-expired-after-android-sleep.png)
- A fresh review with an HTTP 503 from the SKR price endpoint explained that a current SKR price was unavailable and kept USDC available. [Unavailable quote](09-skr-unavailable-usdc.png)
- Mainnet showed **Pay in USDC** with the SKR picker absent. The code enables the SKR price query only in Demo. QA stopped at review and used a temporary public RPC URL on the emulator. [Mainnet review](10-mainnet-usdc-review.png) [Solana public RPC documentation](https://solana.com/developers/docs/references/clusters#mainnet-endpoint)

The USD amount and one gold action lead the review at thumbnail scale. The payment choice uses the existing segmented control with 48 dp targets. The rendered screen keeps the ticker and currency abbreviations, plain English labels, and no added gradient or card. Muted text contrast against the page is 6.32:1 in Light and 5.86:1 in Dark. The action label contrast against gold is 5.55:1 in Light and 10.46:1 in Dark. At 200% text, the price and timestamp wrap within the scrollable review and the amount action remains reachable. Demo authorization is a verified wallet message for a simulated holding.

The coordinator reported deployment `fd07def0`. An independent GET returned HTTP 200 on December 13 at 08:19:29 UTC, with a CoinGecko source time of 08:19:11 UTC and a price of $0.00850015 per SKR.

## Integrated pre-freeze validation

```text
npm test                                          37 files passed, 431 tests passed
tsc -p apps/mobile/tsconfig.json --noEmit          passed
tsc -p packages/shared/tsconfig.json --noEmit       passed
tsc -p apps/proxy/tsconfig.json --noEmit            passed
npm run lint:check --workspace @moneta/mobile      passed
npm run format:check --workspace @moneta/mobile    passed
git diff --check                                  passed
```

The integration uses the existing shared contract, Worker route and dependencies. The signed Android APK verification follows the freeze and owner approval.
