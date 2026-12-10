# P0 wallet authorization baseline

The owner reported two problems on the signed arm64 APK from `de3a51e`. Rejecting Connect left subsequent attempts failing. A wallet later disconnected unexpectedly. Production-wallet details and phone logcat are pending through Claude.

## Separate QA emulator

The same commit's universal APK ran on `Moneta_Release_QA_API36` with the existing Fake Wallet install. No live Scan was sent.

| Scenario                                                         | Observed                                                                                                                                                   |
| ---------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Reject Connect once                                              | Fake Wallet displayed a second authorization prompt 2.65 seconds after the tap, without a new Connect tap. Declining the second prompt returned to Moneta. |
| Explicit reconnect                                               | Fake Wallet reported successful HTTPS identity verification and the Jar connected.                                                                         |
| Force-stop Moneta with the sign-message screen in the foreground | The pending message received no approval. The cold launch restored the same wallet account.                                                                |
| Start a fresh Demo signing attempt after restore                 | Fake Wallet displayed one message payload. Approval produced a Demo receipt and the first simulated $5 holding.                                            |

[Filtered Android logcat](baseline-logcat.txt) records association closure and the process stop and restart. The capture restricts output to fixed lifecycle events because the installed SDK can log RPC parameters. It omits paths that emit authorizations or message payloads.

## Source findings

- Wallet UI kit 4.4.1 retries protocol authorization error `-1` inside the current association even when the original request had no cached authorization. The baseline duplicate prompt matches that behavior.
- The SDK Disconnect button clears the app's persisted session via the kit. It performs no wallet-side token revocation.
- Buy inherits the same authorization retry on a cached token. The MWA spec allows a wallet to reject a previously issued token and defines `deauthorize` to invalidate a supplied token. [MWA authorize and deauthorize](https://solana-mobile.github.io/mobile-wallet-adapter/spec/spec.html#non-privileged-methods)

Fake Wallet reproduced the duplicate prompt and later recovered. The owner's repeated reconnect failure and unexpected disconnect still require a production-wallet trace. The QA emulator has the default Android image and Fake Wallet. Installing a production wallet or a Play Store image awaits owner approval.
