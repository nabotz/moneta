# T9 live zero-balance judge path

December 9, 2026. Tested baseline `faa3dd8` from `main` on `nabotz/t9-live-judge` using the existing Moneta Android dev client and Fake Wallet on `emulator-5554` (API 36). Git retained `nabotz/t5-judge-path` at `a7011b1`. Metro used the production Worker through the process-local `EXPO_PUBLIC_PROXY_URL` setting with `EXPO_NO_DOTENV=1`. The command ran successfully in this session. The emulator retained its installed apps and existing data.

**Result.** The fourth bundled-photo request returned live AAPL tags and a $353.49 CoinGecko token price. The $5.00 Apple Demo review used a live $353.48 catalog quote. One off-chain MWA message approval produced a receipt for 0.01414507 simulated AAPL. Jar showed one $5.00 Apple holding before weekly plan setup. The gallery also returned a live Apple result on its first attempt.

## Android timing and evidence

These cold launches measured the December 9 baseline, which opened on Scan. The current judge path starts on Explore. [Judge quickstart](../../../README.md#judge-quickstart)

Times are host observations and include Android UI hierarchy polling and screenshots. The initial Metro bundle took 31.0 s. The successful timed pass started from a cold app process with Metro warm, Demo already selected and the fresh test identity connected. The prior connection was measured separately and appears first in the table as a prerequisite.

| Checkpoint | Observed timing | Evidence |
| --- | ---: | --- |
| Authorize Fake Wallet and open the fresh Demo Jar | 5.10 s from Connect wallet to $0.00 Jar | [Wallet authorization](02-fake-wallet-authorize.png), [empty Jar](03-empty-demo-jar.png) |
| First timed cold launch | 8.81 s to Scan ready | [Scan entry](01-scan-entry.png) |
| Bundled photo attempts 1–3 | 20.31 s, 14.94 s and 5.32 s from each tap to Retry scan | [First retry screen](04-sample-retry-1.png) |
| Second timed cold launch | 8.40 s to Scan ready | Host observation from Android's cold process launch |
| Bundled photo attempt 4 | 10.70 s after the sample tap, 19.16 s from launch | [Live Apple tags and quote](04-live-apple-scan.png) |
| Open and prepare the $5 review | 2.54 s to the amount, 3.05 s after Review demo amount, 25.29 s from launch | [Prepared Apple Demo review](05-live-apple-demo-review.png) |
| Approve one MWA message | 52.10 s from launch, including a 26 s test harness interruption while the prompt was open | [Fake Wallet sign prompt](06-fake-wallet-sign-message.png) |
| Demo receipt | 2.35 s after approval, 54.45 s from launch | [Receipt](07-demo-receipt.png) |
| First Apple holding in Jar | About 57 s from launch, after tapping View Jar at 54.70 s | [Completed $5 Jar](08-first-demo-apple-holding.png) |

The harness initially expected the wallet's payload label and count in one accessibility node. Fake Wallet exposes them separately. The same visible prompt was checked and approved once. The last hierarchy check captured the completed Jar but expected the pre-purchase setup label, so the Jar timestamp is approximate. The ~57-second result covers the successful debug pass. The separate wallet connection, three earlier scan failures and initial Metro compilation fall outside that timing. The complete first-install timing remains a release-APK check.

In Android's photo picker, the test selected a temporary copy of the credited public iPhone JPEG. The preview appeared in 2.46 s and exposed the Gemini notice and Scan photo. Submission returned AAPL tags, a different recognition explanation and a live $353.37 quote in 5.75 s. The temporary photo was removed after testing. The native camera capture was outside this pass. [Gallery preview](09-gallery-preview.png), [live gallery result](10-gallery-live-apple.png)

## Wallet proof

- Switched the existing Fake Wallet to unused derivation index 2 (`m/44'/501'/2'/0'`) through its account selector. Moneta showed the public address `G85CJY2V13E7CzXZygoXHVYYcjoJYtpqtMYb148GHnG9` and $0.00 in Demo Jar before the purchase. The simulator labels the returned MWA account `fakewallet account 0`.
- Finalized read-only `getBalance` returned 0 lamports before signing at Mainnet slot `479416989` and Devnet slot `531201735`. After signing, both remained at 0 lamports at slots `479418363` and `531202960`. `getSignatureStatuses` with transaction history enabled returned `null` on both clusters for the wallet message signature. The MWA approval produced an off-chain receipt only.
- The coordinator queried the public RPCs again at 14:19 UTC on December 9. The recorded responses show 0 lamports and no transaction status on both clusters at the later check. [Follow-up RPC capture](wallet-rpc-follow-up.json)
- Wallet message signature `FbDChi9kqaBLjaihGRmNT1dsXsQmAD7s3pbAKiu3VvBpf6cK5mFxE5u5qdw8FfoGr2hYkWxhmLexeEtz73tWeuF`. Jar rounded the quantity to `0.014145 AAPL` and displayed the $5.00 simulated value. No weekly plan was set up.
- Fake Wallet's initial authorization screen displayed `Verification failed` for the dev-client identity `moneta://moneta`. The same screen allowed authorization and the subsequent one-payload MWA sign succeeded. Release wallet compatibility remains to be verified.

## Independent production API checks

The host validated each HTTP response against `packages/shared/src/schemas.ts`. Host `/scan` sent the bundled JPEG as stored. The Android flow re-encodes the photo before upload.

| UTC start | Request | HTTP | Elapsed | Response |
| --- | --- | ---: | ---: | --- |
| 13:38:13.903 | GET `/health` | 200 | 1.32 s | Worker `0.1.0`, contract `1.0.0` |
| 13:38:13.931 | GET `/catalog` | 200 | 1.79 s | 1,092 entries, 52 positive quote rows |
| 13:38:13.932 | GET `/assets/apple?range=7d&currency=usd` | 200 | 1.43 s | AAPL $353.52, 169 chart points |
| 13:38:13.932 | POST `/scan`, Apple JPEG | 200 | 6.72 s | AAPL $353.52, `brand-owner`, scan `79cd52e0-8617-4739-966e-e759966b9b5a` |
| 13:44:22.324 | POST `/scan`, Apple JPEG | 200 | 5.37 s | AAPL $353.49, `brand-owner`, scan `e43dcf8a-59d4-4366-b6f6-8adb95d2ed2c` |

Three buyable catalog rows from the first probe, quoted in USD at 13:37:00 UTC.

| Asset ID | Ticker | Token price |
| --- | --- | ---: |
| `apple` | AAPL | $353.52 |
| `nvidia` | NVDA | $131.88 |
| `coca-cola` | KO | $95.12 |

Android showed “The scan service could not finish. Try again.” on three of four bundled-photo attempts. The Android UI supplied the retry message, and its exact HTTP statuses are unknown. The tested baseline offers **View saved sample result** after the bundled image fails in Demo. This run left that action unused. The fourth bundled scan and the gallery scan displayed CoinGecko attribution and live quotes. The separately developed Worker fallback is outside this baseline. [Production health](https://moneta-proxy.kelavosy.workers.dev/health), [earlier Worker observations](../T3/worker.md)

## Checks and handoff

```text
Metro Android: 3,161 modules bundled in 31,028 ms, then warm bundles in 125–140 ms.
Metro warned about the existing @noble/hashes crypto.js package export and resolved the file.
Mobile TypeScript excluding *.test.ts: 119 root files, 0 diagnostics (exit 0).
Mobile ESLint excluding *.test.ts: exit 0 with --max-warnings 0.
Mobile Prettier: All matched files use Prettier code style! (exit 0).
Full mobile TypeScript: TS2307 Cannot find module 'vitest' (exit 1).
Full mobile ESLint: 10 import/no-unresolved errors for 'vitest' in test files (exit 1).
Vitest is absent from the selected worktree. The merged T5 evidence records 257 passing tests.
```

At 25% scale, the phone photo and gold ticker pin lead Scan, the $5 amount leads Buy and Jar, and the simulated quantity leads the receipt. The receipt has one Solana gradient rule. Main judge screens use light neutral surfaces, with CoinGecko attribution visible on live results, review, receipt and Jar. The two existing wallet and memo cards appear below Jar holdings. The sampled copy uses sentence case with uppercase ticker and protocol names. The design's light muted text on white gives 6.00:1 contrast. The Scan sample and sign buttons each had 48 dp height. Android exposed a 40 dp visible bound for the 44 dp Apple review action at the bottom of the results viewport. Reduced motion was not rechecked during this pass.

Only this evidence directory changed. No new dependencies were added. The existing memo transaction panel remains visible in the debug Demo Jar and was left unused. The worker stopped Metro and its ADB reverse port. Scan and CoinGecko traffic went to the production Worker. The emulator was released on the completed Demo Jar with the test receipt intact. Remaining verification includes the signed release APK, first-install timing, and wallet compatibility beyond Fake Wallet.
