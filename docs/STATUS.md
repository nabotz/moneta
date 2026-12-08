# Status board (coordinator-owned)

Updated: 8 Dec 2026. Orca run `run_1aa35249ef7e`; worktrees under `C:/Users/nabotz/orca/workspaces/Longtail/`. Deadline 15 Dec 23:59 UTC.

| Task | Agent | State | Branch | Evidence | Blockers |
|---|---|---|---|---|---|
| T0 repo, template, contract v1, specs, agent rules | Coordinator | ✅ done | main | contract tests 8/8, `tsc` clean | — |
| D1 design system + 6 screens (Figma) → `src/theme/` | Coordinator | 🔁 v1 rejected by owner (generic); v2 "Tags on the world" plan proposed | — | `docs/DESIGN.md`, Figma hAlmL1zZ1Ap1lbz4BjSCn8 | owner approval (G1) |
| T1 app shell + wallet | Codex | 🔄 running (dispatch ctx_43285ff26223) — APK built, Fake Wallet authorized on devnet (commit 1299686) | t1-app-shell | — | devnet SOL for Fake Wallet `6xuM3akoxBgs6LDcxe1Jrr2DJYDxMarqMqPu6ZftYS1u` (owner, faucet.solana.com) |
| T2 proxy core | Pi / DeepSeek → Codex review | ✅ **merged** (a575df6): 115 tests green on main; Coingecko wallet balances omit the xStocks multiplier → Worker applies it | nabotz/t2-proxy | docs/evidence/T2/review.md | deploy: Cloudflare account + KV namespace (owner) |
| T3 scan AI + eval | Codex | ⏹ **moved to the end (owner, 8 Dec)** — runs 12–13 Dec with T5 | t3-scan | — | owner decision · dedicated Surplus key for vision |
| T4 data builders | Pi / DeepSeek → Codex review | ✅ **merged** (3d09192): live catalog 1,092 assets, 783 Solana listings, 52 buyable; 33 tests | nabotz/t4-data | docs/evidence/T4/REVIEW.md | ETF profiles need Alpha Vantage key; eval photo files not downloaded yet |

## Owner to-do
- [ ] Fund the Fake Wallet on **devnet** at faucet.solana.com: `6xuM3akoxBgs6LDcxe1Jrr2DJYDxMarqMqPu6ZftYS1u` (any amount ≥ 0.01 SOL)
- [ ] Android Studio setup wizard + emulator (Pixel, latest Android) + install Fake Wallet
- [ ] 2nd Surplus API key for the proxy/vision (put it in `.env` as `VISION_API_KEY`)
- [ ] Alpha Vantage free key (`.env` → `ALPHAVANTAGE_API_KEY`)
- [ ] Cloudflare account (for deploying the proxy)
- [ ] Approve design (gate G1)
