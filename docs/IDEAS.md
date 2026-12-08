# Ideas — tokenized stocks (TradFi product that doesn't exist onchain yet)

## Facts checked 2026-12-07 (keyless Coingecko API + Builder Kit source)
- Coingecko tracks 250 tokenized stocks and 241 tokenized ETFs (`/rwas/markets?asset_type=...`), 34 issuers.
- One stock = many tokens. NVDA has 14 tokenized versions; 4 on Solana. Top names on Solana come from xStocks, Ondo Finance, Backpack Securities and Securitize.
  - NVDA on Solana: xStocks `Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh`, Ondo `gEGtLTPNQ7jcg25zTetkbmF7teoDLcrfTnQfmn2ondo`, Backpack `NVDAVuiB7hwd3m5Wa1JuHNovPaPG6BH1QNztbKFxNjv`, Securitize `6yqHep7MGiy3tTkQv54BkjiATGdVszWZCp36j1VPCsF3`
- Pre-IPO names are tokenized and liquid: SpaceX (~$42M 24h vol), Anthropic (~$27M).
- `/rwas/{id}?tokens=true&tokenized_market_data=true&perps_market_data=true` returns every token + chain addresses + perps volume/OI.
- `/rwas/{id}/tickers?depth=true` returns per-venue price, spread, 2% depth.
- **`tokenized_market_data` is the onchain tokenized price, NOT the real stock price.** Any comparison to Wall Street needs an outside reference price (e.g. Stooq daily CSV, Finnhub, Alpha Vantage).
- Onchain pool/trade endpoints need an API key (401 keyless) — Solana DEX liquidity per token not verified yet.

## Builder Kit recipes — do NOT rebuild these (a reskinned recipe is disqualified)
- `rwa-analytics` (Analytics): tokenized share of gold/equities, **every issuer of the same stock side by side**, where each trades on Solana.
- `trading-screener` (Trading): screens tokenized stocks + tokens, security, smart money, Buy/Watch/Avoid log.
- `consumer-wallet` (Consumer): wallet holdings priced, PnL, safety badge, tokenized stocks flagged.
- `market-agent` (AI Agents): news/insights/movers explained for a wallet.

## Candidates
1. **Weekend / after-hours price discovery** (IG Weekend Markets, Robinhood 24h) — onchain price while Wall St is closed, implied Monday gap, earnings reaction before the open, backtested accuracy. Analytics or Trading.
2. **Best execution across issuers** (Reg NMS NBBO + smart order routing) — "buy NVDA" picks the cheapest/deepest Solana version vs reference price, executes via Jupiter, reports slippage. Trading. Must go beyond the side-by-side recipe.
3. **Pre-IPO price index** (Forge Price / Caplight) — implied valuation of SpaceX, Anthropic etc. from token prices vs last funding round. Analytics. Needs per-token conversion ratio from issuer docs.
4. **Robo-advisor / auto-invest in IDR** (Bibit, Stockbit, Robinhood recurring) — risk profile → basket of tokenized ETFs/stocks, one signed rebalance tx. Consumer.

## Competition check (web search 2026-12-07) — the analytics/tools space is crowded
- Flows / supply / mint-burn by issuer: **rwa.xyz** (/stocks, incl. daily redemptions), **DefiLlama RWA**. → idea 5 mostly exists.
- Best price across issuers: **Enigma** (enigmasol.tech), **Monaco**, **Stocks on Solana** (stocksonsolana.com, incl. discount to real price), **StonkPile**. → round-1 idea 2 exists.
- Weekend gap: **github.com/arifintahu/weekend-oracle** ("Data by CoinGecko API" — likely a competing entry in this hackathon), Bitquery research (Sunday price called 54% of Monday opens vs 55% for "always up"). → round-1 idea 1 taken + weak signal.
- Pre-IPO implied valuation: Kaiko, Allium, lots of media. → idea 3 crowded.
- Whale tracking: Moby, NAVI (any Solana token). → idea 6 weak.
- User base facts: ~70k user-controlled wallets held ≥$10 of tokenized stocks on Solana (Sep 2026); 402 large wallets held 70% of value; NVDAx ~243k holders; US investors got access late Nov 2026 (Forbes).
- Lesson: start from a specific user's recurring problem, not from a dataset.

## Round 2 — more ambitious
5. **Tokenized-stock fund flows** (Farside ETF flow tables, EPFR/ICI flows) — each mint/burn = creation/redemption, public and daily, per stock / issuer / chain. Analytics.
   - Evidence (keyless `/coins/nvidia-xstock/market_chart`, mcap ÷ price): NVDAx supply 192k (9 Oct) → 902k (7 Dec) while price fell $231 → $136. Roughly +$80M net inflow — crypto users bought the dip.
   - 7 Dec snapshot: NVDAx mcap $122.8M, Ondo $33.4M, Backpack $2.7M, Securitize $29k (211 tokens, $0 vol, priced $138.81 vs $136).
   - Pitfall: splits / corporate actions change supply without flow — must adjust.
