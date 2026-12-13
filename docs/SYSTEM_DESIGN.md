# System design — Moneta ("Moneta — Own What You See")

Status: DRAFT v1 (7 Dec 2026). Owner review = gate G1. App copy in English.
One-line: **point the camera at anything → see the listed companies behind it → buy their tokenized stocks on Solana into a weekly-saving "Jar" → understand every move.**

## 1. Constraints that shape the design
| Constraint | Consequence |
|---|---|
| Seeker track: native Android, official Solana Mobile template, MWA connect + sign must work when judges install the APK | Expo/React Native from `npx solana-mobile@latest create`; wallet flow built first (T1) |
| Coingecko key and vision key must never ship in the APK | Every data/AI call goes through our proxy |
| Judges may have no funds | Demo uses an MWA message signature authorizing a local simulated buy. Real buys execute on Mainnet. |
| Tokenized stocks trade on mainnet only; only xStocks + Backpack have DEX liquidity on Solana | Catalog marks each asset `buyable` from real liquidity data |
| 8 days, solo owner + agents | No database, no user accounts, no custom Solana program; local-first app state |
| Cheap to run | Aggressive caching; cheapest vision model that passes the eval |

## 2. Architecture
```mermaid
flowchart LR
  subgraph Phone["Android app (Expo RN)"]
    UI["Screens: Scan · Explore · Jar"]
    Store["Local store: Jar targets, settings, install id"]
    MWA["Mobile Wallet Adapter"]
  end
  Wallet["Wallet app (Seed Vault / Phantom / Fake Wallet)"]
  subgraph Edge["Proxy — Cloudflare Worker (Hono)"]
    API["Routes + zod contract"]
    Cache["Edge cache / KV"]
    Match["Catalog matcher"]
    Limits["Rate limiter (per install + IP)"]
  end
  CG["Coingecko Pro API"]
  VLM["Gemini Flash-Lite (Gemini API, OpenAI-compatible)"]
  Data["data/*.json (catalog, aliases, ETF profiles) — bundled"]
  Jup["Jupiter Swap API"]
  RPC["Solana RPC"]

  UI -->|HTTPS + install id| API
  API --> Cache --> CG
  API --> VLM
  API --> Match --> Data
  UI -->|quote + swap tx| Jup
  UI --> MWA --> Wallet -->|sign & send| RPC
  UI -->|confirm tx| RPC
```
Why this shape: the proxy holds every key and every expensive call (vision, Coingecko) behind cache and rate limits; Jupiter needs no key, so the app talks to it directly; the wallet app signs and submits.

## 3. Tech stack (decided 7 Dec, from the official template's package.json)
| Layer | Choice | Notes |
|---|---|---|
| App template | **`expo-kit-wallet`** (`npx solana-mobile@latest create -t expo-kit-wallet`) | official. Ships: connect/disconnect, balance + activity, `.skr` domain + "Seeker verified" badge (Genesis Token), sign message, sign memo tx, Sign-In With Solana, sign-and-send memo tx with fee check, cluster switcher (mainnet needs an RPC URL), theme switcher. Code layout: routes in `src/app`, features in `src/features/<feature>/{data-access,ui,util}`. UI kit: **HeroUI Native** + Uniwind. Needs a dev build (`expo-dev-client`), not Expo Go. |
| App runtime | Expo SDK ~58, React Native 0.88, React 19.3, TypeScript ~6.0 | from template |
| Routing | expo-router ~58 | tabs + stacks |
| Styling | Uniwind ^1.7 (Tailwind ~4.1) | Figma tokens → Tailwind theme |
| Server state | TanStack Query ^5.100 | |
| Local state / storage | nanostores (template) + react-native-mmkv ^4.3 | Jar, settings, install id |
| Solana | `@solana/kit` ^8.5, `@solana/kit-plugin-rpc`, `@solana-program/memo` (template devnet smoke test) | Kit, not web3.js |
| Wallet | `@wallet-ui/react-native-kit` ^4.4 (Mobile Wallet Adapter) | |
| Seeker bonus | `@solana-mobile/skr-genesis-token`, `@solana-mobile/skr-domain` (already in template) | Genesis Token badge / .skr name |
| Added to app | expo-camera or expo-image-picker, expo-image-manipulator, expo-notifications, a chart lib (RN 0.88-compatible, picked in T1) | |
| Swap | Jupiter Swap API over `fetch`; tx decoded/signed with Kit | version pinned in T6 |
| Proxy | Cloudflare Workers + Hono + zod, Wrangler; Cache API (responses) + KV (rate limits) | free plan CPU limit per request is small → keep work I/O-bound; upgrade if it bites |
| Coingecko | plain `fetch` with typed wrappers (no Node-only deps in the Worker) | |
| Vision LLM | Gemini 3.1 Flash-Lite on the Gemini API free tier. OpenAI-compatible `/chat/completions` accepts an image data URL and structured output where supported. | After two Gemini attempts end in HTTP 503 or time out, Scan can use one Gemma 4 vision call through Cloudflare Workers AI. The 10-second Worker budget includes rate limiting and optional quotes. |
| Shared contract | `packages/shared`: zod schemas + types + fixtures | |
| Monorepo | npm workspaces: `apps/mobile`, `apps/proxy`, `packages/shared` (+ `scripts/`) | npm is the safest with Metro |
| Scripts | TypeScript via `tsx` on Node 24 | |
| Tests | Vitest (proxy, shared, scripts, Jar math); manual E2E on emulator + Fake Wallet | |
| Quality | template ESLint + Prettier; gitleaks (pre-commit + CI) | |
| CI | GitHub Actions: typecheck, lint, test, secret scan | |
| Android build | template `android:build` (Expo prebuild + Gradle) | JDK: bundled JBR is 25 — check Expo SDK 58 requirement in T1; install the required JDK if needed |
| Design | Figma → `theme` tokens | |

