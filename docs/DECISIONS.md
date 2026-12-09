# Decisions log

| Date | Decision | By |
|---|---|---|
| 7 Dec | Build around tokenized stocks; concept = camera scan → companies → tokenized stocks + weekly-saving Jar + explanations | owner |
| 7 Dec | Track: **Seeker Mobile Apps** (fallback to Consumer web build if MWA sign fails on emulator by 10 Dec) | owner |
| 7 Dec | App copy in English; chat with owner in Indonesian | owner |
| 7 Dec | Claude = coordinator only (save Claude usage); Codex = critical tasks; Pi + `surplus/deepseek-v4.1-flash-1017` = volume tasks; cross-provider review; coordinator merges; workers `--keep-open`; max 4 at once | owner |
| 7 Dec | Pi uses only `deepseek-v4.1-flash-1017` via Surplus (`compat`: no developer role, no strict tools, no store); key via Pi `/login` | owner |
| 7 Dec | UI designed once by coordinator in Figma; style "clean & calm" | owner |
| 7 Dec | Vision model = cheapest that passes the eval (Surplus, OpenAI-compatible) | owner |
| 7 Dec | Template `expo-kit-wallet`; stack per `docs/SYSTEM_DESIGN.md` §3 | coordinator |
| 8 Dec | App name **Moneta** — "Moneta — Own What You See"; Android package `app.moneta.own` | owner |
| 8 Dec | Contract v1 in `packages/shared` (response envelope `{data, meta}`, catalog-only scan ids, install-id header) | coordinator |
| 8 Dec | T3 (scan AI) halted; T4 eval photo list paused with it. Resume by 10 Dec to keep a real scan in the demo | owner |
| 8 Dec | Scan feature (T3 + T5) built last, 12–13 Dec; Buy/Jar/Explore (T6–T8) move up to 10–11 Dec | owner |
| 8 Dec | T4 eval photo list re-enabled as prep for T3; dispatch T1 (Codex), T2 + T4 (Pi) | owner |
| 8 Dec | Colors: brand = ink `#14213D` + antique gold `#C8A24A` on ivory `#FAF8F3` (Moneta = Roman mint/coins; avoids green fintech look of Robinhood/Cash App/CoinGecko). Official Solana gradient `#9945FF→#14F195` only on blockchain moments (connect wallet, tx confirmed, "On Solana" badge). Up/down = green `#12A150` / red `#E5484D`, numbers only | owner |
| 8 Dec | T4 data builders are fully offline in `--from-samples` mode (no Coingecko/GeckoTerminal/Commons calls): catalog comes from `docs/samples/rwas_universe.json`, Solana token programs from a seeded `data/raw/solana_token_programs.json`; ids in `aliases.json`/`themes.json` validate against `catalog.json` or (sample mode) the universe file | coordinator |
| 8 Dec | `catalog.json` emits `solana: null` when a mint's token program cannot be resolved — never a listing with an unverified program id (a wrong program id makes every wallet transfer fail) | Pi (T4) |
| 8 Dec | Proxy caches with the Workers Cache API but stores a 7-day edge TTL and decides freshness in code, so an upstream error can serve the last good value with `meta.stale: true` (edge TTL alone cannot express stale-on-error). Permanent upstream 4xx are never masked with stale data | T2 (Pi), for review |
| 8 Dec | Proxy limits fail **open** (log + allow) when the `RATE_LIMIT` KV binding is absent, so `wrangler dev` and a first deploy work before the namespace exists | T2 (Pi), for review |
| 8 Dec | `data/*.json` is embedded into the Worker at build time (`apps/proxy/scripts/embed-data.mjs`) because a Worker cannot read disk; absent file → `@moneta/shared` fixtures (catalog) / `not_found` (ETF profiles). Delete/replace nothing in `data/` — T4 owns it | T2 (Pi), for review |
| 8 Dec | T2 review accepts the Workers Cache API retention and freshness model. Cache write failures allow a successful upstream response, and recap has a one-hour cache | T2 review (Codex) |
| 8 Dec | T2 review changes the missing-KV behavior. Local development can run without KV. Production data routes require the binding and health remains available for diagnostics | T2 review (Codex) |
| 8 Dec | T2 review accepts build-time embedding. Wrangler runs the embed script, the catalog falls back to shared fixtures and an absent ETF profile returns `not_found` | T2 review (Codex) |
| 8 Dec | `/wallet` applies the effective Token-2022 mint multiplier in the proxy. CoinGecko wallet balances include mint decimals and omit the multiplier. Wallet monetary fields stay in USD per contract v1 | T2 review (Codex) |
| 8 Dec | Design v1 rejected; **v2 "Tags on the world"** approved: photo with pinned company tags as the one bold element, white + cool grays, ink text, gold graphics-only accent, Roboto, lists not cards, native tab bar, Solana gradient used once (Confirmed). Supersedes the 8 Dec color/ivory/Fraunces decision | owner |
| 8 Dec | Gate G2 passed: MWA connect + sign-and-send verified on emulator (devnet). Stay on Seeker track | coordinator |
| 8 Dec | Use Penpot for design work following Figma v2. Use the Android app to review dark mode on the emulator. | owner |
| 8 Dec | D1 uses the approved v2 palette with light-mode price gains darkened to `#0F8242` for 4.89:1 contrast on white. The original `#0F8A45` measured 4.43:1. | Codex |
| 8 Dec | T1 (app shell + wallet) merged to main after Pi checklist review (9/9 pass, low findings F1-F6 in docs/HANDOFF.md) | coordinator |
| 8 Dec | Design tool moves from Figma to **Penpot** (open source, official MCP). Figma Starter MCP quota exhausted; Figma v2 file kept as reference; docs/DESIGN.md stays the source of truth | owner |
| 8 Dec | Coordinator role moves from Claude to **Codex** (Claude usage limit). Handoff in docs/HANDOFF.md | owner |
| 8 Dec | The coordinator asks the owner before running any installation, including project dependencies and the Penpot MCP setup. | owner |
| 8 Dec | T1 follow-up plan keeps the three-tab shell and removes the unreachable Wallet and Tools screens. Jar keeps the live template wallet actions. F5 covers both mobile JSON files flagged by Prettier on main. | coordinator |
| 8 Dec | D1 v2 remains in review until it meets the native tab bar and content skeleton requirements. Preserve the approved theme tokens and reconcile the overlapping T1 copy and design decisions before merging. | coordinator |
| 8 Dec | The first `moneta-proxy` production deploy uses the configured `RATE_LIMIT` KV namespace and the default public Solana mainnet RPC for wallet metadata. KV operation errors preserve request availability and leave the rate-limit counters approximate. | coordinator |
| 9 Dec | Vision for scan uses **Gemini Flash-Lite on the Gemini API free tier** (about 500 scans/day, 15/min, OpenAI-compatible endpoint, key from Google AI Studio in `VISION_API_KEY`). Cloudflare Workers AI is the fallback only if the T3 eval needs it. Surplus is not used for user photos (sellers may log without ZDR); InferHub rejected (resold consumer subscriptions). Note for README privacy: on the free tier Google may use inputs to improve its products | owner |
| 9 Dec | Start T3 with `gemini-3.5-flash-lite` if it is available on the free tier at kickoff. Set the release model from the T3 eval results. | coordinator |
| 9 Dec | D1 uses Expo Router native tabs and keeps Scan at the center with one native stack per tab. Explore and Jar use static loading skeletons that match their content. | coordinator |
| 9 Dec | Start Phase 2a as soon as D1 lands. Assign T6 to Codex, split T7 logic and UI between Codex and Pi, and assign T8 to Pi with Codex review. Keep at most four active workers. | owner |
| 9 Dec | T6 uses Jupiter Swap V2 Build and MWA for mainnet execution. The prototype uses Jupiter's keyless tier. The initial devnet Demo mode was superseded by the later MWA message-signing decision below. | coordinator |
| 9 Dec | Approve the Expo SDK 58-compatible `expo-notifications` dependency for T7's weekly local reminders and the rebuilt Android development client on the test emulator. | owner |
| 9 Dec | Prioritize winning the Seeker track. Follow [WIN_PLAN.md](WIN_PLAN.md) for the roughly 60-second, zero-funds Demo path, signed release APK, camera and sample-photo scan, approved real xStock buy for the video, `.skr` identity and one Genesis perk, and Phase 4 dApp Store kit. If schedule slips, cut the T8 custom basket first and the Jar recap next. The proposal to start T3 early is pending owner approval. | owner |
| 9 Dec | Use MWA message signing for the zero-balance Demo path. The app verifies the wallet signature and stores a local simulated receipt. Demo requires no devnet RPC, faucet, network fee or proxy signer. The prior funded devnet memo remains historical evidence. | coordinator, following owner direction |
| 9 Dec | Start the T3 proxy vision and eval on the first available worker slot. Assign T3 to Codex and load `VISION_API_KEY` only in the local eval process with Node's `--env-file`. The owner sets the Worker secret in their own terminal when needed. T5 stays after T6–T8. | owner |
| 9 Dec | Select `gemini-3.1-flash-lite` for the demo. It was the cheapest measured candidate, reached the fixed precision@3 dataset ceiling of 34.8% against a target of 80%, scored 95.7% precision among returned top-three companies, and hit 23 of 23 company-labeled scenes. Keep the frozen labels and leave Workers AI untested. Live Worker latency with quotes is pending. | coordinator |
| 9 Dec | Merge T8 Explore and ETF core with the T6 Buy route. Keep the optional basket and Jar handoff on the task branch while the Seeker judge path and Android release work take priority. | coordinator |
| 9 Dec | Approve the Expo camera, image picker and image manipulator modules for T5 and the debug dev client rebuild and reinstall on the Android emulator. Use Wrangler public variables for the Gemini endpoint and selected demo model. | owner |
| 9 Dec | Route all three Scan sources through one local JPEG encoder. A fixture build yields company results only for the credited bundled sample. Camera and gallery images can be previewed there. The Android app blocks microphone permission for the photo-only flow. | T5 integration (Codex) |
| 9 Dec | T5 results UI keeps contract v1 as-is: photo tags are labels in fixed slots of a 4:3 frame in company order, never a claim about a detected object position. A tag names the company behind the photo; the plain rows below carry the relation and the reason. | Pi (T5 UI) |
| 9 Dec | T5 results UI labels sample prices as sample data and never renders sample companies for an unrecognised photo: a result with no matched company shows the contract theme fallback instead. | Pi (T5 UI) |
| 9 Dec | Integrate the two T5 lanes with the bundled photo credit, visible attribution and first Apple action. In Demo, offer a labeled saved Apple example after a failed live scan of the bundled photo. Show Demo actions only for positive USD quotes. Resolve theme names through the existing catalog. Explicitly declare the Expo asset and file system packages already resolved by the SDK. | coordinator |