6. **Real-time 13F** (13F filings are quarterly, 45 days late; WhaleWisdom) — top holders of tokenized stocks on Solana, their whole stock portfolio, entries/exits, PnL. Uses Analyst-only holder/trader/wallet endpoints. Risk: top holders may be pools, CEX, issuer wallets — needs labeling. Differentiate from trading-screener (token-centric) by being holder-centric.
7. **Direct indexing** (Frec, Wealthfront, Parametric) — custom index from individual tokenized stocks, exclusions/tilts, routed to the most liquid Solana version, one-click rebalance, tracking error vs the real index. Consumer/Trading. Medium effort.
8. **24/7 circuit breaker** (NYSE LULD bands/halts) — guard for swaps/agents that blocks trades outside a reference band, wider when Wall St is closed. AI Agents/Trading. Close to the suggested "price check for agent trades" idea.
9. Wild card: **shareholder voice** — wallet-verified holder polls on real proxy proposals. Weak Coingecko role → risky.

## Round 3 (after API research) — competition found
- Auto-invest / save in stocks: Owo (github.com/Muha-law/Owo, Nigeria, "Live CoinGecko pricing… fair price check" — likely a Long Tail entry), Inversha, Slyz (baskets), Leap App (Solana Labs), Sanctum app, Dinari.
- LP returns on tokenized-stock pools: Bitquery ($7.3M fees vs $9.7M IL in 4 weeks).
- Corporate-actions oracle: github.com/GODGRACE07/multiplier (Stocklana hackathon).
- Stock gifting/social: Blink (blinksol.site).
- Stock perps funding/OI available: `/derivatives` (Binance NVDAUSDT OI $258M, Hyperliquid XYZ:NVDA OI $148M); `/rwas/{id}?perps_market_data=true`.

New candidates:
10. Onchain dividend calendar & tracker (multiplier history + upcoming multiplier). Small $ for small holders.
11. Key-facts card: issuer powers (permanent delegate, pause, freeze, hook) in plain language + alerts. Core data is Solana RPC, weak Coingecko role.
12. Execution-cost report (SEC Rule 605/606 analog): each trade's fill vs fair price, venue leaderboard. Partial overlap: Owo fair-price check, Trading example idea.
13. Weekend hedge via stock perps. Cross-chain execution (Hyperliquid/Binance) → weaker Solana story.
14. Kids / goal custodial account (UTMA analog): time-locked Solana program vault + family top-ups via Blinks. Coingecko role moderate.
Synthesis: holder-truth statement (cost basis + multiplier-correct shares & dividends + hidden costs + issuer powers). Consider Seeker track (native Android filters out most competitors).

## Round 4 — start from Solana's biggest user group: memecoin traders
Evidence (Coingecko wallet PnL + balances, 27 human-like traders sampled from 6 trending Solana memecoin pools, 2026-12-07):
- Median realized memecoin wins **$3,403**, median wallet value now **$459**. Wins exceed current wallet value in 23 of 27.
- 6 of 27 hold any tokenized stock, all dust ($1–7) — consistent with pump.fun fees-paid-in-stock.
- Caveats: small sample; `/pnl` capped at 100 tokens per page (sorted by realized desc) so losses are undercounted; some wins may have been withdrawn to CEX, not lost.
Web: memecoin↔stock pairing exists (STONK/SPYx, StonkFun, Pump.fun coins priced in stocks) but "<2% of participants truly converted into stock investors". Bot "skim to vault" exists (crypto vault), nothing found that sweeps wins into tokenized stocks.

15. **Profit sweep: memecoin wins → stocks** (Acorns / pay-yourself-first / commitment savings). Detect realized wins (wallet PnL/trades), offer one-tap Blink to lock X% into SPYx/QQQx/gold, optional time-locked vault. Hook: "Degen Wrapped" what-if — "if you'd swept 25% of every win into SPY you'd have $X". Consumer. Coingecko-heavy across the whole long tail (memecoin PnL → tokenized stocks).
16. Arisan saham (rotating savings group / investment club) — Squads multisig + Blinks, monthly contributions into a stock basket. Culturally Indonesian. Blink app has "clubs" (partial overlap). Coingecko role moderate.
17. Global congress copy-trading (Autopilot/Disclosed for non-US users via tokenized stocks). Viral, but core data is congressional disclosures, Coingecko role moderate.

