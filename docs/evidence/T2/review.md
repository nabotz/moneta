# T2 proxy review

8 Dec 2026 · Codex · `nabotz/t2-proxy`

## Live NVDAx comparison

CoinGecko's `top_holders` returned the rank-2 wallet
`3x86a8mi6ryFNYjAr822YSh6KRGq1YGBJLxoUjx2VUYh` for the NVDAx mint
`Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh`. CoinGecko's wallet balances
reported Solana data updated at 11:57:41 UTC. Solana's `getTokenAccountsByOwner`
at slot 478983248 returned a single NVDAx account for that wallet.

| Source | Field | Value |
| --- | --- | ---: |
| CoinGecko wallet | `balance_raw` | 8,091,068,561,854 |
| CoinGecko wallet | `balance` | 80,910.68561854 |
| Solana account | `tokenAmount.amount` | 8,091,068,561,854 |
| Solana account | `tokenAmount.decimals` | 8 |
| Solana account | `tokenAmount.uiAmount` | 81,138.86140165 |
| Solana mint | `scaledUiAmountConfig.multiplier` | 1.001701196801074 |
| Solana mint | `scaledUiAmountConfig.newMultiplier` | 1.0028200945446666 |
| Solana mint | `scaledUiAmountConfig.newMultiplierEffectiveTimestamp` | 1796175000 |

CoinGecko's balance equals the raw integer divided by 10⁸. The new multiplier
took effect at 01:30 UTC on 2 Dec 2026. Applying it to the raw integer,
truncating to whole base units, and dividing by 10⁸ gives **81,138.86140165 NVDAx**.
The bundled Worker returned that amount against the same live wallet. The
wallet's market value and PnL calculations use CoinGecko's unscaled price basis.
[Solana scaled UI amount integration guide](https://solana.com/developers/docs/tokens/extensions/scaled-ui-amount/integration-guide)

## Fixed in this review

- `solana.ts`, `deps.ts`, and `routes/wallet.ts` apply the effective
  multiplier for Token-2022 catalog mints. A mint without the extension has
  multiplier 1. Mint configuration uses the 30-second wallet cache and stale
  fallback. `SOLANA_RPC_URL` can override the default PublicNode endpoint.
  The Solana Labs shared endpoint returned 403 in local Workerd while
  PublicNode returned the parsed mint. Wallet monetary fields remain in USD as
  named in contract v1, including with `?currency=idr`.
- `routes/catalog.ts`, `quotes.ts`, `coingecko.ts`, and `currency.ts` quote
  buyable catalog entries and use one cached exchange-rate table. An incomplete
  table triggers stale fallback or `upstream_error`. Live Pro requests confirmed
  the 7-day market percentage, 365-day chart and all eight supported rates.
  The other wrapper paths and parameters match the recorded sample requests.
- `cache.ts`, `routes/recap.ts`, and `routes/asset.ts` add the one-hour
  recap cache and preserve stale status through recap refreshes. An expired
  chart falls back to its cache, and a required chart with no cache returns
  `upstream_error`. Edge cache writes no longer discard successful upstream data.
- `app.ts`, `limits.ts`, and `wrangler.toml` require a KV binding for
  production data routes and retain `/health` for diagnostics. Hono's scan
  middleware enforces the 1.5 MB cap for streamed requests before dispatching
  to the scan handler. The stub still validates against `ScanRequest`.
- Wrangler now runs the data embed script automatically. `catalog.ts` uses
  shared catalog fixtures when catalog data is absent and `/etf/:id` returns
  `404 not_found` for absent profiles. Every route uses its schema from
  `@moneta/shared`. Health uses the flat `HealthResponse` and failures use
  `ApiError`. Tests cover unknown slugs and scan errors.

## Open findings

1. **Production quota enforcement is approximate.** The sequential tests
   confirm 30 scans per day and 300 other calls per hour for each install ID
   and IP against the fake KV. Deployed KV has a one-write-per-key-per-second
   limit and eventual consistency. Concurrent increments can be lost and
   failed writes currently allow requests. A Durable Object backed counter
   would provide atomic quota enforcement. Configure a real KV namespace
   before deployment if shipping the current limiter.
   [Cloudflare KV limits](https://developers.cloudflare.com/kv/platform/limits/)
   · [Cloudflare KV consistency](https://developers.cloudflare.com/kv/concepts/how-kv-works/)
2. **`risk.pausable` is still based on mint authority.** Mint authority and
   the Token-2022 pausable extension are distinct. The risk note can overstate
   issuer controls, including when metadata is missing. This needs direct
   extension inspection and copy that can express unknown risk.
3. **Some optional feeds still degrade quietly on cold-cache failures.**
   Asset insights and holder counts can be empty or omitted, and the wallet
   can omit PnL. Required feeds return a contract error on failure without
   usable cache. A 7-day change missing from a valid quote row is represented
   as zero under v1's required numeric field.
4. **Scope exception.** The original diff includes the root
   `package-lock.json`. A structural comparison with the merge base found
   85 added package entries and zero removed or changed package records. The
   lockfile records the proxy workspace and its dependency tree. The review
   commit stays within the permitted paths.

## Decisions

| Original decision | Review verdict |
| --- | --- |
| Workers Cache API with seven-day retention, per-resource freshness, and stale on transient errors | **Agree.** Freshness targets are quotes 60 s, charts 15 min, insights 30 min, holders 6 h, token info 24 h, wallet 30 s, and recap 1 h. Stale availability depends on the serving edge retaining an entry. |
| Fail open when KV is absent | **Change.** Require the binding on production data routes. The open finding above covers failures after KV is bound. |
| Build-time data embedding with fallbacks | **Agree.** Wrangler now runs the embed script. Use catalog fixtures when the catalog is absent and return 404 for absent ETF profiles. |

## Verification

```text
npm install
up to date, audited 1139 packages
3 moderate severity vulnerabilities

npx vitest run apps/proxy
Test Files  6 passed (6)
Tests  82 passed (82)

npx vitest run packages/shared
Test Files  1 passed (1)
Tests  8 passed (8)

npx tsc --noEmit -p apps/proxy/tsconfig.json
Exit 0, no output

wrangler deploy --dry-run
Wrangler 4.171.1
Total Upload: 896.35 KiB / gzip: 152.87 KiB
--dry-run: exiting now.
```

The proxy production dependency audit reported zero vulnerabilities. The repo
install reported three moderate findings across the workspace. The reviewed
source uses Worker APIs. Node imports are confined to build and test tooling.
A scoped diff and credential-pattern check found placeholder KV IDs, no
Cloudflare account ID and no committed key values.

An isolated dry run with the T4 snapshot embedded all four JSON files and
bundled at 1218.27 KiB (217.24 KiB gzip). The bundled Worker returned 200 for
`/catalog?currency=idr` with all 1,092 catalog rows and 52 buyable quotes,
200 for QQQ with 103 holdings, and 404 for an unknown asset. The bundled
T2-only Worker returned 200 for health and for the live NVDAx wallet.
[Recorded route examples](./route-responses.md)

The review added no dependencies. Production deployment, remote KV behavior,
lint configuration, the T3 vision pipeline, and wallet signing are outside
this verification.
