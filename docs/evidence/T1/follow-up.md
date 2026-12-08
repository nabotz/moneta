# T1 follow-up (F1, F5, F6)

Branch `nabotz/t1-follow-up`, base `main` at `e8282bb`. Scope: `apps/mobile/**` only. No dependency, lockfile or script change, no contract change.

## F1 — remove the unreachable wallet/tools screens

Deleted (5 screens + 2 hooks, 419 lines):

| Path | Why |
|---|---|
| `src/features/wallet/wallet-feature-entry.tsx` | No route or import. Only importer of `wallet-feature-connected`. |
| `src/features/wallet/wallet-feature-connected.tsx` | Only importer was `wallet-feature-entry`. Holds the dangling `./activity` link. |
| `src/features/wallet/wallet-feature-balance.tsx` | Only importer was `wallet-feature-connected`. |
| `src/features/wallet/wallet-feature-activity.tsx` | No route (deleted in T1) and no importer. |
| `src/features/tools/tools-feature-wallet-actions.tsx` | No route and no importer. |
| `src/features/wallet/data-access/use-get-balance.ts` | Screen-only hook; the only importer was `wallet-feature-balance`. |
| `src/features/wallet/data-access/use-get-transaction-signatures.ts` | Screen-only hook; the only importer was `wallet-feature-activity`. |

### Importer audit (before removal)

`git grep` over `apps/`, `packages/`, `scripts/` excluding `node_modules`:

```text
wallet-feature-entry      → no importers
wallet-feature-connected  → wallet-feature-entry.tsx only
wallet-feature-balance    → wallet-feature-connected.tsx only
wallet-feature-activity   → no importers
tools-feature-wallet-actions → no importers
useGetBalance             → wallet-feature-balance.tsx only
useGetTransactionSignatures → wallet-feature-activity.tsx only
```

After removal, the same audit reports no reference to any deleted identifier in `apps/`, `packages/` or `scripts/`.

### Kept, still wired

- `src/app/(tabs)/_layout.tsx`: Scan, Explore, Jar tab routes unchanged; Settings still in the header.
- `src/app/settings/{_layout,index,cluster}.tsx`: Settings and Cluster routes unchanged.
- `src/features/jar/ui/jar-feature-entry.tsx`: connect (`WalletUiConnectButton`), `WalletFeatureAccount` (disconnect + `.skr` + Seeker Genesis Token chip), the devnet-only `ToolsFeatureSignAndSendTransaction` memo card with `defaultText="Moneta T1 test"`.
- Reusable template actions kept: `tools-feature-sign-and-send-transaction`, `tools-feature-sign-in`, `tools-feature-sign-message`, `tools-feature-sign-transaction`, plus `tools/ui/*`, `wallet/ui/*`, `wallet/util/*` and `wallet/data-access/{use-get-primary-skr-domain,use-has-seeker-genesis-token,use-wallet-sign-in,use-wallet-sign-and-send-transaction}`.
- `WalletUiStatusAlert` (`wallet/ui/wallet-ui-status-alert.tsx`) is now unreferenced but is a generic template primitive, so it stays for T8/T5 rather than being deleted here.

## F5 — format the two manifests

```text
> F:/Hackathon/Longtail/node_modules/.bin/prettier.cmd --version
3.10.2
> F:/Hackathon/Longtail/node_modules/.bin/prettier.cmd --write apps/mobile/app.json apps/mobile/package.json
apps/mobile/app.json 28ms
apps/mobile/package.json 3ms (unchanged)
```

`app.json` had one change: `blockedPermissions` collapsed onto one line. `package.json` needed no change.

Parsed-JSON before/after equality, comparing `JSON.parse` output snapshot taken before the write against the file after it:

```text
app.json: parsed JSON equal = true
package.json: parsed JSON equal = true
```

Dependencies, `package-lock.json` and scripts are untouched: the diff for `package.json` is empty and the lockfile is not in the change set.

Whole-directory check:

```text
> F:/Hackathon/Longtail/node_modules/.bin/prettier.cmd --check .   (cwd apps/mobile)
Checking formatting...
All matched files use Prettier code style!
```

## F6 — replace the four middle-dot strings

String audit, before → after:

| File | Before | After |
|---|---|---|
| `explore/ui/explore-feature-entry.tsx:48` | `{item.symbol} · {item.name}` | `{item.name} ({item.symbol})` |
| `explore/ui/explore-feature-entry.tsx:51` | `{price} · {change}` (one line) | price and change on separate lines; change is a sentence |
| `scan/ui/scan-feature-entry.tsx:24` | `{company.symbol} · {company.name}` | `{company.name} ({company.symbol})` |
| `wallet/wallet-feature-account.tsx:63` | `` `${skrDomain} · ${ellipsify(...)}` `` | `` `${skrDomain} is the primary name for this wallet. The address is ${ellipsify(...)}.` `` |