## Round 5 — ideas where Coingecko data is the engine
18. **Exit planner / liquidity-adjusted value** (TradFi: pre-trade TCA, VWAP/TWAP execution algos, liquidity-adjusted NAV). Trading track.
   - Evidence (42 sampled wallets, `balances.total_reserve_in_usd`, constant-product approximation): two large tokenized-stock holders would lose **36%** ($708k → ~$452k, all CRCLx) and **34%** ($979k → ~$651k) selling on Solana DEXs. Small memecoin wallets mostly <5% (positions small vs pools). Approximation is rough (CLMM depth differs; CEX/issuer redemption routes exist) — which is exactly what the product should compare.
   - Uses: wallet balances/pnl, token pools, pool reserves, pool OHLCV (volume by hour/weekday), pool trades (empirical impact curve), liquidity_events, top_holders (whale overhang), top_traders, token info (freeze/pause), rwas/{id} (other issuer versions), rwas/{id}/tickers?depth=true + coins/{id}/tickers (CEX 2% depth), derivatives (perp hedge instead of selling), WebSocket pool stats/trades during execution. ~15 endpoint families, many Analyst-only.
   - Solana: wallet connect, tranche plan executed via Jupiter swaps / limit orders / recurring, Blinks per tranche.
   - Competition: Jupiter shows single-swap price impact; Enigma/Monaco route buys across issuers. Portfolio-level exit planning across DEX vs CEX vs perp hedge vs timing not found (1 search).
19. Long-tail index methodology ("S&P for crypto categories"): categories, megafilter, history, pool depth screens, holder concentration, security screens; buy basket via Jupiter. Competition: Symmetry baskets, Coingecko category pages.
20. Solana market breadth / regime (advance-decline, % above moving average, new-pool and graduation rates, survival): Analytics. Overlaps "launchpad survival" example idea and altseason indices.

## Round 6 — tailored to the builder (solo, web + Android; wants "nabung rutin + paham pasar"; users: degen, awam, investor saham)
21. **Celengan Saham** — native Android (Seeker track): weekly saving into tokenized US stocks/ETFs/gold, priced in IDR, every move explained in plain Indonesian.
   - Verified: `/insights?coin_id=nvidia-xstock` returns stock-relevant AI insights (balance adjustment/dividend 2026-12-01, H200 export risk, Anthropic cloud commitments). `/news` per_page max 20.
   - Verified: xStocks mints `defaultAccountState=initialized`, not paused, no transfer-hook program → any fresh wallet can buy via Jupiter.
   - Seeker rules to respect: start from `npx solana-mobile@latest create`, MWA connect+sign must work when judges install the APK, Coingecko key behind own proxy (never in APK), devnet or mainnet.
   - Open design question: judges signing a mainnet swap need funds → provide a tiny-amount path or a signed devnet flow for review.
   - **ETF details & custom baskets (requested 2026-12-07):**
     - Coingecko RWA has NO ETF composition (fields: id, symbol, name, asset_type, image, tokens, tokenized/perps market data).
     - Alpha Vantage `function=ETF_PROFILE` works (tested QQQ with demo key): net assets, expense ratio 0.18%, dividend yield 0.45%, leveraged flag, sector weights (IT 52.1%), 103 holdings with weights (AAPL 8.63%, NVDA 6.16%, MSFT 5.96%…). Free tier 25 req/day → precompute + cache as static JSON, refresh weekly.
     - Solana: 92 ETF tokens (69 ETFs) but only 13 with >$20k DEX liquidity; real depth only in SPYx ($2.5M), QQQx ($1.8M), GLDx ($0.9M).
     - ~32 stocks/ETFs/gold on Solana with >$100k DEX liquidity (top-55 scan): AAPL AMC AMD AMZN AVGO BABA COIN CRCL DRAM GLD GOOGL HIMS HOOD INTC MCD META MRVL MSFT MSTR MU NBIS NVDA PLTR QQQ SKHY SNDK SPACEX SPCX SPY TSLA TTWO XAU (WMT/COST not in scan, may exist).
     - QQQ top-15 = 58% of the fund; 52.8% points of that are buyable on Solana with >$100k liquidity → "mini-Nasdaq" basket is realistic.
     - Leveraged ETFs are among the most traded tokenized ETFs (KORU, SOXL, SOXS, TQQQ) → beginner warning feature.
     - Basket mechanics: weekly deposit buys the most-underweight holding (cash-flow rebalancing) = 1 swap/week.

## Round 7 — user's own idea: photo something → AI analyses it → related stocks
- Competition (web, 2026-12-07): **Snap** (usesnap.family, "Snap a product. Own the company." — $1 of tokenized stock per snap, Robinhood Chain), **SnapTicker** (iOS), **Shotcall** (logo → GPT-4o verdict). None found on Solana / Seeker.
- Differentiation proposal: (1) value chain, not just the brand — "who really makes money from this" (maker + suppliers + platform), (2) onchain reality check via Coingecko — tokenized? buyable on Solana? liquidity / cost to buy? why it moved (insights)?, (3) **"Life Index"**: every scan adds companies to a personal basket weighted by how often they show up in your life; weekly saving buys the most-underweight one (ties in Celengan + custom basket + ETF details).
- Stack: Solana Mobile Expo template + camera → own proxy (Coingecko key + vision-LLM key) → validate tickers against Coingecko RWA catalog (~500 stocks, 241 ETFs, commodities) → Jupiter swap + MWA sign.
- Risks: hallucinated tickers/relations (constrain to catalog, show "why related"), arbitrary judge photos (fallback to theme ETF), mainnet funds for judges, photo privacy.
