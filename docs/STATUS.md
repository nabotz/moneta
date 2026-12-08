# Status board (coordinator-owned)

Updated: 8 Dec 2026. Orca run `run_1aa35249ef7e`; worktrees under `C:/Users/nabotz/orca/workspaces/Longtail/`. Deadline 15 Dec 23:59 UTC.

| Task | Agent | State | Branch | Evidence | Blockers |
|---|---|---|---|---|---|
| T0 repo, template, contract v1, specs, agent rules | Coordinator | ✅ done | main | contract tests 8/8, `tsc` clean | — |
| D1 design system + 5 screens (Figma) → `src/theme/` | Coordinator | ⏳ next (parallel with T1–T4) | d1-design | Figma link + theme file | owner approval (G1) |
| T1 app shell + wallet | Codex | 🔄 running (dispatch ctx_43285ff26223) | t1-app-shell | — | emulator (owner) for the final sign step |
| T2 proxy core | Pi / DeepSeek | 🔄 running (dispatch ctx_81e8e278b2d1) | t2-proxy | — | — |
| T3 scan AI + eval | Codex | ⏹ **moved to the end (owner, 8 Dec)** — runs 12–13 Dec with T5 | t3-scan | — | owner decision · dedicated Surplus key for vision |
| T4 data builders | Pi / DeepSeek | 🔄 running (dispatch ctx_4603191a855a) | t4-data | — | Alpha Vantage key (owner) for the real ETF run |

## Owner to-do
- [ ] Android Studio setup wizard + emulator (Pixel, latest Android) + install Fake Wallet
- [ ] 2nd Surplus API key for the proxy/vision (put it in `.env` as `VISION_API_KEY`)
- [ ] Alpha Vantage free key (`.env` → `ALPHAVANTAGE_API_KEY`)
- [ ] Cloudflare account (for deploying the proxy)
- [ ] Approve design (gate G1)
