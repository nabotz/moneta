# GitHub Release text for Moneta 1.0.2

Use the tag `v1.0.2` on the `main` commit that contains `239c756`. Attach the two APKs built and signed from `239c756` through Option B, archived in `C:/mr/release-artifacts/239c756/`. Keep `v1.0.0` published as the earlier release.

Paste everything below the line as the release description.

---

## Moneta 1.0.2

Own what you see. Point your camera at something you use, see the listed companies behind it, and save a little each week into their tokenized stock on Solana.

Built for Solana Seeker for the Long Tail hackathon, Seeker Mobile Apps track. Market data [Powered by CoinGecko API](https://www.coingecko.com/en/api/).

Demo video: https://youtu.be/1rkL4GT6KAc

### Download

| File | For | Size | SHA-256 |
| --- | --- | --- | --- |
| `moneta-release-arm64-v8a.apk` | Seeker and modern Android phones | 52.3 MB | `DC99D2718A37692846C6227C03008028AE3DF85C00334D50C31BFD06C9673264` |
| `moneta-release-universal.apk` | Android emulators and older devices | 156.7 MB | `EF27394CEC758CB01EA6E7B90BEF2555CC61BE1FFFCBB8B0190B1977B2F18078` |

Both APKs are version 1.0.2 (version code 4), package `app.moneta.own`, signed with the release certificate whose SHA-256 fingerprint is `FA:40:EF:F8:96:4B:8B:54:27:94:D0:D7:39:C2:E3:ED:96:C0:C7:97:65:41:F9:C1:EA:82:2F:C9:93:EE:C6:36`. The same fingerprint is published in the app's Digital Asset Links file, which Mobile Wallet Adapter uses to verify Moneta.

### Install

1. Download the APK that matches your device.
2. Open it and allow installs from this source when Android asks.
3. Open Moneta. Android 7.0 or newer is required.

### Try it in two minutes

Demo mode needs no SOL and no funds. Connect any Mobile Wallet Adapter wallet, such as Phantom or Seed Vault, and sign one message. Holdings are simulated and labelled Demo.

1. On the Scan tab, tap Try a sample photo.
2. Open a company, then Buy $5 and read Why this $5?
3. Sign the Demo message in your wallet.
4. See the purchase land in your Jar.
5. Pin the 2x2 widget and stretch it wide to see prices.

### Changes since 1.0.0

- Fixed a freeze of up to 16 seconds when returning to Moneta after a minute away. Explore sorted and indexed all 1,092 assets with locale-aware string calls, which Hermes on Android runs through JNI. It now uses plain comparisons.
- The catalog is cached for 60 seconds and refreshed on resume only when stale. A purchase no longer forces a catalog download.
- Widget and price-move refreshes wait until the screen transition after a purchase has finished.

Installing 1.0.2 over 1.0.0 keeps your Jar and wallet connection. Both releases use the same signing key.

### What is in this release

- Scan: a photo becomes the listed companies behind it, through Gemini with a Workers AI fallback.
- Explore: weekly movers, company and ETF detail with 7-day token prices.
- Jar: a weekly save plan with a company-coloured ring and Why this $5?.
- Buy: Demo purchases signed in your own wallet, with USDC or SKR as the Demo payment.
- A resizable home screen widget and optional price-move alerts.

### Verify the download

On Windows: `Get-FileHash .\moneta-release-arm64-v8a.apk -Algorithm SHA256`

On macOS or Linux: `shasum -a 256 moneta-release-arm64-v8a.apk`

### Links

- Website: https://monetaown.xyz
- Support: support@monetaown.xyz

Tokenized assets involve risk. Moneta does not provide financial advice.
