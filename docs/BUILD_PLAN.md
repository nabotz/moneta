# Build plan — multi-agent (Orca)

Status: DRAFT. **Track locked: Seeker Mobile Apps (7 Dec).** Fallback gate: if MWA connect+sign doesn't work on the emulator by **10 Dec**, switch to a web build for Consumer Apps (proxy + data reuse). Deadline: **15 Dec 2026, 23:59 UTC** (16 Dec 06:59 WIB). Track: **Seeker Mobile Apps**.
Product: camera scan → related companies → tokenized stocks on Solana, inside a weekly-saving "Jar" with plain-English explanations. App copy in English.

## Toolchain check (7 Dec, this laptop)
| Tool | Status |
|---|---|
| git 2.53, node 24.14, npm 11.11, gh CLI | ✅ |
| Java (JDK 17), Android SDK, adb, emulator | ❌ missing — blocks local APK builds and testing |
| Orca agents with auth | Claude (host login), Codex (logged in) |

Fix options: install Android Studio (SDK + emulator + JDK, ~1–2 h), or build the APK with Expo EAS (cloud, needs an Expo account) and test on a physical Android phone with Fake Wallet.

## Architecture (module boundaries = agent boundaries)
```
longtail/
  apps/mobile/        Expo React Native app, scaffolded with `npx solana-mobile@latest create`
  apps/proxy/         Small TypeScript API (Cloudflare Workers or Vercel). Holds ALL keys.
  packages/shared/    API contract: TypeScript types + zod schemas shared by app and proxy
  data/               Generated static data: RWA catalog → Solana mints, ETF holdings, stock sectors
  scripts/            Data builders (Coingecko catalog, Alpha Vantage ETF profiles)
  docs/               Brief, research, plan
  AGENTS.md / CLAUDE.md  Same rules for every agent (Codex reads AGENTS.md, Claude reads CLAUDE.md)
```
Rules: the app never calls Coingecko or the vision model directly — only the proxy. The contract in `packages/shared` is written first, so workers can build against it in parallel with mocks.

## Proxy endpoints (draft contract)
| Endpoint | Returns | Main sources |
|---|---|---|
| `POST /scan` | companies in the photo + relation ("makes it", "supplies chips"…) + why, validated against the catalog; fallback theme ETF | vision LLM + Coingecko RWA catalog |
| `GET /assets` | catalog of buyable assets (stocks, ETFs, gold) with Solana mint, liquidity badge | `/rwas/*`, `/onchain/.../tokens/multi` |
| `GET /assets/:id` | price, 7d/30d/1y change, chart, why it moved, holders, risk flags, cost to buy | `/rwas/{id}`, `/rwas/{id}/market_chart`, `/insights`, `/holders_chart`, token `info` |
| `GET /etf/:symbol` | holdings, sectors, expense ratio, yield, leveraged flag | `data/` (Alpha Vantage, cached) + Coingecko price |
| `GET /wallet/:address` | jar holdings, value, PnL | `/onchain/wallets/{a}/balances`, `/pnl` |
| `GET /recap/:address` | weekly recap text inputs | `/rwas/markets` 7d + `/insights` per holding |
Swaps: app asks Jupiter for the swap transaction, user signs with Mobile Wallet Adapter.

## Task DAG — SUPERSEDED by `docs/ROADMAP.md` (8 Dec); kept for history
Phase 0 — coordinator (this chat), today
- T0 repo scaffold + git init, `AGENTS.md`/`CLAUDE.md`, `.gitignore`, `.env.example`, shared contract v1, mock fixtures.

Phase 1 — parallel, 8–9 Dec (each in its own git worktree)
- T1 **Mobile shell**: Solana Mobile template, 3 tabs (Scan / Explore / Jar), MWA connect + sign working with Fake Wallet, screens on mock data.
- T2 **Proxy core**: Coingecko client with caching, `/assets`, `/assets/:id`, `/wallet/:address`, deploy.
- T3 **Vision `/scan`**: prompt + JSON schema, ticker validation against catalog, theme-ETF fallback, eval set of ~20 photos with expected companies.
- T4 **Data builders**: RWA catalog → Solana mints + liquidity; Alpha Vantage ETF profiles for liquid ETFs; sectors for ~32 liquid stocks; leveraged-ETF list.

