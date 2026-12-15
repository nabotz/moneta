# Moneta

Own what you see. Point the camera at something you use, see the listed companies behind it, and save a little each week into their tokenized stock on Solana.

[Demo video](https://youtu.be/1rkL4GT6KAc) | [Website](https://monetaown.xyz) | [Download GitHub Release v1.0.2](https://github.com/nabotz/moneta/releases/tag/v1.0.2)

<!-- Captured from the signed 1.0.0 release APK. Keep each image at the same fixed width. -->

<img src="docs/assets/screenshots/explore.png" alt="Explore screen with tokenized companies" width="220"> <img src="docs/assets/screenshots/scan.png" alt="Scan result showing listed companies" width="220"> <img src="docs/assets/screenshots/jar.png" alt="Jar ring with two simulated holdings" width="220"> <img src="docs/assets/screenshots/detail.png" alt="Company detail with seven-day token prices" width="220">

## Judge quickstart

Download the [arm64-v8a APK](https://github.com/nabotz/moneta/releases/download/v1.0.2/moneta-release-arm64-v8a.apk) for a Seeker or modern Android phone. Download the [universal APK](https://github.com/nabotz/moneta/releases/download/v1.0.2/moneta-release-universal.apk) for an emulator or older device. Android 7.0 or newer is required. Both files are version 1.0.2, version code 4, and package `app.moneta.own`.

Demo needs no SOL and no funds. Connect a Mobile Wallet Adapter wallet, such as Phantom or Seed Vault, and sign one message. Holdings are simulated and labelled Demo.

Two-minute path:

1. Open the Scan tab and tap **Try a sample photo**.
2. Open a company, tap **Buy $5**, and read **Why this $5?**.
3. Sign the Demo message in your wallet.
4. See the simulated purchase in your Jar.
5. Pin the 2x2 widget and stretch it wide to see prices.

### Release checksums

| APK | SHA-256 |
| --- | --- |
| `moneta-release-arm64-v8a.apk` | `DC99D2718A37692846C6227C03008028AE3DF85C00334D50C31BFD06C9673264` |
| `moneta-release-universal.apk` | `EF27394CEC758CB01EA6E7B90BEF2555CC61BE1FFFCBB8B0190B1977B2F18078` |

The release certificate SHA-256 fingerprint is `FA:40:EF:F8:96:4B:8B:54:27:94:D0:D7:39:C2:E3:ED:96:C0:C7:97:65:41:F9:C1:EA:82:2F:C9:93:EE:C6:36`. This is also published in the app's Digital Asset Links file for Mobile Wallet Adapter identity verification.

On Windows, verify an APK with:

```powershell
Get-FileHash .\moneta-release-arm64-v8a.apk -Algorithm SHA256
```

On macOS or Linux, use:

```bash
shasum -a 256 moneta-release-arm64-v8a.apk
```

## What Moneta does

Moneta connects everyday objects to the companies behind them and helps you build a weekly Jar of tokenized stocks on Solana.

- **Scan.** Take a photo, choose one from your gallery, or use the bundled sample. Moneta identifies catalog matches, explains the relationship, and shows token quotes when available. Eligible matches can prefill a Jar draft. The bundled sample result is labelled sample data.
- **Explore.** Search tokenized stocks, ETFs, and commodities by name or ticker. Browse weekly movers, seven-day sparklines, asset details, token facts, and sourced reasons for price moves when available.
- **Jar.** Choose a company mix, weekly amount, and saving day. The Jar shows each company's share of the total and explains the estimated effect of the next save with **Why this $5?**.
- **Buy.** Demo purchases use one wallet message signature and create a local simulated holding. Eligible Mainnet purchases validate a Jupiter swap before requesting wallet approval.
- **Widget and alerts.** The resizable Android widget shows the next Jar save and prices when wide. Optional local price alerts open an asset detail or buy review.

Tokenized assets involve risk. Issuers can usually freeze transfers or change supply. Moneta does not provide financial advice. Leveraged ETFs carry additional risk, which the app labels where relevant.

## How CoinGecko API is used

The CoinGecko API supplies the tokenized-asset catalog, prices, weekly moves, seven-day charts, logos, token details, holder data, wallet balances, and insights used by Explore, Scan, Jar, the widget, and alerts. Scan matches vision results against the CoinGecko-backed catalog before attaching quotes. The app requests this data through the Moneta Cloudflare Worker, which keeps the CoinGecko key server-side.

Every screen that shows CoinGecko data includes [**Powered by CoinGecko API**](https://www.coingecko.com/en/api/). The same credit appears in the widget price footer and priced local notifications.

## How Solana and Mobile Wallet Adapter are used

Moneta is a native Android app built from the official `expo-kit-wallet` template. Mobile Wallet Adapter connects a compatible wallet and requests approval in that wallet. The app does not manage private keys or embed a keypair.

Demo mode signs one readable purchase authorization message. Moneta verifies the signature on the device, then records a local simulated holding. Demo sends no transaction and requires zero SOL. For an eligible Mainnet purchase, Moneta reviews and validates a Jupiter swap, requests approval through Mobile Wallet Adapter, and reconciles the submitted transaction on Solana.

Supported Seeker wallets can provide a `.skr` name and Genesis verification. A verified Genesis wallet can share a confirmed receipt. Every purchase still requires explicit wallet approval.

## Architecture

```text
Android app
  Scan, Explore, Jar, widget, local Jar and receipt state
       | HTTPS
Cloudflare Worker proxy
  API contract, catalog matching, caching, rate limits, vision calls
       |                         \
CoinGecko API                 Gemini, with Workers AI fallback

Android app  ->  Mobile Wallet Adapter  ->  wallet app  ->  Solana
Android app  ->  Jupiter Swap API for eligible Mainnet quotes and transactions
```

The app calls the proxy for CoinGecko and vision data. API keys stay in Cloudflare Worker secrets and are never shipped in the APK. The catalog and other release data are bundled with the repository.

## Privacy

- No account, login, analytics, or crash-reporting service.
- Photos are resized and re-encoded on the device to remove EXIF metadata, then sent over HTTPS only when you start a scan. Photos are not stored by Moneta. Gemini handles the first attempt and Workers AI can provide a fallback. Avoid scanning sensitive photos because the vision provider may use inputs under its terms.
- The Worker logs failed vision provider status, not the image, prompt, or wallet address. Market and public wallet responses are cached at the edge.
- The Worker receives a public wallet address for balance and cost-basis data. Private keys stay in the wallet. Demo signatures stay on the device. Solana receives Mainnet transactions and their signatures.
- A random install ID is stored on the device and used only for rate limiting. The Jar plan, receipts, and install ID are local MMKV data. Clearing app data removes them.

## Build from source

Prerequisites: Node.js 24, Android Studio with the Android SDK, build-tools 37.0.0, NDK 27.1.12297006, and JDK 17. Windows setup notes, including the CMake workaround for long paths, are in [apps/mobile/README-dev.md](apps/mobile/README-dev.md).

```bash
npm install
npx vitest run packages/shared
npm run android --workspace @moneta/mobile
```

The app needs a development build, not Expo Go, because it uses `expo-dev-client` and native wallet modules.

The proxy and app use environment configuration for local development. Copy `.env.example` to `.env`, provide your own keys, and never commit `.env`, `.dev.vars`, or signing files. `COINGECKO_API_KEY` and `VISION_API_KEY` belong only to the proxy. `EXPO_PUBLIC_PROXY_URL` selects the deployed Worker for a release build. An unset proxy URL uses bundled fixtures.

## Repository layout

| Path | Contents |
| --- | --- |
| `apps/mobile` | Expo Android app and feature screens |
| `apps/proxy` | Cloudflare Worker proxy, caching, rate limits, and server-side keys |
| `packages/shared` | Versioned API schemas and fixtures |
| `scripts/data` | Catalog, ETF profile, alias, and theme builders |
| `data` | Generated catalog and supporting JSON |
| `docs` | Design, specifications, release material, and evidence |

## Credit

Market data by the [CoinGecko API](https://www.coingecko.com/en/api/). Wallet connection, `.skr`, and Seeker Genesis verification use Solana Mobile libraries and Mobile Wallet Adapter. The bundled sample photo is by Pang Kakit, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0).
