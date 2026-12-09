# Release kit

Everything needed to ship Moneta: the signed Android APK, the GitHub release, and the Solana dApp Store submission. Written on 9 December 2026 against `main` at `faa3dd8`, with the shipped T5, T6, T7 and T8 source read directly.

Scope: documentation only. Nothing here was executed. No key was generated, no keystore opened, no APK signed, no repository pushed and no listing submitted. The commands are for the owner to run, and the actions that publish are owner-only.

## Files

| File                                                 | Contents                                                                                                                                                                     |
| ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [android-apk.md](android-apk.md)                     | The Windows runbook: unsigned Gradle build, `zipalign`, owner-only `apksigner`, clean-device verification, SHA-256, GitHub release after gate G3, MWA release identity check |
| [dapp-store-kit.md](dapp-store-kit.md)               | Verified current dApp Store requirements, the listing copy, the icon and screenshot gaps, evidence candidates, and the submission checklist                                  |
| [privacy-policy.md](privacy-policy.md)               | The privacy policy text for the required public page, matched to what the app actually does                                                                                  |
| [Judge quickstart](../../README.md#judge-quickstart) | The judge path itself, kept at the top of the repository README                                                                                                              |

## Order of operations

1. **Feature freeze, then source freeze.** Confirm the commit. Everything below signs one immutable build.
2. **Owner draws the release key.** Once, outside the repository, kept out of git and out of chat.
3. **Unsigned Gradle build, then align and sign.** One sequence, in [android-apk.md phase C](android-apk.md#phase-c-generate-the-android-project-build-unsigned-then-sign).
4. **Verify the artifact.** `apksigner verify --print-certs`, package name, `arm64-v8a`, file size.
5. **Clean-device run of the judge path.** Separate test device, timed, screenshots into `docs/evidence/T12/`.
6. **Release identity check.** HTTPS origin plus `assetlinks.json`, then a compatible-wallet check with no "Verification failed".
7. **Gate G3.** The coordinator's readiness gate. Nothing is published before it.
8. **Public repository and GitHub release.** Owner only.
9. **dApp Store submission.** Owner only, after the website, terms and privacy pages are live.

Steps 2, 5, 6, 8 and 9 need the owner. Steps 3 and 4 need the owner's key, so they are effectively owner steps too. A worker can prepare text, hashes and checklists and stop there.

## What is verified and what is still open

Verified read-only on 9 December 2026:

- SDK build-tools 37.0.0 present with `zipalign.exe` and `apksigner.bat`; build-tools 36.0.0 also installed.
- Generated Android project uses `applicationId 'app.moneta.own'`, `versionCode 1`, `versionName "0.0.0"`, `minSdkVersion 24`, `targetSdkVersion 36`, and builds all four ABIs including `arm64-v8a`.
- `buildTypes.release` currently uses `signingConfigs.debug`, so the release build must be made unsigned before signing with the owner key.
- No Git remote is configured yet.
- The deployed Worker answered `/health` and `/catalog` with HTTP 200, 1,092 catalog entries, 783 with a Solana listing and 52 buyable.
- Production Worker `7c72221a` serves the two-provider scan: Gemini first, then Cloudflare Workers AI after two Gemini 503 responses or two timeouts.
- The icon source is 1024 x 1024 with partial alpha, so it needs a flat 512 x 512 export for the store.
- Store screenshots on hand are 1080 x 2400, which is 9:20 rather than the 9:16 the guidelines specify.

Still open, in priority order:

1. Signed release APK, and its timed clean-device run. No clean-device timing exists yet. The 57-second figure in [the T9 report](../evidence/T9/README.md) is a debug baseline only: a warm-Metro dev-client pass with the wallet already connected, excluding the first bundle and three earlier failed scans. Never restate it as first-install timing for the signed APK, and never restate it as a release number without measuring.
2. MWA dApp identity verification. Fake Wallet showed "Verification failed" for `moneta://moneta` and still allowed approval, so the release identity is unproven.
3. Keystore choice and custody, and authorization to install on a clean device.
4. Publisher website, terms of service page, hosting for the privacy policy, and a support email. The privacy policy text is drafted but its public page is unpublished.
5. Icon and screenshot exports in store dimensions.
6. The CoinGecko attribution string question. `Data by CoinGecko API` is a paraphrase of the four accepted forms, and the onchain layer is attributed to GeckoTerminal separately. Both are contract or coordinator decisions.
7. Owner approval of the exact xStock trade for the demo video.

## Dependencies on the owner

| Dependency                                               | Blocks                                          |
| -------------------------------------------------------- | ----------------------------------------------- |
| Release keystore generated and stored outside the repo   | Any signed APK                                  |
| Approval to install on a clean device or emulator        | Clean-device verification and timing            |
| An owner-controlled HTTPS origin                         | MWA release identity check                      |
| Website, terms page, privacy page hosting, support email | dApp Store submission                           |
| Publisher wallet with a small SOL balance, KYC or KYB    | dApp Store submission                           |
| Decision on the attribution string                       | Final store copy and the CoinGecko track answer |
| Approval of the exact Mainnet trade                      | Mainnet buy in the demo video                   |
| Gate G3                                                  | Public repository and GitHub release            |
| Owner runs the publishing steps                          | Everything that leaves the machine              |

## Official references

All verified read on 9 December 2026.

Android:

- App signing: https://developer.android.com/studio/publish/app-signing
- `apksigner`: https://developer.android.com/tools/apksigner
- `zipalign`: https://developer.android.com/tools/zipalign
- Building from the command line: https://developer.android.com/studio/build/building-cmdline
- React Native signed release builds: https://reactnative.dev/docs/signed-apk-android

Solana Mobile:

- dApp Store overview: https://docs.solanamobile.com/dapp-store/intro
- Build and sign an APK: https://docs.solanamobile.com/dapp-store/build-and-sign-an-apk
- Submit a new app: https://docs.solanamobile.com/dapp-store/submit-new-app
- Listing page guidelines: https://docs.solanamobile.com/dapp-store/listing-page-guidelines
- Publishing CLI: https://docs.solanamobile.com/dapp-store/publishing-cli
- Publisher Policy: https://docs.solanamobile.com/dapp-store/publisher-policy and https://solanamobile.com/publisher-policy-web
- Developer Agreement: https://docs.solanamobile.com/dapp-store/agreement
- MWA dApp identity verification: https://solana-mobile.github.io/mobile-wallet-adapter/spec/spec.html#dapp-identity-verification
- MWA message signing: https://solana-mobile.github.io/mobile-wallet-adapter/spec/spec.html#sign_messages

CoinGecko:

- Attribution guide: https://brand.coingecko.com/resources/attribution-guide
- Brand kit: https://brand.coingecko.com/resources/brand-kit
- RWA endpoints: https://docs.coingecko.com/reference/rwa-overview

Project:

- Track rules: [docs/tracks/long-tail-seeker-mobile-apps-with-coingecko-data.md](../tracks/long-tail-seeker-mobile-apps-with-coingecko-data.md)
- Win plan: [docs/WIN_PLAN.md](../WIN_PLAN.md)
- Roadmap: [docs/ROADMAP.md](../ROADMAP.md)
- Design and copy rules: [docs/ANTI_SLOP.md](../ANTI_SLOP.md)
