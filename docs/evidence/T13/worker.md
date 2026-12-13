# Pulse and logo Worker verification

Claude passed the request-local /pulse changes at `87081d9` and the logo follow-up at `400033a`. The owner authorized deployment after that review. The active Worker version is `1b8c7ca3-dbf0-4112-85f5-9e0a777752d2`.

| Live probe | Result |
|---|---|
| /health | HTTP 200, proxy 0.1.0 and contract 1.0.0 |
| /pulse with Apple, Nvidia and an unknown id | Apple and Nvidia returned USD quotes with the source times. The unknown id was omitted. |
| /catalog | 1,092 entries, 52 logo paths |
| Apple's logo, first request | HTTP 200, image/png, 3,873 bytes, public max-age 604800 |
| Apple's logo, second request | HTTP 200 with identical bytes, CF-Cache-Status HIT and Age 2 |

The first deployment served /pulse successfully, but the four sampled logos returned 404. Workerd reproduced the underlying fetch error locally. With the current compatibility flags, it rejects the `error` redirect mode before making the request. The fix uses `manual` so the Worker can reject a 3xx without fetching its destination. The CDN origin, raster allowlist, timeout and size limits remain in effect. Both endpoints use the edge cache and make no standard quota KV writes.

The reviewed source was deployed from an isolated archive of tracked files. The verification used the public market endpoints and no live Scan calls.

## Deploy of 13 December 2026: hedged Scan and SKR price

Owner-approved combined deploy from `9ec2e40` (hedged Scan recognition with the deterministic no-match fix, the recognition cache and the `/prices/skr` route). Cross-provider reviews: Claude and Pi passed the Scan change, Claude passed the SKR route. The full suite passed 419 of 419 twice and `wrangler deploy --dry-run` was clean before deployment from a tracked checkout with no local env files.

- Previous version: `1b8c7ca3-dbf0-4112-85f5-9e0a777752d2`, kept as the rollback target.
- New version: `fd07def0-beb8-4dc0-b4d0-41eb3a93ea44`.
- Post-deploy checks, all HTTP 200: `/health`; `/catalog` with 1,092 assets; `/pulse` with Apple and Nvidia; an Apple-adjacent logo as `image/png`; `/.well-known/assetlinks.json` with the release certificate `FA:40…C6:36`; `/prices/skr` with a CoinGecko price 15 seconds old. No live `/scan` call was made.

Pi's non-blocking notes are accepted for now: `c.executionCtx` throws only in runtimes without an execution context, Gemma also starts after non-timeout Gemini failures, and the 150 ms cache lookup is bounded by the deadline rather than the response reserve.
