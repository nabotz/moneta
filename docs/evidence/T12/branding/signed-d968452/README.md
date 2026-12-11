# Signed Argus APK verification

The owner approved one signed universal build. Claude used Option B on `d968452` on December 11, 2026. The archived APK was installed as an update on `Moneta_Release_QA_API36` (Android API 36, x86_64). The app launched from the Android launcher. Metro was unnecessary for this packaged run.

| Artifact check | Result |
| --- | --- |
| Archive | `release-artifacts/d968452/moneta-d968452-universal.apk` |
| File size | 163,933,512 bytes |
| File SHA-256 | `8202b5fbafb17b7ee9f1d1da83c8b1022bbe217b9c2f971f2fd725ff1df3456c` |
| Copy verification | The archived file, the owner's backup, the Gradle output and the installed base APK matched |
| Signing | One APK Signature Scheme v2 signer. Public certificate SHA-256 `fa40eff8964b8b542794d0d739c2e3ed96c0c7976541f9c1ea822fc993eec636` |
| Manifest | `app.moneta.own`, label Moneta, version `0.0.0` (1), min SDK 24 and target SDK 36 |
| Packaging | 16 KiB ZIP alignment passed. ABIs are arm64-v8a, armeabi-v7a, x86 and x86_64 |

## On the emulator

| Check | Result | Evidence |
| --- | --- | --- |
| Launcher mask | The AOSP launcher rendered the peacock-blue tile with both rings and the cutout intact in light and dark system appearances. | [Light launcher](d968452-launcher-light.png), [dark launcher](d968452-launcher-dark.png) |
| Cold start | Screen recordings after force-stopping the app show the complete Argus eye on a dark splash in both system appearances. The app background stayed dark through the transition into Scan. | [Light system](d968452-splash-system-light.png), [dark system](d968452-splash-system-dark.png) |
| Three-button navigation | White controls remained visible on a `#0A0A0B` backdrop in both app themes. Android Back returned from Settings to the app. | [Dark app](d968452-navigation-three-button.png), [light app](d968452-navigation-three-button-light.png) |
| Gesture navigation | The gesture handle stayed light on the dark backdrop in both app themes. The edge Back gesture returned from Settings to Explore, and the Home swipe returned to the launcher. | [Dark app](d968452-navigation-gesture.png), [light app](d968452-navigation-gesture-light.png) |

The APK contains the monochrome drawable and both adaptive icon XML variants reference it. This AOSP launcher exposes no Themed icons control in Home settings or Wallpaper & style. Wallpaper tinting still needs a launcher's themed-icon check.

The emulator returned to its starting system appearance, navigation, and network settings. The pass exercised the signed shell and branding. Physical phone QA remains with the owner. Live Scan, further signing, phone logcat, Mainnet trades and publication require owner clearance.
