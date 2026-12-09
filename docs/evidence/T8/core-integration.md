# T8 core integration check

The coordinator reviewed T8 core `4be9dd7` and follow-up `ddad625`. Follow-up code shares buyability labels with the catalog, puts attribution in the first list view, and wraps interpolated text in a React Native Text component. The 26 Explore core tests passed after applying the follow-up to core on the Phase 2a device test branch. The browser-free device pass is documented on the T8 task branch at `44ae042`.

The test branch combined T8 core and its code fixes with the existing T6 Buy and T7 Jar routes. On Android API 36, opening Nvidia from the fixture-backed native Explore stack and tapping **Buy NVDA** opened **Review demo buy** for Nvidia with the $5 default amount. [Screenshot](explore-to-demo-buy.png)

On the `main` merge candidate with T3 and T6, all 165 Vitest tests passed, including all 26 Explore core tests. Mobile typecheck, lint and format also passed.

Android evidence still lacks offline, leveraged-fund and missing-profile screens. Bundled fixtures do not exercise those cases. The policy review blocked launching Expo with the custom local QA proxy URL, so the integrated check used the documented fixture path. The live proxy catalog still needs recovery for live-data verification. The optional basket remains a separate commit.
