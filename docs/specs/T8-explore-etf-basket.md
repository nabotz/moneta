# T8 — Explore, ETF detail and custom basket (agent: Pi; review: Codex)

## Goal

Find and compare tokenized assets, understand an ETF's composition and risks, and give users a clear route to review a single-asset purchase. For the [Seeker demo](../WIN_PLAN.md), prioritize stock detail with sourced “Why it moved” and a clear ETF holdings view. The editable custom basket is an optional extension and the first item to defer if time runs short.

## Owned paths

`apps/mobile/src/features/explore/**`, `apps/mobile/src/app/(tabs)/explore/**`, and `docs/evidence/T8/**`. The existing contract v1 `/catalog`, `/assets/:id`, `/etf/:id`, and `/recap/:address` routes are already implemented in T2. Read data through the mobile proxy hooks. T7 owns the Jar recap UI and stored targets. Ask the coordinator for any wider ownership.

## Steps

1. Build the v2 Explore list with local name/ticker search and Stocks, ETFs, and Gold filters using the validated catalog. Keep the native Explore tab, reusable loading skeleton, attribution, tabular prices, and plain buyability labels. Virtualize the live catalog. Handle an empty query, no results, offline errors, stale data, and an unavailable quote. Never present missing liquidity or a missing price as a buyable listing.
2. Add `/explore/[assetId]` inside the existing native Explore stack. Look up the catalog ID, then load asset quote, chart ranges, sourced “Why it moved” text when available, and issuer controls. Use the v2 design and the existing SVG for a simple chart if useful. Contract ranges are `7d`, `30d`, and `1y`. Distinguish token market price from an exchange share price. Use selected Solana mint and issuer facts from the proxy. In the buyable state the Buy action opens `/buy` with `assetId` per T6. The details screen is reusable from T5.
3. On ETF detail, use `/etf/:id` or the contract's embedded ETF profile. Show largest holdings, sector allocation, expense ratio, dividend yield where present, and data date. Fractions such as `0.0018` are displayed as `0.18%`. Keep the raw holdings and weights in the fund overview, including holdings without catalog IDs. Display the leveraged ETF loss and daily-reset warning where the catalog or profile flags leverage. Show an honest partial detail state if an ETF profile is unavailable. Use the provided QQQ fixture for the offline path.
4. If time remains after steps 1–3 are ready for review, build an editable local basket from selected buyable Solana assets or eligible ETF holdings. Normalize eligible fund weights to exactly 10,000 bps, with deterministic rounding, and show excluded holdings. Reject duplicates and invalid totals, support manual edits and removal, and keep the draft in local MMKV.
5. If the basket ships, “Use in Jar” navigates to `/jar` with `targets` containing a JSON array of `{assetId, weightBps}` objects per T7. Jar validates the draft and asks before applying it. Verify the optional handoff against T7. Keep CoinGecko attribution wherever market data appears, including the detail and any basket preview or eligibility quote.

## Done when (evidence in `docs/evidence/T8/`)

- Vitest covers ETF percent formatting and, if the basket ships, normalization, filtering and invalid inputs. Typecheck, lint and format pass.
- On Android, show stock search, chart/detail, ETF holdings/sectors/fees and a leverage warning. Cover missing profiles and unavailable buy actions with existing fixtures. Show an edited basket and Jar handoff if they ship.
- Apply the v2 anti-slop pre-flight. Include one browser-free on-device route check and a three-record data sample from the catalog/profile or fixtures. Ask for approval before any install.

## Out of scope

New proxy endpoints, direct CoinGecko calls, paid API access, Jar rebalancing logic, execution of a multi-asset trade, and financial advice.
