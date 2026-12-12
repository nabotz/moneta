# Signed universal QA APK at f8f3054

On 12 December 2026 the owner approved one replacement Option B signed universal Android QA APK after the release optimizer check. The candidate was built from clean f8f3054ef58c9377a45f86189383f82aea364427 with the WorkManager constructor fix. Gradle reported BUILD SUCCESSFUL in 1m 23s.

| Check | Result |
| --- | --- |
| Archive | release-artifacts/f8f3054/moneta-f8f3054-universal.apk |
| Size | 164,149,333 bytes |
| APK SHA-256 | 3f9d2f0eadb81f7097a3d1154f09672eb04ce648cbf1991c4598fdeb4bbf1742 |
| Signer | One APK Signature Scheme v2 signer |
| Public certificate SHA-256 | fa40eff8964b8b542794d0d739c2e3ed96c0c7976541f9c1ea822fc993eec636 |
| Package | app.moneta.own, versionCode 1, versionName 0.0.0 |
| ABI | arm64-v8a, armeabi-v7a, x86, x86_64 |
| ZIP alignment | 16 KiB verification passed |
| Widget | MonetaWidgetProvider present in the signed Android manifest |
| Build content | Production proxy URL in the JS bundle. No loopback proxy endpoint. |
| Packaged classes.dex | Identical to the verified R8 output. SHA-256 a85236173459b96ddbd1df8fc523b1ec40acbf89cafff2d01d93e3e335648bdc. The R8 output contains the public WorkDatabase_Impl no-argument constructor. |

The replacement has the same release certificate published by production Digital Asset Links. The previous candidate and blocker evidence are [archived separately](../signed-cbe3ecb/README.md).

## Device QA

The signed replacement reached Explore on clean install. Fake Wallet verified Moneta and signed a Demo message for a $5 simulated Apple holding. The bundled Scan example opened with the emulator offline.

The temporary emulator stopped after the first run. A new temporary overlay on the same release AVD completed the weekly flow with the same APK. The home-screen widget showed Save now, opened the Demo review, and showed Saved this week after explicit Fake Wallet approval. [Device walkthrough and captures](qa/README.md)

Pi approved the two-file startup fix in a read-only review. The signed candidate covers the emulator checks above. Live Scan, Mainnet funds, physical Seeker and submission publishing were outside this QA run.
