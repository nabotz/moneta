# `data/raw/` — builder caches

These files cache public responses and mint facts. The committed snapshot lets
`build-catalog.ts --offline` reproduce the catalog without API calls. Use
`build-catalog.ts --refresh` to fetch fresh issuer and liquidity data.

| File | Written by | Contents |
|---|---|---|
| `rwas_asset_index.json` | `build-catalog.ts --markets-only` | the paged `/rwas/markets` universe |
| `rwas_details/<id>.json` | `build-catalog.ts` | `/rwas/{id}?tokens=true` per asset |
| `onchain_tokens_multi/<hash>.json` | `build-catalog.ts` | 30-mint `/onchain` batches (`total_reserve_in_usd`, `decimals`) |
| `solana_token_programs.json` | `build-catalog.ts` → `lib/solana.ts` | mint → token program + decimals |
| `alphavantage/<SYMBOL>.json` | `build-etf-profiles.ts` | raw Alpha Vantage `ETF_PROFILE` responses |
| `curation_report.md` | `build-catalog.ts` | every asset id + its Solana coverage |

## Provenance of the committed `solana_token_programs.json`

Kept deliberately small and only for mints whose facts were observed:

- `Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh` (NVDAx, xStocks), `NVDAVuiB7hwd3m5Wa1JuHNovPaPG6BH1QNztbKFxNjv`
  (Backpack), `14W1itEkV7k1W819mLSknFTaMmkCtPokbF2tRkPUondo` (TQQQ, Ondo),
  `DRAMjSWR7HRfJKjRkvQWYL2bcaejaVhuxEcjf4pAY4Cw` (Roundhill Memory, Backpack),
  `SNDKbwMUQvZhnLnxLduradgLHG5KrPuKwpnrkkGRhfH` (SanDisk, Backpack),
  `Xs3oZwbHvqis4NYcf4YKWmEia2eC84wSiVrcYcTqpH8` (SpaceX, xStocks)
  — program + decimals from Solana `getMultipleAccounts` (`jsonParsed`) on
  mainnet, 8 Dec 2026.
- `AymATz4TCL9sWNEEV9Kvyz45CHVhDZ6kUgjTJPzLpU9P` (gold) — program
  (`spl-token`) and decimals (`6`) verified with `getMultipleAccounts` on
  mainnet, 8 Dec 2026.

A live `build-catalog.ts` run replaces this file with a full cache. Any mint
missing from the cache yields `solana: null` in `catalog.json` rather than a
listing with an unverified token program.
