# Coingecko API — capability map (for Long Tail hackathon)

Source: https://docs.coingecko.com/llms.txt and /reference/endpoint-overview.md (fetched 2026-12-07)
Hackathon key = **Analyst plan**: 500k calls, 500 RPM, REST + WebSocket, until 31 Dec 2026. No webhooks.
Legend: **[A+]** = Analyst+ only (we have it). **[ENT]** = Enterprise only (we do NOT have it).
Solana network ID for onchain endpoints: `solana`.

## Hackathon key — how to use
- Claim: https://tally.so/r/4arjxO by **12 Dec 2026, 23:59 UTC** (needs email, name, Superteam Earn profile link, country; X/GitHub optional). Key is emailed. Indonesia is on the eligible country list.
- Base URL: `https://pro-api.coingecko.com/api/v3/` — header `x-cg-pro-api-key: <KEY>` (a Pro key fails with error 10010 on the demo root URL).
- 1 credit per HTTP 200; failed 4xx/5xx cost no credit but count toward the 500/min rate limit. WebSocket: 0.1 credit per message. Check usage: `GET /key`.
- Analyst data depth: full coin history (Basic is capped at 2 years); pool OHLCV from Sep 2021.
- Top holders: max 40 holders on Solana (50 elsewhere).
- Terms: key is for own project only, no sharing/reselling, no multiple keys or rate-limit workarounds; revocable; ends 31 Dec 2026. Never commit it — keep in `.env`, ship `.env.example`.

Two data layers:
- **Coingecko (aggregated)**: keyed by coin ID (`solana`, `bonk`...), CEX+DEX aggregated, history back to 2013.
- **Onchain (GeckoTerminal)**: keyed by network + contract/pool address, every DEX pool, 51M+ tokens.

## Coingecko layer
| Area | Endpoints |
|---|---|
| Price | `/simple/price`, `/simple/token_price/{platform}`, `/simple/supported_vs_currencies` |
| Search / IDs | `/search`, `/coins/list`, `/asset_platforms`, `/token_lists/{platform}/all.json` |
| Coins | `/coins/markets`, `/coins/{id}`, `/coins/{id}/contract/{addr}`, `/coins/{id}/tickers`, `/coins/{id}/history`, `/coins/list/new` [A+], `/coins/top_gainers_losers` [A+], `/coins/{id}/supply_breakdown` [A+], `/coins/megafilter` [A+] |
| Charts | `/coins/{id}/market_chart(/range)`, contract market_chart(/range), `/coins/{id}/ohlc`, `/coins/{id}/ohlc/range` [A+], supply charts [ENT] |
| Categories | `/coins/categories/list`, `/coins/categories` |
| RWA (tokenized stocks/ETFs/commodities) | `/rwas/list`, `/rwas/markets`, `/rwas/{id}`, `/rwas/{id}/tickers`, `/rwas/{id}/market_chart`, `/rwas/issuers/list`, `/rwas/issuers/{id}` |
| Exchanges (CEX) | `/exchanges(/list)`, `/exchanges/{id}`, `/exchanges/{id}/tickers`, `/exchanges/{id}/volume_chart`, `.../range` [A+] |
| Derivatives | `/derivatives`, `/derivatives/exchanges(/list)`, `/derivatives/exchanges/{id}`, `/derivatives/underlyings/list`, `/derivatives/underlyings` [A+] (funding rate, OI) |
| Public treasury | `/entities/list`, `/{entity}/public_treasury/{coin}`, `/public_treasury/{entity}`, `.../{coin}/holding_chart`, `.../transaction_history` |
| NFTs | `/nfts/list`, `/nfts/{id}`, contract lookup, `/nfts/markets` [A+], market_chart [A+], `/nfts/{id}/tickers` [A+] |
| Trending | `/search/trending` |
| News & AI insights | `/news` [A+], `/insights` [A+] (AI Coin Insights — "why did it move") |
| Global | `/global`, `/global/decentralized_finance_defi`, `/global/market_cap_chart` [A+], `/global/fear_and_greed_chart` [A+] |
| Utility | `/exchange_rates`, `/ping`, `/key` (usage/credits) |

