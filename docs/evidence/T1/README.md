# T1 verification

## Changes

- The T1 baseline opened on Scan, with Explore and Jar tabs and Settings in the header. The current app opens on Explore. [Current judge quickstart](../../../README.md#judge-quickstart)
- `apps/mobile/src/features/api/` validates all seven proxy responses against the workspace contract, supports offline fixtures, and sends the MMKV install UUID with proxy requests.
- `apps/mobile/src/features/{scan,explore,jar}/ui/` renders the sample scan, catalog, and wallet holdings with CoinGecko attribution. Jar uses the template's wallet connection, account, Seeker checks, and memo transaction code.
- `apps/mobile/README-dev.md` documents the Windows SDK, JDK, CMake and emulator steps. No npm dependencies were added.

## Mobile checks

```text
> npm exec --workspace @moneta/mobile -- tsc --noEmit
TypeScript exit code: 0

> npm run lint:check --workspace @moneta/mobile
> @moneta/mobile@0.0.0 lint:check
> expo lint
Lint exit code: 0

> npx --no-install vitest run packages/shared
Test Files  1 passed (1)
     Tests  8 passed (8)

> npm exec --workspace @moneta/mobile -- expo export --platform android --dev --no-bytecode --max-workers 4 --output-dir <temp-dir>
Android Bundled 24893ms apps\mobile\index.js (2988 modules)
› android bundles (1)
_expo/static/js/android/index-d41d8cd98f00b204e9800998ecf8427e.js (7.3MB)
```

Metro resolved the workspace schemas and fixtures without a config change. A transitive `@noble/hashes/crypto.js` export warning fell back to file-based resolution.

A temporary Node smoke check exercised the API client with the native install-ID lookup and HTTP transport stubbed.

```text
Mock mode: seven routes passed without fetch, catalog filtering and missing asset passed
Proxy mode: seven URLs, install-ID headers, scan POST, response validation and API errors passed
```

## Android build

Built and installed the `app.moneta.own` x86_64 debug development APK on the API 36 `Moneta_T1_API36` emulator. CMake 3.31.6 and Ninja 1.12.1 resolved Windows path-length errors from the default Ninja package. The build used Android Studio JBR 25 and Gradle's provisioned Java 17 toolchain.

```text
> npm run android --workspace @moneta/mobile -- --device Moneta_T1_API36 --no-bundler
> Task :app:packageDebug
> Task :app:assembleDebug
BUILD SUCCESSFUL in 3m 14s
586 actionable tasks: 153 executed, 433 up-to-date
› Installing …\apps\mobile\android\app\build\outputs\apk\debug\app-debug.apk
```

## Emulator checks

- [Scan](scan.png) loads the sample results on tap.
- [Explore](explore.png) lists prices, seven-day changes and availability. Scrolling to Walmart showed `Not on Solana yet`.
- [Jar before connection](jar-disconnected.png) prompts for a wallet. [Connected Jar](jar.png) shows both fixture holdings and the $84.12 total.
- The Settings header icon opens the theme and cluster screen. Devnet is active on a fresh install.
- [Fake Wallet connection approval](fake-wallet-connect.png) shows Moneta requesting authorization on devnet.

## Wallet signing

- [Fake Wallet message approval](fake-wallet-sign-message.png) covers `Moneta T1 sign-only message`. The template action returned `Message signed` after approval.
- [Fake Wallet memo approval](fake-wallet-sign-memo.png) covers `Moneta T1 sign-only memo`. The template action returned `Transaction signed`, and devnet `getSignatureStatuses` returned `null` for its signature.
- [Memo signing approval](fake-wallet-sign-and-send.png) and [cluster send confirmation](fake-wallet-send-confirmation.png) show the two Fake Wallet approvals for the Jar submit action.
- [Memo success in Jar](memo-success.png) shows `Transaction sent` with the devnet signature for `Moneta T1 test`.

The sign-only checks mounted the existing template actions in a scratch copy. The scratch copy temporarily omitted the template's balance preflight for signing the memo without broadcasting it. The app branch retains the fee check in the sign-and-send action.

The public RPC faucet returned HTTP 410. Once the Fake Wallet test account was funded, the first submission failed RPC preflight with `BlockhashNotFound`. Starting the memo action again fetched a fresh blockhash, and approving both wallet prompts in that attempt succeeded. [Solana RPC documentation](https://solana.com/developers/docs/rpc/http/requestairdrop)

Devnet finalized `Moneta T1 test` at slot `530818877`. `getTransaction` verified the memo, a fee of 5,000 lamports, and `meta.err: null`.

```text
4E5kAWnAqkYVke41Gk2jz5SWf94rqVzYFvjgGvLrpfbHhrdSpiNQJz3uRcD7PkhgdtdmN72iUCNeCGKfsYbFxoYR
```

[View the finalized memo on Solana Explorer](https://explorer.solana.com/tx/4E5kAWnAqkYVke41Gk2jz5SWf94rqVzYFvjgGvLrpfbHhrdSpiNQJz3uRcD7PkhgdtdmN72iUCNeCGKfsYbFxoYR?cluster=devnet)

## Sample data

The shared fixtures contain seven catalog rows, three scan matches, and two wallet holdings totaling $84.12. Three catalog rows are shown below.

| Symbol | Name | Sample price | 7-day change | Availability |
| --- | --- | ---: | ---: | --- |
| AAPL | Apple | $347.51 | +2.10% | Buyable on Solana |
| NVDA | Nvidia | $135.58 | −4.20% | Buyable on Solana |
| WMT | Walmart | Unavailable | Unavailable | Not on Solana yet |
