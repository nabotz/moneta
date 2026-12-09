# Status board (coordinator-owned)

Updated December 9, 2026 after the owner's restart. Orca run `run_1aa35249ef7e`. Worktrees are under `C:/Users/nabotz/orca/workspaces/Longtail/`. Deadline December 15 at 23:59 UTC.

The [Seeker win plan](WIN_PLAN.md) now sets delivery priorities. Phase 4 includes the signed GitHub Releases APK, a clean-device run of the zero-funds Demo path, the video and the dApp Store kit. If time runs short, drop the T8 custom basket and then the Jar recap.

| Task | Agent | State | Branch | Evidence | Blockers |
|---|---|---|---|---|---|
| T0 repo, template, contract v1, specs, agent rules | Coordinator | ✅ done | main | contract tests 8/8, `tsc` clean | — |
| D1 design and Android theme v2 | Codex → Pi | ✅ **merged** at `d895366`. Native tabs and loading skeletons reviewed by Pi. | nabotz/d1-moneta-theme | [Android evidence](evidence/D1/README.md). Penpot archive committed at `518ff3d`. | — |
| T1 app shell + wallet | Codex → Pi review | ✅ **merged** into `main` at `013c64b`. **G2 passed.** Moneta stays on the Seeker track. | nabotz/t1-app-shell | [Devnet memo and Fake Wallet screenshots](evidence/T1/README.md), signature `4E5kAW…bFxoYR`, slot `530818877`. See the main verification below. | — |
| T1 follow-up F1, F5 and F6 | Pi → Codex review | ✅ **merged** into `main` at `55c8c90`. | nabotz/t1-follow-up | [Review, checks and Android screenshots](evidence/T1/follow-up.md) | — |
| T2 proxy core | Pi / DeepSeek → Codex review | ✅ **merged** (`a575df6`) and deployed. | nabotz/t2-proxy | [Review](evidence/T2/review.md). At the pause, [health](https://moneta-proxy.kelavosy.workers.dev/health) returned 200 and [catalog](https://moneta-proxy.kelavosy.workers.dev/catalog?limit=1) returned 500 with a configuration error. | Confirm the production CoinGecko binding with the owner before live evidence. Worker credentials were left alone. |
| T3 scan AI + eval | Codex | Scheduled for 12–13 Dec with T5. Uses Gemini Flash-Lite on the Gemini API free tier. | t3-scan | [T3 spec](specs/T3-scan-ai.md) and [scan privacy note](../README.md#scan-privacy) | Worker vision bindings at kickoff. Starting T3 early is pending owner approval. |
| T4 data builders | Pi / DeepSeek → Codex review | ✅ **merged** (3d09192): live catalog 1,092 assets, 783 Solana listings, 52 buyable; 33 tests | nabotz/t4-data | docs/evidence/T4/REVIEW.md | ETF profiles need Alpha Vantage key; eval photo files not downloaded yet |
| T5 camera and scan UI | Codex + Pi | Queued after Phase 2a. | — | [Judge path](WIN_PLAN.md) calls for camera tags, gallery pick and bundled sample. | T3 scan response and T6 $5 handoff. |
| T6 Buy + Demo mode | Codex | Funded baseline `6e78613` and Android evidence `89b602b` committed. Fee-free Demo resumed in `ctx_fd49d815a068`, with the emulator reserved for T6. | nabotz/t6-buy-demo | [Spec](specs/T6-buy-demo.md). Baseline passed 121 tests and finalized a funded Fake Wallet devnet memo. Unsigned AAPLx review and simulation succeeded. The public devnet faucet returned 410. | Prove MWA message signing and the local receipt on a zero-balance wallet. Receipt identity and View Jar are pending. Real trade needs separate approval. |
| T7 Jar weekly save | Codex logic + Pi UI | Logic `11b1674` passed 27 tests. UI checkpoint `4530658` preserves 16 files, resumed in `ctx_513856ce4c66`. Clean cross-review worktree resumed at `11b1674` in `ctx_00a48b669d51`. | nabotz/t7-jar-logic, nabotz/t7-jar-ui, nabotz/t7-jar-integration | [Spec](specs/T7-jar-weekly-save.md) and [reminder emulator checks](evidence/T7/reminder-emulator.md). Integration `6161c3a` wires the T6 ledger and shows Demo holdings before plan setup. It passed typecheck, Jar lint and 65 focused tests. | Fold in the reviewed logic and UI changes. Verify the fee-free receipt and Jar flow together on Android. Recap is optional. |
| T8 Explore and ETF detail | Pi → Codex review | Core `4be9dd7` and separate optional basket `d3a165a` survived cleanly. Pi resumed in `ctx_be4cf8aa23ae`. | nabotz/t8-explore-etf | [Spec](specs/T8-explore-etf-basket.md). Worker reported 55 tests plus passing mobile typecheck, ESLint and Prettier. | Fix ETF holding eligibility labels and make the list attribution visible on first view. Android check waits for the emulator after T6. |

## Merge readiness and next steps

Phase 2a candidates remain on their task branches. T6 needs the fee-free Android path and cross-review, T7 needs logic review and integration, and T8 core needs the review fixes and device evidence. Keep the optional T8 basket separate from core. T9–T12 remain queued for integration, security review, release and submission.

1. Verify the signed $5 Demo receipt from a zero-balance wallet, with no faucet, and hand off from the receipt to Jar.
2. Combine the reviewed T7 logic and UI with the T6 receipt and verify the first holding, the weekly flow and the reminder on Android.
3. Run T8 core on Android after T6, using fixtures if the live proxy is still unavailable. Finish cross-review before merging. Keep the feature freeze at the end of December 13 and the release kit in Phase 4.

## Open owner decisions

- Should T3 start as soon as a worker slot opens, or stay scheduled for December 12? The early start is awaiting the owner's answer. At kickoff the owner enters the Google AI Studio key as a Worker secret from their own terminal.
- When a fresh Mainnet review is available, approve the exact xStock trade for the video and sign with the owner wallet. T6's historical unsigned example used 1.26 USDC for AAPLx.
- Confirm the production CoinGecko binding before the live-data device pass. Public requests currently show a configuration error on the catalog.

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

## T2 first production deployment

Deployed the proxy from `main` in Cloudflare Worker version `7db4af8d-bbf6-475b-b279-a062b4bb56fa`. Wrangler bound the production `RATE_LIMIT` namespace configured in `aab7c30`. Confirmed `COINGECKO_API_KEY` is present before and after deploy by listing binding names. The live `/health` returned HTTP 200 with `ok: true`, Worker `0.1.0`, and contract `1.0.0`.

- Each request passing a rate-limit check attempts one KV write per subject. A typical mobile request has two subjects (install ID and IP), and `/health` also goes through the middleware. At two successful writes per request, the 1,000 daily writes on the Free plan cover about 500 requests if nothing else consumes the quota. KV operation errors fail open, so requests can continue while quota counters stop advancing. [Cloudflare KV pricing](https://developers.cloudflare.com/kv/platform/pricing/)
- `SOLANA_RPC_URL` is an optional Worker override for the Token-2022 multiplier lookup used by `/wallet`. The deploy uses `https://solana-rpc.publicnode.com` from `apps/proxy/src/solana.ts` as the default. A custom RPC URL with credentials belongs in a Worker secret.

## T1 follow-up result

Pi (DeepSeek) built `2aa5b8a` in Orca dispatch `ctx_9af3a92b5bf9`. Codex reviewed and integrated it in `55c8c90`. The integrated patch passed 115 Vitest tests, mobile typecheck, lint and formatting. Scan, Explore, connected Jar and Settings → Cluster worked in the existing Android dev client. The [follow-up report](evidence/T1/follow-up.md) includes app screenshots and the source review.

- **F1.** Removed five unreachable Wallet and Tools screens, the dangling `./activity` link and two screen-only hooks. The template wallet actions still support Jar.
- **F5.** Formatted `app.json`. The tracked `package.json` already used LF and needed no Git change. Full mobile formatting now passes.
- **F6.** Replaced the four middle-dot strings in Explore, Scan and the Jar wallet account. Checked the `.skr` sentence in source and the no-domain state on the test wallet.

F2 stays with T5 (`useScan`). F3 remains open for moving install ID initialization out of module scope. F4 remains a review check for screens that display CoinGecko data.

## D1 theme v2 review

Pi reviewed code at `60683bd` in dispatch `ctx_b2842083d319` and found no merge blocker. The Android evidence at `51e0a5a` shows Explore, Scan and Jar in native tabs with the requested glyph tint. Scan is the default and Android Back returns to it. Settings and Light/Dark were verified, and the theme's System mode was verified in the first D1 pass. Explore and Jar now use static skeletons for their initial loading state. All 115 Vitest tests passed. Mobile typecheck, lint and format passed. No dependencies changed.

F1 and F5 remain intact, and F6 copy works with the D1 list layouts. Pi noted that the skeleton fill is subtle and the Settings Cluster screen still uses some template colors. The Android three-button bar follows the system theme, and T8 will include the full CoinGecko attribution on asset details. [D1 evidence](evidence/D1/README.md) · [Editable Penpot archive](<design/Moneta — D1 Design System & Key Screens.penpot>)

## T3 Worker configuration

The local Orca automation `Moneta T3 Gemini kickoff` checks hourly on 12–13 Dec (WIB) for T3 to start in this run. At kickoff it sets `VISION_BASE_URL` and the initial `VISION_MODEL` on `moneta-proxy`. The initial candidate is `gemini-3.5-flash-lite`, subject to free-tier availability at kickoff. The T3 eval determines the model Moneta ships. The owner enters `VISION_API_KEY` as a Worker secret from their terminal.

## Owner to-do
- [x] Fund the Fake Wallet on **devnet** at faucet.solana.com: `6xuM3akoxBgs6LDcxe1Jrr2DJYDxMarqMqPu6ZftYS1u` (any amount ≥ 0.01 SOL)
- [x] Emulator and Fake Wallet ready for T1's G2 sign-and-send check
- [ ] Set the Google AI Studio key as the `VISION_API_KEY` Worker secret from the owner's terminal at T3 kickoff on 12 Dec.
- [ ] Alpha Vantage free key (`.env` → `ALPHAVANTAGE_API_KEY`)
- [x] Cloudflare account, `RATE_LIMIT` KV namespaces and `COINGECKO_API_KEY` ready for the first proxy deploy
- [x] Approve the v2 design direction (gate G1)
