# Moneta

Own what you see. Point the camera at something you use, see the listed companies behind it, and buy a slice of them as tokenized stocks on Solana with a $5 weekly save.

## Judge quickstart

Install the [arm64-v8a APK](GITHUB_RELEASE_ARM64_V8A_APK) on a Seeker or a modern Android phone, or the [universal APK](GITHUB_RELEASE_UNIVERSAL_APK) on an emulator. Both links are placeholders until the GitHub release is published.

Demo mode needs no SOL and no funds. Connect any Mobile Wallet Adapter wallet, sign one message, and holdings are simulated and labelled Demo.

Two minutes: tap Try a sample photo, open a company, tap Add to Jar, set a weekly save, check Why this $5, pin the 4x2 widget.

Prices are live and carry the Powered by CoinGecko API credit. Scan runs through Gemini with a Workers AI fallback.

Native Android app for the [Long Tail hackathon](https://superteam.fun/earn/listing/long-tail-seeker-mobile-apps-with-coingecko-data), Seeker Mobile Apps track. Built from the official `expo-kit-wallet` template with Expo SDK 58, React Native, `@solana/kit` and Mobile Wallet Adapter. Market data by the CoinGecko API, reached through our own Cloudflare Worker so no key ever ships in the APK.

[Live proxy health](https://moneta-proxy.kelavosy.workers.dev/health)

The universal and arm64 Android releases are signed. The GitHub release link follows the release gate. [Phase F evidence](docs/evidence/T12/README.md)

You need an Android 7.0 or newer device or emulator, and a Mobile Wallet Adapter wallet such as Fake Wallet, Phantom or Solflare. Demo works with a wallet that holds zero SOL. The labels are the exact strings in the app.

**Scan to Jar, about one minute**

1. Open **Moneta** on **Explore**. Demo is the default network. To check, tap the gear icon, then **Network**, and select the **Demo** row.
2. Open **Jar**, tap **Connect wallet** and approve. The Jar reads $0.00.
3. Open **Scan** and tap **Try a sample photo**. The bundled photo goes to the live scan service.
4. On the Apple row, tap **Review demo buy**, or tap **Review $5 demo buy of Apple** at the bottom. Then tap **Review demo amount**, then **Sign Demo message**, and approve the one message request in your wallet.
5. The receipt reads **Demo confirmed**. Tap **View Jar** for the $5 simulated Apple holding.

**Make it weekly, about one more minute**

6. In **Jar**, tap **Set up my Jar**, choose one or more companies and tap **Continue**. Pick an amount and a day. Turn on **Price moves** and tap **Send a test alert** to see the notification and its action. Then tap **Save plan**.
7. Add the **Moneta Jar** widget, 4×2, from your launcher's widget list. It shows the next save and this week's moves. **Save now** opens this week's Demo review. After you sign, the widget reads **Saved this week**.

From a scan result, **Open a Jar draft** turns the eligible companies in the photo into a Jar mix you can review and save.

**If the live scan is slow or fails.** Tap **View saved sample result** on the error to continue on the bundled Apple example, which is labeled as sample data. For a repeatable run, turn on airplane mode before step 3, wait for the error, tap **View saved sample result**, then turn the connection back on before step 4. The proxy allows 30 live scans per day for each installation and IP address, including live scans of the bundled photo.

Demo uses an MWA message signature to add a local simulated holding. The signature requires zero SOL and incurs no network fee. [How Solana Mobile is used](#how-solana-mobile-is-used)

### Verification

| Item                                   | Status on 10 December 2026                                                                                                                                                                                                                           |
| -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Demo path on the Android dev client    | Verified end to end with a fresh wallet holding zero SOL. One MWA message signature, one simulated Apple holding in the Jar. [Live Android report](docs/evidence/T9/README.md)                                                                       |
| Timing                                 | A clean reinstall of the signed APK reached Jar in 35.94 seconds via the saved example, including wallet connection. The live first-install target remains open. [Phase F evidence](docs/evidence/T12/README.md)                                     |
| Signed release APK on a clean emulator | The replacement universal APK processed the bundled photo and reached the live Worker. Starting from the saved example, one Demo signature added a $5 holding to Jar. [Phase F evidence](docs/evidence/T12/README.md#replacement-apks-december-10)   |
| Scan reliability                       | The evaluation of the two-provider path returned HTTP 200 on 21 of 30 photos. P50 was 7.69 seconds and nine requests reached the deadline. **Retry scan** is available after a retryable failure. [30-photo eval](docs/evidence/T3/live-fallback.md) |
| Wallet compatibility                   | Fake Wallet displayed "Verification successful" for the release HTTPS identity and approved one Demo message. Compatibility on Seeker and production wallets is pending. [Phase F evidence](docs/evidence/T12/README.md)                             |
| Mainnet buy                            | Implemented and validated in code. The real xStock buy for the video is waiting on owner approval of the exact trade.                                                                                                                                |

## Screenshots

These screenshots come from the signed Android release. Scan shows the labeled saved Apple example. The Demo review and Explore use CoinGecko market data. [All six release screenshots](docs/evidence/T12/listing/README.md)

| Saved Apple scan with ticker tag                                                    | $5 Demo review                                                                      |
| ----------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| ![Saved Apple result with an AAPL tag](docs/evidence/T12/listing/01-saved-scan.png) | ![Review of a simulated $5 Apple buy](docs/evidence/T12/listing/02-demo-review.png) |

| Demo receipt after one wallet message                                             | First simulated Jar holding                                                |
| --------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| ![Confirmed Demo purchase receipt](docs/evidence/T12/listing/03-demo-receipt.png) | ![Apple holding with a $5 Jar total](docs/evidence/T12/listing/04-jar.png) |

The [T9 live judge path](docs/evidence/T9/README.md) records the earlier live Android development-client run.

## What Moneta does

- **Scan.** Take a photo, pick one from your gallery or open the bundled example. Scan shows catalog matches, photo tags, reasons and token quotes when available. Eligible results can prefill a Jar draft. The saved example is labeled and uses bundled values.
- **Explore.** Search 1,092 tokenized stocks, ETFs and commodities by name or ticker. The home screen shows up to three weekly movers with seven-day sparklines when chart data is available. Stocks, ETFs and Gold filters sit above the Companies list, which is ordered by quoted liquidity. Asset detail includes price charts, sourced **Why it moved** insights, token facts and a fund overview when available.
- **Buy.** Start with a $5 review and use the gold actions to review and approve a purchase. Demo verifies a wallet message and records a simulated holding. Mainnet validates a Jupiter swap before requesting approval through Mobile Wallet Adapter.
- **Jar.** Set a weekly amount from $1 and a target mix. The company-colored ring shows each share around the Jar total. One **Your mix** list shows company percentages and values. For a weekly save with current prices and holdings, **Why this $5?** explains the reserved company and shows **Current mix** alongside the estimate **After this save**. Jar supports an optional local reminder and a weekly recap.
- **Home-screen widget and price alerts.** The Android widget shows the next Jar save and up to three companies, or weekly movers before setup. Its price footer carries the CoinGecko credit. **Save now** opens the weekly review. Optional local alerts watch the Jar mix for 3%, 5%, or 10% moves, with quiet hours and delivery limits. Their actions open asset detail or a buy review.
- **Seeker specifics.** See your `.skr` name and the Seeker verified badge on the Jar, receipt and wallet card. A verified Genesis wallet can share a confirmed receipt using Android's share sheet.

Not financial advice. Tokenized stocks are permissioned assets: the issuer can usually freeze transfers or change supply, and Moneta says so on the asset screen.

## The Argus eye

In Book 1 of Ovid's *Metamorphoses*, Juno sets Argus's hundred eyes in the tail of her peacock. One of those eyes became Moneta's icon, with a gold ring that evokes a coin. Rome's mint stood by the temple of Juno Moneta. The English words "money" and "mint" trace back to her name. [Ovid, Book 1](https://ovid.lib.virginia.edu/book1.html), [British Museum](https://artsandculture.google.com/asset/silver-denarius-showing-juno-moneta/hgHWq91k6IPIug)

## Interaction design

| Principle | How Moneta applies it |
| --- | --- |
| Fitts's law | Explore segments are at least 48 dp tall. Scan review and purchase confirmation place the primary action near the bottom. |
| Hick's law | Jar setup asks for the company mix before the weekly amount and day. |
| Recognition over recall | Company tickers appear on the photo. Explore shows market logos when available and ticker initials otherwise. |
| Visibility of system status | The offline banner gives the price load time and a retry action while cached assets stay visible. |
| Plain language and minimalism | Prices and signed changes sit together. Errors give a recovery action and empty insights stay out of the way. |
| Familiar controls and feedback | Moneta starts on Explore. The Scan tab opens the camera controls. Segments respond as soon as you tap, and haptics accompany the shutter, buy approval and plan saves. |
| Accessible controls | Signed values and selection marks carry meaning alongside color. Text follows system size and motion respects Reduce Motion. |

## How CoinGecko API is used

CoinGecko supplies the token prices, weekly moves, token details and wallet data behind Explore, Scan and Jar. The Android app requests the data and logo files through our Cloudflare Worker. The Worker keeps the CoinGecko key server-side.

### Endpoint to feature map

Upstream routes are the ones the Worker client actually calls, from `apps/proxy/src/coingecko.ts`. Cache times are the Worker's.

| Feature in the app                              | App to Worker route                                                               | CoinGecko endpoint                                                                                              | Cache       |
| ----------------------------------------------- | --------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- | ----------- |
| Explore list, prices, 24h and 7d change         | `GET /catalog`                                                                    | `GET /rwas/markets` with `ids`, `vs_currency=usd`, `price_change_percentage=24h,7d`, `per_page=250`             | 60 s        |
| Price fallback for a token with no RWA row yet  | `GET /catalog`, `GET /assets/:id`                                                 | `GET /onchain/networks/solana/tokens/multi/{mints}` with `include=top_pools`, at most 30 mints per call         | 60 s        |
| Buyability and DEX liquidity                    | `GET /catalog` serves bundled listing metadata                                    | Catalog builder combines `GET /rwas/{id}?tokens=true&tokenized_market_data=true` and `GET /onchain/networks/solana/tokens/multi/{mints}` | build time |
| Company logos                                   | `GET /logos/:imageId/:size/:file` from the optional `logoPath` in catalog or detail | `/rwas/markets` supplies the image URL. The Worker fetches supported images from `coin-images.coingecko.com`. | 7 days |
| Asset detail charts and Explore mover sparklines | `GET /assets/:id?range=7d\|30d\|1y`; movers use `7d`                             | `GET /rwas/{id}/market_chart` with `days=7\|30\|365`                                                            | 15 min      |
| Why it moved                                    | `GET /assets/:id`                                                                 | `GET /insights?coin_id=` for the listing coin id, at most 3 rows                                                | 30 min      |
| Holders on Solana                               | `GET /assets/:id`                                                                 | `GET /onchain/networks/solana/tokens/{mint}/holders_chart`                                                      | 6 h         |
| About this token, issuer can freeze or pause    | `GET /assets/:id`                                                                 | `GET /onchain/networks/solana/tokens/{mint}/info` for `freeze_authority`, `mint_authority`, `decimals`          | 24 h        |
| ETF price on the fund screen                    | `GET /etf/:id`                                                                    | `GET /rwas/markets` for one id                                                                                  | 60 s        |
| Jar holdings and value                          | `GET /wallet/:address`                                                            | `GET /onchain/wallets/{address}/balances?networks=solana`                                                       | 30 s        |
| Cost basis and P&L fields in the wallet payload | `GET /wallet/:address`                                                            | `GET /onchain/wallets/{address}/pnl?networks=solana&per_page=100`                                               | 30 s        |
| Weekly recap in the Jar                         | `GET /recap/:address`                                                             | wallet balances, then `/rwas/markets` and `/insights` per held asset                                            | 1 h         |
| Non-USD quote conversion                        | Quote routes that support `?currency=`                                             | `GET /exchange_rates`, one cached table                                                                         | 1 h         |
| Scan prices next to recognised companies        | `POST /scan`                                                                      | `/rwas/markets` for the matched catalog IDs, with the onchain price fallback when needed                        | 60 s        |
| Android widget, Price moves and priced reminders | `GET /pulse?ids=apple,nvidia&currency=usd`, up to 10 IDs                             | `/rwas/markets` rows with a token price, a real seven-day change and a source timestamp                       | 5 min per currency |

`POST /scan` uses Gemini through the Worker for recognition, with Cloudflare Workers AI as a fallback after two qualifying 503 responses or timeouts. The Worker matches the answer against the bundled CoinGecko-backed catalog and attaches quotes to matched assets. Eligible Scan matches can prefill a Jar draft for review. Pulse uses a fixed buyable-market snapshot per currency and returns the requested IDs. Android controls the schedule for background refreshes, and delivery happens locally.

Read-only checks of the deployed Worker on 9 December 2026 returned 1,092 catalog entries (849 stocks, 241 ETFs, 2 commodities), 783 with a Solana listing and 52 buyable with a positive live quote. `GET /assets/apple` returned 169 chart points for 1W; `GET /assets/nvidia` returned 3 insight rows, a holder count of 235,953 and the issuer control note.

### Data sources

- RWA market and chart prices are for the onchain tokens. Explore mover sparklines use seven-day chart points from asset detail when available.
- ETF holdings, sector weights, expense ratio, dividend yield and net assets come from the Alpha Vantage profile builder. `invesco-qqq-etf` is the bundled profile. Other ETFs display their token quote and show a missing-profile state.
- The wallet payload includes `avgBuyUsd` and `pnlUsd`. Jar displays holdings and their current value.

### Attribution

Every screen that shows CoinGecko data carries **Powered by CoinGecko API**, linked to the CoinGecko API site: Scan results, Explore, asset detail, ETF detail, the buy review, the receipt and the Jar. The home-screen widget, price alerts and the priced weekly reminder show the same credit as text. The [CoinGecko attribution guide](https://brand.coingecko.com/resources/attribution-guide) accepts this form for both market data and onchain data, so one credit covers prices, liquidity, holders, token security and wallet balances.

Successful contract data responses carry `meta.attribution` with the v1 value `Data by CoinGecko API`. The linked display label is defined in [mobile attribution copy](apps/mobile/src/features/api/util/attribution-copy.ts). The website also links its CoinGecko credit.

## How Solana Mobile is used

Mobile Wallet Adapter (MWA) is the wallet path. There is no custom key management, no embedded keypair and no second wallet library.

- **Template base.** The app was scaffolded with `npx solana-mobile@latest create -t expo-kit-wallet`, so the connection plumbing, the provider tree and the `.skr` name resolution the template ships are ours to build on. Our own code is the Scan, Explore, Buy, Jar and Network features on top of it.
- **Connect.** `MobileWalletProvider` from `@wallet-ui/react-native-kit` opens the MWA `authorize` flow. It sends `https://moneta-proxy.kelavosy.workers.dev` as the MWA identity URI. The Jar, the buy review and the wallet card all read the authorized account from the same session.
- **Demo signing.** Demo calls MWA `sign_messages` with one UTF-8 authorization message that names the wallet, the asset, the simulated USDC amount and an intent id. Per MWA 2.0 the wallet appends one 64 byte signature to the original bytes. `apps/mobile/src/features/buy/data-access/demo-buy.ts` checks the payload is exactly the reviewed message plus one signature, verifies it with `verifySignature` against the reviewed address, and only then writes the receipt. A wrong signer, a changed message, a corrupt signature or an extra payload leaves the ledger untouched.
- **Mainnet approval.** Moneta builds a Jupiter swap for an eligible listing and shows a review. The app verifies the mainnet RPC, mint, display multiplier, Jupiter lookup tables, blockhash, fee and simulated token movements before requesting wallet approval. The MWA `sign_and_send_transactions` flow submits the swap, and the app reconciles settlement against that signature. [Transaction validation](apps/mobile/src/features/buy/data-access/buy-transactions.ts) [Buy flow](apps/mobile/src/features/buy/data-access/use-buy-flow.ts)
- **Token-2022 amounts.** xStocks are Token-2022 mints with a `scaledUiAmountConfig` (dividend) multiplier. The app reads the multiplier from the mint extension, picks `current` or `next` by the effective timestamp, and shows UI amounts. The proxy applies the same multiplier to wallet balances before display, so the Jar total equals the rows under it.
- **`.skr`.** `@solana-mobile/skr-domain` resolves the primary `.skr` name on a mainnet RPC, and the name replaces the address in the Jar heading and on the receipt wallet row. `.skr` and the Genesis Token live on mainnet regardless of the cluster the app trades on.
- **Seeker Genesis Token.** `@solana-mobile/skr-genesis-token` checks the wallet on mainnet. Verified wallets get the Seeker badge and can share a confirmed receipt with the asset name and Demo or Mainnet label. The shared text omits wallet identifiers, amounts and signatures. Scan, Buy and Jar are available to every compatible wallet.
- **Android entry points.** The 4 × 2 Moneta Jar widget opens a weekly review with **Save now**. A local price notification opens the asset detail or a $5 review. Both review paths still require wallet approval before a purchase. [Widget and alert implementation](apps/mobile/src/features/jar-pulse)

Wallets can match the Android package and signing certificate against the Worker's Digital Asset Links statement. Fake Wallet verified the QA APK identity and signed a Demo message. Repeat that check on the final APK. [Signed QA evidence](docs/evidence/T13/signed-f8f3054/qa/README.md) [Release identity check](docs/release/android-apk.md#phase-e-release-identity-check)

## Solana dApp Store readiness

The listing copy for 1.0.0, Argus icon, two banner proposals, landing page and policy sources are ready for final review. The owner selects a banner, supplies publisher details and public links, and approves publication. The final signed APK and its matching listing captures are release gates. [Listing kit](docs/release/dapp-store-kit.md) [Banner proposals](docs/release/assets/banner-proposals/README.md) [Website publishing instructions](apps/website/README.md)

| Public field | Value |
| --- | --- |
| Website | `[WEBSITE_URL]` |
| Terms of Service | `[TERMS_URL]` |
| Privacy Policy | `[PRIVACY_URL]` |
| Publisher and support email | `[PUBLISHER_NAME]`, `[SUPPORT_EMAIL]` |
| Signed Android release | `[RELEASE_URL]` |
| Demo video | `[VIDEO_URL]` |

## Privacy

What the current build does, in plain terms.

- **No account, no login, no analytics.** There is no sign-up, no user id on a server, and no analytics or crash reporting SDK in the dependency tree. Nothing is profiled.
- **Photos.** Moneta resizes and re-encodes a photo on the device to remove EXIF metadata. When you tap **Scan photo**, Moneta sends the JPEG to the proxy over HTTPS. Gemini handles the first attempt and one retry. If both attempts time out or return HTTP 503, the proxy can send the same JPEG to Cloudflare Workers AI within the 10-second scan budget. On its free tier, Google may use inputs to improve its products. Avoid scanning sensitive photos. [Gemini API Additional Terms of Service](https://ai.google.dev/gemini-api/terms)
- **What the Worker logs.** Workers Logs and observability are enabled on the deployed Worker. A failed vision line records the provider (`gemini` or `workers_ai`), the failure kind and the upstream HTTP status. It does not record the image, the prompt or your wallet address. The CoinGecko key travels in a request header so it cannot appear in a logged URL.
- **Cache on the server.** The Worker caches market data and public wallet data at the edge. Entries become stale after their freshness window and may be kept for up to seven days to serve during upstream errors.
- **Wallet address.** The Worker sends the public wallet address to CoinGecko for balances and cost basis. Your wallet keeps the private keys. Demo signatures stay on the device. Mainnet transactions and their signatures go to Solana.
- **Install id.** A random UUID is generated once, stored in MMKV, and sent as `x-moneta-install-id` for rate limiting only. It is not linked to your wallet.
- **On-device storage.** The install id, the Jar plan, and Demo and mainnet receipts live in MMKV on the device. Clearing the app's data removes them. There is no server copy to delete because there is no server account.
- **Bundled sample photo.** "Iphone back.jpg" by Pang Kakit, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0), credited in the app and in `apps/mobile/assets/scan/CREDITS.md`. In a fixtures-only build photos stay on the device.

## Run it locally

Prerequisites: Node.js 24, Android Studio with the Android SDK, build-tools 37.0.0 and NDK 27.1.12297006, and JDK 17 for the React Native Gradle plugin. Full Windows notes, including the CMake 3.31.6 workaround for long paths, are in [apps/mobile/README-dev.md](apps/mobile/README-dev.md).

```bash
# from the repository root. The install step needs prior owner approval in an existing worktree.
npm install                      # npm workspaces, run this first in a fresh worktree
npx vitest run packages/shared   # contract tests
npm run android --workspace @moneta/mobile
```

The app needs a development build, not Expo Go, because of `expo-dev-client` and native wallet modules.

Environment. `.env.example` is tracked and declares only `COINGECKO_API_KEY`. Copy it to `.env`, fill in your own values, and never commit them. `.env` is git ignored.

| Variable                          | Used by                      | Purpose                                                                                        |
| --------------------------------- | ---------------------------- | ---------------------------------------------------------------------------------------------- |
| `COINGECKO_API_KEY`               | `apps/proxy`, `scripts/data` | CoinGecko Pro key. Declared in `.env.example`. Set as a Worker secret in production            |
| `VISION_API_KEY`                  | `apps/proxy`                 | Gemini API key for photo scan. Read from the environment, set as a Worker secret in production |
| `VISION_BASE_URL`, `VISION_MODEL` | `apps/proxy`                 | Optional vision overrides. Both are public `[vars]` in `wrangler.toml`, not secrets            |
| `SOLANA_RPC_URL`                  | `apps/proxy`                 | Optional mainnet RPC override for the Token-2022 multiplier lookup                             |
| `ALPHAVANTAGE_API_KEY`            | `scripts/data`               | Optional, for rebuilding ETF profiles                                                          |
| `EXPO_PUBLIC_PROXY_URL`           | `apps/mobile` at build time  | Public base URL of the deployed Worker. Unset means the app runs on bundled fixtures           |

`EXPO_PUBLIC_PROXY_URL` is compiled into the JavaScript bundle. A release APK must be built with it pointing at the deployed Worker, otherwise the app runs on sample data with no live prices. The release runbook checks this.

CoinGecko and vision keys exist only as Worker secrets. Nothing in `apps/mobile` can read them, so an unpacked APK yields no key. `.env`, `.dev.vars`, `*.keystore` and `*.jks` are git ignored.

## Repository layout

| Path              | Contents                                                                                                                   |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `apps/mobile`     | Expo Android app. Routes in `src/app`, features in `src/features/<name>/{data-access,ui,util}`                             |
| `apps/proxy`      | Cloudflare Worker (Hono and zod) that serves contract v1, caches, degrades stale on error, rate limits and holds both keys |
| `packages/shared` | API contract v1 as zod schemas, plus fixtures                                                                              |
| `scripts/data`    | Catalog, ETF profiles, aliases and theme builders                                                                          |
| `data`            | Generated JSON: catalog, aliases, themes, ETF profiles                                                                     |
| `docs`            | Design, plan, specs, decisions, evidence, and the release kit in `docs/release`                                            |

## Reproduce the APK

Everything needed for shipping lives in [docs/release](docs/release/README.md): the Windows APK and signing runbook, the GitHub release steps after gate G3, the dApp Store kit with verified current requirements, and the privacy policy page text.

## Status and known gaps

Open items, listed so they are not mistaken for finished work:

- The approved clean-emulator run is pending the owner's signed release APK.
- The signed APK still needs a clean-device check for MWA identity, authorization and Demo signing.
- Scan latency and availability are a best-effort budget. On the 30-photo evaluation the whole path succeeded on 21 photos with a p50 of 7.69 seconds and nine deadline expirations, and Gemini's own live responses have ranged from about 3.4 to 8.5 seconds. See [the T3 eval](docs/evidence/T3/live-fallback.md).
- Wallet compatibility beyond Fake Wallet is unverified.
- One ETF has a fund profile. Other ETFs show the live token price and a clear missing-profile state.
- The optional Explore basket and the Jar handoff for it stay on a task branch and are not on `main`.

## Credit

Market data by the CoinGecko API. Wallet connection, `.skr` and the Seeker Genesis Token check use Solana Mobile's Mobile Wallet Adapter and libraries. Sample photo by Pang Kakit, CC BY-SA 4.0. Not financial advice.
