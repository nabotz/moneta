# Moneta roadmap and checklist

Living checklist kept by Claude as orchestrator. Tick an item in the same change that finishes it. Last updated 13 Dec 2026, 21:00 WIB. The 9 Dec schedule this file replaced is in git history.

- Feature freeze: **14 Dec, 12:00 WIB**.
- Submission deadline: **15 Dec, 23:59 UTC**, which is **16 Dec, 06:59 WIB**. Aim to submit on the evening of 15 Dec WIB.
- Owner-gated items need the owner's explicit approval each time: signing, live Scan, Mainnet trades, publication.

Legend: `[x]` done, `[~]` in progress, `[ ]` open. **Owner** marks the owner's own actions or decisions.

## 1. Submission

### Done

- [x] Track rules and judging criteria mapped to the [win plan](WIN_PLAN.md)
- [x] Release runbook, dApp Store kit draft and privacy draft ([release docs](release/README.md))
- [x] MWA release identity: Digital Asset Links live with the release certificate
- [x] Argus launcher and store icon, 512 px
- [x] Website with Terms and Privacy built, reviewed and merged ([website](../apps/website/README.md))
- [x] Judge quickstart rewritten for the T13 build
- [x] CoinGecko credit settled: linked "Powered by CoinGecko API" in the app and website
- [x] First public version set: `1.0.0`, version code `2`
- [x] Superteam answers drafted ([handoff](../release-artifacts/t13-dispatch/release-handoff-cbe3ecb.md), local)
- [x] Demo video storyboard and narration drafted
- [x] CoinGecko Analyst API access in use by the Worker

### Before the freeze, 14 Dec 12:00 WIB

