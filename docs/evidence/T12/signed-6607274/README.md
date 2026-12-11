# Signed Android QA APK at 6607274

On December 12, 2026, the owner approved one Option B signed universal APK from clean `main` at `6607274b0e082b7b80dcc6ca3d0664d729464be1`. Claude built and signed it. The first attempt failed in `:app:createBundleReleaseJsAndAssets` with Windows status `0xC0000005` after Metro completed bundling and before it finished writing the bundle. A retry from the same clean commit produced the authorized APK without source changes.

| Check | Verified result |
|---|---|
| Local archive | `release-artifacts/6607274/moneta-6607274-universal.apk`, excluded from Git |
| Copies | Local archive, owner backup under `%USERPROFILE%/moneta-release/6607274/` and Gradle output under `apps/mobile/android/app/build/outputs/apk/release/` match |
| File size | 163,938,132 bytes |
| File SHA-256 | `7bdf70a3cf7e910467ad868f8860c18c8f45ab1e8993cb629ef153680c4c16a9` |
| APK signing | One v2 signer with certificate SHA-256 `fa40eff8964b8b542794d0d739c2e3ed96c0c7976541f9c1ea822fc993eec636` |
| Manifest | `app.moneta.own`, label Moneta, versionCode 1, versionName `0.0.0`, min SDK 24, target SDK 36 |
| Packaging | 16 KiB ZIP alignment passes. ABIs are arm64-v8a, armeabi-v7a, x86 and x86_64 |
| Bundle | Contains `Moving this week` and the production Moneta proxy URL. `Brands you see every day`, `Scan something you use`, `localhost:8787` and `10.0.2.2` are absent. |

The coordinator independently compared the three copies, ran Android build-tools verification for the signer, manifest and alignment, and checked the listed entries in the bundled JavaScript. The owner has the phone checklist. Phone verification, including physical haptics, is pending. The [Explore emulator QA](../../T8/explore-home/README.md) used the existing dev client before this build.

The final `versionName` remains an owner decision. Further signing needs a separate approval. Live Scan, phone logcat, mainnet trades, logo Worker deployment and publication stay on hold.
