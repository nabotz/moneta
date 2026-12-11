# T5 integrated judge path

9 December 2026

The current judge path starts on Explore. Open the Scan tab before choosing a photo. [Judge quickstart](../../../README.md#judge-quickstart)

The coordinator combined the native Scan lane at `3505c68` and Pi's tagged results at `daeea2f`. The app uses one results component for the user's photo, contract rows and theme fallback. The 4:3 sample shows the Apple tag, CoinGecko attribution and the Apple Demo action in the first view on the test emulator. The image remains the focal point, tags use one gold accent, action targets are at least 44 dp, and the results respect Android reduced motion. [Tagged results](integrated-tagged-results.png)

| Android checkpoint | Observed result |
| --- | --- |
| Tap Try a sample photo | The credited Apple photo showed accessible ticker tags, attribution and a sample-data label. |
| Tap Review $5 demo buy on Apple | The native Buy route opened Apple at $5.00. [Buy review](integrated-apple-review.png) |
| Review and sign | Fake Wallet displayed one sign-message payload. Approving showed a $5 simulated receipt and a wallet message signature. [Wallet prompt](integrated-fake-wallet.png) ? [Receipt](integrated-demo-receipt.png) |
| Tap View Jar | The existing test wallet gained one $5 Apple holding. Apple totaled $15 and Jar totaled $20 after the new receipt. [Jar](integrated-demo-jar.png) |

The integrated device run used the existing debug client, the fixture endpoint path and a test wallet with prior holdings. The earlier native run covers camera and gallery permissions and image preparation. The signed APK, clean-wallet timing and physical Seeker remain Phase 4 checks. [Native Android evidence](integration.md)

The deployed Worker intermittently returned Gemini 503 or timed out. When a live request for the bundled photo fails in Demo, the screen offers View saved sample result. That labeled fallback is limited to the bundled Apple image. T6 still checks the catalog before reviewing the simulated buy. Automatic execution review blocked the command to launch Metro with the production proxy URL, so the integrated device pass confirmed the fixture handoff. Worker requests were verified separately. [Worker evidence](../T3/worker.md)

Mobile and shared Vitest passed 134 tests in 11 files. Mobile typecheck, ESLint and Prettier passed with the already installed tooling.

Expo's Android JavaScript export passed with 3,003 modules and included the bundled Apple JPEG. The exporter reported the existing wallet-standard dependency warning and produced an 8.5 MB Hermes bundle.

Pi passed the native lane and integration in `ctx_dca1bb1ecfb8` and the follow-up in `ctx_4d5bfd28092f`. The follow-up resolves names on the no-match path and limits Demo buttons to positive USD quotes. All 257 Vitest tests on the merged checkout passed, with mobile typecheck, lint and format.
