# Status board (coordinator-owned)

Updated: 8 Dec 2026. Deadline 15 Dec 23:59 UTC.

| Task | Agent | State | Branch | Evidence | Blockers |
|---|---|---|---|---|---|
| T0 repo, template, contract v1, specs, agent rules | Coordinator | ✅ done | main | contract tests 8/8, `tsc` clean | — |
| D1 design system + 5 screens (Figma) → `src/theme/` | Coordinator | ⏳ next (parallel with T1–T4) | d1-design | Figma link + theme file | owner approval (G1) |
| T1 app shell + wallet | Codex | ⏸ ready | t1-app-shell | — | emulator (owner) for the final sign step |
| T2 proxy core | Pi / DeepSeek | ⏸ ready | t2-proxy | — | — |
| T3 scan AI + eval | Codex | ⏹ **halted by owner (8 Dec)** — resume by 10 Dec to keep real scan in the demo | t3-scan | — | owner decision · dedicated Surplus key for vision |
| T4 data builders | Pi / DeepSeek | ⏸ ready (eval photo list paused with T3) | t4-data | — | Alpha Vantage key (owner) for the real ETF run |

## Owner to-do
- [ ] Android Studio setup wizard + emulator (Pixel, latest Android) + install Fake Wallet
- [ ] 2nd Surplus API key for the proxy/vision (put it in `.env` as `VISION_API_KEY`)
- [ ] Alpha Vantage free key (`.env` → `ALPHAVANTAGE_API_KEY`)
- [ ] Cloudflare account (for deploying the proxy)
- [ ] Approve design (gate G1)
