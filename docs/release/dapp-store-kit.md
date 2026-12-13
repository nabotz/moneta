# dApp Store kit

Listing copy and assets for Moneta 1.0.0. The owner signs, publishes and submits. Solana Mobile's listing and submission requirements were checked on 13 December 2026. [Listing guidelines](https://docs.solanamobile.com/dapp-store/listing-page-guidelines) [Submit a New App](https://docs.solanamobile.com/dapp-store/submit-new-app)

## 1. Verified current requirements

| Item | Requirement |
| --- | --- |
| App name and short description | At most 25 and 50 characters, respectively. |
| Icon and banner | Opaque 512 × 512 px icon and 1200 × 600 px banner. |
| Listing previews | 4 to 8 screenshots or videos, with matching dimensions. Use portrait 9:16 or landscape 16:9. At least 1080 px on both edges is recommended. Images are JPG, PNG, GIF or WebP at most 3 MB each. Videos are MP4 at most 30 MB each, preferably 1920 × 1080. |
| APK | Signed Android release APK, with `arm64-v8a` support, no larger than 2 GB. Package name must exactly match the APK. |
| Web and contact | Public HTTPS developer website, separate Terms of Service and Privacy Policy URLs, a support email and a contact email. |
| Publisher | Verified individual (KYC) or company (KYB) and a publisher wallet with a little SOL. The owner reviews the Publisher Policy and Developer Agreement. |

