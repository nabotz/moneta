# T6 — Buy and Demo mode (agent: Codex)

## Goal

Review an exact-input USDC buy, authorize it with Mobile Wallet Adapter (MWA), and show the confirmed result. Demo mode uses a devnet memo and a simulated holding, so judges can exercise the wallet flow before funding a mainnet wallet.

## Owned paths

`apps/mobile/src/features/buy/**`, `apps/mobile/src/app/buy.tsx`, `apps/mobile/src/app/settings/network.tsx`, `apps/mobile/src/features/settings/settings-feature-entry.tsx`, and `docs/evidence/T6/**`. Preserve the three native tabs, the Settings cluster screen, the existing wallet actions, and API contract v1. Ask the coordinator before editing another feature.

## Steps

1. Add a review screen at `/buy`. Its inputs are catalog `assetId`, optional decimal-string `amountCents` in USD cents, and optional `jarOccurrenceId` from T7. Resolve every asset and mint through the existing proxy hooks. Validate amount, wallet, mode, and catalog eligibility again on submit. T8 can open this route by asset ID, and T7 can pass its selected asset, amount, and occurrence. Invalid route parameters produce a recoverable English message. Add Settings → Network for Mainnet and Demo. Use the selected cluster and check the connected account's authorization before each operation.
2. Pin Jupiter Swap API V2 `GET https://api.jup.ag/swap/v2/build` for the keyless prototype. Use the connected address as taker and native Solana USDC as input. Request exact-in using integer base units. Use the documented quote, raw instructions and address table format with `@solana/kit`. Assemble a version 0 transaction, simulate and send through MWA with the template fee check. Validate returned mints, quantities, payer, signer set, slippage and blockhash before the wallet prompt. Preserve the swap instruction ordering specified by Jupiter. Treat provider errors, rate limits and expired quotes as recoverable. Require a fresh review after a material change or expiry. [Jupiter Swap V2](https://developers.jup.ag/docs/swap) · [Build reference](https://developers.jup.ag/docs/api-reference/swap/build)
3. Use buyable catalog entries only, with a positive quote and selected Solana listing. Derive decimals and Token-2022 scaled UI amounts from the selected mint. Show the input in USDC, estimated and minimum output, price impact, fees when available and the effective price compared with the CoinGecko token quote. Jupiter's `priceImpactPct` is a fraction. Handle missing and stale data explicitly. Warn on high price impact, distinguish price impact from slippage, and use “Data by CoinGecko API” and the leveraged ETF warning where applicable. Use the v2 review and confirmation designs and include the financial-advice disclaimer specified in the system design.
4. Keep demo authorization on devnet. Reuse the template memo signing and fee check. Use a concise memo with asset symbol and amount, and record simulated holdings only after confirmation. Label the review, holding and receipt “Demo” or “Simulated” as appropriate. Devnet SOL for fees is required by the wallet flow. A successful demo must never submit a swap or update real holdings.
5. Persist submitted intents and confirmed receipts by wallet address and mode so retry, restart, and repeated taps cannot double-submit or double-credit. A pending signature is reconciled through confirmation or expiry before enabling a new attempt. Refresh wallet holdings after a real confirmation. Store receipt fields `intentId`, `walletAddress`, `mode` (`mainnet` or `demo`), `assetId`, `spentCents`, `quantityUi` (decimal string), `signature`, `confirmedAt` (ISO) and optional `jarOccurrenceId`. Expose `useBuyReceipts(walletAddress, mode)` in `features/buy/data-access/buy-receipts.ts` as a reactive read-only receipt list for T7. Keep raw wire units out of the UI.

## Done when (evidence in `docs/evidence/T6/`)

- Vitest covers exact-in unit conversion, stale and mismatched quotes, scaled amounts, cancellation and receipt idempotency. Typecheck, lint and format pass.
- On Android, show Mainnet review and Demo review, Fake Wallet signing, a finalized devnet memo signature and the simulated receipt. A mainnet smoke buy uses the owner's wallet and explicit approval for the amount before signing.
- Attach v2 pre-flight evidence, transaction status and any provider or network constraints. Use fixtures and read-only quote/simulation checks while approval is pending. Keep the existing dependencies unless the owner approves an install.

## Out of scope

Automatic trading, new proxy routes, portfolio advice, Jar allocation, and Explore detail. Keep all credentials off the app.
