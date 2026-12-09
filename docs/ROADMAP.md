# Development roadmap (single source for the schedule) — v2, 8 Dec 2026 (scan moved to the end)

Deadline: **15 Dec 23:59 UTC = 16 Dec 06:59 WIB**. Target: submit **15 Dec evening WIB** (leave the night as buffer).
Agents: Coordinator = Claude (this chat) · Critical = Codex · Volume = Pi + `surplus/deepseek-v4.1-flash-1017`. Max 4 workers at once.
Supersedes the Task DAG in `BUILD_PLAN.md`.

> **v2 change (owner, 8 Dec): the scan feature (T3 + T5) is built last**, on 12–13 Dec, after Buy/Jar/Explore. Prep that costs nothing (the T4 eval photo list, the vision key) should be ready by 11 Dec so T3 can start immediately. Risk: the demo's opening feature has the least buffer — if T3 misses precision@3 ≥ 0.8 by 13 Dec noon, fall back to the best model reached and narrow the demo to scenes it handles well.

The [9 Dec Seeker win plan](WIN_PLAN.md) sets judging and release priorities. Starting T3 early is a proposal pending owner approval.

```mermaid
gantt
  dateFormat YYYY-MM-DD
  axisFormat %d %b
  section Phase 0 Setup
  Repo, template, contract, specs, agent rules :done, p0, 2026-12-08, 1d
  D1 Design system + key screens (Figma)      :p0d, 2026-12-08, 2d
  section Phase 1 Foundations
  T1 App shell + wallet (Codex)               :t1, 2026-12-08, 2d
  T2 Proxy core (Pi)                          :t2, 2026-12-08, 2d
  T4 Data builders + aliases (Pi)             :t4, 2026-12-08, 2d
  section Phase 2a Features
  T6 Buy + Demo mode (Codex)                  :t6, 2026-12-10, 2d
  T7 Jar + weekly save                        :t7, 2026-12-10, 2d
  T8 Explore + ETF detail (Pi)                :t8, 2026-12-10, 2d
  section Phase 2b Scan (last)
  T3 Scan AI + eval (Codex)                   :t3, 2026-12-12, 1d
  T5 Scan flow UI                             :t5, 2026-12-12, 2d
  section Phase 3 Harden
  Integration, reviews, security              :p3, 2026-12-13, 1d
  section Phase 4 Ship
  README, APK release, video, submit          :p4, 2026-12-14, 2d
```

## Phase 0 — Setup (8 Dec)
| Who | Work | Done when |
|---|---|---|
| Owner | finish Android Studio wizard + emulator · install Fake Wallet on it · app name · OK for `git init` · Cloudflare account · Google AI Studio key for Gemini vision · Alpha Vantage key | each item confirmed |
| Coordinator | `git init` · scaffold `apps/mobile` with `npx solana-mobile@latest create -t expo-kit-wallet` · npm workspaces (`apps/proxy`, `packages/shared`) · contract v1 (zod) + fixtures · `docs/samples/` (public API samples, no keys) · `AGENTS.md` + `CLAUDE.md`/`GEMINI.md` pointers · specs T1–T4 · `STATUS.md`, `DECISIONS.md` · register the repo in Orca as git + worktree setup script | repo builds, specs ready |
| Coordinator | **D1** Figma design system + 5 key screens (Scan, Results, Asset detail, Jar, Explore/ETF) → turned into `apps/mobile/src/theme/` + base components before Phase 2 | owner approves (G1) |
**Gate G1** (8 Dec evening): structure, contract, design direction.

