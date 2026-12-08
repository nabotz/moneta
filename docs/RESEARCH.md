# Research memo — who uses tokenized stocks on Solana (2026-12-07)

Data: Coingecko Pro API (Analyst key), ~120 calls. Raw JSON in `.research/raw/` (gitignored).
Scope: top 40 stocks + 12 ETFs + 3 commodities by tokenized volume → 140 Solana tokens.

## 1. Where the activity is
| Venue | 24h volume |
|---|---|
| Perps on stock RWAs (all venues) | **$40.5B** |
| Tokenized spot, all chains | $1.03B |
| Solana DEX, all 140 tokens | **$64M** (liquidity $39M) |

- Stock "trading" onchain is ~40× bigger in perps than in spot tokens.
- Raydium CLMM carries almost all Solana DEX volume ($18.7M of top-pool volume vs Orca $0.8M, Meteora $0.6M).
- NVDAx: weekend daily volume ≈ 38% of weekday ($2.0M vs $5.2M avg, last 63 days).

## 2. Only two issuers actually trade on Solana DEXs
| Issuer | Solana tokens | DEX vol 24h | DEX liquidity |
|---|---|---|---|
| xStocks | 45 | $39.1M | $22.1M |
| Backpack Securities | 30 | $23.2M | $14.0M |
| Ondo Finance | 45 | **$116** | $106k |
| Securitize | 11 | **$0** | $0 |

Ondo/Securitize tokens exist on Solana but don't trade on DEXs (mint/redeem through their own apps). "4 versions per stock" is really 2 on Solana.

Top Solana tokens by DEX volume: SPCX (Backpack) $10.4M, NVDAx $8.3M, QQQx $7.5M, SPYx $4.6M, MSTRx $4.3M.

## 3. Who holds and who trades
- **Holders are many and small.** NVDAx: 235,802 holders, top 10 hold 65%, everyone outside the top 40 holds ~18% (≈$22M ÷ ~236k ≈ **~$95 average**). Holder count went 25k (Jun 2026) → 73k (Sep) → 191k (late Oct) → 236k (Dec).
- Backpack SPCX 178k and TTWO 229k holders with small FDV ($14M, $3.5M) → likely airdrop/promo distributions.
- **Custody/CEX-like wallets dominate value**: one wallet (`S7vY…uRaS`) sits in the top 40 of 9 stocks with $186M total; 6 wallets appear in 9 of 14 tokens.
- Top-40 lists are full of `LP` labels (AMM pools).
- **Trade count is dominated by bots/arbitrage.** Last 300 trades per token: median size $16–$49, 43–89 unique senders, top sender up to 39% of trades. Sampled active wallets: 100k–3M trades, 900–13,000 tokens, near-zero stock balance, realized PnL per stock token up to $0.75M–$1.1M (MU, SPCX, TTWO, SKHY). → arbitrage keeps onchain price in line with CEX/perps; retail pays the spread.
- **Real investors exist but are few in our sample**: e.g. `A6yr…` $979k wallet, 86% in stocks, 18 tokens, 506 trades; `GUhg…` $708k, 100% CRCL, 78 trades; `CJLf…` $173k, 21% stocks.

## 4. Feasibility of "broker-style statement" (idea A)
- `/onchain/wallets/{addr}/pnl?networks=solana` returns per-token avg buy price, avg sell price, realized and unrealized PnL, buy/sell counts and USD totals — works for tokenized stocks. ✅
- **Gap:** positions that arrived by transfer (e.g. withdrawn from Kraken/Bybit, minted via issuer) have no DEX trade → no cost basis. Example `Buek…`: $68.8k of stocks, zero stock PnL rows. Fallback: `/wallets/{addr}/transfers` + historical price at transfer time, flagged as estimate.
- `/trades` limited to 30-day windows per call (paginate by cursor) — fine for a statement.
- Token info gives security flags: NVDAx `mint_authority: yes`, `freeze_authority: yes` (issuer can freeze — worth explaining to holders).

## Implications
- Analytics on spot tokenized stocks is a small pond ($64M/day on Solana) already covered by rwa.xyz, Stocks on Solana, Enigma etc.
- The large, fast-growing, under-served group is **small retail holders** (hundreds of thousands, ~$100 average) who arrived in the Oct–Nov 2026 wave, plus a thin layer of serious investors ($10k–$1M).
- Retail trades against arbitrage bots; the hidden cost per trade is measurable from Coingecko trade + price data.

## 5. xStocks token mechanics (Solana RPC, getAccountInfo on mints)
All sampled xStocks mints (NVDAx, SPYx, TSLAx, METAx, MSFTx) are Token-2022 with extensions:
`scaledUiAmountConfig`, `permanentDelegate`, `pausableConfig`, `defaultAccountState`, `transferHook`, `confidentialTransferMint`, `metadataPointer`, `tokenMetadata`.
- **Dividends are reinvested via the multiplier**, not the raw balance: SPYx 1.00573 → 1.00747 (effective 2026-10-31), MSFTx 1.00590 → 1.00726 (2026-11-19), NVDAx 1.00170 → 1.00282 (2026-12-02), METAx 1.00230 → 1.00285 (2026-09-19), TSLAx 1 (no dividend).
- The **next multiplier and its effective timestamp are onchain before they apply** → an onchain ex-dividend calendar.
- Issuer powers visible onchain: permanent delegate (can move/burn from any account), pausable (can halt all transfers), default account state (accounts may start frozen), transfer hook (custom transfer rules).
- Known issue (web): wallets/trackers that read the raw balance drift from true share count after each dividend/split; xStocks webhook for corporate actions "forthcoming"; Kamino uses price bands around corporate actions. Existing infra project: github.com/GODGRACE07/multiplier (Stocklana hackathon).
