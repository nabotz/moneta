# Phantom QA on the signed P0 build

On December 10, 2026, QA installed the owner-approved universal APK from `b2a3f25` on `Moneta_Phantom_QA_API36` (emulator-5566) with `adb install -r`. The installed APK hash matched the artifact. QA independently verified one signer against the public release certificate.

- Artifact: `release-artifacts/b2a3f25/moneta-qa-universal.apk`.
- APK SHA-256: `22a3b2a4cc990024245f053861bebf2f0c4653428f4c3f18f9243254277d52ea`.
- Signing certificate SHA-256: `fa40eff8964b8b542794d0d739c2e3ed96c0c7976541f9c1ea822fc993eec636`.
- Phantom: verified Google Play install, version 26.45.0, new test wallet in Testnet Mode on Solana Devnet.

| Scenario | Observed result |
| --- | --- |
| Disconnect after the APK update | The prior connection survived the update. Disconnect returned to a disconnected Jar and displayed “Wallet disconnected” without a local fallback warning. |
| Close the Connect sheet | Request 19713 returned to Moneta about 0.48 seconds after Close. The Phantom Activity left Moneta's task about 1.09 seconds after Close. No Back interaction. |
| Try again after Close | Phantom used the same process and request 19714. The Connect sheet opened and approval returned to a connected Jar at $0.00. |
| Leave Reconnect unanswered | Request 19715 returned to Moneta about 22.7 seconds after the tap, including association setup. The Jar stayed connected and showed the recovery message. |
| Try again after timeout | Request 19716 opened Phantom without a Connect control in the same process. It timed out about 22.3 seconds after starting and returned to Moneta. |
| Recover after timeout | Starting Demo immediately after a Phantom process reset produced a generic wallet error, followed by another stalled Reconnect. After force-stopping Phantom alone again, the next explicit Reconnect prompt opened and approval returned to Jar. The Moneta process remained the same. |
| Approve one Apple $5 Demo message | Phantom opened Sign message. Confirm returned Moneta to “Demo confirmed.” View Jar showed one Apple simulated holding at $5.00, and the $5.00 Jar total and wallet connection persisted after a Moneta cold restart. |

The QA build passes automatic return, same-process retry after an explicit decline, the bounded authorization timeout, and Phantom Demo receipt verification. A retry after timeout can still stall inside Phantom. QA recovered by force-stopping Phantom in isolation, then approving Reconnect in Jar. The earlier unexpected Jar disconnect did not reproduce in this pass.

## Declined Demo signature and same-process retry

A follow-up on the same installed APK started from a connected Jar after a cold emulator boot. Both attempts opened the Apple $5.00 Demo review. The QA run checked only allowed control labels, Activity metadata and fixed lifecycle events.

| Check | Result |
| --- | --- |
| Close the actual Phantom Sign message sheet | Request 19712 used Phantom's MainActivity within Moneta task 24. Moneta returned to the foreground about 0.50 seconds after Close. The Phantom Activity left that task about 1.22 seconds after Close. No Android Back was needed to return from Phantom. |
| Moneta notice and session | The review showed “You canceled the wallet request. Review the purchase to try again.” Navigating within Moneta to Jar then showed Disconnect wallet and the prior Apple holding. |
| Second Sign Demo message | Request 19713 opened Sign message in the same Phantom process, PID 3474. Confirm returned to Moneta, which showed Demo confirmed and View Jar. No Phantom restart or reconnect was needed between attempts. |
| Jar after approval | View Jar showed Apple and a $9.99 marked-to-market simulated total, reflecting the existing position and the newly approved $5.00 Demo purchase. |

The declined Demo signature did not reproduce the owner's stranded Activity or disconnect on this emulator. The separate timeout test above began with an unanswered Reconnect prompt.

```text
22:31:45.031  startSession   request 19712, Sign message closed
22:32:18.366  endSession
22:32:51.337  startSession   request 19713, Sign message approved
22:32:59.457  endSession
```

## Filtered emulator timeline

Device-side filtering emitted only fixed MWA lifecycle labels and timestamps. QA collected no RPC parameters, authorization tokens, recovery phrase, account details or signed payload.

```text
20:39:21.728  startSession         explicit disconnect
20:39:24.227  endSession
20:39:46.137  startSession         request 19713, Connect closed
20:39:52.556  endSession
20:40:08.999  startSession         request 19714, Connect approved
20:40:24.154  endSession
20:40:46.678  startSession         request 19715, unanswered Reconnect
20:41:08.990  rpc-response-timeout
20:41:08.992  endSession
20:41:24.333  startSession         request 19716, same-process retry stalls
20:41:46.638  rpc-response-timeout
20:41:46.639  endSession
20:42:23.053  startSession         request 19717, first Demo after Phantom restart
20:42:27.581  endSession            Moneta shows a generic wallet error
20:43:01.780  startSession         request 19718, Reconnect stalls
20:43:24.866  rpc-response-timeout
20:43:24.867  endSession
20:44:35.828  startSession         request 19719, Reconnect approved after Phantom restart
20:44:42.069  endSession
20:45:24.384  startSession         request 19720, one Demo message approved
20:45:31.906  endSession
```

## Owner phone QA

On December 11, the owner installed the signed `b2a3f25` universal QA APK on their phone as an update over `de3a51e`. With official Phantom in Testnet Mode, the owner ran the wallet checklist and reported “udah lancar” through Claude. This is the owner's physical-device pass for the P0 wallet flow.

The checklist covered automatic return after closing Connect, retry and approval, automatic return after declining a Demo signature, same-process retry, and retention of the wallet connection and simulated Apple holding after a Moneta cold restart. The owner gave an overall result. Individual outcomes, the Phantom version and execution of the optional unanswered Reconnect case were not reported. No phone logcat was collected.

Live Scan, phone logcat, final release signing and publication remain on hold.
