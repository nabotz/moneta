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