Phase 2 — 10–12 Dec
- T5 **Scan flow**: camera → `/scan` → results → detail → "Add to Jar". (needs T1, T2, T3)
- T6 **Buy flow**: Jupiter quote/swap + MWA sign-and-send; tiny-amount path for judges. (needs T1)
- T7 **Jar**: targets, "buy the most-underweight", weekly reminder notification, recap screen. (needs T1, T2)
- T8 **Explore**: asset list, ETF detail, leverage warning. (needs T2, T4)

Phase 3 — 13 Dec
- T9 integration on device/emulator; T10 cross-provider review (Codex reviews Claude's work and vice versa); T11 secret scan (repo + git history + APK strings).

Phase 4 — 14–15 Dec
- T12 README (setup, `.env.example`, "How Coingecko API is used", "How Solana Mobile is used", screenshots), APK on GitHub Releases, proxy live until ≥22 Dec.
- Demo video (user records, English), submission on Superteam Earn (user). 15 Dec = buffer.

## Agent assignment (updated 7 Dec — save Claude usage; "P2" = second provider, TBD)
| Task | Builder | Reviewer |
|---|---|---|
| T1, T5, T7, T8 (mobile app — one owner keeps UI consistent) | Codex | P2 |
| T2, T4 (proxy, data) | P2 | Codex |
| T3 (vision `/scan`) | Codex vs P2 (competition, keep the better) | coordinator picks on eval set |
| T6 (buy flow, Solana/Jupiter) | P2 | Codex |
| UI design (Figma) + theme file, contract, security gate reviews | Claude (coordinator) | owner |
Max 4 workers at once. Coordinator (this chat) owns the contract, merges, and docs.

## Decisions so far (7 Dec)
- Android: **install Android Studio** on this laptop (SDK + emulator + bundled JDK).
- Agents: Claude, Codex, plus others/custom providers. Orca options:
  - built-in agent ids: `claude`, `codex`, `copilot`, `cursor`, `antigravity`, `dsh` (DeepSeek Harness), `muse`, `zcode`, `opencode`, `opencode2` (each needs its CLI installed + logged in);
  - custom model providers through agents that take a provider/model: OpenCode (providers from its own config), Pi (`provider/id`), DeepSeek Harness (`provider/model`);
  - any other CLI agent: run it in an Orca terminal (`orca terminal create --command "<cli>"`) and hand it a Task with `orca orchestration worker-start --task <id> --terminal <handle>`. It must be able to run shell commands to report back to Orca.
- Repo init: **on hold** — user wants to discuss concept/name first.

## From the Seeker listing (re-checked 7 Dec, unchanged)
- Scaffold: `npx solana-mobile@latest create`, template from templates.solanamobile.com; **connect + sign with Fake Wallet before writing feature code**.
- Agent setup for every builder: `npx skills add solana-mobile/solana-mobile-skills -g -y` and `npx skills add coingecko/skills -g -y`, plus Coingecko MCP + Docs MCP.
- Bonus points: SKR, Seeker Genesis Token, dApp Store-ready → "if time" task: detect Genesis Token / SKR in the connected wallet (e.g. a Seeker badge or perk), follow the dApp Store publishing guide.
- Prizes: USDC + Seekers paid/shipped by Solana Mobile after **KYC with Solana Mobile**; device shipping depends on availability in the winner's country (check Indonesia).
- Our concept overlaps the example "Tokenized stocks in your pocket" → differentiation = camera scan + Jar + explanations.
- Help channel for mobile issues: Solana Mobile Discord.

## Needs from the user before dispatch
1. Go/no-go on this concept + app name.
2. OK to `git init` here and later create a **public** GitHub repo (required for submission).
3. Android: install Android Studio, or use EAS + a physical Android phone?
4. Vision model key (e.g. Anthropic API key — separate from a Claude subscription) for the proxy.
5. Hosting account for the proxy (Cloudflare or Vercel), optional Alpha Vantage free key.
6. Which Orca agents/providers to use beyond Claude + Codex.
