# Moneta v3 foundation

The first v3 pass adds the owner-approved palette, Geist and an accessible segmented control used by Explore categories and chart ranges. Android keeps its native tab navigation with a transparent ripple and the platform indicator disabled.

- `expo-haptics` 58.0.8 provides selection feedback for the approved controls. The existing dev client verified the control paths and can render them without the optional native module. Physical haptic feedback still needs a native build and device check.
- Geist is bundled under `apps/mobile/assets/fonts` with its SIL Open Font License. The unchanged variable TTF comes from [Google Fonts revision 0d11d80](https://github.com/google/fonts/tree/0d11d80dc5c949c0c8e6157fd18d79d6f786c334/ofl/geist), SHA-256 `73894e0448cae90a92b6c2f8732b7bb9acb7b94c418bff559dad4a18e1de9659`.
- Android API 36 rendered the dark and light palettes on the existing T1 dev client. An Explore category tap switched to ETFs and changing the theme preserved that selection. [Dark](v3-foundation-explore-dark.png) and [Light](v3-foundation-explore-light.png)
- An Android font preview rendered the same text in Geist 400, 500, 600 and 700. The four lines had distinct glyph widths and 11,636, 14,030, 16,190 and 18,533 bright glyph pixels respectively. The temporary preview code was removed. [Weight check](v3-geist-weight-ladder.png)
- Vitest passed 24 files and 330 tests. Mobile typecheck, Expo lint and formatting passed.

The segmented control's active dot and accessible selected state identify the selection alongside color. All three segments retain equal-width, 48 dp targets and use the app's only accent. Reanimated skips the indicator slide when Reduce Motion is enabled. The preview includes the existing Explore list and footer, whose v3 layouts are later passes.
