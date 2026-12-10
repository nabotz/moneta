# T10 independent release review

Pi reviewed the merged product baseline `db854d5` and the documentation and screenshot delta `8561664` in `ctx_2f755f237a4b`. The reviewer passed the Demo judge path at source level. The [Genesis receipt addendum](../T12/genesis-receipt.md) covers code merged afterward. The [P0 wallet track](../T12/wallet-p0/README.md) covers the subsequent owner report and has a separate cross-provider review.

The baseline review covered the proxy middleware and identity association, vision provider and payload validation, photo privacy, Mainnet review and settlement guards, the zero-funds Demo signature, Jar and receipt persistence, ETF states, attribution and all six signed-release screenshots.

## Remaining evidence and risks

- The owner paused live Scan. Clean-install timing around 60 seconds and a physical Seeker or production-wallet pass remain open.
- The owner must approve the exact real Mainnet trade for the video. The store listing still needs its public links, contact, icon, banner and video, and the GitHub release follows G3.
- Worker rate limits are approximate under concurrency and fail open on KV errors. The per-IP scan quota is shared on common networks. [T11 security audit](../T11/README.md)
- The baseline stores the SDK authorization across clusters. The reported connection failure and disconnect are tracked as P0. The Mainnet path checks the chain at the RPC and the reviewed signer, and actual wallet behavior still needs the device pass.
- Other baseline source notes include conditional receipt attribution, unguarded buy-ledger JSON decode, catalog-only leverage checking in Buy, the proxy's issuer-control wording and the simulation path when RPC balance metadata is unavailable. The README health link and Jupiter privacy disclosure were updated in this batch. The app retains its mandated CoinGecko attribution wording.

The reviewer ran one filesystem-recursive filename search that lacked protected-path exclusions. It returned no output. The coordinator instructed the reviewer to continue with named paths in the pinned Git objects. The independent T11 audit used protected-path exclusions and emitted no matching values.
