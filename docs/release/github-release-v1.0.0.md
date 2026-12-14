# GitHub Release text for Moneta 1.0.0

Use the tag `v1.0.0` on commit `e29c7a8e465dda3619d9fc356907dedc801f811d`, the same commit as `freeze-v4-2026-12-14d`. Attach the two APKs from `C:\Users\nabotz\moneta-release\e29c7a8\`. Push only `main` and the release tag to the public repository. Do not push the working branches, `refs/orca` refs or the freeze tags.

Paste everything below the line as the release description. Fill the video link before publishing.

---

## Moneta 1.0.0

Own what you see. Point your camera at something you use, see the listed companies behind it, and save a little each week into their tokenized stock on Solana.

Built for Solana Seeker for the Long Tail hackathon, Seeker Mobile Apps track. Market data [Powered by CoinGecko API](https://www.coingecko.com/en/api/).

### Download

| File | For | Size | SHA-256 |
| --- | --- | --- | --- |
| `moneta-release-arm64-v8a.apk` | Seeker and modern Android phones | 52.3 MB | `B03595C9E00ADC0493405B8ACAED854F3D8B50C2EB62354598AFDEDBA0D2F008` |
| `moneta-release-universal.apk` | Android emulators and older devices | 156.7 MB | `DAE48DB803D9D3AF2811898D20BC55891A8398E46F6EE811C1E5250C3BC28C94` |

Both APKs are version 1.0.0 (version code 2), package `app.moneta.own`, signed with the release certificate whose SHA-256 fingerprint is `FA:40:EF:F8:96:4B:8B:54:27:94:D0:D7:39:C2:E3:ED:96:C0:C7:97:65:41:F9:C1:EA:82:2F:C9:93:EE:C6:36`. The same fingerprint is published in the app's Digital Asset Links file, which Mobile Wallet Adapter uses to verify Moneta.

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
- Demo video: VIDEO_LINK
- Support: support@monetaown.xyz

Tokenized assets involve risk. Moneta does not provide financial advice.
