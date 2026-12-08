# Status board (coordinator-owned)

Updated: 8 Dec 2026. Orca run `run_1aa35249ef7e`; worktrees under `C:/Users/nabotz/orca/workspaces/Longtail/`. Deadline 15 Dec 23:59 UTC.

| Task | Agent | State | Branch | Evidence | Blockers |
|---|---|---|---|---|---|
| T0 repo, template, contract v1, specs, agent rules | Coordinator | ✅ done | main | contract tests 8/8, `tsc` clean | — |
| D1 design v2 "Tags on the world" | Coordinator | ✅ v2 built in Figma (page "v2 Design"), owner-approved direction; tab icon glitch in mockup (Figma MCP limit hit) | — | `docs/DESIGN.md`, `docs/ANTI_SLOP.md` | — |
| T1 app shell + wallet | Codex | ✅ built; devnet memo finalized (sig 4E5kAW…bFxoYR, slot 530818877) → 🔎 Pi checklist review `ctx_eab151684c71` | nabotz/t1-app-shell | docs/evidence/T1/ | review — **G2 passed: stay on Seeker** |
| T2 proxy core | Pi / DeepSeek → Codex review | ✅ **merged** (a575df6): 115 tests green on main; Coingecko wallet balances omit the xStocks multiplier → Worker applies it | nabotz/t2-proxy | docs/evidence/T2/review.md | deploy: Cloudflare account + KV namespace (owner) |
| T3 scan AI + eval | Codex | ⏹ **moved to the end (owner, 8 Dec)** — runs 12–13 Dec with T5 | t3-scan | — | owner decision · dedicated Surplus key for vision |
| T4 data builders | Pi / DeepSeek → Codex review | ✅ **merged** (3d09192): live catalog 1,092 assets, 783 Solana listings, 52 buyable; 33 tests | nabotz/t4-data | docs/evidence/T4/REVIEW.md | ETF profiles need Alpha Vantage key; eval photo files not downloaded yet |

## Owner to-do
- [x] Fund the Fake Wallet on **devnet** at faucet.solana.com: `6xuM3akoxBgs6LDcxe1Jrr2DJYDxMarqMqPu6ZftYS1u` (any amount ≥ 0.01 SOL)
- [ ] Android Studio setup wizard + emulator (Pixel, latest Android) + install Fake Wallet
- [ ] 2nd Surplus API key for the proxy/vision (put it in `.env` as `VISION_API_KEY`)
- [ ] Alpha Vantage free key (`.env` → `ALPHAVANTAGE_API_KEY`)
- [ ] Cloudflare account (for deploying the proxy)
- [ ] Approve design (gate G1)
