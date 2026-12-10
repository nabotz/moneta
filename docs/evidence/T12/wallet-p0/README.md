# P0 wallet authorization baseline

The owner reported two problems with Phantom on the signed arm64 APK from `de3a51e`. Rejecting Connect left subsequent attempts failing. The wallet later disconnected unexpectedly. The Phantom version and phone logcat are pending through Claude.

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

Fake Wallet reproduced the duplicate prompt and later recovered. The owner's repeated Phantom reconnect failure and unexpected disconnect still require a production-wallet trace. The owner approved a separate Google Play QA emulator and official Phantom installation with an empty test wallet. The existing emulator and T9 are separate from this setup. The owner has kept physical-phone logcat on hold.

The separate `Moneta_Phantom_QA_API36` emulator booted with the checksum-verified Google Play system image. The installed universal APK hash matches `de3a51e`. The owner installed official Phantom through Google Play. Package metadata on emulator-5566 reports `app.phantom`, installer `com.android.vending`, version 26.45.0 and build 57035. Phantom was at its welcome screen. QA stopped at More Options, before the Create Recovery Phrase step. Claude has the handoff for the owner to complete a new empty wallet locally.

## Reviewed fix

Pi passed commit `c0c5d9b` in cross-provider review `ctx_dbf4322f8d05`. It merged into `main` at `aacf3dd`. Connect and Buy call `authorize` once per association. Jar offers an explicit reconnect, and disconnect attempts wallet-side revocation before clearing the local session. The template devnet memo still uses the SDK authorization helper. Buy directs users to Jar to reconnect if their cached authorization is rejected.

All 300 tests in 21 files passed on merged `main` with dotenv loading disabled, including 16 new wallet tests. Mobile and proxy typechecks, Expo lint and changed-file formatting passed.

Phantom verification is pending. On both the signed baseline and a build containing the fix, check decline and explicit retry, one off-chain Demo signature, and a cold restore after stopping Moneta with Phantom in front. Exercise disconnect with Phantom available and unavailable on the fixed build. Capture only association lifecycle, process events and error codes from logcat. Release signing and live Scan remain on hold pending owner clearance through Claude.

## Phantom decline and Connect timeout

On the signed arm64 baseline `de3a51e`, the owner declined a Demo message in official Phantom. The owner reported that Phantom stayed in front until they pressed Android Back, and that a subsequent wallet sheet appeared and vanished.

The owner screenshot `phantom-connect-timeout-de3a51e.png`, kept outside the repo, shows a disconnected Jar, the Connect wallet button, and the old “Could not connect wallet” toast with “Try again” and a Java timeout for response ID 1. The toast and source at `de3a51e` establish that the timed-out retry used Connect. The screenshot contains no wallet address or token. Whether the Jar disconnected after the declined Demo message or the owner disconnected manually remains unconfirmed. This APK predates the `aacf3dd` change to use sanitized wallet errors.