## Onchain layer (`/onchain/...`)
| Area | Endpoints |
|---|---|
| Price | `networks/{net}/token_price/{addrs}`; multi-network price [ENT] |
| Search / IDs | `search/pools`, `networks`, `networks/{net}/dexes` |
| Pools | pool by address, multi pools, pool `info`, top pools by network / DEX / token, `pools/megafilter` [A+] |
| New & trending | `networks/new_pools`, `networks/{net}/new_pools`, trending pools (all / by network), `pools/trending_search` [A+] |
| Tokens | token by address, multi tokens (one network), token `info` (metadata + security), `tokens/info_recently_updated`; cross-network multi [ENT] |
| Charts | pool OHLCV (second→day), token OHLCV [A+] |
| Trades & liquidity | pool trades, pool trades range [A+], pool liquidity events [A+], token trades (+range) [A+], token top traders [A+] |
| Wallets | `wallets/{addr}/balances` [A+], `networks/{net}/wallets/{addr}/transfers` [A+], `.../trades` [A+], `wallets/{addr}/pnl` [A+] |
| Holders | token top holders [A+], holders chart [A+] |
| Onchain categories | `categories` [A+], `categories/{id}/pools` [A+] |

## WebSocket (Analyst: 10 connections, 100 subs/channel/socket, 0.1 credit per message)
- `CGSimplePrice` — coin price by coin ID
- `OnchainSimpleTokenPrice` — token price by network + address
- `OnchainOHLCV` — live candles by pool
- `OnchainTrade` — live DEX trades by pool
- `OnchainPoolStats` — rolling buy/sell stats by pool
- `OnchainNewToken` [A+] — new tokens + launchpad graduation events by network

## Webhooks (NOT in hackathon access — email support@coingecko.com "[Hackathon] Webhook access")
`cg.coin.price.moved`, `cg.coin.listed`, `cg.coin.exchange.added`, `cg.coin.info.updated`, `cg.insight.published`, `cg.news.published`

## Tooling
- MCP server: `https://mcp.pro-api.coingecko.com/mcp`; Docs MCP: `https://docs.coingecko.com/mcp`
- Agent Skill: `npx skills add coingecko/skills -g -y`
- SDKs: TypeScript, Python. CLI. OpenAPI spec: https://docs.coingecko.com/openapi-specs/pro-api.json
- x402 pay-per-use (no key) — https://docs.coingecko.com/ai-integration/x402.md
- Attribution required wherever data is shown.

## Gotchas learned while testing (2026-12-07)
- RWA `tokenized_market_data` = price of the tokens onchain, not the real stock. No company fundamentals, earnings, shares outstanding or dividend calendar in Coingecko.
- `/onchain/wallets/{addr}/pnl`: `per_page` max 100 tokens; `sort` ∈ `realized_pnl_usd_desc|unrealized_pnl_usd_desc|total_buy_usd_desc|total_sell_usd_desc`. Positions received by transfer (e.g. from a CEX) have no cost basis.
- `/onchain/networks/{net}/wallets/{addr}/trades`: `from`/`to` window ≤ 30 days, cursor pagination; default = last 7 days.
- `/wallets/{addr}/transfers`: native SOL transfers not supported yet.
- `top_holders`: max 40 on Solana; AMM accounts come back labelled `LP` / `Pool Authority`.
- `/onchain/networks/solana/tokens/multi/{addrs}?include=top_pools`: up to 30 addresses per call (used for 140 tokens in 5 calls).
- `/derivatives` returned 100 tickers; stock perps present (Binance `NVDAUSDT`, Hyperliquid `XYZ:NVDA`) with funding rate, basis, OI.
- No wallet stream on WebSocket → detecting a user's new trades means polling `/trades`.
- Execution (swaps) is not Coingecko's job → Jupiter.
