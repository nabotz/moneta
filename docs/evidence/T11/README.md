# T11 pre-publication security check

December 10, 2026. Orca dispatch `ctx_cc7386658e84` audited baseline `db854d5` across all 259 reachable commits from 143 local refs, comprising 2,000 distinct blobs. The audit checked protected filenames from tree metadata and reported pattern matches without emitting matched values. No prohibited paths or credential findings remained. The scanner classified 11 public header strings, 407 identifiers and one public token address that resembled the key pattern. No tool was installed.

Both signed APKs from `de3a51e` matched the archived file hashes and the published v2 signer certificate. The scan covered 2,717 archive entries across both APKs and found zero API key names or key-material indicators. [APK verification](../T12/README.md#replacement-apks-december-10)

All 118 dotenv-disabled proxy and contract tests passed, and proxy TypeScript passed. Mocked KV checks rejected scan request 31 and other request 301, exercised the UTC rollover, and verified HTTP 429 across all six data endpoints. No live scan was sent. The counters use separate read and write operations and fail open on KV errors. The Worker applies per-install and per-IP limits but has no aggregate upstream request budget.

Continue to verify the exact APK selected for publication. The live first-install run and production-wallet or physical Seeker checks have separate evidence requirements. [Pre-publication checklist](../../release/android-apk.md#pre-publication-key-check)
