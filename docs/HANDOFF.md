# Coordinator handoff (8 Dec 2026, Claude → Codex)

Claude's usage limit is nearly spent, so the owner moved the coordinator role to Codex. Codex now coordinates until the owner says otherwise. Read `AGENTS.md`, `docs/ORCHESTRATION.md`, `docs/ROADMAP.md`, `docs/STATUS.md` and `docs/DECISIONS.md` first.

## How to work with the owner
- Chat with the owner in **Indonesian**. App UI, copy, README and the demo stay **English**.
- The coordinator plans, writes specs, dispatches, reviews and merges. Volume work goes to Pi with `surplus/deepseek-v4.1-flash-1017`, and critical work goes to Codex. Each branch gets a review from a different provider. Run at most 4 workers at once and start them with `--keep-open`.
- Pi workers must never get or read `.env`, `.dev.vars` or `~/.pi`. Keys are loaded only at runtime with `--env-file`, never printed, logged or committed. The APK holds no keys; only the proxy does.
- Every UI change runs the `docs/ANTI_SLOP.md` pre-flight. `docs/DESIGN.md` (v2 "Tags on the world") is the design source of truth.

## Orca
- Run `run_1aa35249ef7e`. Bind to it with `orca orchestration run-use --id run_1aa35249ef7e` and follow what the CLI prints if it refuses.
- Worktrees live under `C:/Users/nabotz/orca/workspaces/Longtail/`. The `t1-app-shell`, `t2-proxy` and `t4-data` branches are merged and their worktrees can be removed. `d1-moneta-theme` also exists: inspect it before reusing or removing it.

## State right now
- `main` @ `013c64b`: T0, T2 (proxy), T4 (data) and **T1 (app shell + wallet)** are merged. The T1 merge is **not yet verified on main**. Run `npm install`, then `npx vitest run`, then `npx tsc --noEmit` and `npm run lint:check` in `apps/mobile`.
- `docs/STATUS.md` is stale for T1: mark it merged (`013c64b`) and add the follow-ups below.
- G2 passed: a devnet memo was signed through MWA (signature `4E5kAW…bFxoYR`, slot 530818877). The project stays on the Seeker track.

## T1 review follow-ups (Pi report: `C:/Users/nabotz/orca/workspaces/Longtail/T1-review-report.md`)
- **F6 fix:** the new UI strings use `·` as a middle-dot separator in `explore-feature-entry.tsx:48,51`, `scan-feature-entry.tsx:24` and `wallet-feature-account.tsx:63`. `docs/ANTI_SLOP.md` bans middle-dot meta strings, so rewrite those strings as plain sentences. The `…` in loading text is replaced by skeletons when the theme lands.
- **F1 fix:** `wallet-feature-connected.tsx:24` links to `./activity`, but that route was deleted. Either delete the orphaned wallet and tools feature chain, or re-expose it under a Settings route.
- **F5 fix:** `npm run format:check` fails on `apps/mobile/app.json`, a problem that already existed on main. Run `npx prettier --write apps/mobile/app.json` once.
- F2: wire Scan to `useScan` during T5. F3: move `getInstallId()` out of module scope. F4: keep attribution visible on any screen that shows Coingecko data.

## Next, in order
1. Verify main and fix F1, F5 and F6 in a small branch, with Codex or Pi plus a review.
2. **Theme v2**: put the `docs/DESIGN.md` tokens in `apps/mobile/src/theme/`, covering light and dark, Roboto, tabular numbers and a native tab bar. Tint only the icon glyph, not its frame. Restyle the three T1 screens to v2, then check dark mode in the app (owner request).
3. **Phase 2a (10–11 Dec, `docs/ROADMAP.md`)**: write specs `docs/specs/T6..T8` in the same shape as T1–T4, then dispatch them:
   - T6 Buy + Demo mode (Codex)
   - T7 Jar weekly save, "most-underweight" (Codex logic, Pi UI)
   - T8 Explore + ETF + custom basket (Pi, reviewed by Codex)
4. Phase 2b (12–13 Dec): T3 scan AI + eval, then T5 scan UI, built last at the owner's request. Phase 3 is hardening on 13 Dec; Phase 4 ships on 14–15 Dec.

## Design tool: Figma → Penpot (owner decision, 8 Dec)
- The Figma Starter MCP quota is used up. Figma file `hAlmL1zZ1Ap1lbz4BjSCn8` keeps v2 as a reference only.
- Penpot is open source and has an official free MCP server: https://github.com/penpot/penpot-mcp, with docs at https://help.penpot.app/mcp/. The setup is an AI client ↔ Penpot MCP server ↔ the Penpot MCP plugin running in an open Penpot tab in the browser.
- Owner steps: create a Penpot account at design.penpot.app (or self-host), then start the MCP server and plugin by following the docs. Register the MCP server in Codex. Ask the owner before installing anything.
- Rebuild the six v2 screens in Penpot from `docs/DESIGN.md`, and fix the tab-bar icons there. This does **not** block code, because `docs/DESIGN.md` is enough to build from.

## Owner to-dos (remind them)
- Second Surplus key → `.env` `VISION_API_KEY`, needed for T3 around 11 Dec.
- Alpha Vantage key → `.env` `ALPHAVANTAGE_API_KEY`, for ETF profiles around 10–11 Dec.
- Cloudflare account and KV namespace for the proxy deploy (`apps/proxy/wrangler.toml` has placeholder KV ids).
- Penpot account and MCP setup (above).
