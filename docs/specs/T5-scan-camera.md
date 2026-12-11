# T5 — Camera, gallery and sample scan (Codex integration, Pi results UI)

## Goal

Turn a camera capture, gallery photo or bundled sample into catalog-matched results through T3. The [Seeker judge path](../WIN_PLAN.md) starts from the sample photo, opens a $5 Demo review, signs through MWA and shows the simulated purchase in Jar. The full path targets about 60 seconds from first launch with a compatible wallet installed.

## Owned paths

- **Codex integration** owns the native Scan routes in `apps/mobile/src/app/(tabs)/(scan)/**`, `features/scan/ui/scan-feature-entry.tsx`, the camera and image flow, `features/scan/data-access/**`, `features/scan/util/**`, and `apps/mobile/assets/scan/**`. Change manifests and the lockfile only after owner approval. Reuse `useScan()` and contract v1.
- **Pi results UI** owns `apps/mobile/src/features/scan/ui/scan-ui-results.tsx` and its result UI components named `scan-ui-result-*`. Build the results view with contract fixtures and no native dependency changes. The integration passes `photoUri`, `result: ScanResult`, `isSampleData`, `onOpenAsset(assetId)`, `onBuyDemo(assetId)` when available, and `onScanAgain()` to `ScanUiResults`. Keep navigation and requests in the integration lane.
- Evidence goes in `docs/evidence/T5/`. Keep the T3 proxy, T6 Buy, T7 Jar, T8 Explore and the shared contract outside both edit scopes.

## Steps

1. From the default Explore tab, users open Scan to access the camera. Offer camera, gallery and an immediately visible “Try a sample photo” action. Request camera permission when the user chooses camera. Handle permission denial, gallery cancellation and unavailable hardware while keeping gallery and sample accessible. Release the camera when leaving the tab. The proposed Expo modules are `expo-camera`, `expo-image-picker`, and `expo-image-manipulator`. Start native installation and a dev client rebuild only after the owner approves them.
2. Bundle the verified `data/eval/verified/phone-apple-01.jpg` sample with its Pang Kakit credit, Commons source URL and CC BY-SA 4.0 license. Use one preprocessing path for the three inputs. Normalize to JPEG, cap the long edge at 1,024 px and decoded bytes at `MAX_IMAGE_BYTES`, and submit only after a user action. Keep the processed image ephemeral. Avoid logging photo contents and sending metadata, including location. Provide a short Gemini privacy notice before upload.
3. Use the existing proxy client and validate the `ScanResponse` envelope through contract v1. Prevent duplicate calls, and prevent a late response from replacing a newer photo. Show the selected image, progress, retry, and actionable errors for bad input, offline, upstream and daily-limit cases. Keep fixture responses clearly labeled in sample-data builds. A user's photo must never display sample companies as if the proxy recognized them.
4. Render v2 results as the photo with ticker tags, followed by flat company rows with relation, reason and price where available. Respect reduced motion. Contract v1 returns no object coordinates, so keep tags anchored to the photo layout without implying detected locations. Show the provided theme fallback when there are no matched companies. Keep “Data by CoinGecko API” visible wherever market data appears. Follow [DESIGN.md](../DESIGN.md) and [ANTI_SLOP.md](../ANTI_SLOP.md).
5. Open T8 asset detail by catalog ID. In Demo, offer a direct $5 Buy review for an eligible result using `/buy` with `assetId` and `amountCents: '500'`. The app uses T6 eligibility and receipt handling, and Jar opens through the receipt. The path must work for the Apple sample without camera permission or wallet funds. No funds move during Demo.

## Done when (evidence in `docs/evidence/T5/`)

- Vitest covers input limits, failure, request replacement and route parameters. Mobile typecheck, lint and format pass. Document any approved packages and the reason for each.
- On Android, capture the camera flow, gallery flow, sample with tags, no-match and retry states, and the sample handoff to the $5 review. Show the MWA prompt and the holding in Jar on a zero-balance wallet. Record development checks separately from the timed signed-APK run in Phase 4.
- Confirm attribution, reduced motion, privacy copy and the anti-slop pre-flight. Report which checks used fixtures and which used the live Worker.

## Out of scope

Live object detection, persistent photo storage, new API fields, new wallet or Jar logic, and release signing.