- [x] **Owner** chose the publisher name Moneta Team and bought `monetaown.xyz`
- [x] `support@monetaown.xyz` forwards through Cloudflare Email Routing; MX, SPF and DKIM verified, owner confirmed delivery
- [x] Approved website redesign deployed and verified on the apex, www and Workers fallback ([production evidence](evidence/T12/website/surface-redesign/README.md#production-deployment))
- [x] **Owner** approved removing the template devnet memo card from the Jar
- [x] Repo privacy policy synced with the [website policy source](../apps/website/legal/privacy.html) (Codex, submission session)
- [x] Two 1200 × 600 px [dApp Store banner proposals](release/assets/banner-proposals/README.md) ready for owner selection (Codex)
- [x] **Owner** chose banner 01, Camera to company
- [x] Banner 01 re-rendered from current v3 captures with gold actions and the linked credit (Codex)
- [x] [dApp Store listing copy](release/dapp-store-kit.md#3-listing-copy) finalized: short and long description, What's New, category (Codex)
- [x] [Superteam answers](release/superteam-submission.md) finalized for the current build (Codex)
- [x] [Demo video script](release/demo-video.md), shot list and recording setup finalized (Codex)
- [x] README CoinGecko and Solana Mobile sections checked, [dApp Store readiness](../README.md#solana-dapp-store-readiness) section added (Codex)
- [x] Publisher website, Terms and Privacy deployed on [Workers Static Assets](../apps/website/README.md#cloudflare-workers-release) with `monetaown.xyz` as the canonical origin (Claude)
- [x] Phone story aligned, with the new widget and a clean Dark price alert, live as version `149cd5ab` (Codex, Claude deployed)
- [x] README judge quickstart under the tagline (Pi)

### After the freeze, 14 Dec

- [x] **Owner** authorizes the final signed build from the frozen commit (14 Dec)
- [ ] Final signed APKs, universal and arm64-v8a, built and verified (Claude, Option B)
- [ ] Clean-install QA of the final APK: judge path timing, MWA, widget including cold launch, alerts, Monkey and offline/throttled-network checks (Codex)
- [ ] Security recheck on the final refs and APK (Codex or Pi)
- [ ] **Owner** phone QA of the final APK
- [ ] Recapture store, README and website screenshots from the final APK, including the widget. Recheck the banner against the final APK (Codex)
- [ ] **Owner** clears live Scan ("scan boleh"), then a timed live judge run (Codex)
- [ ] **Owner** approves the exact Mainnet trade for the video, if wanted

### Submit, 14–15 Dec

- [ ] **Owner** records the video, 3 minutes or less, and uploads it to YouTube or X
- [ ] **Owner** creates the public GitHub repo and pushes after the key check
- [ ] **Owner** publishes the GitHub Release with both APKs and hashes (release text from Claude)
- [ ] **Owner** approves the website update with the public GitHub Release or APK link, then Claude redeploys the `moneta-long-tail` Worker
- [ ] README final links: release, video, website (Codex)
- [ ] Confirm the team's X handles and verify that the public repo, APK and video links work while signed out
- [ ] **Owner** submits the Superteam form
- [ ] **Owner** optional progress post on X

### dApp Store

- [ ] **Owner** completes the publisher profile, KYC and publisher wallet, then submits the app through the dApp Store portal

## 2. App build

### Done

- [x] T0 repo, `expo-kit-wallet` template, contract v1, specs and agent rules
- [x] D1 design system, later v3 (dark, Geist, Argus branding)
- [x] T1 app shell and MWA wallet, devnet memo proof with Fake Wallet
- [x] T2 Cloudflare Worker proxy that keeps the CoinGecko key server-side
- [x] T4 data: catalog of 1,092 assets, 52 buyable on Solana
- [x] T3 Scan AI with Gemini and the Workers AI fallback, 30-photo evaluation
- [x] T5 camera, gallery and bundled sample, with the saved sample fallback
- [x] T6 Buy: fee-free Demo through an MWA message and guarded Mainnet Jupiter swaps
- [x] T7 Jar weekly save and reminders
- [x] T8 Explore and ETF detail
- [x] T9 live judge path, about 57 seconds on the dev client
- [x] T10 independent release review and T11 security audit
- [x] T12 release: Option B signing, MWA identity, Phantom fixes, Genesis receipt sharing, branding
- [x] v3 screens: Scan, Explore, Jar and receipt, plus the owner phone QA fixes
- [x] Explore opens first, with the slim home and weekly movers
- [x] Company logos and `/pulse` served by the Worker
- [x] T13 Android widget and local price alerts, with the WorkManager release fix
- [x] Scan to Jar draft
- [x] Linked CoinGecko credit, version `1.0.0`, Scan layout at large text
- [x] Release build check of alerts, reminders, background refresh and reboot ([evidence](evidence/T13/signed-f8f3054/release-runtime.md))
- [x] B: company logos and seven-day sparklines on the Explore movers

### Before the freeze

- [x] A: gold buy, sign and save actions, with Light-mode contrast fixes (Pi passed)
- [x] C: Jar ring in company colours with the unified mix list (Pi passed)
- [x] Weekly reminder fallback explained: a stale catalog at 08:33 cleared the priced copy, so the neutral reminder fired by design
- [x] W: "Why this $5?" in the Jar save review (Codex, Android QA in Dark and Light at 100% and 200%)
- [x] Widget CoinGecko credit verified at 100% and 200% text, in Light and Dark ([Android QA](evidence/T13/widget-fixes/README.md))
- [x] Widget Save now opens the weekly review after a font-size change in Android debug QA ([navigation QA](evidence/T13/widget-fixes/README.md#widget-navigation-during-an-android-activity-relaunch))
- [x] K: Pay with SKR in Demo verified on the integrated Android debug build with Fake Wallet, the live Worker quote, expiry after sleep and the USDC fallback ([SKR QA](evidence/T15/README.md#android-debug-qa))
- [x] S: hedged Scan with a 14 s deadline and a recognition cache, live in Worker `fd07def0`: 30/30 scans, p50 2.85 s, company hit rate 96% ([evaluation](evidence/T3/hedged-scan.md))
- [x] Pre-freeze security audit of all history ([report](evidence/T11/pre-freeze.md))
- [x] Removed the template memo card from the Jar ([Android QA](evidence/T7/memo-card-removal.md))
- [x] Widget redesign: amount first, full width, no dividers, "Weekly save on Wednesday / into Apple stock", "Source: CoinGecko" credit ([Android QA](evidence/T13/widget-fixes/README.md))
- [x] Jar and Buy review without hairline dividers, gold target ticks on the mix rails ([Android QA](evidence/T14/ui-polish/README.md))
- [x] Security recheck since the audit: SKR price rechecked after signing, `exp+moneta` kept out of the release manifest
- [x] Worker hardened for judging, live as `f8c33880` ([evidence](evidence/T13/worker-hardening.md))
- [x] `main` v4: 486 tests, mobile typecheck and lint pass
- [x] Responsive widget: 2×2 square by default, prices when stretched wide (owner approved; QA evidence in `evidence/v4/combined/`)
- [~] Workload profile on a release build: memory, start time, scroll and tab jank, Monkey, offline and throttled network (dev-client QA was inconclusive; rerun on signed release APK after freeze)
- [x] Freeze: `main` tagged as the release source after 486 tests, mobile typecheck and lint passed

### After submission

- [ ] Scan tags anchored to the objects in the photo
- [ ] NFC tag that opens the weekly save
- [ ] Saving with SKR on Mainnet
- [ ] "If you had started a year ago" Jar simulation
- [ ] Custom ETF basket (T8 branch)
- [ ] More ETF profiles (SPY, GLD, DRAM, COPX)
- [ ] Install ID read lazily (T1 F3) and smoother tab transitions
- [ ] Add a network/RPC confirmation and trust gate before cluster changes are enabled; same behavior is present in release baseline `711b784` and is deferred from the v4 gate by owner direction (14 Dec).