- The installed MWA adapter 3.0.2 waits up to 90 seconds for a JSON-RPC response. The first request on this path is authorization. The reported timeout is consistent with an established association and an unanswered request. The transport normally cancels an outstanding request when it disconnects. A captured timeline is still needed to attribute the vanished sheet. [MWA JSON-RPC client](https://github.com/solana-mobile/mobile-wallet-adapter/blob/main/android/clientlib/src/main/java/com/solana/mobilewalletadapter/clientlib/protocol/JsonRpc20Client.java)
- In the installed Android TurboModule, `invoke` blocks on the response future. React Native dispatches both `invoke` and `endSession` on its native modules queue. A JavaScript timer can reject its own promise, but the queued teardown still depends on the native call returning. Releasing the Moneta lock early would expose a retry that the adapter cannot yet start.
- Pi passed `eed0c68` in `ctx_993b315689a7`. It merged at `79d8963`. The installed Kotlin adapter rejects a response timeout with a stable code, React Native copies that code into the error, and the MWA JavaScript wrapper carries it forward. Moneta uses the code to show Recents recovery instructions during authorization. The regression test covers cache retention, teardown, and a new association on explicit retry. All 301 tests, mobile typecheck, Expo lint and changed-file formatting passed on merged `main`. The adapter's 90-second response deadline still applies.

For dedicated-emulator QA, reproduce the declined Demo message and the Jar Connect retry. Record the Jar connection state after decline and whether a wallet sheet disappears. If it does, check for an MWA activity cancellation in the filtered lifecycle trace and compare with a retry after closing Phantom in Recents. New wallet setup is pending. The Phantom version on the owner's phone is still unknown. Phone testing and phone logcat remain on hold.

### Phantom shown in Moneta's task

The owner's second screenshot, `phantom-stuck-in-moneta-task.png`, shows Phantom Home in Testnet Mode on the Recents card carrying Moneta's launcher icon. Phantom also has its own Recents card. This supports the report that Moneta's task still shows Phantom after decline. The screenshot cannot identify the Activity that draws that page or its result target.

Android's `finishActivity(requestCode)` finishes an Activity linked to the original caller and matching result identifier. It sends a canceled result and may leave a separately launched Home Activity in the task. The installed adapter uses a fixed request code and a single callback, so a late canceled result could tear down a subsequent association. A native cleanup candidate should capture the originating Activity, isolate each association's result code and disarm its callback before requesting that Android finish the Activity. [Android Activity reference](https://developer.android.com/reference/android/app/Activity#finishActivity(int)) and [Android 16 implementation](https://github.com/aosp-mirror/platform_frameworks_base/blob/android16-release/services/core/java/com/android/server/wm/ActivityRecord.java#L3196-L3202)

The owner confirmed that after closing the apps from Recents and reopening Moneta, Connect worked again on `de3a51e`. This verifies the recovery step on their phone. The reset affected both apps, so the report does not isolate which task, Activity, process or session state was responsible. The result of closing only the Moneta card is pending through Claude.

On the dedicated emulator, compare the Phantom component, Android task ID and result target while the MWA sheet is open and again just after decline, before pressing Back. Use only those fields and the lifecycle events already allowlisted for this pass. Compare the next Connect with and without a Recents task reset. Keep the authorization deadline and Activity cleanup separate so each can be verified independently.

## Dedicated Phantom baseline reproduction

The owner completed a fresh wallet on emulator-5566. The baseline ran the Play Store Phantom 26.45.0 with Testnet Mode enabled and Solana Devnet selected. The Moneta universal APK matched the verified hash for `de3a51e`. No live Scan, Mainnet transaction, physical-phone logcat or signing build was used. [Filtered adapter events](phantom-qa-logcat.txt)

| Scenario | Observation |
| --- | --- |
| Close the Phantom Connect sheet | On task 16, `app.phantom/.MainActivity` targeted `app.moneta.own/.MainActivity` with request code 0 while the sheet was open. After Close and `endSession`, Phantom was still resumed with the same result target. The first Android Back showed Phantom Home. The second returned to Moneta with a disconnected Jar. |
| Tap Jar Connect again | The adapter started a fresh session and called `authorize`. Phantom's Activity opened again, and no Connect control remained. After more than 90 seconds, the second Android Back returned to the Jar with the response timeout for RPC ID 1. The filter reported `association-cancelled` only after Back, adjacent to `endSession`. The interval from `authorize` to that teardown was about 127 seconds, which includes the wait before returning to Moneta. |
| Clear only Moneta in Recents | Task 16 and the Moneta process were removed. Phantom's original task 15 and the same Phantom process remained. Connect after Moneta relaunched in task 17 again stalled in `authorize`. |
| Force-stop and reopen only Phantom | Moneta kept the same process. Phantom restarted in a new process, the Connect sheet could be approved, and Moneta returned to a connected Jar at $0.00. |
| Close an actual Demo message sheet | The Apple $5 Demo request reached `reauthorize` followed by `sign_messages`. After Close, the Phantom Activity finished and Moneta resumed in about half a second. The Jar stayed connected. A second Demo request opened normally. |
| Force-stop Moneta with the second Demo message sheet open | The pending request received no approval. The cold launch restored the connected Jar, still at $0.00. |
| Approve a new Demo message after the restart | Phantom closed its sheet and returned to Moneta. Moneta displayed “The wallet message could not be verified. Review the purchase and sign again.” No Demo receipt was confirmed. The signed response format was not collected. |

The Activity result target confirms that scoped native Activity cleanup can address the leftover Connect page. The same-process Phantom stall survived Moneta's task and process reset, so Activity cleanup and the authorization timeout need independent verification. On this emulator the post-Demo-decline disconnect did not reproduce. The approval verification error is a separate P0.

The Demo proof change accepts one detached 64-byte signature or the exact requested message with one appended signature. Both paths verify the same prepared message and Ed25519 wallet key before writing a receipt. The MWA SDK's sign-in fallback can also consume a detached signature. Tests cover a valid detached proof and reject the wrong message, wallet, signature count and length while preserving existing receipts. Pi passed `f58115b` in `ctx_e1e2c4302f50`. It merged at `ee089c1`. All 303 tests, mobile typecheck, Expo lint and formatting passed on merged `main`. The specific Phantom response shape and end-to-end fix remain unverified.

Native candidate `e171056` compiled offline. The Expo build overlay pins the upstream native source, tracks the launching Activity and limits native authorization RPCs to 20 seconds. Pi review `ctx_1289cbc0e5da` found that the timeout rejection still relied on JavaScript calling `endSession` before Android closed the wallet Activity. The baseline logged `authorize` after the handshake and `endSession` only after Back returned to Moneta. The handshake has a separate 10-second wait.

Follow-up `2265b4c` schedules dismissal of the owned Activity on the Android main thread at the authorization timeout. Normal teardown still closes the transport and releases the session lock. Offline Debug and Release Kotlin/Java compilation passed. Pi passed the re-review in `ctx_14db25a05ee0`, and the change merged at `b2a3f25`. Merged `main` passed 303 tests, seven native source checks, mobile typecheck, Expo lint and changed-file formatting. The source checks supplement compile evidence. An authorized device build still needs to show automatic return after decline or timeout, retry with the same Phantom process, and a verified Demo receipt.

The [signed `b2a3f25` emulator QA pass](phantom-qa-b2a3f25.md) verified automatic return, same-process retry after declining Connect, and a Phantom-approved Demo receipt. An unanswered authorization returned in about 23 seconds including setup. A subsequent retry in that Phantom process stalled and returned via the same timeout. Force-stopping Phantom and approving a fresh Reconnect recovered.

The owner ran the wallet checklist on their phone with the same signed QA APK and official Phantom in Testnet Mode. They reported an overall pass through Claude. The optional timeout case remains unconfirmed on the phone. [Owner phone QA](phantom-qa-b2a3f25.md#owner-phone-qa)