The portal uses the publisher wallet to sign app registration and release transactions. A submitted release enters review. Solana Mobile says review results typically arrive in three to four business days. [Submission steps](https://docs.solanamobile.com/dapp-store/submit-new-app)

## 2. Field-by-field readiness

| Field or item | Value / status | Owner or final release dependency |
| --- | --- | --- |
| App name | **Moneta**. Copy ready. | Paste into listing. |
| Package name | `app.moneta.own`, configured in Android source. | Confirm exact package in the final signed APK. |
| Version | `1.0.0` with version code `2`, configured in source. | Confirm manifest and record final artifact hashes. |
| Short description | **Scan products. Build a weekly Jar.** Copy ready, 34 of 50 characters. | Paste into listing. |
| Long description | Ready below. | Paste into listing. |
| What's New | Ready below for `1.0.0`. | Paste into release form. |
| Category | DeFi suggested. | Solana Mobile places the app in a category during review. |
| Icon | [Argus 512 px PNG](assets/moneta-icon-512.png) ready. | Upload the opaque icon. |
| Banner | Owner selected [01. Camera to company](assets/banner-proposals/01-camera-to-company.png). The opaque 1200 × 600 px render uses the Dark saved Apple result with the gold review button and linked CoinGecko credit. [Banner QA](assets/banner-proposals/README.md) | Compare with the final signed APK capture after the freeze, then upload. |
| Listing screenshots or videos | Final set pending. See [capture order](#4-release-screenshots). | Recapture from the approved final APK. |
| Android APK | Previous signed QA evidence is available. [Signed QA build](../evidence/T13/signed-f8f3054/README.md) | Authorize final signing, verify and publish the release artifact. Add the public release URL when available. |
| Publisher profile | Moneta Team | Choose individual or company, create profile and complete KYC or KYB. |
| Developer website | [https://monetaown.xyz](https://monetaown.xyz) serves the Workers Static Assets site. [Workers fallback](https://moneta-long-tail.kelavosy.workers.dev) | Approve the website update with the public APK URL when it is available. [Deploy runbook](../../apps/website/README.md#cloudflare-workers-release) |
| Terms of Service | [https://monetaown.xyz/terms/](https://monetaown.xyz/terms/) ([site copy](../../apps/website/legal/terms.html)) | Confirm the public page while signed out before submitting. |
| Privacy Policy | [https://monetaown.xyz/privacy/](https://monetaown.xyz/privacy/) ([canonical source](../../apps/website/legal/privacy.html)) | Check the public publisher and support details before submitting. |
| Support email | [support@monetaown.xyz](mailto:support@monetaown.xyz) | Verify Cloudflare Email Routing delivers to the owner's inbox. |
| Contact email | [support@monetaown.xyz](mailto:support@monetaown.xyz) | Confirm the publisher receives portal mail at this address. |
| Publisher wallet | Pending. | Connect the publishing wallet, fund it and approve the portal transactions. |
| Publisher Policy and Developer Agreement | Official links below. | Read before submitting. |
| Submit for review | Pending. | Sign the portal transactions and check that the release enters review. |

## 3. Listing copy

### App name

```text
Moneta
```

### Short description

```text
Scan products. Build a weekly Jar.
```

### Long description

```text
Point your camera at something you use. Moneta helps you find the listed companies behind it and discover their tokenized stocks on Solana.

Browse Explore for token prices, weekly changes and seven-day charts for the movers. Open an asset to check liquidity and read sourced context when available. Eligible Scan matches can open a Jar draft for you to review.

Set a weekly amount and pick your companies. The Jar shows company shares in a ring using logo colors and one Your mix list. When current prices and holdings are available, Why this $5? explains the weekly choice and shows your current mix next to the estimated mix after the save. Review the amount and approve each purchase in your wallet.

Pin Moneta Jar on your Android home screen to see the next save and weekly moves with CoinGecko credit. Tap Save now to open the same review, or turn on Price moves for local alerts from your Jar.

With Demo mode, a compatible wallet signs one message to record a simulated purchase. Demo needs no SOL. For eligible Mainnet purchases, review the quoted swap and approve it through Mobile Wallet Adapter. Moneta does not hold your private keys.

Powered by CoinGecko API. Tokenized assets involve risk and this is not financial advice. Leveraged ETFs can magnify losses and may behave differently over longer periods.
```

### What's New for 1.0.0

```text
First public release. Scan everyday products, explore tokenized stocks and turn eligible matches into a Jar draft. See company shares in a logo-colored ring and one mix list. Compare your current and estimated mix in the weekly review. Follow the gold buy, sign and save actions in the app. Open a weekly review from the Android widget, try local Price moves alerts, or make a simulated purchase in Demo with no SOL.
```

### Category

Suggest **DeFi** for wallet-approved purchases of tokenized assets on Solana. Solana Mobile presents DeFi as a store category, and the submission guide says it places each approved app in the appropriate category. [Solana Seeker](https://solanamobile.com/seeker) [Submit a New App](https://docs.solanamobile.com/dapp-store/submit-new-app#after-submission)

## 4. Release screenshots

Capture the final signed build with a common 9:16 resolution. Aim for Scan with its saved-example label, the $5 Demo review, the confirmed Demo receipt, and Jar. Add Explore and the 4 × 2 widget if the frozen artifact passes QA. Keep the foreground data credit and Demo labels visible. Use existing [v3 Scan](../evidence/T5/v3-scan.md) and [signed T13 device QA](../evidence/T13/signed-f8f3054/qa/README.md) as framing references. [Official screenshot limits](https://docs.solanamobile.com/dapp-store/listing-page-guidelines#screenshots)

## 5. Attribution

The app and website show **Powered by CoinGecko API**, linked to CoinGecko on their data screens. The Android widget, price alerts and priced weekly reminders display the credit as text. The API response keeps the existing contract attribution field. [Attribution guide](https://brand.coingecko.com/resources/attribution-guide) [Mobile attribution copy](../../apps/mobile/src/features/api/util/attribution-copy.ts)

## 6. Submission checklist

- [ ] Publisher profile, identity verification and publishing wallet ready.
- [ ] Public website, Terms and Privacy URLs open while signed out. Confirm support and contact emails.
- [x] Owner chose banner direction 01, Camera to company.
- [ ] Compare the banner with the final signed APK and confirm the final icon and 4 to 8 matching preview captures.
- [ ] Verify the approved signed APK supports `arm64-v8a` and matches `app.moneta.own`, `1.0.0` and version code `2`.
- [ ] Paste approved listing copy and What's New, then approve the required signing prompts.
- [ ] Confirm the release enters review and watch for the Solana Mobile email.

## Official references

- [Listing Page Guidelines](https://docs.solanamobile.com/dapp-store/listing-page-guidelines)
- [Submit a New App](https://docs.solanamobile.com/dapp-store/submit-new-app)
- [Build and Sign an APK](https://docs.solanamobile.com/dapp-store/build-and-sign-an-apk)
- [Publisher Policy](https://docs.solanamobile.com/dapp-store/publisher-policy) and [Developer Agreement](https://docs.solanamobile.com/dapp-store/agreement)
- [Long Tail Seeker track](../tracks/long-tail-seeker-mobile-apps-with-coingecko-data.md)
