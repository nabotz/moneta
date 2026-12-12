# T13 Jar widget and price alerts

The owner approved an Android 4×2 widget, local Jar price notifications, a /pulse endpoint and one periodic background task. The approved dark widget, notification actions and Jar step 2 settings are recorded in DECISIONS. Signed builds, live Scan and mainnet trades each require separate approval. Deploy /pulse and the existing logo route after Claude passes the read-only Worker review.

## Shared contract

- GET /pulse?ids=apple,nvidia&currency=usd takes 1 to 10 comma-separated catalog ids. Validate every id and the count before work. Cache a fixed buyable-market snapshot per currency at the edge for five minutes, then project the requested ids in canonical order. This bounds cold upstream work without KV quota writes for each id set. Omit unavailable quotes and preserve real weekly changes and source times. Set meta.stale on stale upstream data.
- Persist PriceAlertSettings per Jar plan with disabled and threshold 5 as defaults for existing data. Keep observations by asset within a wallet and mode and deliveries shared device-wide. A quote is fresh for alerts when the response is fresh and its timestamp is no more than two hours old and no more than one minute in the future.
- WidgetPayload contains plain display data with up to three columns. Keep the latest usable snapshot through failures and show its price time as stale. Use the existing Jar scheduling and valuation to build the next save. Choose the largest target weights first and break ties by asset id. With no plan, derive movers using Explore eligibility. Refresh their prices from /pulse between full catalog reads. Refresh all watched ids in one logical pass, using bounded batches for existing plans with more than ten targets.
- Use moneta://jar, moneta://explore/<assetId>, moneta://buy?source=widget&mode=demo or mode=mainnet, and moneta://buy?assetId=<id>&amountCents=500&mode=<mode>&source=price-alert. A widget buy resolves and reserves the actual weekly save through the existing Jar review action. A price alert buy opens a direct review. Validate params and match the originating mode to the active cluster. Open Jar when the weekly save or matching cluster is unavailable. A deep link carries no address and changes no wallet or cluster.

## Parallel scope

1. Alert rules own apps/mobile/src/features/jar-pulse/util/price-alert-rules.ts and its unit tests. Inputs are settings, the active plan's watched quotes, the previous alert state and an injected clock. Detect crossings in either direction and rank by magnitude. Preserve suppressed crossings until the next allowed run and discard reversals. Apply local quiet hours, stale rejection, per-asset elapsed cooldown and the device-wide local-day cap.
2. Widget builder owns apps/mobile/src/features/jar-pulse/util/widget-payload.ts and its unit tests. Use shared types, Explore's top-three selector and JarNextSave. Handle no plan, pending or unavailable next save and stale snapshots. Select up to three columns without inventing prices. Native code renders this payload.
3. Proxy lane owns apps/proxy/src/routes/pulse.ts, registration and focused proxy tests. Use the existing quote path and canonical ids and currency. Protect the cold path without daily KV writes on periodic price polls. Avoid caching stale responses as fresh. The implementation lane does no deploy.
4. Coordinator owns the contract, dependencies, Android background and native module spike, and integration. Only expo-background-task and expo-task-manager may be installed. Define the task at module scope and register a 60 minute minimum interval. Android schedules it inexactly. One task covers widget refresh and alerts.

## Lifecycle checks

- Expire the serialized Jar save when the local Sunday week key changes. Keep market columns and prompt users to open Jar for a current recommendation until the app recomputes it.
- Keep a neutral recurring weekly reminder. When the next occurrence has a fresh quote at its scheduled time, use a one-time priced notification and skip that occurrence of the neutral reminder. Later weeks keep the neutral copy until another fresh quote is available. The widget footer and the priced reminder use the shared CoinGecko attribution.
- Commit a crossing and count the delivery only after Android accepts the notification. Keep rejected crossings eligible for retry and continue processing the batch.
- Price-alert buy links require the active mode, one valid asset id, exactly 500 cents and no Jar occurrence id. Duplicate parameters cannot fall through to the ordinary Buy path.

The freeze is December 14 at 12:00 WIB. Verify the pure rules, Worker cache, native widget and registered background task before integration review.
