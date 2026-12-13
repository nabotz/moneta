# Moneta roadmap and checklist

Living checklist kept by Claude as orchestrator. Tick an item in the same change that finishes it. Last updated 13 Dec 2026, 14:20 WIB. The 9 Dec schedule this file replaced is in git history.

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
- [~] Website without bordered tinted boxes, per owner feedback; redeploy after owner approves the screenshots (Codex)
- [x] **Owner** approved removing the template devnet memo card from the Jar
- [x] Repo privacy policy synced with the [website policy source](../apps/website/legal/privacy.html) (Codex, submission session)
- [x] Two 1200 × 600 px [dApp Store banner proposals](release/assets/banner-proposals/README.md) ready for owner selection (Codex)
- [x] **Owner** chose banner 01, Camera to company
- [x] Banner 01 re-rendered from current v3 captures with gold actions and the linked credit (Codex); recheck against the final APK
- [x] [dApp Store listing copy](release/dapp-store-kit.md#3-listing-copy) finalized: short and long description, What's New, category (Codex)
- [x] [Superteam answers](release/superteam-submission.md) finalized for the current build (Codex)
- [x] [Demo video script](release/demo-video.md), shot list and recording setup finalized (Codex)
- [x] README CoinGecko and Solana Mobile sections checked, [dApp Store readiness](../README.md#solana-dapp-store-readiness) section added (Codex)
- [x] Publisher website, Terms and Privacy deployed on [Workers Static Assets](../apps/website/README.md#cloudflare-workers-release) with `monetaown.xyz` as the canonical origin (Claude)

### After the freeze, 14 Dec

- [ ] **Owner** authorizes the final signed build from the frozen commit
- [ ] Final signed APKs, universal and arm64-v8a, built and verified (Claude, Option B)
- [ ] Clean-install QA of the final APK: judge path timing, MWA, widget, alerts (Codex)
- [ ] Security recheck on the final refs and APK (Codex or Pi)
- [ ] **Owner** phone QA of the final APK
- [ ] Store and README screenshots recaptured from the final APK, plus a widget image; website previews replaced (Codex)
- [ ] **Owner** approves the website update with the public APK link, then Claude redeploys the `moneta-long-tail` Worker
- [ ] **Owner** clears live Scan ("scan boleh"), then a timed live judge run (Codex)
- [ ] **Owner** approves the exact Mainnet trade for the video, if wanted

### Submit, 14–15 Dec

- [ ] **Owner** records the video, 3 minutes or less, and uploads it to YouTube or X
- [ ] **Owner** creates the public GitHub repo and pushes after the key check
- [ ] **Owner** publishes the GitHub Release with both APKs and hashes (release text from Claude)
- [ ] README final links: release, video, website (Codex)
- [ ] **Owner** submits the Superteam form
- [ ] **Owner** completes the dApp Store publisher profile, KYC and publisher wallet, then submits the app
- [ ] **Owner** optional progress post on X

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
- [~] Widget fixes: CoinGecko credit clipped at 200% text, and a widget tap after a font-size change landing on Explore (Codex)
- [~] K: Pay with SKR in Demo (Codex, Android QA). Worker route `/prices/skr` live in Worker `fd07def0`
- [x] S: hedged Scan with a 14 s deadline and a recognition cache, live in Worker `fd07def0`: 30/30 scans, p50 2.85 s, company hit rate 96% ([evaluation](evidence/T3/hedged-scan.md))
- [x] Pre-freeze security audit of all history ([report](evidence/T11/pre-freeze.md))
- [x] Removed the template memo card from the Jar ([Android QA](evidence/T7/memo-card-removal.md))
- [ ] Freeze: all reviews passed, `main` tagged as the release source

### After submission

- [ ] Scan tags anchored to the objects in the photo
- [ ] NFC tag that opens the weekly save
- [ ] Saving with SKR on Mainnet
- [ ] "If you had started a year ago" Jar simulation
- [ ] Custom ETF basket (T8 branch)
- [ ] More ETF profiles (SPY, GLD, DRAM, COPX)
- [ ] Install ID read lazily (T1 F3) and smoother tab transitions
