# Status board (coordinator-owned)

Updated: 8 Dec 2026. Orca run `run_1aa35249ef7e`; worktrees under `C:/Users/nabotz/orca/workspaces/Longtail/`. Deadline 15 Dec 23:59 UTC.

| Task | Agent | State | Branch | Evidence | Blockers |
|---|---|---|---|---|---|
| T0 repo, template, contract v1, specs, agent rules | Coordinator | ✅ done | main | contract tests 8/8, `tsc` clean | — |
| D1 design v2 "Tags on the world" | Coordinator | ✅ v2 built in Figma (page "v2 Design"), owner-approved direction; tab icon glitch in mockup (Figma MCP limit hit) | — | `docs/DESIGN.md`, `docs/ANTI_SLOP.md` | — |
| T1 app shell + wallet | Codex → Pi review | ✅ **merged** into `main` at `013c64b`. **G2 passed.** Moneta stays on the Seeker track. | nabotz/t1-app-shell | [Devnet memo and Fake Wallet screenshots](evidence/T1/README.md), signature `4E5kAW…bFxoYR`, slot `530818877`. See the main verification below. | F1, F5 and F6 follow-up planned. |
| T2 proxy core | Pi / DeepSeek → Codex review | ✅ **merged** (a575df6): 115 tests green on main; Coingecko wallet balances omit the xStocks multiplier → Worker applies it | nabotz/t2-proxy | docs/evidence/T2/review.md | deploy: Cloudflare account + KV namespace (owner) |
| T3 scan AI + eval | Codex | ⏹ **moved to the end (owner, 8 Dec)** — runs 12–13 Dec with T5 | t3-scan | — | owner decision · dedicated Surplus key for vision |
| T4 data builders | Pi / DeepSeek → Codex review | ✅ **merged** (3d09192): live catalog 1,092 assets, 783 Solana listings, 52 buyable; 33 tests | nabotz/t4-data | docs/evidence/T4/REVIEW.md | ETF profiles need Alpha Vantage key; eval photo files not downloaded yet |

## Main verification after T1

Checked `main` at `c7cce34`, which adds the handoff and decisions after merge `013c64b`.

| Check | Result |
|---|---|
| `npm install` at repo root | Completed on `main` by the prior coordinator, as confirmed by the owner. |
| Vitest run at repo root | `Test Files  8 passed (8)`. `Tests  115 passed (115)`. Vite dotenv loading disabled for this run. |
| Mobile `tsc --noEmit` | Exit `0`. No diagnostics. |
| Mobile `npm run lint:check` | Exit `0`. Runs `expo lint` with dotenv loading disabled. |
| Mobile `npm run format:check` | Exit `1`. Prettier flags `app.json` and `package.json`. Both files predate T1 and were unchanged by the merge. |

The wallet evidence is from T1's devnet run. This check covers tests, types, lint and formatting on merged source.

## T1 follow-up plan

Use one small mobile branch, with Pi (DeepSeek) as builder and Codex as reviewer. Start it with `--keep-open` and skip the worktree setup hook. Use the existing tools for checks. The coordinator merges after review. The scope is `apps/mobile` and UI evidence under `docs/evidence/T1/`.

- **F1.** Remove the unreachable wallet entry, connected, balance and activity screens and the unused tools screen wrapper. Check callers before removing any hook private to those screens. Keep the reusable template wallet actions and Jar's connect, disconnect, devnet memo, `.skr` and Genesis Token checks. Smoke-test Jar and Settings navigation with the Fake Wallet.
- **F5.** Format `apps/mobile/app.json` and `apps/mobile/package.json` using the installed Prettier. Verify both JSON values are unchanged and the full mobile `format:check` passes.
- **F6.** Replace the four middle-dot strings in Explore, Scan and the Jar wallet account. Use `Name (SYMBOL)` for the company label and plain English sentences for the price change and `.skr` address. Cover the missing-quote and no-domain states. Keep attribution, eligibility labels and the leveraged ETF warning visible where they apply. Apply the `docs/ANTI_SLOP.md` pre-flight and capture screenshots of the three affected screens. Loading skeletons are part of the v2 theme.

Before merge, run the repo Vitest suite, mobile typecheck, lint and format check. Record the results and UI evidence. The branch needs no new dependencies.

F2 stays with T5 (`useScan`). F3 remains open for moving install ID initialization out of module scope. F4 remains a review check for screens that display CoinGecko data.

## Owner to-do
- [x] Fund the Fake Wallet on **devnet** at faucet.solana.com: `6xuM3akoxBgs6LDcxe1Jrr2DJYDxMarqMqPu6ZftYS1u` (any amount ≥ 0.01 SOL)
- [x] Emulator and Fake Wallet ready for T1's G2 sign-and-send check
- [ ] 2nd Surplus API key for the proxy/vision (put it in `.env` as `VISION_API_KEY`)
- [ ] Alpha Vantage free key (`.env` → `ALPHAVANTAGE_API_KEY`)
- [ ] Cloudflare account and KV namespace for the proxy deploy
- [x] Approve the v2 design direction (gate G1)
