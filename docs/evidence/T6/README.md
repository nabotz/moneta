# T6 buy and Demo verification

The [Phase 2a follow-up](fee-free-demo.md) records the current fee-free Demo flow. The screenshots and transaction results below document the earlier funded devnet implementation.

## Delivered

- `apps/mobile/src/app/buy.tsx` accepts a catalog `assetId`, optional integer-string `amountCents` and optional `jarOccurrenceId`. Explore can open by asset ID with a $5 editable default. A Jar occurrence supplies a fixed amount. Invalid links can return to Explore.
- `apps/mobile/src/app/settings/network.tsx` and the Settings entry expose Demo and Mainnet using the existing cluster store. Mainnet takes its RPC URL from Settings > Cluster. The app verifies the RPC genesis hash and reauthorizes the selected MWA account on the review network immediately before sending.
- `apps/mobile/src/features/buy` reviews native USDC against the selected catalog listing, validates and simulates the version 0 Jupiter build, and records the finalized wallet token delta. Demo signs and sends a devnet memo and records the simulated token quantity after finalization.
- `useBuyReceipts(walletAddress, mode)` exposes immutable confirmed receipts for Jar. The same Jar occurrence cannot submit again once it has a receipt. Mainnet finalization also invalidates the proxy wallet query. An interrupted purchase resumes confirmation when `/buy` is reopened for its wallet and mode.
- No dependencies were added. The shared v1 contract, three native tabs, Cluster screen and template wallet actions retain their existing entry points.

## Verification

```text
Mobile TypeScript (tsc -p apps/mobile/tsconfig.json --noEmit): exit 0
Mobile ESLint (eslint src): exit 0
Mobile Prettier (prettier --check .): All matched files use Prettier code style!
Vitest (vitest run): 9 files, 121 tests passed
Android Metro dev bundle: 3,091 modules, loaded in the installed API 36 dev client
```

Android used the installed dev client and a dotenv-disabled T6 Metro server. The cross-drive dependency junction required a temporary Metro config to watch the physical dependency paths and resolve the app's routes and assets. The repository's Metro config and the installed APK were unchanged.

## Android evidence

- [Network settings](network-settings.png) show Demo and Mainnet. The Mainnet review uses the public RPC configured through the existing Cluster screen and the bundled sample catalog.
- [Mainnet review](mainnet-review.png) and [attribution](mainnet-review-attribution.png) show the unsigned $1.26 Apple quote, estimated and minimum output, price impact, slippage, token price and network fee. The sample catalog disables submission. When the quote expired, the screen returned to the quote request.
- [Demo review](demo-review.png) shows the simulated 1.00 USDC amount, the simulated output and the devnet fee.
- [Fake Wallet sign prompt](fake-wallet-sign.png) and [devnet submission screen](fake-wallet-devnet.png) show the one authorized memo and its network.
- [Finalized Demo receipt](demo-receipt.png) shows a simulated holding of 0.00287761 Apple tokens and the same signature after reopening `/buy` from a cold app restart.