## Phase 1 — Foundations, 4 workers in parallel (9–10 Dec)
| Task | Agent | Done when (evidence) |
|---|---|---|
| T1 App shell: template runs on emulator (fix JDK if needed), demo screens replaced by 3 tabs, theme from Figma tokens, proxy client on mocks, **MWA connect + sign memo on devnet with Fake Wallet** | Codex | debug build runs · screenshots · signature on devnet explorer |
| T3 Scan AI: vision client (OpenAI-compatible), prompt + JSON schema, catalog matcher, eval harness on ~30 photos, compare 3 models | Codex | eval table: precision@3, latency, cost/scan · chosen model |
| T2 Proxy core: Hono Worker, routes from the contract, Coingecko client + cache + rate limits, contract tests on fixtures | Pi (pilot first: fixtures) → Codex review | tests pass · deployed URL (deploy step run by coordinator with owner's Cloudflare login) |
| T4 Data: catalog builder, aliases (brand → company → ticker), themes, ETF profiles builder, eval photo list | Pi (scripts) · Codex/coordinator run them with keys | row counts + samples · aliases validated against catalog |
**Gate G2** (10 Dec midday): wallet sign works on emulator (**else switch to Consumer web build**), scan eval passes, proxy live.

## Phase 2 — Features (11–12 Dec)
| Task | Agent | Done when |
|---|---|---|
| T5 Scan flow: camera with pinned tags, gallery picker and bundled sample photo → compress → `/scan` → results → asset detail → buy or add to Jar | Codex (camera + integration) · Pi (cards/detail UI from mockups) | camera, gallery and bundled sample each reach tagged results through the scan flow. Demo sample leads to a $5 review. |
| T6 Buy: Jupiter quote → cost vs CoinGecko price → swap tx → MWA sign & send → confirm; **Demo mode** (MWA message signing + simulated holding), `.skr` receipt and Seeker verified badge | Codex | Demo signature from a zero-balance wallet on the judge path. Owner-approved real $1–5 xStock buy with signature and explorer link for the video. |
| T7 Jar: confirmed Demo holding before setup, `.skr` identity, targets, most-underweight pick, weekly local notification and optional recap | Codex (logic, notifications) · Pi (UI) | initial Demo holding, allocation unit tests and screenshots |
| T8 Explore: asset list, sourced stock details and ETF detail (holdings, sectors, fees, leverage warning). Custom basket is optional. | Pi · Codex review | screenshots · contract tests |
Daily: reviews (other provider) → coordinator merges to main → `STATUS.md` updated.

## Phase 3 — Integration & hardening (13 Dec) — feature freeze at end of day
- T9 end-to-end on emulator and a real phone if available. Time the Demo path from first launch with a compatible wallet installed to viewing the $5 simulated holding in Jar. Start with zero wallet balance and target about 60 seconds. Cover gallery, bundled sample, and MWA signing.
- T10 cross-provider review of everything merged.
- T11 security: gitleaks on full git history, APK strings check, proxy limits test, no keys in logs.
- Latency/cost check: scan p50 < 5 s, cache hit rate, Coingecko credits used.

## Phase 4 — Ship (14–15 Dec)
| Day | Work | Who |
|---|---|---|
| 14 Dec | README opens with “Judge quickstart” and covers the CoinGecko endpoint-to-feature mapping, MWA, setup, and 2–4 screenshots. Publish the signed release APK on GitHub Releases and make the repo public after **Gate G3**. Install the APK from the release link on a clean emulator and run the full judge path with Fake Wallet, plus Phantom or Solflare if available. | Pi drafts README, coordinator reviews · Codex builds and tests APK |
| 14 Dec | Prepare the dApp Store kit with an icon, at least four screenshots, short and long descriptions, a privacy policy page and the signed release APK. | Coordinator with Pi |
| 14 Dec | Record the English demo video on a real Android phone (3 minutes or less) and upload to YouTube or X. Open with the camera tags, show the real mainnet xStock buy and Jar, include the explorer link, then show the ETF and Seeker features. | Coordinator writes script · owner records and uploads |
| 15 Dec | buffer for fixes · **Gate G4** final check · submit on Superteam Earn (form answers drafted by coordinator) | owner submits |

## Cut list (drop from the top if behind)
1. T8 custom basket · 2. Jar weekly recap · 3. Settings extras · 4. Additional screen variants.
**Never cut:** MWA connect and sign, camera tags and sample-photo scan, Demo and real buy, core Jar, CoinGecko attribution, judge quickstart, signed release APK and video.

## Daily rhythm
Morning: coordinator posts the day plan in `STATUS.md` and starts ready tasks. Evening: short summary to the owner (outcome · evidence · blockers). Workers stay open (`--keep-open`) so the owner can watch or chat.

## Risks to watch
| Risk | Mitigation |
|---|---|
| JDK/Gradle mismatch with Expo SDK 58 | T1 checks first; install the required JDK |
| MWA flow fails on emulator | Gate G2 fallback to Consumer track |
| Pi output quality / tool-call regressions (DSML text) | pilot task first; Codex reviews all Pi work; compat settings documented |
| Vision accuracy | catalog-only results, theme fallback, eval-driven model choice |
| Figma connector drops mid-session (happened 8 Dec, came back) | retry; fall back to Pencil/HTML mockups if it stays down |
| Claude/Codex rate limits | coordinator stays lean; Pi takes volume; watch `orca account list` |
