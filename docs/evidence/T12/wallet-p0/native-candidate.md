# T12 Phantom Android MWA candidate

## Baseline

On the signed `de3a51e` APK with Play Store Phantom 26.45.0 in Testnet Mode on Solana Devnet, closing the Connect sheet sent two `authorize` calls in one legacy session before `endSession`. Phantom MainActivity stayed resumed in Moneta's task, reporting Moneta MainActivity as the result target and request code `0`. A later Connect waited for RPC response 1 and showed the timeout when Moneta foregrounded. The trace recorded association cancellation only after Android Back.

Clearing only the Moneta Recents card restarted Moneta and reproduced the failure with the same Phantom process. Force-stopping and reopening only Phantom recovered Connect with the same Moneta process. In the separate sign-message case, declining the actual signature prompt returned directly to Moneta and the Jar stayed connected.

## Candidate

- `apps/mobile/app.config.js` adds the Android project Gradle mod in `apps/mobile/android-mwa/with-mwa-android-overlay.js`. A regular Expo prebuild writes the Gradle include into the generated Android project.
- `apps/mobile/android-mwa/overlay.gradle` checks the autolinked package version (`3.0.2`), the SHA-256 of its original Kotlin bridge (normalized to LF), and the Android project's declared clientlib version (`2.1.1`). It replaces that one Kotlin compiler input by exact file path. The autolinked package, generated bridge spec, and clientlib still supply the rest of the integration. Review the overlay and refresh the guard together when updating the SDK.
- The Kotlin bridge captures the launching Activity and allocates a distinct request code in the process. It recognizes cancellation while the matching association handshake is pending. Teardown disarms result handling on Main, closes the transport, finishes the captured request and headless task on Main, and releases the mutex. A failed launch before Android accepts the request only closes the scenario and cleans up the headless task.
- The response deadline is 20 seconds per native `authorize` or `reauthorize` RPC. Other methods, including signing, retain 90 seconds. The bridge continues to reject a response timeout with `Timed out waiting for response` so the merged guidance remains available. It logs fixed lifecycle messages.

The overlay adds zero dependencies.

## Offline verification

The compile used copies of pre-existing workspace dependencies and the Android cache. Expo used `EXPO_NO_DOTENV=1` and `--no-install` with a local Android template repacked without its bundled debug keystore. The Gradle dry run selected module code generation and compile tasks.

```text
Expo prebuild --platform android --no-install
✔ Updated package.json | no changes
✔ Finished prebuild
Overlay include count after second prebuild: 1

Gradle --offline :solana-mobile_mobile-wallet-adapter-protocol:compileReleaseJavaWithJavac
> Task :solana-mobile_mobile-wallet-adapter-protocol:compileReleaseKotlin
> Task :solana-mobile_mobile-wallet-adapter-protocol:compileReleaseJavaWithJavac
BUILD SUCCESSFUL
Resolved clientlib: 2.1.1
Version guard rejected fixture package 3.0.3 with the original Kotlin source

node --test apps/mobile/android-mwa/overlay.check.mjs
tests 4
pass 4
fail 0

Mobile typecheck: exit 0
Wallet session Vitest: Test Files 1 passed (1), Tests 17 passed (17)
Changed-file ESLint: exit 0
Changed-file Prettier: all matched files use Prettier code style
```

The Kotlin compiler reports the expected deprecation on the legacy `reauthorize` constant. The compiled module contains the deadline selection and the Android `Activity.finishActivity(int)` call. The installed source hash still matches the guard.

## Native timeout follow-up

In the same baseline trace, `endSession` first appeared after Android Back brought Moneta to the foreground, even though the `authorize` call had been pending for over 90 seconds. The installed adapter registers an empty async headless task, and React Native reports the task finished when its promise resolves. The cause of the delayed `endSession` delivery remains unknown.

The native authorization timeout now posts Activity cleanup to Main before rejecting the existing timeout promise. The posted work checks the original launch by identity and disarms its result callback. Timeout cleanup and normal teardown share the same one-shot finish operation. The session stays available for the JavaScript transaction's `finally`, which closes the transport and releases the mutex through normal teardown. The Gradle overlay targets `compileDebugKotlin` and `compileReleaseKotlin`.

```text
Offline Gradle dry run: MWA codegen and compile tasks only
> Task :solana-mobile_mobile-wallet-adapter-protocol:compileReleaseKotlin
> Task :solana-mobile_mobile-wallet-adapter-protocol:compileDebugKotlin
> Task :solana-mobile_mobile-wallet-adapter-protocol:compileReleaseJavaWithJavac UP-TO-DATE
> Task :solana-mobile_mobile-wallet-adapter-protocol:compileDebugJavaWithJavac
BUILD SUCCESSFUL

Debug and Release bytecode: Main dispatch, launch identity check, disarm and Activity finish
Node source checks: 7 passed, 0 failed
Wallet session Vitest: 17 passed
Mobile typecheck, changed-file ESLint and Prettier: exit 0
```

## Remaining device evidence

This was a compile-only candidate. The dispatched scope held device execution, installation, signing, live Scan and physical-phone work. Candidate screenshots and transaction signatures require a separate authorized QA run. Verify decline and retry with the same Phantom process, elapsed time on an unanswered authorization, Android Back before establishment, and the decline and approve paths on the actual signing sheet. Scoped Activity cleanup can end the result-targeted Activity. The baseline isolates Phantom process state as a factor, and the candidate's effect on retry in that process is still unverified.
