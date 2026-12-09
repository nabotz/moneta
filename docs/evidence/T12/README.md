# T12 signed Android APK and Phase F

December 9, 2026. The signed APK verified the HTTPS MWA identity in Fake Wallet and added a $5 Demo holding from a zero-SOL wallet. The bundled photo failed to decode in the installed release. The separate gallery test reached the live Worker and hit the daily scan limit. The live judge path still needs a complete timed run.

## APK and deployment

- Release source `748a74f76468232311e15287d6d63caf7350ed88`. Claude built and signed on the owner's machine using the owner's external Gradle properties.
- `apps/mobile/android/moneta-release.apk` is 163,848,429 bytes. Its file SHA-256 is `519543242eb69605078821bd33b09f44ec394b5684c5488040c522f288b44bbe`.
- Android build-tools 37 verified one v2 signer. The public certificate SHA-256 is `fa40eff8964b8b542794d0d739c2e3ed96c0c7976541f9c1ea822fc993eec636`.
- Build-tools 37 passed the APK's 16 KiB ZIP alignment check with `zipalign -c -P 16 -v 4`.
- Package `app.moneta.own`, version `0.0.0` (1), minSdk 24, targetSdk 36, and ABIs `arm64-v8a`, `armeabi-v7a`, `x86` and `x86_64`. The build bundled Hermes JavaScript with the production proxy URL.
- Worker version `c3348bbb-ab6b-462b-81f7-bdd9dcbaee28` served the [Digital Asset Links statement](https://moneta-proxy.kelavosy.workers.dev/.well-known/assetlinks.json) with HTTP 200, exact `application/json` and the matching signer at 16:16 UTC. The statement names `app.moneta.own`. Health and catalog both returned HTTP 200. Catalog returned 1,092 assets with 52 live quotes.

The release build needed CMake 3.31.6 to avoid a Windows path-length failure. The owner approved one online Gradle retry to fetch the missing AndroidX Lifecycle 2.9.3 artifacts. A transient JavaScript bundling crash passed on retry. These findings and the build-tools 37 signer label are reflected in the [runbook](../../release/android-apk.md).

## Separate clean emulator

Installed the APK on `Moneta_Release_QA_API36`, a separate API 36 x86_64 emulator, with Fake Wallet 2.2.0 already present. The T9 dev client and data stayed on their existing emulator. The test used the packaged app with no Metro process.

| Checkpoint                                | Seconds from start | Evidence                                                                                                                                    |
| ----------------------------------------- | -----------------: | ------------------------------------------------------------------------------------------------------------------------------------------- |
| APK installation complete                 |               1.26 | ADB reported a successful streamed install.                                                                                                 |
| Scan entry ready                          |               5.32 | [Scan entry](01-release-scan-entry.png)                                                                                                     |
| MWA reports “Verification successful”     |              11.32 | [Wallet identity](02-release-wallet-identity.png)                                                                                           |
| Wallet connected, Jar empty               |              13.94 | [Empty Jar](03-release-empty-jar.png)                                                                                                       |
| Bundled photo tapped                      |              16.27 | The app showed “Moneta could not read this photo.” [Sample error](04-release-scan-failure.png)                                              |
| Apple result via the labeled saved sample |              59.57 | The test harness resumed after an exception, then selected the saved result.                                                                |
| One MWA message prompt                    |             115.52 | The live catalog refreshed during Buy review, so the updated price was reviewed before signing. [Wallet prompt](07-release-mwa-message.png) |
| Demo receipt                              |             117.79 | [Receipt](08-release-demo-receipt.png)                                                                                                      |
| First Apple holding in Jar                |             120.43 | [Jar](09-release-first-holding.png)                                                                                                         |

The 120.43-second observation includes the harness interruption, saved-sample recovery and the catalog re-review. The live 60-second target remains open. The T9 timing used the warm-Metro dev client with the wallet already connected.

The receipt shows a simulated $5.00 USDC purchase and 0.01418801 AAPL. The test wallet approved exactly one off-chain message. Public RPC checks after signing returned zero lamports for the test account on Mainnet (slot 479462064) and Devnet (slot 531241876). Looking up the message signature as a transaction returned null on both clusters.

The gallery test selected the credited Apple JPEG through Android Photo Picker. The [preview](10-release-gallery-preview.png) loaded and the app then showed the [daily scan quota response](11-release-gallery-quota.png) from the production Worker. No live recognition result was available in this pass.

## Timed repeat with the saved example

Reinstalled the same APK on the separate test emulator and connected a fresh Fake Wallet test account. The repeat reached the first $5 holding in **35.94 seconds from the start of installation** and **34.43 seconds from the launch command**. Fake Wallet verified the release identity at 11.61 s, the bundled photo returned the same local error at 18.74 s, the saved result opened at 21.55 s, and one Demo message prompt appeared at 31.02 s. The receipt opened at 33.30 s. This measures the saved-example recovery path. Live recognition remains to be timed.

[Repeat run checkpoints](saved-example-timing.json)

## Release-only sample failure

The signed APK includes `app.moneta.own:drawable/assets_scan_phoneapple01`. Android resolved it to `res/d6.jpg`, whose SHA-256 matched the bundled source JPEG. Logs showed Glide interpreting the resource name as `/assets_scan_phoneapple01`, followed by `FileNotFoundException`. The release app needs to pass an Android resource URI to the image manipulator. Retest the live bundled sample and one gallery photo in the next signed APK. Production-wallet and physical Seeker checks remain open.

Pi passed the source fix `6f1a313` in `ctx_5d1fb80d1719`. It merged at `be49b41`. The fix supplies Glide's Android resource URI only for the bundled drawable and keeps other inputs on the existing JPEG path. All 284 Vitest tests, mobile TypeScript and Expo lint passed. The next signed build still needs to demonstrate live recognition and the photo rendering behind the tags.
