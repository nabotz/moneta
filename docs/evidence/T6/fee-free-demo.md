# T6 fee-free Demo verification

## Delivered

- `features/buy/data-access/demo-buy.ts` creates a readable Demo authorization with the reviewed wallet address, catalog asset ID and ticker, simulated USDC amount and a unique intent ID. Wallet UI opens an MWA session and checks the authorized account before calling `signMessages`. Moneta checks that the exact UTF-8 message precedes one 64-byte signature and verifies that signature with Solana Kit against the reviewed address. The receipt retains the message and signature. [MWA 2.0 message signing](https://solana-mobile.github.io/mobile-wallet-adapter/spec/spec.html#sign_messages)
- `use-buy-flow.ts`, `buy-ledger.ts` and `buy-receipts.ts` write the verified receipt in one MMKV update. Cancellation and failed verification leave receipts unchanged. Wallet-scoped submission guards and receipt deduplication protect against repeated taps. `useBuyReceipts(walletAddress, mode)` keeps its existing fields and storage keys for T7. Earlier finalized devnet receipts stay visible. Interrupted devnet memo attempts are abandoned when their ledger loads.
- `buy-transactions.ts` and `buy-settlement.ts` handle Mainnet only. They retain Jupiter build and validation, the live-catalog gate, fee and simulation checks, MWA sign-and-send, and exact-transaction reconciliation. Demo signs a local message without building or broadcasting a transaction.
- `buy-feature-entry.tsx` and Network settings show the fee-free flow. New Demo receipts label the wallet message signature and offer View Jar. Confirmed receipts reuse the mainnet `.skr` and Genesis Token hooks, with the address displayed until a name is available. No dependencies were added.

## Android evidence

- [Network settings](fee-free-network-settings.png) and [$5 Apple review](fee-free-demo-review.png) show Demo available with the default wallet association chain. Demo review and signing required no RPC configuration, fee request or funding.
- Two rapid taps opened one [Fake Wallet message prompt](fee-free-fake-wallet-sign.png) with one payload. Tapping Decline returned to the [$5 review](fee-free-demo-cancellation.png) without a receipt. Approving the next attempt produced a simulated holding of `0.01438807` Apple tokens.
- A force-stop and relaunch, followed by reopening `/buy?assetId=apple&amountCents=500`, showed the [same receipt and wallet message signature](fee-free-demo-restart.png). The Fake Wallet account was `3ZajGBjsg5ijG8M7udCvehjBwxEKDLQuhe4EpFSURTE5`, derived at account index 1 with no funding during this run. A separate read-only Mainnet `getBalance` returned zero lamports at finalized slot `479263916`. The Demo buy made no devnet RPC request.
- View Jar opened the native Jar tab. This branch predates T7's receipt-backed Jar view, so the end-to-end holdings display still requires integration. The unverified account showed its wallet address and no Genesis badge. Positive `.skr` and Genesis cases still need a qualifying wallet.
- Fake Wallet's invalid-payload simulation returned to [retryable review](fee-free-demo-wallet-error.png). It generates a protocol error. The automated tests exercise corrupt signature bytes, a different signer, a changed message, and an invalid payload count.
- Automatic execution review blocked the command to configure the emulator's Mainnet RPC during this pass. A separate read-only check ran the current Mainnet preparation code against Jupiter and public Solana RPC using the $5 Apple sample and the same address. It returned an unsigned transaction with one required signer, estimated `0.01419413` Apple tokens, a `0.01412316` minimum and an estimated `0.000019 SOL` fee. Submission validation rejected the sample catalog before the wallet prompt. Android Mainnet review screenshots from the baseline remain in the [earlier evidence](README.md#android-evidence).

## Checks

```text
Mobile TypeScript (tsc -p apps/mobile/tsconfig.json --noEmit): exit 0
Mobile ESLint (eslint src): exit 0
Mobile Prettier (prettier --check .): All matched files use Prettier code style!
Vitest (vitest run): 9 files, 125 tests passed
Android Metro: 3,092 modules, loaded in the installed API 36 dev client
```

Metro used the installed dependencies and a temporary same-drive preview of the tracked mobile and shared source with dotenv disabled. Metro reported a dependency export warning for `@noble/hashes` and loaded the app. The emulator retained its installed app and data. Metro was stopped after verification.

## v2 pre-flight

The $5 amount and simulated token quantity lead their respective screens at reduced scale. The UI uses flat rows, no card wrappers and one 2 dp Solana rule on the receipt. English strings use sentence case with no em dashes, middle-dot separators or emoji. Uppercase terms name tokens or protocols. The existing v2 text colors give secondary text 6.00:1 contrast in light mode and 8.44:1 in dark mode. The purchase and navigation controls are at least 48 dp tall. The receipt keeps CoinGecko attribution visible for the sample catalog.

Phase 4 still needs a timed sample-photo-to-Jar run using the clean-emulator signed APK and a wallet compatibility check beyond Fake Wallet. The owner-approved video trade remains pending.