## 4. Components
### 4.1 Android app (`apps/mobile`)
| Module | Responsibility | Library |
|---|---|---|
| Navigation | 3 tabs (Scan centre button, Explore, Jar) + stacks | expo-router |
| Data | server state, retries, cache | TanStack Query |
| Local state | Jar targets, settings, install id, scan history | nanostores + MMKV |
| Wallet | authorize, sign-and-send, reauth | `@wallet-ui/react-native-kit` |
| Camera | capture, resize to ≤1024 px JPEG (~150–250 KB) | expo-camera / expo-image-picker + expo-image-manipulator |
| Swap | quote, build tx, show cost, submit via MWA | Jupiter Swap API (exact version pinned in T6) |
| Notifications | weekly "time to save" reminder (local, no server push) | expo-notifications |
| Theme | tokens from Figma (colors, type, spacing, components) | one `theme.ts` |
| Attribution | "Powered by CoinGecko API", linked, on every data screen | shared component |

### 4.2 Proxy (`apps/proxy`)
Cloudflare Worker + Hono, TypeScript, validates every response with the zod schemas from `packages/shared`.
Worker secrets include `COINGECKO_API_KEY` and the Google AI Studio `VISION_API_KEY`. The Worker uses `VISION_BASE_URL=https://generativelanguage.googleapis.com/v1beta/openai` and a `VISION_MODEL` selected by T3. On the free tier, Google may use submitted inputs to improve its products. See [T3](specs/T3-scan-ai.md) and the [README privacy note](../README.md#scan-privacy).

### 4.3 Shared contract (`packages/shared`)
zod schemas + inferred TS types for every request/response; mock fixtures for each endpoint. Owned by the coordinator; versioned (`CONTRACT_VERSION`).

### 4.4 Data builders (`scripts/` → `data/`)
| Output | Source | Refresh |
|---|---|---|
| `catalog.json` — every tokenized stock/ETF/commodity, Solana mint per issuer, liquidity, `buyable` | `/rwas/markets`, `/rwas/{id}?tokens=true`, `/onchain/networks/solana/tokens/multi` | daily (manual run is fine for the hackathon) |
| `aliases.json` — brand/product → company → ticker (e.g. "iPhone" → Apple → AAPL) | drafted by the volume agent, auto-validated against `catalog.json` | once + additions |
| `etf_profiles.json` — holdings, sectors, expense ratio, yield, leveraged flag | Alpha Vantage `ETF_PROFILE` (free key, cached) | weekly |
| `themes.json` — fallback themes → ETF/commodity (tech → QQQ, broad → SPY, jewelry → gold) | hand-written | once |

## 5. Data model
```ts
type AssetType = 'stock' | 'etf' | 'commodity';
interface CatalogEntry {
  id: string;            // Coingecko RWA id, e.g. "apple"
  symbol: string;        // "AAPL"
  name: string;
  type: AssetType;
  aliases: string[];
  sector?: string;
  leveraged?: boolean;   // ETFs
  solana: null | {       // best tradable version on Solana
    mint: string; issuer: 'xStocks' | 'Backpack Securities' | string;
    coinId: string;      // Coingecko coin id of that token (for /insights, charts)
    liquidityUsd: number; buyable: boolean;   // buyable = liquidityUsd >= threshold (e.g. $100k)
    tokenProgram: 'token-2022' | 'spl-token';
  };
}
interface ScanResponse {
  scanId: string;
  seen: { label: string; confidence: number }[];          // what the model saw
  companies: {
    assetId: string; relation: 'makes' | 'brand-owner' | 'supplier' | 'platform' | 'retailer' | 'theme';
    why: string;               // one plain-English sentence
    confidence: number;        // 0..1
    quote: AssetQuote;         // price, 24h/7d change, buyable badge
  }[];
  fallback?: { reason: string; assetIds: string[] };      // theme ETF/commodity when nothing matched
}
interface AssetQuote { price: number; change24h: number; change7d: number; currency: string; buyable: boolean; liquidityUsd: number; }
interface AssetDetail extends CatalogEntry {
  quote: AssetQuote; chart: { t: number; p: number }[];   // 7d / 30d / 1y
  whyItMoved: { title: string; summary: string; postedAt: string }[];  // Coingecko insights
  holdersOnchain?: number; risk: { freezable: boolean; pausable: boolean; note: string };
  etf?: EtfProfile;
}
interface WalletSummary { address: string; totalUsd: number; holdings: { assetId: string; amount: number; valueUsd: number; avgBuyUsd?: number; pnlUsd?: number }[]; }
// Local only (device): Jar
interface Jar { targets: { assetId: string; weight: number }[]; weeklyUsd: number; weekday: number; network: 'mainnet' | 'demo'; }
```

## 6. API contract (proxy)
| Route | In | Out | Coingecko / other | Cache TTL |
|---|---|---|---|---|
| `GET /health` | — | version, contract version | — | none |
| `GET /catalog?type=` | — | `CatalogEntry[]` (+ quote for buyable ones) | bundled `catalog.json` + `/onchain/.../tokens/multi` for prices | 60 s prices, catalog static |
| `POST /scan` | JPEG (≤1 MB, base64 or multipart), currency | `ScanResponse` | vision LLM → matcher → `/rwas/markets?ids=` | none (no image stored) |
| `GET /assets/:id` | range, currency | `AssetDetail` | `/rwas/{id}`, `/rwas/{id}/market_chart`, `/insights?coin_id=`, `/onchain/.../holders_chart`, token `info` | quote 60 s · chart 15 min · insights 30 min · holders 6 h · risk 24 h |
| `GET /etf/:id` | — | `EtfProfile` + quote | `etf_profiles.json` + price | 24 h |
| `GET /wallet/:address` | currency | `WalletSummary` | `/onchain/wallets/{a}/balances`, `/pnl` | 30 s |
| `GET /recap/:address` | — | per-holding 7d change + top insight | `/rwas/markets` + `/insights` | 1 h |
Errors: one shape `{ error: { code, message, retryable } }`. Every response carries `attribution: "Data by CoinGecko API"`.

## 7. Key flows
### 7.1 Scan
```mermaid
sequenceDiagram
  participant U as User
  participant A as App
  participant P as Proxy
  participant V as Vision LLM
  participant C as Coingecko
  U->>A: take photo
  A->>A: resize ≤1024px, JPEG
  A->>P: POST /scan (install id)
  P->>P: rate-limit check
  P->>V: image + prompt → JSON {seen[], companies[name, ticker?, relation, why, confidence]}
  V-->>P: JSON (schema-validated, 1 retry on bad JSON)
  P->>P: match each company: ticker → alias → fuzzy name → drop if no catalog hit
  P->>C: /rwas/markets?ids=… (batched, cached)
  P-->>A: ScanResponse (max 5 companies, sorted by confidence × buyable)
  A-->>U: "Behind this photo" cards
```
Matching rules: exact ticker in catalog → alias table → normalized-name fuzzy match (threshold) → otherwise dropped (never shown). No match at all → `fallback` from `themes.json`.
Targets: p50 latency < 5 s; eval set of ~30 photos, **precision@3 ≥ 0.8** and zero non-catalog tickers.

### 7.2 Buy (mainnet) and Demo mode
```mermaid
sequenceDiagram
  participant A as App
  participant J as Jupiter
  participant W as Wallet (MWA)
  participant R as Solana RPC
  A->>J: quote USDC → token mint (amount, slippage)
  J-->>A: route, out amount, price impact
  A->>A: show cost vs Coingecko price; warn if impact > threshold or !buyable
  A->>J: build swap tx (user pubkey)
  J-->>A: serialized tx
  A->>W: signAndSendTransactions
  W->>R: submit
  A->>R: poll confirmation → refresh /wallet
```
**Demo mode** (Settings → Network: Demo). The user signs a readable purchase authorization message through MWA. Moneta verifies the wallet signature and records a local simulated holding in Jar. The action requires no funds, fee or transaction broadcast. The demo video shows a real Mainnet buy.

### 7.3 Weekly save (Jar)
Local notification on the chosen weekday → open Jar → app picks the **most-underweight** asset:
`gap_i = target_i × (V + D) − value_i`, buy the asset with the largest `gap_i` (V = current Jar value, D = this week's deposit) → one swap per week → user signs.
Below a minimum trade (e.g. $1) the deposit rolls over to next week.

### 7.4 Explain ("why it moved")
Asset detail and weekly recap use Coingecko `/insights?coin_id=<token coin id>` (verified: NVDAx insights cover company news), plus 7d change; ETF moves are explained by top holdings × their moves (`etf_profiles.json` weights × Coingecko prices).

## 8. Coingecko budget
Catalog prices: 1 batched call per 60 s per region at most. A scan ≈ 1 vision call + 1–2 Coingecko calls; an asset detail ≈ 4–5 calls on a cold cache, ~0 warm. Even 2,000 scans + 5,000 detail views stay far below the 500k credits. `/key` checked daily.

## 9. Security & privacy
- Keys only as Worker secrets; `.env` gitignored; pre-commit secret check; APK strings scanned before release (gate G3).
- Abuse protection: random install id generated on first launch, sent as a header; per-install and per-IP limits in KV (e.g. 30 scans/day, 300 data calls/hour); request size cap; CORS off (native app).
- Photos are never stored; they go to the vision provider only. In-app notice on first scan. No accounts, no PII.
- Release keystore and its passwords stay outside the repo.
- Pi workers (third-party model) never get `.env`.
- "Not financial advice" line on buy and recap screens; leveraged-ETF warning.

## 10. Errors and empty states
Offline · no wallet / user rejected signature · asset not buyable on Solana ("Not on Solana yet — see similar") · quote failed / impact too high · tx failed or expired (retry with fresh quote) · vision timeout (retry once, then fallback themes) · Coingecko 429 (serve stale cache).

## 11. Environments & release
| Piece | Where |
|---|---|
| Proxy | Cloudflare Workers (`wrangler deploy`), one prod env; must stay up until ≥ 22 Dec |
| App | release APK signed locally (Gradle/EAS local), uploaded to GitHub Releases; `EXPO_PUBLIC_PROXY_URL` baked in (not a secret) |
| Networks | Mainnet for real buys, off-chain MWA authorization for Demo, and devnet for the template wallet smoke test |

## 12. Testing
Contract tests (zod) on every proxy route against recorded fixtures (`docs/samples/`) · matcher unit tests (aliases, fuzzy, rejection) · scan eval script (precision@3, latency, cost per scan) · Jar allocation unit tests · manual E2E on emulator with Fake Wallet + one real device run · secret scan.

## 13. Decisions still open
| Item | Proposal |
|---|---|
| App name | **Moneta** (decided 8 Dec). Listing/README/submission title: "Moneta — Own What You See". Similar names exist on Google Play (Moneta Markets — forex/CFD broker; Monetae — investing app), none on Solana. |
| Vision model | Evaluate `gemini-3.5-flash-lite`, `gemini-3.1-flash-lite` and, if useful, the `gemini-flash-lite-latest` alias. Choose the release model through the [T3 eval](specs/T3-scan-ai.md). |
| Proxy hosting | Cloudflare account (owner) |
| Alpha Vantage free key | owner |
| Solana RPC | public RPC first; free Helius key if confirmations get rate-limited |
| Wallet balances for Token-2022 xStocks | verify whether `/wallets/{a}/balances` applies the multiplier; if not, apply it from the mint (`scaledUiAmountConfig`) |

## 14. Task mapping
T1 app shell + MWA (Codex) · T2 proxy routes + cache + limits (DeepSeek, Codex review) · T3 vision prompt + matcher + eval (Codex) · T4 data builders + aliases + themes (DeepSeek; Coingecko-key runs by Codex) · T5 scan screens · T6 buy + Demo mode (Codex) · T7 Jar + notifications + recap · T8 Explore + ETF detail · T9–T12 integration, reviews, secret scan, README/APK.
