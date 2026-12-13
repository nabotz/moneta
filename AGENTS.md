# AGENTS.md — rules for every agent working on Moneta

Moneta — "Own What You See": point the camera at anything → see the listed companies behind it → buy their tokenized stocks on Solana into a weekly-saving Jar → understand every move.
Hackathon: Long Tail (Coingecko API × Solana), **Seeker Mobile Apps** track. Deadline 15 Dec 2026 23:59 UTC.

## Read before you start
1. Your Task spec (`docs/specs/T<n>.md`) — it is the scope. Don't do work outside it.
2. `docs/SYSTEM_DESIGN.md` — architecture, data model, flows, stack. UI work also reads `docs/DESIGN.md` and **`docs/ANTI_SLOP.md`** (run its pre-flight before reporting).
3. `packages/shared/src/schemas.ts` — the API contract (v1). Fixtures in `packages/shared/src/fixtures.ts`.
4. `docs/tracks/long-tail-seeker-mobile-apps-with-coingecko-data.md` — the official track rules.

## Hard rules
- **Never read, print, copy or commit secrets.** Don't open `.env`, `.dev.vars`, keystores or `~/.pi`. Don't echo env vars. If a step needs a key, stop and ask the coordinator.
- **All app copy is English.** UI text, errors, notifications, README.
- **The app never calls Coingecko or the vision model directly** — only our proxy (`apps/proxy`). No keys in `apps/mobile` ever (an APK can be unpacked).
- **"Powered by CoinGecko API"** (the `Attribution` component, linked to the CoinGecko API site) is shown on every screen that shows Coingecko data.
- **Contract first.** Code against `packages/shared`. Never edit `packages/shared` in a feature branch — ask the coordinator for a contract change (`ask`).
- **Edit only the paths your spec owns.** Touching another module = ask first.
- **No new dependency without a one-line reason** in your report. Prefer what the template already has (Expo SDK 58, RN 0.88, `@solana/kit`, `@wallet-ui/react-native-kit`, Uniwind, HeroUI Native, TanStack Query, nanostores, MMKV).
- **Seeker rules:** native Android only (no web wrappers), MWA connect + sign must work when a judge installs the APK, the template stays the base but our features are new code.
- **Not financial advice:** no promises of profit in copy; show the leveraged-ETF warning where relevant.

## Repo map
| Path | Owner |
|---|---|
| `apps/mobile` | app (Expo, from `expo-kit-wallet`; routes `src/app`, features `src/features/<name>/{data-access,ui,util}`) |
| `apps/proxy` | Cloudflare Worker (Hono + zod) — created in T2 |
| `packages/shared` | API contract — coordinator only |
| `scripts/`, `data/` | data builders and generated JSON |
| `docs/` | design, plan, specs, status, decisions |

## Commands
- Install: `npm install` at the repo root (npm workspaces). **In a fresh worktree, run this first** — worktrees don't share `node_modules`.
- Contract tests: `npx vitest run packages/shared`.
- App: `npm run dev --workspace @moneta/mobile` (dev client), `npm run android --workspace @moneta/mobile`.

## Definition of done (put this in your report)
- What changed (files), why, and anything you did **not** do from the spec.
- Evidence: typecheck/lint/test output pasted; UI → screenshots in `docs/evidence/T<n>/`; wallet → screenshot of Fake Wallet sign + tx signature; data → row counts + 3 sample rows.
- New dependencies + reason. Open questions / risks.
- Commit on your task branch with a clear message. Don't merge to `main` — the coordinator merges after review.

## Decisions & status
- Any product/tech decision (including ones the owner gives you directly in chat) → append to `docs/DECISIONS.md` (date, decision, who) and tell the coordinator.
- Don't edit `docs/STATUS.md` — the coordinator owns it.

## Known gotchas
- xStocks are Token-2022 with a `scaledUiAmountConfig` multiplier (dividends). Show UI amounts, not raw balances.
- Only xStocks and Backpack Securities have DEX liquidity on Solana; Ondo/Securitize tokens exist but don't trade on DEXs. Decimals differ by issuer (xStocks 8, Backpack 6) — read them from the mint.
- Coingecko RWA `tokenized_market_data` is the onchain token price, not the stock exchange price.
- The template needs a dev build (`expo-dev-client`), not Expo Go. Mainnet in the template needs an RPC URL in Settings → Cluster.
