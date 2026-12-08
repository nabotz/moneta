# T1 — App shell + wallet (agent: Codex)

## Goal
The official template builds and runs on the Android emulator as **Moneta**, with our 3-tab navigation on mock data and a working **Mobile Wallet Adapter connect + sign** on devnet with Fake Wallet. This is the foundation every other app task builds on, and the first thing judges test.

## Owned paths
`apps/mobile/**`, `docs/evidence/T1/**`. Do not touch `packages/shared`, `apps/proxy`, `scripts`, `data`.

## Steps
1. Make the template build: `npm install` (repo root), then `npm run android --workspace @moneta/mobile`. Check the JDK Expo SDK 58 / RN 0.88 needs; Android Studio's bundled JBR is **JDK 25**. If Gradle rejects it, install the required JDK (e.g. `winget install Microsoft.OpenJDK.17` or `.21`) and point `JAVA_HOME` to it for the build. Set `ANDROID_HOME` to `%LOCALAPPDATA%\Android\Sdk` if missing. Write the exact steps you used into `apps/mobile/README-dev.md`.
2. Monorepo: make sure Metro resolves `@moneta/shared` (workspace package, TS source). Fix `metro.config.js` only if needed.
3. Navigation: replace the template's demo routes (wallet/activity/tools) with tabs **Scan** (centre), **Explore**, **Jar**. Keep `settings` (cluster + theme) reachable from a header icon. Keep the template's wallet feature code (connect, sign-and-send, `.skr` domain, Genesis Token check) — reuse it, don't delete it.
4. API client: `src/features/api/` with TanStack Query hooks for every route in `packages/shared/src/schemas.ts`. Base URL from `EXPO_PUBLIC_PROXY_URL` (not a secret). **If it's unset, return fixtures from `@moneta/shared/fixtures`** (mock mode) so screens work offline. Validate responses with the zod schemas. Send header `INSTALL_ID_HEADER` with a random UUID created on first launch and stored in MMKV.
5. Screens on mock data (simple, unstyled is fine — the design system lands later as `src/theme/`):
   - Scan: a big "Scan" button (camera comes in T5) + the last mock scan result list.
   - Explore: catalog list (symbol, name, price, 7d change, "Buyable on Solana" / "Not on Solana yet").
   - Jar: connect-wallet state; when connected, holdings from `/wallet/:address` (mock) and total value.
   - An `Attribution` component ("Data by CoinGecko API") on every data screen.
6. Wallet proof: default cluster **devnet**. With Fake Wallet installed on the emulator: connect, then sign-and-send the template's memo transaction (text: `Moneta T1 test`). Record the signature.
7. App identity is already set in `app.json` (name Moneta, package `app.moneta.own`) — keep it.

## Done when (evidence in your report)
- `tsc --noEmit` and `npm run lint:check` output for `@moneta/mobile`.
- Build log tail of a successful `npm run android`.
- Screenshots in `docs/evidence/T1/`: Scan, Explore, Jar, Fake Wallet approval, memo success.
- The devnet transaction signature (we'll open it on the explorer).
- JDK/SDK steps used; any new dependency + reason.
If the emulator isn't ready yet (owner is finishing Android Studio setup), do steps 1–5, build the debug APK, and report — then finish step 6 once the emulator exists.

## Out of scope
Camera, swaps, real proxy, styling/theme, notifications.
