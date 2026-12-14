# Lane B visual evidence

Captured on emulator-5582 (1080 × 2400 physical pixels, 420 dpi) with the installed native dev client. The 100% and 200% files are full-device screenshots; font scale was set to 1.0 and 2.0 respectively. Light and Dark were selected in Settings. Navigation was reset to gesture mode at the end.

## Screenshots

| Screen                  | Dark 100%                          | Dark 200%                          | Light 100%                          | Light 200%                          | Side-by-side reference                      |
| ----------------------- | ---------------------------------- | ---------------------------------- | ----------------------------------- | ----------------------------------- | ------------------------------------------- |
| Scan camera             | [PNG](scan-camera-dark-100.png)    | [PNG](scan-camera-dark-200.png)    | [PNG](scan-camera-light-100.png)    | [PNG](scan-camera-light-200.png)    | [Comparison](scan-camera-comparison.png)    |
| Scan results            | [PNG](scan-results-dark-100.png)   | [PNG](scan-results-dark-200.png)   | [PNG](scan-results-light-100.png)   | [PNG](scan-results-light-200.png)   | [Comparison](scan-results-comparison.png)   |
| Company detail (Nvidia) | [PNG](company-detail-dark-100.png) | [PNG](company-detail-dark-200.png) | [PNG](company-detail-light-100.png) | [PNG](company-detail-light-200.png) | [Comparison](company-detail-comparison.png) |
| ETF detail (QQQ)        | [PNG](etf-detail-dark-100.png)     | [PNG](etf-detail-dark-200.png)     | [PNG](etf-detail-light-100.png)     | [PNG](etf-detail-light-200.png)     | [Comparison](etf-detail-comparison.png)     |
| Search (Nvidia query)   | [PNG](search-dark-100.png)         | [PNG](search-dark-200.png)         | [PNG](search-light-100.png)         | [PNG](search-light-200.png)         | [Comparison](search-comparison.png)         |

The earlier comparison sheets were rejected: their left panels are prior app screenshots, not the approved `docs/design/v4/balance-discovery.png` mockup. They are retained only as historical artifacts and are not visual proof. The current code pass corrected the reported Scan and detail layout points without using the emulator. The approved-reference comparison sheets and valid theme/font-scale captures must be regenerated after the coordinator confirms the shared emulator is available.

## Deliberate and environment differences

- The camera capture uses the emulator's live camera path. The virtual camera did not show a usable preview, so the scan camera screenshot does not reproduce the iPhone sample image pictured in the design reference. Scan results use the bundled sample photo, with sample-data labeling retained.
- Search is the dedicated native search route and uses local catalog fixtures. Its active category follows the filter selected during capture; category filters remain available in the native route.
- Company detail and ETF screenshots use fixture prices and profile data, not live quotes. Nvidia chart data is the contract fixture; QQQ has no fixture history, so its unavailable-chart state is preserved rather than inventing data.
- Native status/navigation bars and the installed development build remain visible. The design prototype omits some of that Android chrome.
- No emulator was used for this code revision. Previously captured emulator files remain an unverified, rejected set and do not establish mockup fidelity. No clear visual mismatch has been rechecked on-device in this pass.

The shared device was restored to Dark mode, font scale 1.0 and gesture navigation after capture. The lane-owned Metro process was stopped before releasing the emulator lock.

## Verification

The preceding lane verification remains applicable: 473 tests across 40 files, mobile TypeScript check, Expo lint, and Prettier format check passed. This evidence-only session did not modify app code and did not rerun those checks.

## Capture limitation

This is partial evidence, not a completed visual QA signoff. Several captures made during rapid coordinate-based navigation landed on an unrelated search filter or the Android Messaging activity. In particular, `company-detail-light-100.png`, `company-detail-light-200.png`, and `search-light-100.png` are invalid for their filenames. Other 200% captures were not individually inspected in this pass and must not be treated as verified until reviewed and recaptured as needed. The comparison sheets are collages at native dimensions, but their right-hand captures inherit these limitations. The emulator's camera preview was unavailable, as noted above. No app mismatch was confidently confirmed and changed.

The user requested complete per-screen side-by-side proof in all theme/font-scale combinations. That remains outstanding. Do not present this folder as meeting that requirement until invalid captures are replaced and every image is checked against the route named in its filename.
