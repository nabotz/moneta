# Superteam submission

Long Tail, Seeker Mobile Apps. Copy these answers once the release links are available and the owner has checked them in a signed-out browser. [Track listing](https://superteam.fun/earn/listing/long-tail-seeker-mobile-apps-with-coingecko-data)

| Form field | Answer |
| --- | --- |
| Public GitHub repository | Pending public repository publication. |
| Installable APK | Pending final signed release asset. |
| Demo video | Pending upload. The video must show the wallet flow, run at most three minutes and play for anyone with the link. |
| Project name | Moneta |
| One-line pitch | Scan what you use, find the listed companies behind it, and build a weekly Jar of tokenized stocks on Solana. |
| What role does CoinGecko API play in your project? | Copy the CoinGecko answer below. |
| How does your app use Solana? | Copy the Solana Mobile answer below. |
| Team members' X handles | Owner to confirm. |
| CoinGecko API feedback (optional) | Copy the feedback below. |
| Project website (supplemental, where the form permits) | [https://monetaown.xyz](https://monetaown.xyz) |

The publisher is **Moneta Team**. The public support address is [support@monetaown.xyz](mailto:support@monetaown.xyz), with delivery to be verified through Cloudflare Email Routing. The Publisher Portal uses the standalone [Terms of Service](https://monetaown.xyz/terms/) and [Privacy Policy](https://monetaown.xyz/privacy/) URLs. The website runs on Workers Static Assets. The [Workers fallback](https://moneta-long-tail.kelavosy.workers.dev) is available for checks. Use the apex URLs in the submission. Updating the site's pending download state with the public APK link requires owner approval.

## What role does CoinGecko API play in your project?

CoinGecko powers the tokenized-asset catalog, Explore and the prices attached to Scan results. After vision identifies an everyday object, Moneta matches the companies against its catalog and shows prices for their Solana tokens. Eligible matches can prefill a Jar draft for the user to review. Explore combines token prices, weekly moves and seven-day sparklines on the movers, with company logos loaded through our proxy. Asset detail adds DEX liquidity, holder data, token information and CoinGecko Insights where available.

CoinGecko wallet balances help value Mainnet Jar holdings. Current token prices and holdings support the weekly review's estimate of how a save changes the Jar mix. A cached `/pulse` route feeds quotes and seven-day moves to the Android home-screen widget and local price alerts. The app calls our Cloudflare Worker, which keeps the CoinGecko key server-side. Data screens link **Powered by CoinGecko API**. The widget shows the credit in its price footer, and priced notifications show it as text.

## How does your app use Solana Mobile?

Moneta is a native Android app built from the official `expo-kit-wallet` template. Mobile Wallet Adapter connects a compatible wallet and requests approval there. In Demo, one wallet message signature authorizes a $5 simulated purchase. Moneta verifies the signature on-device and adds a local holding. Demo needs zero SOL and sends no transaction. For an eligible Mainnet buy, Moneta reviews and validates a Jupiter swap before requesting approval through Mobile Wallet Adapter and reconciling the submitted signature on Solana.

The camera starts the Scan flow. The Jar shows company shares in a ring using logo colors, with balances and percentages in one **Your mix** list. **Save now** in Jar or on the Android widget opens the weekly review. **Why this $5?** explains the reserved company and compares **Current mix** with the estimated mix **After this save** when the data is current. Gold actions guide review, signing and saving in the app. Optional local price alerts open asset detail or a $5 review. Every purchase still requires explicit wallet approval. For supported Seeker wallets, Moneta can show a `.skr` name and Genesis verification and lets a verified Genesis wallet share a confirmed receipt.

## Feedback on building with CoinGecko API

The Analyst plan let us combine RWA discovery with onchain token and wallet data. The most useful addition for our UI would be compact seven-day chart points for several RWA IDs in one response. Today the small set of visible movers loads seven-day detail per asset. An endpoint example that follows one RWA ID through its Solana mint, reference price, token price and DEX liquidity would also make it easier to choose the right fields and label them accurately.

## Final handoff check

- Use the APK and video from the final build. Keep **Saved example**, **Demo** and **Test price alert** visible where they apply. Include the optional simulated SKR shot only if it passes QA before the 14 December 12:00 WIB freeze and ships in the final APK. [Recording script](demo-video.md)
- Check the public repository, APK, video and website links while signed out. Match the README screenshots, release and checksums to the approved artifact.
- Code references for review: [Worker routing](../../apps/proxy/src/app.ts), [Explore movers](../../apps/mobile/src/features/explore/ui/explore-home-highlights.tsx), [Scan results](../../apps/mobile/src/features/scan/ui/scan-ui-results.tsx), [Jar layout](../../apps/mobile/src/features/jar/ui/jar-plan-panel.tsx), [weekly save review](../../apps/mobile/src/features/jar/ui/weekly-save-mix-model.ts), [widget and alert runtime](../../apps/mobile/src/features/jar-pulse/data-access/pulse-runtime.ts) and [MWA buy flow](../../apps/mobile/src/features/buy/data-access/use-buy-flow.ts). [Weekly review QA](../evidence/T14/README.md)