Public devnet RPC confirmed a single SPL Memo instruction at slot `530912758` on 2026-12-08 at 18:28:38 UTC. It charged 0.000005 devnet SOL, reported `meta.err: null` and showed zero pre- and post-transaction token balances. A transient confirmation RPC error cleared on the next check. [Finalized devnet memo](https://explorer.solana.com/tx/2W6DSZjmFLC28igQDPy2VqPw1tH3Cz1xZdUpwCWq42f5rfHiZB2GuMhhizGFpAWrAKo4j4LWAEW8qTWinvAVUztP?cluster=devnet)

## Read-only mainnet results

The pinned Jupiter v2 build endpoint returned HTTP 200 without an API key. The $1.46 Apple review and unsigned simulation followed the app's mint, address table, blockhash, fee and exact-input checks on a public Solana RPC. The test used an already funded public address from recent pool history and sample catalog metadata.

| Review field | Observed |
| --- | --- |
| Input | 1.46 USDC |
| Estimated output | 0.00414125 Apple tokens |
| Minimum output | 0.00412055 Apple tokens |
| Slippage tolerance | 0.50% |
| Jupiter price impact | 0.00% |
| Network fee | 0.000007373 SOL |
| Simulation | `err: null`, 126,287 compute units |
| Mint | Token-2022, 8 decimals, effective multiplier 1.0038023030588032 |
| Transaction status | Unsigned simulation |

The same path previously simulated a $1.14 build successfully. Public RPC reads can be rate limited, and providers can disagree on block height or see a new blockhash at different times. The review rechecks quote age and confirmed blockhash validity and offers a fresh quote after expiry. Jupiter's docs show an API key header even though these requests succeeded keylessly. [Jupiter Build reference](https://developers.jup.ag/docs/api-reference/swap/build) · [Solana public RPC limits](https://solana.com/developers/docs/references/clusters)

## v2 pre-flight

1. The editable USDC amount is the main visual on review. The received token quantity is the main visual on the receipt. Explore and Jar provide asset context through the route. The confirmation uses the asset name in place of the scan photo because the route carries no image.
2. One 2 px Solana gradient appears on the finalized receipt. Gold appears on warning graphics. Review, receipt and Network use flat rows and hairlines without card wrappers.
3. The visible strings contain no em dashes, middle-dot separators or emoji. Uppercase text is limited to protocol terms and symbols such as USDC, SOL, ETFs and tickers.
4. D1 secondary text has a contrast ratio of 6.00:1 in light mode and 8.44:1 in dark mode. The enabled primary labels exceed 15:1. Interactive buy and network controls use a minimum 48 dp height and the amount input uses 56 dp.
5. At 25% scale the review leads with the purchase amount, and the receipt leads with the simulated quantity and a single thin Solana rule. Both retain native navigation and fixed footer actions.

## Video trade and updated judge path

- Proposed video trade for owner review is **1.26 USDC for Apple xStock (AAPLx)** on mainnet. The unsigned Android quote estimated **0.0035754 Apple tokens**, a **0.00355753** minimum, a **0.000018979 SOL** network fee, **0.04%** price impact and **0.50%** slippage tolerance. A new token account can also require a SOL deposit. Review a fresh quote with the owner's address before the owner authorizes anything. No mainnet transaction was signed or sent during T6 verification.
- The funded Demo passed. A separate public fee-path probe observed zero lamports at the test address, then received HTTP 410 from `requestAirdrop` on the official devnet RPC. This blocks an automatic keyless fee grant through that RPC. The smallest alternative for coordinator approval is a rate-limited, devnet-only grant from a dedicated funded account on the existing proxy, capped per recipient and sized for rent exemption and the memo fee. That requires a server-held credential and scope approval. [Solana requestAirdrop availability](https://solana.com/developers/docs/rpc/http/requestairdrop)
- The soft pause leaves the funded baseline in place. The $5 T5 sample-photo handoff can use `/buy?assetId=apple&amountCents=500`. Receipt `.skr` and wallet-address fallback, the Seeker verified badge, View Jar, and the zero-balance stopwatch test on the clean-emulator signed release APK remain pending.

## Decisions for the coordinator

- 2026-12-09, T6. The selected Solana cluster is the source of truth for buy mode. Devnet is Demo, mainnet is Mainnet, and buy actions are disabled on other clusters.
- 2026-12-09, T6. Review uses a fixed 0.50% slippage tolerance and warns at 2% price impact. Jupiter builds expire at 30 seconds or earlier if their blockhash expires. Live catalog quotes older than five minutes require a refresh.
- 2026-12-09, T6. A unique memo and stored unsigned message identify each intent before MWA signing. If the adapter loses the signature response, the app checks finalized wallet history for that exact transaction before retry is enabled.
