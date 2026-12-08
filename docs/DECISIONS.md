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
| 8 Dec | Proxy caches with the Workers Cache API but stores a 7-day edge TTL and decides freshness in code, so an upstream error can serve the last good value with `meta.stale: true` (edge TTL alone cannot express stale-on-error). Permanent upstream 4xx are never masked with stale data | T2 (Pi), for review |
| 8 Dec | Proxy limits fail **open** (log + allow) when the `RATE_LIMIT` KV binding is absent, so `wrangler dev` and a first deploy work before the namespace exists | T2 (Pi), for review |
| 8 Dec | `data/*.json` is embedded into the Worker at build time (`apps/proxy/scripts/embed-data.mjs`) because a Worker cannot read disk; absent file → `@moneta/shared` fixtures (catalog) / `not_found` (ETF profiles). Delete/replace nothing in `data/` — T4 owns it | T2 (Pi), for review |