Change copy, from the new `formatChange(change7d)` in `explore-feature-entry.tsx`:

| Input | Output |
|---|---|
| `2.1` | `Up 2.10% over the last 7 days` |
| `-4.2` | `Down 4.20% over the last 7 days` |
| `0` | `No change over the last 7 days` |
| `0.004` | `Up less than 0.01% over the last 7 days` |
| `-0.004` | `Down less than 0.01% over the last 7 days` |
| `12` | `Up 12.00% over the last 7 days` |

Positive, negative and zero are distinguished, and a magnitude that would round to `0.00%` is worded so a small move cannot read as no move. Verified by mirroring the function in a throwaway Node script (no test file added, no dependency added); the script also asserts the output contains no `·` or `—`.

Fallbacks preserved: `quote === null` still gives `Price unavailable` and `7-day change unavailable`; a wallet with no primary `.skr` name still shows the ellipsified address alone.

Preserved on the same screens: `Attribution` ("Data by CoinGecko API") on Explore, Scan results and Jar holdings; `Buyable on Solana` / `Not on Solana yet`; the leveraged ETF warning; the `Seeker verified` chip; mock-mode `Sample market data` / `Sample holdings` labels.

## Checks run in this worktree

Installed deps come from the shared `F:/Hackathon/Longtail/node_modules`. I linked it in as a temporary directory junction for the run and removed it afterwards; nothing was installed and no lockfile was written.

```text
> tsc --noEmit                       (apps/mobile)  exit 0
> expo lint          EXPO_NO_DOTENV=1 (apps/mobile)  exit 0
> prettier --check .                  (apps/mobile)  exit 0
> vitest run packages/shared                          Test Files 1 passed (1) / Tests 8 passed (8)
```

Anti-slop source checks (pre-flight item 3):

```text
grep -rn "·\|—" apps/mobile/src apps/mobile/app.json apps/mobile/package.json  → no matches
emoji / ALL-CAPS-label scan over apps/mobile/src (Node script)                 → no matches
```

## Not run here

- `expo export --platform android` (Metro resolution smoke test) fails in this worktree with `Unable to resolve "@babel/runtime/helpers/wrapAsyncGenerator"` from `readable-stream` via `react-native-quick-crypto`. It fails identically on the unmodified base commit, so it is an environment artifact of the shared `node_modules` and not caused by this change. The Android dev client build and runtime proof are with the coordinator.
- No emulator, no `expo prebuild`, no APK install, no `npm install`.

## Needs runtime proof

Screenshots of the three restyled screens are not in this branch: the worktree has no dev client or emulator. These still need an on-device look with Fake Wallet connected:

1. Explore rows read `Apple Inc. (AAPL)`, then the price line and the change sentence on their own lines, and long company names wrap without clipping.
2. Scan results read `Apple Inc. (AAPL)` above the `why` sentence.
3. Jar, connected: the account card shows the `.skr` sentence when the wallet has a primary name and the plain address when it does not; disconnect, the Seeker chip and the devnet memo card still work.
4. Jar and Settings navigation still work after the deletion (tab switch, header Settings icon, Cluster screen).
5. A `.skr` name longer than the card width does not overflow the `Card.Description`.

## Coordinator review and Android verification

Codex reviewed Pi's `2aa5b8a`. The seven removals have no remaining callers. Jar still mounts the template wallet actions and its devnet memo card. The mobile manifests retain their exact parsed values. Normalizing the main checkout's `package.json` from CRLF to LF leaves its Git content identical.

```text
Vitest at repo root      8 files passed, 115 tests passed
Mobile tsc --noEmit      exit 0
Mobile npm run lint:check  exit 0
Mobile npm run format:check  All matched files use Prettier code style!
```

Vitest and Expo ran with dotenv loading disabled. Metro bundled the staged patch from the main checkout using the existing T1 dev client on the API 36 emulator. The dependency junction in the isolated worktree produced asset paths across drives, so runtime verification used the main checkout.

- [Scan](follow-up-scan.png) displays three sample company labels and CoinGecko attribution.
- [Explore](follow-up-explore.png) displays company labels and separate price and change lines. Positive and negative copy is legible with the sample data, and attribution is visible.
- [Jar](follow-up-jar.png) displays the connected Fake Wallet, its shortened address, two holdings totaling $84.12, CoinGecko attribution and the devnet memo action. Settings and Cluster opened with Devnet still active.

The fixture renders use the existing T1 shell. The copy check found no middle dots, em dashes, decorative all-caps labels or emoji. D1 tracks the visual changes to the theme and layout. The Fake Wallet has no `.skr` name, so the named-account sentence and wrapping were reviewed in source. Wallet signing evidence remains in the [T1 report](README.md#wallet-signing).
