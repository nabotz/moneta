# Status board (coordinator-owned)

Updated December 11, 2026 after signed launcher QA. Orca run `run_1aa35249ef7e`. Worktrees are under `C:/Users/nabotz/orca/workspaces/Longtail/`. Feature freeze is December 13. Deadline December 15 at 23:59 UTC.

The [Seeker win plan](WIN_PLAN.md) now sets delivery priorities. Phase 4 includes the signed GitHub Releases APK, a clean-device run of the zero-funds Demo path, the video and the dApp Store kit. If time runs short, drop the T8 custom basket and then the Jar recap.

| Task | Agent | State | Branch | Evidence | Blockers |
|---|---|---|---|---|---|
| T0 repo, template, contract v1, specs, agent rules | Coordinator | ✅ done | main | contract tests 8/8, `tsc` clean | — |
| D1 design and Android theme v2 | Codex → Pi | ✅ **merged** at `d895366`. Native tabs and loading skeletons reviewed by Pi. | nabotz/d1-moneta-theme | [Android evidence](evidence/D1/README.md). Penpot archive committed at `518ff3d`. | — |
| T1 app shell + wallet | Codex → Pi review | ✅ **merged** into `main` at `013c64b`. **G2 passed.** Moneta stays on the Seeker track. | nabotz/t1-app-shell | [Devnet memo and Fake Wallet screenshots](evidence/T1/README.md), signature `4E5kAW…bFxoYR`, slot `530818877`. See the main verification below. | — |
| T1 follow-up F1, F5 and F6 | Pi → Codex review | ✅ **merged** into `main` at `55c8c90`. | nabotz/t1-follow-up | [Review, checks and Android screenshots](evidence/T1/follow-up.md) | — |
| T2 proxy core | Pi / DeepSeek → Codex review | ✅ **merged** (`a575df6`) and deployed. CoinGecko key replacement restored the catalog. | nabotz/t2-proxy | [Health](https://moneta-proxy.kelavosy.workers.dev/health) and [catalog](https://moneta-proxy.kelavosy.workers.dev/catalog) both returned HTTP 200 on the T3 deploy. The catalog has 1,092 assets and 52 positive live quotes. | — |
| T3 scan AI + eval | Codex and Claude → Pi review | ✅ **merged**. Pi passed the logging change in `ctx_4f96312ae19f` and Worker redirect fix `0b15c6e` in `ctx_b8640797160b`. Deployed as `10a7b505`. | main | [Production evidence](evidence/T3/worker.md). The latest live retest returned valid quotes for Apple in 8.47 s and Coca-Cola in 3.39 s. Tesla timed out. | Live availability and latency still vary. Fixed precision@3 reached the frozen ceiling of 34.8% against the 80% target. |
| T4 data builders | Pi / DeepSeek → Codex review | ✅ **merged** (3d09192): live catalog 1,092 assets, 783 Solana listings, 52 buyable; 33 tests | nabotz/t4-data | [Data review](evidence/T4/REVIEW.md). The 30 curated eval JPEGs are in `3ba85e9`. | ETF profiles need Alpha Vantage key. |
| T5 camera and scan UI | Codex + Pi | ✅ **merged** after Pi review `ctx_dca1bb1ecfb8` and follow-up `ctx_4d5bfd28092f` passed. | nabotz/t5-judge-path | [Judge path](evidence/T5/judge-path.md) shows tagged Apple results, the $5 review, Fake Wallet signing and one additional simulated holding in Jar. All 257 combined Vitest tests, mobile typecheck, lint and format passed. [Judge quickstart](../README.md#judge-quickstart) | Automatic execution review blocked Metro with the production proxy URL. The Android pass used fixtures. The live saved-sample path and timed signed-APK run still need device evidence. |
| T6 Buy + Demo mode | Codex → Pi review | ✅ **merged** after Pi review passed at `2aaa7ee`. | nabotz/t6-buy-demo | [Android](evidence/T6/fee-free-demo.md) shows a $5 Demo message from a fresh wallet and the receipt persisting after restart. [Review](evidence/T6/review.md) records 139 passing tests on the combined T3 and T6 candidate. | Positive Seeker identity, signed APK timing, and a compatible wallet beyond Fake Wallet remain to be checked. The video trade requires separate owner approval of the exact trade. |
| T7 Jar weekly save | Codex logic + Pi UI | ✅ **merged** after Pi re-review passed at `88c385b` and closed the three blockers. | nabotz/t7-jar-integration | [Android and review](evidence/T7/integration/README.md). First $5 holding before setup, same weekly save after a decline and restart, one $5 credit on confirmation, and zero reminders after disconnect. All 218 combined tests passed. | Positive SKR and weekly delivery at the scheduled time still need evidence. |
| T8 Explore and ETF detail | Pi → Codex review | ✅ **core merged** after review of `4be9dd7` and `ddad625`. The optional basket stays on the task branch at `d3a165a`. | nabotz/t8-explore-etf, nabotz/phase2a-android | [Android and core integration](evidence/T8/core-integration.md). Buy NVDA opens T6's $5 Demo review. All 165 combined tests passed, including 26 for Explore. | Offline, leveraged and missing-profile Android coverage still awaits live data or a permitted mock setup. |
| T3 live Scan reliability | Codex → Pi review | Merged at `b41c834` after PASS in `ctx_cb38756850c2`. Version `7c72221a` serves 100% production traffic. Coordinator reran 275 tests, three typechecks, and mobile lint. | nabotz/t3-live-fallback | [30-photo eval](evidence/T3/live-fallback.md) and [edge rollout](evidence/T3/worker.md#reviewed-gemma-4-fallback-rollout). Whole path succeeded on 21 of 30 photos. Gemma 4 recovered 8 of 17 fallback requests. Edge preview recognized Apple with a live quote in 5.99 s. | Tesla timed out at 10.66 s from the host. Production health and catalog passed. Production Scan hit the test IP's quota and needs a fresh probe after the UTC reset. |
| T9 clean live judge path | Codex → Pi review | Live debug baseline `371021e` passed Pi review `ctx_7f27adb5a37b`; evidence merged. | nabotz/t9-live-judge | [Live Android pass](evidence/T9/README.md). Fresh Fake Wallet had zero SOL on Mainnet and Devnet and one Demo message added the first $5 Apple holding. The successful cold-app debug pass with warm Metro and the wallet already connected took about 57 s. | [Phase F](evidence/T12/README.md) verified release MWA and the Demo holding. The APK failed to decode the bundled sample, and the gallery scan hit the daily quota. The live first-install target and physical camera still need evidence. |
| T12 release documentation and kit | Pi → Codex review | Reviewed and merged the release documentation. | nabotz/t12-release-docs | [Judge quickstart](../README.md#judge-quickstart), [CoinGecko integration](../README.md#how-coingecko-api-is-used), [MWA integration](../README.md#how-solana-mobile-is-used), [Windows APK runbook](release/android-apk.md), and [dApp Store kit](release/dapp-store-kit.md). | The owner created the key and authorized Claude to build and sign on the owner’s machine. The separate clean-emulator install is approved. Publication follows G3. |
| T12 MWA release identity | Codex → Pi review | Merged at `748a74f` after PASS in `ctx_36ac4d4610d5`. Claude signed the APK from that commit. Public signer fingerprint deployed in Worker `c3348bbb`. | nabotz/mwa-release-identity | [Digital Asset Links](https://moneta-proxy.kelavosy.workers.dev/.well-known/assetlinks.json) returned HTTP 200 with exact `application/json` and the APK's signer. Fake Wallet showed “Verification successful” on a clean emulator and signed one off-chain message. [Phase F evidence](evidence/T12/README.md) | A production wallet and Seeker device are still untested for the release build. G3 and publication are pending. |
| T5 packaged sample repair | Codex → Pi review | Source patch `6f1a313` passed `ctx_5d1fb80d1719` and merged at `be49b41`. | nabotz/t5-release-sample | All 284 tests passed. Mobile typecheck and lint passed. On the replacement universal APK the packaged sample reached the Worker, and the photo rendered behind the AAPL tag in the saved result. [Phase F evidence](evidence/T12/README.md#replacement-apks-december-10) | Production returned the daily scan limit. Retest live recognition and full timing after 07:00 WIB. |
| T12 replacement signed APKs | Claude signing, coordinator verification | Built from `de3a51e` with the original release key. Both APKs independently verified. | main | The universal APK has four ABIs. The phone and Seeker APK has only arm64-v8a. Both match the published certificate and carry identical Hermes bundles. Copies are archived locally in `release-artifacts/de3a51e/`. [Artifact evidence](evidence/T12/README.md#replacement-apks-december-10) | Physical Seeker and production-wallet checks are pending. Publication follows G3. |
| T11 pre-publication security | Codex | Audit complete in `ctx_cc7386658e84` on baseline `db854d5`. | main | Audited 259 reachable commits and both signed APKs. No credential findings. 118 proxy and shared tests passed, including mocked rate limits and UTC rollover. [T11 evidence](evidence/T11/README.md) | Recheck the exact final APK before publication. |
| T12 release screenshots | Coordinator | Six verified portraits from the signed universal APK at `de3a51e`. | main | The capture used the labeled saved result, one Fake Wallet message and live catalog pricing. It made zero live Scan calls. [Screenshot index](evidence/T12/listing/README.md) | Live Scan timing remains paused at the owner's request. |
| Genesis receipt perk | Codex → Pi review | `fec43db` passed `ctx_16e5fdcdcbdb` and merged at `727891b`. | nabotz/t12-genesis-receipt | A verified Genesis wallet can share a confirmed receipt via the native chooser. Source and mocked accessibility and privacy checks passed. [Anti-slop pre-flight](evidence/T12/genesis-receipt.md) | The final APK needs a verified-wallet chooser and large-text check. |
| T10 independent release review | Pi | Baseline `db854d5` and docs delta `8561664` passed source review in `ctx_2f755f237a4b`. Genesis received a separate Pi pass. | main | [Baseline verdict and release gaps](evidence/T10/README.md) | P0 wallet repair has its own cross-provider review and device gate. |
| P0 MWA recovery | Codex → Pi review | Pi passed `c0c5d9b` in `ctx_dbf4322f8d05`. Merged to `main` at `aacf3dd`. | nabotz/t12-p0-wallet-recovery | Connect and Buy use one authorization per association. An explicit reconnect starts a new association. Disconnect attempts remote revocation. All 300 tests passed on merged `main`, including 16 wallet regressions. Mobile and proxy typechecks, Expo lint and changed-file formatting passed. [P0 evidence](evidence/T12/wallet-p0/README.md) | The Phantom baseline and device verification of the fix remain open. |
| P0 Phantom Connect timeout | Codex → Pi review | Pi passed `2265b4c`. Merged at `b2a3f25`. The owner confirmed the wallet flow on their phone with the signed QA APK. | nabotz/t12-wallet-timeout-message, nabotz/t12-mwa-native-phantom | Emulator QA verified automatic return on Close, same-process Connect retry and return after an unanswered authorization in about 23 seconds including setup. [Signed Phantom QA](evidence/T12/wallet-p0/phantom-qa-b2a3f25.md) | Retry after timeout can still require restarting Phantom, then approving Reconnect. The owner gave an overall pass and did not report the optional timeout case separately. |
| P0 Phantom Demo message verification | Codex → Pi review | Pi passed `f58115b`. Merged at `ee089c1`. The owner's overall phone QA pass covers the signed `b2a3f25` wallet checklist. | nabotz/t12-demo-phantom-proof | Emulator QA verified that closing Sign message returned to Moneta without Back, Jar stayed connected, and retry produced a verified Demo receipt in the same Phantom process. [Decline and retry QA](evidence/T12/wallet-p0/phantom-qa-b2a3f25.md#declined-demo-signature-and-same-process-retry) | Individual phone results and the exact Phantom response format remain unreported. |
| T12 launcher and splash branding | Claude signed `d968452`, coordinator verified it | The authorized APK passed API 36 launcher masking, dark cold splash and both Android navigation modes. | `d968452` | [Signed APK and screenshots](evidence/T12/branding/signed-d968452/README.md), [512 px store icon](release/assets/moneta-icon-512.png). | The owner reported phone feedback on startup, categories and haptics. Wallpaper tinting still needs a launcher with Themed icons. |

T3 merge verification passed 129 Vitest tests and the proxy and eval runner typechecks. The inventory passed for all 30 JPEGs. Wrangler dry-run compiled the Worker with the catalog, ETF profiles, aliases and themes embedded by the configured build hook. [T3 review](evidence/T3/review.md)

## Resume point

The owner resumed the release batch on December 10 and put all live Scan requests on hold until clearance through Claude. Pi's T5 release-sample review `ctx_5d1fb80d1719` passed. Fix `6f1a313` is on `main` through merge `be49b41`. Claude signed the replacement build from `de3a51e`. The verified universal and arm64-v8a APKs are in `release-artifacts/de3a51e/`. [Build and device evidence](evidence/T12/README.md#replacement-apks-december-10)

**Further signing requires owner clearance through Claude.** The owner installed the existing signed `b2a3f25` universal QA APK over `de3a51e` and reported that the Phantom wallet flow worked smoothly on their phone. P0 wallet QA is verified by the owner on a physical device. Live Scan, phone logcat and publication remain on hold. [Owner phone QA](evidence/T12/wallet-p0/phantom-qa-b2a3f25.md#owner-phone-qa)

The four fixes from owner QA on `b2a3f25` passed Android checks in the existing T1 dev client. Claude independently reviewed `2c23d0b` and the coordinator fast-forwarded `main` to that commit. The Jar picker opens on the first tap with the keyboard up and reaches asset 52. Explore categories switch on one tap, Apple hides empty insights, Nvidia shows sourced insights, and a failed offline refresh gives connection guidance and recovers online. All 330 tests, mobile typecheck, Expo lint and changed-file formatting passed. The [v3 foundation](evidence/D1/v3-foundation.md) and [Scan v3](evidence/T5/v3-scan.md) have passed review and merged. Mainnet trades remain on hold. [Jar QA](evidence/T7/ui/picker-scroll-fix.md) and [Explore QA](evidence/T8/phone-qa-fixes.md)

Explore, Jar and the v3 receipt merged to `main` at `6e582ac` after Claude passed the app, contract and logo follow-up. All 337 tests, mobile and proxy typechecks and Expo lint passed. Android dev-client evidence includes the Explore price and chart alignment, cached offline rows, a saved $5.25 weekly Jar plan and the existing Fake Wallet Demo receipt. The screenshots are with Claude for owner review. The logo Worker is undeployed. The owner's J icon choice, dark splash in both system appearances and dark Android navigation merged after Claude's review at `f2a3e93`. The owner authorized one universal build, signed by Claude from `d968452`. Its original and archived SHA-256 values match. Launcher, splash and Android navigation QA passed on the release emulator. The owner installed the signed APK on their phone and shared feedback. [Signed APK QA](evidence/T12/branding/signed-d968452/README.md) [Explore QA](evidence/T8/v3-explore.md), [Jar QA](evidence/T7/ui/v3-jar.md), [Receipt QA](evidence/T6/v3-receipt.md)

Owner phone feedback on `d968452` moves startup to Explore, starts segmented motion on press and limits touch feedback to the shutter, buy approval and plan save. The Android dev client passed cold startup, category changes and system Back with fixtures. A new APK requires owner approval. [Phone feedback QA](evidence/T8/phone-explore/README.md)

The owner found the initial Explore home at `1619f91` too busy and approved a slimmer proposal. It merged at `92c157f` after Claude passed the technical review. Android dev-client QA covered startup, Search, cached offline data and Retry, text at 200 percent, and ETFs. All 340 tests, mobile typecheck, Expo lint and source formatting passed. The five screenshots are with Claude for owner review. The logo Worker is undeployed. [Explore home QA](evidence/T8/explore-home/README.md)

The owner approved one signed universal APK from `6607274`. Claude built it using Option B after an unchanged retry, and the coordinator independently verified the APK archive, signer, package, alignment and Explore bundle. The owner has the phone checklist. Physical haptics and the final version name remain pending. Further signing requires a new approval. [Signed APK evidence](evidence/T12/signed-6607274/README.md)

The three Jar clarity fixes merged at `fe8ef70` after Claude's review. Android dev-client QA confirmed the current and target mix labels, visible percentage units at 200 percent text, and the higher-contrast reminder track. The next approved APK can include these changes. [Jar clarity evidence](evidence/T7/ui/clarity/README.md)

The owner approved the Android widget and local price alerts, and moved feature freeze to 14 Dec 12:00 WIB. The reviewed /pulse and logo Worker is live from `400033a`. Health, the quote subset and the Apple image edge-cache hit were verified in production. [T13 Worker evidence](evidence/T13/worker.md)

Claude backed up both replacement APKs outside the repository in `%USERPROFILE%\moneta-release\de3a51e\`. The backup file hashes match the verified release artifacts.

Cancelled the two stale Orca tasks blocked by the 8 December shutdown. The Jar UI task `task_0d8e3bc30304` was replaced by `task_e333d95101f8` (commit `439ab76`), and the logic review `task_59f35f057a1b` was replaced by `task_98ba069aa93e`. Both replacement tasks completed. T7 merged at `c87bf23`.

- After the owner clears live Scan through Claude, time a clean install through live bundled-photo recognition, one MWA Demo signature and the first $5 Jar holding. Target about 60 seconds. Budget at most five live scans on the test day. [Saved-example screenshots](evidence/T12/listing/README.md)
- Use the [verified Phantom recovery steps](evidence/T12/wallet-p0/phantom-qa-b2a3f25.md) if the wallet still stalls after a timeout. Keep the QA artifact separate from the final release.
- For video day, the Worker allows 30 live scans per UTC day per installation and IP address, including scans of the bundled sample. Reserve quota for recording, schedule the live take after 00:00 UTC (07:00 WIB), and keep the labeled saved example available if the live scan fails.

## Merge readiness and next steps

T5 and Phase 2a are on `main`. T5 connects the camera, gallery and bundled sample to T3 Scan, T8 Explore detail and the $5 T6 Demo review. T9–T12 cover integration, security review, release and submission.

1. Hold all live production photo probes until the owner clears them through Claude. The daily scan quota resets at 00:00 UTC.
2. Use the verified universal APK for the resumed live timing check on the separate emulator and the arm64-v8a APK for the physical Seeker check.
3. T8 Android data-state QA covered offline recovery, the SOXL leverage warning and the partial COPX profile. Keep publication behind G3. [T8 verification](evidence/T8/phone-qa-fixes.md#verification)

The T8 evidence records an `npm install` in its worktree without recorded owner approval. The coordinator's integration checks reused the existing installed dependencies. Automatic execution review blocked launching Expo with the custom local QA proxy URL and gave no further reason.

## Open owner decisions

- The owner created the Moneta release keystore, as confirmed via Claude. The owner keeps the key and passwords. Claude runs the authorized signing build on the owner’s machine. Clean-emulator installation is approved.
- Choose the launcher icon and splash concept through Claude before the production asset work starts.
- When a fresh Mainnet review is available, approve the exact xStock trade for the video and sign with the owner wallet. T6's historical unsigned example used 1.26 USDC for AAPLx.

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

Pi reviewed code at `60683bd` in dispatch `ctx_b2842083d319` and found no merge blocker. The Android evidence at `51e0a5a` shows Explore, Scan and Jar in native tabs with the requested glyph tint. That baseline opened on Scan and Android Back returned to it. Settings and Light/Dark were verified, and the theme's System mode was verified in the first D1 pass. Explore and Jar now use static skeletons for their initial loading state. All 115 Vitest tests passed. Mobile typecheck, lint and format passed. No dependencies changed.

F1 and F5 remain intact, and F6 copy works with the D1 list layouts. Pi noted that the skeleton fill is subtle and the Settings Cluster screen still uses some template colors. The Android three-button bar follows the system theme, and T8 will include the full CoinGecko attribution on asset details. [D1 evidence](evidence/D1/README.md) · [Editable Penpot archive](<design/Moneta — D1 Design System & Key Screens.penpot>)

## T3 Worker configuration

The owner authorized Claude to set both Worker API key secrets without printing their values. The previous CoinGecko key was empty at runtime. The replacement restored live quotes. The coordinator deployed the reviewed Worker with the public Gemini endpoint and model in Wrangler's `[vars]`. The local eval used Node's `--env-file` and the early start superseded the scheduled December 12–13 kickoff. [Production evidence](evidence/T3/worker.md)

## Owner to-do
- [x] Fund the Fake Wallet on **devnet** at faucet.solana.com: `6xuM3akoxBgs6LDcxe1Jrr2DJYDxMarqMqPu6ZftYS1u` (any amount ≥ 0.01 SOL)
- [x] Emulator and Fake Wallet ready for T1's G2 sign-and-send check
- [x] Set the `VISION_API_KEY` and replace the `COINGECKO_API_KEY` Worker secrets through the owner's authorized setup.
- [x] Approve `expo-camera`, `expo-image-picker`, `expo-image-manipulator`, and the T5 debug dev client rebuild and reinstall.
- [ ] Alpha Vantage free key (`.env` → `ALPHAVANTAGE_API_KEY`)
- [x] Cloudflare account, `RATE_LIMIT` KV namespaces and `COINGECKO_API_KEY` ready for the first proxy deploy
- [x] Approve the v2 design direction (gate G1)
