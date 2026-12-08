# API samples (recorded 7–8 Dec 2026)

Real responses from the Coingecko Pro API (and one Alpha Vantage demo response), for building and testing without keys. Public market data only — no keys inside. Wallet samples use a fake address (`MoNeTaDemoWa11et1111111111111111111111111111`) and are trimmed.

| File | Request |
|---|---|
| `rwas_markets_stock.json` | `GET /rwas/markets?asset_type=stock&order=volume_desc` (first 15) |
| `rwas_markets_etf.json` | `GET /rwas/markets?asset_type=etf` (first 15) |
| `rwas_markets_ids.json` | `GET /rwas/markets?ids=nvidia,apple,invesco-qqq-etf,gold&vs_currency=usd&price_change_percentage=24h,7d` |
| `rwas_id_nvidia.json` | `GET /rwas/nvidia?tokens=true&tokenized_market_data=true&perps_market_data=true` |
| `rwas_market_chart_nvidia_7d.json` | `GET /rwas/nvidia/market_chart?vs_currency=usd&days=7` |
| `onchain_tokens_multi.json` | `GET /onchain/networks/solana/tokens/multi/{30 mints}?include=top_pools` |
| `onchain_token_info_nvdax.json` | `GET /onchain/networks/solana/tokens/Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh/info` |
| `onchain_holders_chart_nvdax.json` | `GET /onchain/networks/solana/tokens/{NVDAx}/holders_chart?days=max` |
| `insights_nvidia_xstock.json` | `GET /insights?coin_id=nvidia-xstock` |
| `exchange_rates.json` | `GET /exchange_rates` |
| `onchain_wallet_balances.json` | `GET /onchain/wallets/{address}/balances?networks=solana` |
| `onchain_wallet_pnl.json` | `GET /onchain/wallets/{address}/pnl?networks=solana&per_page=100&sort=realized_pnl_usd_desc` |
| `rwas_universe.json` | every tokenized asset id from `/rwas/markets` (stocks pages 1–2, ETFs, commodities): `{id, symbol, name, asset_type}` — use it to author/validate aliases and themes offline |
| `alphavantage_etf_profile_qqq.json` | Alpha Vantage `function=ETF_PROFILE&symbol=QQQ` |

Gotchas seen in these samples: `/pnl` `sort` must be one of `realized_pnl_usd_desc|unrealized_pnl_usd_desc|total_buy_usd_desc|total_sell_usd_desc`; `/news` `per_page` max 20; Pro API base `https://pro-api.coingecko.com/api/v3`, header `x-cg-pro-api-key`.
