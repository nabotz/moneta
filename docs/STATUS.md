# Status board (coordinator-owned)

Updated December 9, 2026 after the owner's restart. Orca run `run_1aa35249ef7e`. Worktrees are under `C:/Users/nabotz/orca/workspaces/Longtail/`. Deadline December 15 at 23:59 UTC.

The [Seeker win plan](WIN_PLAN.md) now sets delivery priorities. Phase 4 includes the signed GitHub Releases APK, a clean-device run of the zero-funds Demo path, the video and the dApp Store kit. If time runs short, drop the T8 custom basket and then the Jar recap.

| Task | Agent | State | Branch | Evidence | Blockers |
|---|---|---|---|---|---|
| T0 repo, template, contract v1, specs, agent rules | Coordinator | ✅ done | main | contract tests 8/8, `tsc` clean | — |
| D1 design and Android theme v2 | Codex → Pi | ✅ **merged** at `d895366`. Native tabs and loading skeletons reviewed by Pi. | nabotz/d1-moneta-theme | [Android evidence](evidence/D1/README.md). Penpot archive committed at `518ff3d`. | — |
| T1 app shell + wallet | Codex → Pi review | ✅ **merged** into `main` at `013c64b`. **G2 passed.** Moneta stays on the Seeker track. | nabotz/t1-app-shell | [Devnet memo and Fake Wallet screenshots](evidence/T1/README.md), signature `4E5kAW…bFxoYR`, slot `530818877`. See the main verification below. | — |
| T1 follow-up F1, F5 and F6 | Pi → Codex review | ✅ **merged** into `main` at `55c8c90`. | nabotz/t1-follow-up | [Review, checks and Android screenshots](evidence/T1/follow-up.md) | — |
| T2 proxy core | Pi / DeepSeek → Codex review | ✅ **merged** (`a575df6`) and deployed. | nabotz/t2-proxy | [Review](evidence/T2/review.md). After the T3 merge, [health](https://moneta-proxy.kelavosy.workers.dev/health) returned 200 and [catalog](https://moneta-proxy.kelavosy.workers.dev/catalog?limit=1) still returned 500 with a configuration error. Wrangler reports the `COINGECKO_API_KEY` binding on the active Worker version. | The Worker still sees no usable CoinGecko binding at runtime. The owner can re-enter it in their terminal, then the coordinator can retest live quotes. |
| T3 scan AI + eval | Codex → Pi review | ✅ **merged** after Pi review passed in `ctx_efa8a87e05aa`. Coordinator selected `gemini-3.1-flash-lite` under the closest-model criterion. | nabotz/t3-scan | [Eval](evidence/T3/eval.md). 23/23 labeled company scenes, 95.7% precision among returned top-three companies, and local p50 2.04 s / p95 8.82 s. | Fixed precision@3 reached the frozen dataset ceiling of 34.8%. The 80% target remains unmet. The owner-entered vision secret and live Worker latency with quotes are pending. |
| T4 data builders | Pi / DeepSeek → Codex review | ✅ **merged** (3d09192): live catalog 1,092 assets, 783 Solana listings, 52 buyable; 33 tests | nabotz/t4-data | [Data review](evidence/T4/REVIEW.md). The 30 curated eval JPEGs are in `3ba85e9`. | ETF profiles need Alpha Vantage key. |
| T5 camera and scan UI | Codex + Pi | Queued after Phase 2a. | — | [Judge path](WIN_PLAN.md) calls for camera tags, gallery pick and bundled sample. | T3 scan response and T6 $5 handoff. |
| T6 Buy + Demo mode | Codex → Pi review | Fee-free Demo `2aaa7ee` verified on Android with Fake Wallet. Cross-review `ctx_413ae461b1fd` is running. Emulator released for T8. | nabotz/t6-buy-demo | [Spec](specs/T6-buy-demo.md). `docs/evidence/T6/fee-free-demo.md` on the task branch records a fresh account signing a $5 message, the receipt surviving restart, and 125 passing tests. Demo used no fee or RPC. | Integrated Jar device check, positive Seeker identity, and signed APK timing. Automatic execution review blocked Android Mainnet RPC setup in this pass. The video trade still needs separate owner approval. |
| T7 Jar weekly save | Codex logic + Pi UI | Integrated Android pass at `c430fdb`. Logic review found three blockers. Demo holdings before a plan were already fixed in the integration. `88c385b` fixes same-week carry edits and reminder cancellation on disconnect. Pi re-review `ctx_7decb8e3d915` is running. | nabotz/t7-jar-logic, nabotz/t7-jar-ui, nabotz/t7-jar-integration | `docs/evidence/T7/integration/README.md` on the integration branch. Android showed the first $5 receipt, resumed a declined save after restart, credited the new $5 once, and cleared the reminder on disconnect. Integrated suite passed 178 tests. | Re-review and merge after T6. Positive SKR and weekly delivery at the scheduled time are still unverified. |
| T8 Explore and ETF detail | Pi → Codex review | Core `4be9dd7` and review fixes `ddad625` passed source review and the fixture-backed Android pass. The optional basket remains separate at `d3a165a`. | nabotz/t8-explore-etf, nabotz/phase2a-android | `docs/evidence/T8/android.md` at `44ae042`. The coordinator verified Buy NVDA opens T6's $5 Demo review and ran 26 core tests on the combined checkout. Evidence `a54311c`. | Merge core after T6. Offline, leveraged and missing-profile Android coverage still awaits live data or a permitted mock setup. |

T3 merge verification passed 129 Vitest tests and the proxy and eval runner typechecks. The inventory passed for all 30 JPEGs. Wrangler dry-run compiled the Worker with the catalog, ETF profiles, aliases and themes embedded by the configured build hook. [T3 review](evidence/T3/review.md)

## Merge readiness and next steps

Phase 2a candidates remain on their task branches. Complete T6 review first because T7 and T8 use the Buy route. T7's fixes await re-review. Keep the optional T8 basket separate from core. T9–T12 remain queued for integration, security review, release and submission.

1. When the owner has set the vision key, configure the model and endpoint, verify the CoinGecko binding, deploy the reviewed Worker, and measure live scan latency with quotes.
2. Close the T6 and T7 reviews, then integrate the approved code into main. The fee-free Demo receipt, weekly flow and reminder have integrated Android evidence.
3. Bring in T8 core after T6. Finish the three outstanding data-state checks once live data or a permitted mock is available. Keep the feature freeze at the end of December 13 and the release kit in Phase 4.

The T8 evidence records an `npm install` in its worktree without recorded owner approval. The coordinator's integration checks reused the existing installed dependencies. Automatic execution review blocked launching Expo with the custom local QA proxy URL and gave no further reason.

## Open owner decisions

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

The December 12–13 Orca kickoff automation is disabled after the early T3 start. Codex ran the local eval with Node's `--env-file`. Worker integration awaits the owner's confirmation that `VISION_API_KEY` is set. The public settings are `VISION_MODEL=gemini-3.1-flash-lite` and `VISION_BASE_URL=https://generativelanguage.googleapis.com/v1beta/openai`.

## Owner to-do
- [x] Fund the Fake Wallet on **devnet** at faucet.solana.com: `6xuM3akoxBgs6LDcxe1Jrr2DJYDxMarqMqPu6ZftYS1u` (any amount ≥ 0.01 SOL)
- [x] Emulator and Fake Wallet ready for T1's G2 sign-and-send check
- [ ] Set the Google AI Studio key as the `VISION_API_KEY` Worker secret from the owner's terminal when requested for T3 Worker testing.
- [ ] Re-enter `COINGECKO_API_KEY` on the production Worker. Binding metadata is present, and the catalog route still returns the missing-configuration error.
- [ ] Alpha Vantage free key (`.env` → `ALPHAVANTAGE_API_KEY`)
- [x] Cloudflare account, `RATE_LIMIT` KV namespaces and `COINGECKO_API_KEY` ready for the first proxy deploy
- [x] Approve the v2 design direction (gate G1)
