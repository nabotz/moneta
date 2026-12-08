# Status board (coordinator-owned)

Updated: 8 Dec 2026. Orca run `run_1aa35249ef7e`; worktrees under `C:/Users/nabotz/orca/workspaces/Longtail/`. Deadline 15 Dec 23:59 UTC.

| Task | Agent | State | Branch | Evidence | Blockers |
|---|---|---|---|---|---|
| T0 repo, template, contract v1, specs, agent rules | Coordinator | ✅ done | main | contract tests 8/8, `tsc` clean | — |
| D1 design and Android theme v2 | Codex | Penpot import and Android theme implemented on the D1 branch. Reviewed at `f09717a`. | nabotz/d1-moneta-theme | `docs/evidence/D1/` on the branch. Light, Dark and System modes rechecked on Android. | Native tabs and loading skeletons are still open. See the D1 review below. |
| T1 app shell + wallet | Codex → Pi review | ✅ **merged** into `main` at `013c64b`. **G2 passed.** Moneta stays on the Seeker track. | nabotz/t1-app-shell | [Devnet memo and Fake Wallet screenshots](evidence/T1/README.md), signature `4E5kAW…bFxoYR`, slot `530818877`. See the main verification below. | — |
| T1 follow-up F1, F5 and F6 | Pi → Codex review | ✅ **merged** into `main` at `55c8c90`. | nabotz/t1-follow-up | [Review, checks and Android screenshots](evidence/T1/follow-up.md) | — |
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
| Mobile `npm run format:check` | Initially flagged `app.json` and a CRLF copy of `package.json`. Passed for the integrated follow-up after formatting `app.json` and normalizing the local `package.json` to LF. |

The wallet evidence is from T1's devnet run. This check covers tests, types, lint and formatting on merged source.

## T1 follow-up result

Pi (DeepSeek) built `2aa5b8a` in Orca dispatch `ctx_9af3a92b5bf9`. Codex reviewed and integrated it in `55c8c90`. The integrated patch passed 115 Vitest tests, mobile typecheck, lint and formatting. Scan, Explore, connected Jar and Settings → Cluster worked in the existing Android dev client. The [follow-up report](evidence/T1/follow-up.md) includes app screenshots and the source review.

- **F1.** Removed five unreachable Wallet and Tools screens, the dangling `./activity` link and two screen-only hooks. The template wallet actions still support Jar.
- **F5.** Formatted `app.json`. The tracked `package.json` already used LF and needed no Git change. Full mobile formatting now passes.
- **F6.** Replaced the four middle-dot strings in Explore, Scan and the Jar wallet account. Checked the `.skr` sentence in source and the no-domain state on the test wallet.

F2 stays with T5 (`useScan`). F3 remains open for moving install ID initialization out of module scope. F4 remains a review check for screens that display CoinGecko data.

## D1 theme v2 review

Reviewed `nabotz/d1-moneta-theme` at `f09717a`. Repo Vitest passed all 115 tests. Mobile typecheck and lint exited `0`. On the API 36 emulator, the installed dev client showed `#FFFFFF` in Light and `#0C0F14` in Dark. With System selected, Android night mode switched the app between both colors. Restored the original Android setting. The branch screenshots show the correct tab glyphs and CoinGecko attribution on the three fixture screens. All six imported Penpot boards appear in the branch evidence.

- **Native tabs.** The tab layout imports `expo-router/js-tabs`. The glyph tint works, and the existing tab order is intact. The native tab bar called for in the handoff is still pending.
- **Loading states.** Explore and Jar still render text-only loading states (`Loading catalog…` and `Loading holdings…`). Add the content skeletons called for by the v2 pre-flight.
- **Android navigation bar.** With explicit Dark selected under Android Light, the three-button system bar remains light (`#E7E7E8`). The app background is dark (`#0C0F14`). Check the system bar as part of native chrome QA.
- **Asset board.** The mockup shows CoinGecko quotes and insights. Add the full `Data by CoinGecko API` line to the asset-detail design before implementing the screen.

The D1 branch stays separate while the native tab bar and loading states are open. A trial merge identified conflicts in Explore, Scan, the wallet account and `docs/DECISIONS.md`. Preserve the reviewed F1 and F5 changes and reconcile the F6 copy with the D1 layouts during integration.

## Owner to-do
- [x] Fund the Fake Wallet on **devnet** at faucet.solana.com: `6xuM3akoxBgs6LDcxe1Jrr2DJYDxMarqMqPu6ZftYS1u` (any amount ≥ 0.01 SOL)
- [x] Emulator and Fake Wallet ready for T1's G2 sign-and-send check
- [ ] 2nd Surplus API key for the proxy/vision (put it in `.env` as `VISION_API_KEY`)
- [ ] Alpha Vantage free key (`.env` → `ALPHAVANTAGE_API_KEY`)
- [ ] Cloudflare account and KV namespace for the proxy deploy
- [x] Approve the v2 design direction (gate G1)
