# T5 Android Scan integration

The Scan tab accepts camera captures, Android photo-picker selections and the bundled iPhone JPEG. Camera and gallery photos show a preview and wait for **Scan photo**. **Try a sample photo** submits the bundled JPEG after the notice on the source screen. A fixture build shows labeled company results for that bundled photo and lets users preview their own photos without sending them.

## Changes

- `apps/mobile/assets/scan/` bundles the verified 960 × 720 JPEG, 104,386 bytes. Its SHA-256 is `0f8ab7151294655b101033448ebbec44d21778623b5036dc0ea4fbeeac5b3e3d`, matching the reviewed corpus. The app links the Pang Kakit credit and the CC BY-SA 4.0 license. [Wikimedia Commons source](https://commons.wikimedia.org/wiki/File:Iphone_back.jpg), [Photo license](https://creativecommons.org/licenses/by-sa/4.0)
- `apps/mobile/src/features/scan/data-access/scan-photo.ts` re-encodes each source from a decoded bitmap, preserving aspect ratio and capping each edge at 1,024 pixels. It sends at most `MAX_IMAGE_BYTES` of decoded JPEG data, removes the encoded cache file after use and drops the base64 from settled mutation variables. Moneta removes temporary camera and picker copies when replacing the photo or leaving the Scan screen entirely.
- `apps/mobile/src/features/scan/util/scan-upload.ts` runs preparation and submission through the existing `useScan` mutation. It suppresses duplicate taps, handles input, network, upstream and daily-limit failures, and discards results from replaced requests. A request that has already reached the proxy can still finish server-side and count toward the scan limit.
- `apps/mobile/src/features/scan/ui/scan-feature-entry.tsx` passes `photoUri`, the validated `ScanResult`, the fixture flag and navigation callbacks. The detail callback sends the catalog ID to `/explore/[assetId]`. For an eligible Demo match, the buy callback sends the catalog ID and `amountCents: '500'` to `/buy`. T6 checks current catalog eligibility and handles the receipt and Jar navigation. The integrated entry mounts the tagged results component and passes its photo credit. [Integrated judge path](judge-path.md)

## Native packages

| Package | Resolved version | Reason |
|---|---:|---|
| `expo-camera` | `58.0.14` | Native preview, permission and still capture |
| `expo-image-picker` | `58.0.10` | Android system photo picker |
| `expo-image-manipulator` | `58.0.16` | Decode to bounded dimensions and encode a fresh JPEG |

The owner approved these packages and the emulator rebuild on December 9, 2026. `expo-asset` and `expo-file-system` already ship with Expo. The coordinator declared these existing resolutions explicitly for the bundled asset URI and cache cleanup. The merged debug manifest contains `CAMERA` and omits `RECORD_AUDIO`. React Native adds the dev-menu overlay permission to the debug manifest.

## Checks

```text
Mobile TypeScript (tsc --noEmit): exit 0
Mobile ESLint (eslint src --max-warnings 0): exit 0
Mobile Prettier (prettier --check .): All matched files use Prettier code style!
Vitest 5.1.2 (mobile and shared): 10 test files passed, 110 tests passed

Android :app:assembleDebug, x86_64
BUILD SUCCESSFUL in 4m 16s
586 actionable tasks: 586 executed

adb install -r -t: Success
Activity launch: Status: ok, Activity: app.moneta.own/.MainActivity
```

APK built with Expo dotenv loading disabled and the existing Android toolchain. The generated Expo package list contains `CameraViewModule`, `ImagePickerModule` and `ImageManipulatorModule`. The in-place install preserved existing wallet and Jar data on `emulator-5554` (Android API 36, x86_64).

```text
C:\Users\nabotz\orca\workspaces\Longtail\t5-scan-integration\apps\mobile\android\app\build\outputs\apk\debug\app-debug.apk
111304404 bytes
SHA-256 A12A9E2EB0CCA1879501F96B9DF5C7B45F48F8CFBF02B0C6CAC53C7412362C56
```

| Action | Observed result |
|---|---|
| Start the dev client | Scan opens with the sample action visible and the photo credited. [Scan entry](scan-entry.png) |
| Choose camera, deny, then grant for this session | Gallery and the sample remain available after denial. A second request opens the live preview. [Prompt](camera-permission.png), [Denied](camera-denied.png), [Viewfinder](camera-viewfinder.png) |
| Switch to Explore with the camera open | Android records a camera disconnect. Returning to Scan shows the source choices. |
| Take a photo | The captured emulator frame shows the camera’s test timestamp. The fixture build explains how to see company results with the bundled sample. [Captured photo](camera-capture.png) |
| Open the gallery, cancel, then select the seeded JPEG | Cancelling returns to the source choices. The selected JPEG opens in the preview. [Gallery preview](gallery-selection.png) |
| Submit a captured photo with a temporary local response mock | Android produced the bounded JPEG and entered upload progress. The simulated network error exposed **Retry scan**, which led to the theme fallback. This check ran without HTTP and the temporary test wiring was removed. [Retry](mock-retry.png), [No match](mock-no-match.png) |
| Try the bundled sample and review Apple | The normalized sample reached the existing validated fixture path. The Apple action opened **Review demo buy** with $5.00. [Sample results](sample-results.png), [Review](apple-demo-review.png) |
| Sign through Fake Wallet and open Jar | Moneta recorded a simulated $5.00 receipt and displayed Apple in Jar. The test wallet already had Demo holdings. [MWA sign](fake-wallet-sign.png), [Receipt](demo-confirmed.png), [Jar](demo-jar.png) |

The Demo authorization used wallet message signature `5Gm5WBrdya46Bvk6RnPL1AiWYDnfyYeD4CuYMvo92w2XZeUeNFj8ihXXauEnVaJP4xFsL44ZYi1eHxqPUadA55zV`. Demo did not broadcast a transaction. The emulator run did not check the wallet’s on-chain balance.

## Design pre-flight and remaining verification

- The live viewfinder or selected photo is the focal point at full size and reduced scale. The flow uses the existing native tabs, neutral surfaces and text colors, with no gradients, card stacks or animated loading loops added by Scan.
- Copy uses sentence case except the official license name and market tickers. The screen uses the app’s light and dark text tokens and 48 dp button targets. The live privacy notice mentions Gemini and free-tier use before upload. The results view and buy review show CoinGecko attribution.
- The integrated Android pass verified the tagged result screen and fixture-based wallet and Jar handoff. The physical Seeker check, live Worker path and timed signed-APK judge flow remain pending. [Integrated evidence](judge-path.md) The development checks used fixtures or the temporary on-device mock. The automatic shell review blocked the command to configure Metro against a loopback HTTP mock, so the on-device fallback test used an in-process response fixture.
