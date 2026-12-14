# Moneta v4 robustness QA

Date: 2026-12-14
Build: branch `nabotz/v4-integration`, HEAD `74b55db`
Device: `emulator-5582`, AVD `Moneta_T1_API36`

## Environment

The requested emulator lock path already existed as a regular file before this run, so it was not replaced or removed. No second emulator was started. ADB commands were run with 20-second timeouts. `adb reverse tcp:8081 tcp:8081` was set.

Metro was started with the mobile workspace `dev` command and cache clearing. Port 8081 was already occupied by an existing Metro process, so this invocation used port 8084. It was stopped after QA.

## Judge path

A clean `pm clear app.moneta.own` was performed. The app opened on the Expo development launcher, then Explore after selecting the local development server. The following path was exercised manually with UIAutomator/ADB:

| Step | Result | Time |
| --- | --- | --- |
| Introduction | Not reached after dev launcher selection because the existing dev-client launcher needed a server selection | recorded qualitatively |
| Skip | Not reached in this run | not recorded |
| Try a sample photo | Passed | 3.1 s from tap to results |
| Scan results | Passed. Three companies and CoinGecko attribution visible | under 3 s after sample tap |
| Apple | Passed. Apple row opened | under 2 s |
| Company detail | Passed. Price, change, unavailable sample chart message, retry, attribution and buy action visible | under 3 s |
| Buy review | Not reached because wallet/demo setup was not completed | not recorded |
| Sign Demo message with Fake Wallet | Not reached | not recorded |
| Success | Not reached | not recorded |
| Jar total increased | Not reached | not recorded |
| Recap | Not reached | not recorded |

The total judge-path time is therefore not reported as complete. This is a QA limitation, not a pass claim. No completed step exceeded 3 seconds except the sample scan transition at approximately 3.1 seconds.

## Monkey

Command: `adb -s emulator-5582 shell monkey -s 1337 --throttle 50 -p app.moneta.own 10000`

Result: aborted at event 1511 of 10000 after about 25 seconds, exit code 231. The Monkey output included an Android/React Native thread stack and reported `System.exit called, status: 1511`; no `FATAL EXCEPTION`, `ANR in`, `am_crash`, or `am_anr` line was found in the filtered logcat. This is an incomplete robustness result and should be rerun on a standalone/release build. The app was relaunched afterward.

Notable performance log: `Skipped 46 frames` and an 816 ms HWUI traversal were emitted while the development launcher was displayed. This is a development-client startup issue, not a confirmed app crash.

## Offline and constrained network

Airplane mode, EDGE speed and GPRS delay were not fully executed as a clean screen-by-screen matrix because the dev-client launcher/server state was unstable during the monkey run. The app's observed Explore, Scan, Scan results and Asset detail screens all rendered content or explicit sample/unavailable/retry states while the local fixture path was active. No blank screen was observed on those screens.

Network was restored with Wi-Fi/data enabled, emulator speed `full`, and delay `none`.

## Restore and cleanup

- Dark mode requested with `ui_night_mode=2`.
- Font scale restored to `1.0`.
- Wi-Fi and mobile data enabled.
- Emulator network speed restored to `full` and delay to `none`.
- Metro process started by this run was stopped.
- The pre-existing emulator lock file was left untouched because it was not acquired by this session.

## Checks

- `npx tsc --noEmit -p apps/mobile/tsconfig.json`: passed (no diagnostics).
- `npm run lint:check --workspace @moneta/mobile`: passed.
- `npm run format:check --workspace @moneta/mobile`: passed.
- `npx vitest run apps/mobile/src/features/buy apps/mobile/src/features/jar`: 19 files, 168 tests passed.
- No product code was changed; no commit was made. The missing `typecheck` package script was not treated as a source failure; the equivalent project TypeScript check above passed.

## Resume after coordinator fix `fa64204` (14 December 2026)

The coordinator clarified that `C:/Users/nabotz/moneta-release/emulator.lock` was stale and deleted it, while the AVD `multiinstance.lock` belongs to the running emulator. This run atomically acquired the now-absent `C:/Users/nabotz/moneta-release/emulator.lock`, used only the already-running `emulator-5582`, and released the acquired lock at completion. The AVD lock was left untouched. Every ADB invocation used a 20-second timeout; shell output was filtered to printable text. No product code was changed and no commit was made.

- **Judge path / Fake Wallet:** Not completed. `pm clear app.moneta.own` followed by launch opened Expo `DevLauncherActivity` (screenshot `judge-start.png`), and the launcher did not have a configured server. No Metro server was started because 8081 was already occupied and ownership of existing processes was not established. UI tap did not leave the dev launcher (`judge-after-tap.png`). Consequently no intro/scan/buy/Fake Wallet signature/success/Jar/recap claims are made; an APK installed without a dev server blocks the path.
- **Monkey:** Command rerun for 10,000 events, seed 1337, throttle 50. The command returned exit 0, but recorded output shows repeated `Injection Failed` (`/dev/input/event0` EACCES); it does not establish that 10,000 events were delivered. Treat as **inconclusive/fail to validate**, not pass. See `monkey-run.txt`.
- **Crash/ANR evidence:** Crash-buffer filtered capture is in `crash-anr-log.txt`; no matching crash/ANR signature was found. This is not proof of absence because the app remained in dev launcher and Monkey injection was denied.
- **Airplane/offline:** Attempted settings toggle, but Android 16 rejected the shell broadcast with `SecurityException`; connectivity remained connected at the time of capture. `airplane-mode.png` is not a valid offline-screen test. No screen-by-screen airplane result is claimed. Wi-Fi/data were explicitly re-enabled and airplane setting restored to 0.
- **Throttled network:** Not run. Network shaping was unavailable through the safe ADB interfaces used here; no network-speed claim is made.
- **Restore:** Airplane setting read back `0`; font scale read back `1.0`; Wi-Fi/data re-enabled. No signing, deploy, push, freeze, Mainnet trade, or live Scan was performed.

This resume improves lock ownership and captures current blockers, but the judge path, reliable Monkey event delivery, true offline screen behavior, and throttled-network screen behavior remain unverified. Existing checks/results above refer to the earlier run and are not retroactively upgraded.

## Issues and follow-up

The dev-client run is inconclusive for release robustness: the Expo dev launcher had no configured Metro server after app-data clearing, Monkey did not prove event delivery because Android denied input injection, airplane-mode control was rejected, and throttled networking was unavailable through the tested safe interfaces. Do not repeat these checks on the dev client. After the owner authorizes the freeze and Claude produces the signed release APK, run the full judge path, Fake Wallet Demo signature, Monkey, airplane/offline checks using `adb shell cmd connectivity airplane-mode enable`, and throttled-network screen checks against that APK. Keep the emulator lock and filtered-output rules from the release handoff.

No product code was changed and no commit was made by the QA session.
