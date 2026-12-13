# Floating tabs on Android

The 24 screenshots show the floating bar on the v4 token baseline (45b0fdc). The other lane's Explore and Jar redesigns are outside this build. The x86_64 development client ran on Android API 36 at 1080 × 2400 px and 420 dpi. It used the bundled sample catalog, the unopened camera and a disconnected Jar. At 200% text, Explore is scrolled to show the linked CoinGecko credit and company rows.

| Android navigation | Font scale | App theme | Explore | Scan | Jar |
| --- | --- | --- | --- | --- | --- |
| Gesture | 100% | Dark | [Explore](gesture-100-dark-explore.png) | [Scan](gesture-100-dark-scan.png) | [Jar](gesture-100-dark-jar.png) |
| Gesture | 100% | Light | [Explore](gesture-100-light-explore.png) | [Scan](gesture-100-light-scan.png) | [Jar](gesture-100-light-jar.png) |
| Gesture | 200% | Dark | [Explore](gesture-200-dark-explore.png) | [Scan](gesture-200-dark-scan.png) | [Jar](gesture-200-dark-jar.png) |
| Gesture | 200% | Light | [Explore](gesture-200-light-explore.png) | [Scan](gesture-200-light-scan.png) | [Jar](gesture-200-light-jar.png) |
| Three buttons | 100% | Dark | [Explore](three-button-100-dark-explore.png) | [Scan](three-button-100-dark-scan.png) | [Jar](three-button-100-dark-jar.png) |
| Three buttons | 100% | Light | [Explore](three-button-100-light-explore.png) | [Scan](three-button-100-light-scan.png) | [Jar](three-button-100-light-jar.png) |
| Three buttons | 200% | Dark | [Explore](three-button-200-dark-explore.png) | [Scan](three-button-200-dark-scan.png) | [Jar](three-button-200-dark-jar.png) |
| Three buttons | 200% | Light | [Explore](three-button-200-light-explore.png) | [Scan](three-button-200-light-scan.png) | [Jar](three-button-200-light-jar.png) |

## Checks

- The shared layout reserves the bar's height below the scrolling screens and fixed actions. The 218 × 62 dp bar sits 8 dp above the Android inset. The charcoal surface uses the dark value of `--moneta-dock` in both themes.
- Android UI Automator reported Explore, Scan and Jar as separate controls with exactly one selected on each capture. The 52 dp targets moved down 63 px when switching from three buttons to gestures. The selected disc uses the Jar ring, viewfinder and home shapes from the design study.
- The linked credit on Explore and Jar, the connect button, shutter, Gallery and sample action stayed clear. At 200% with three buttons, the Nvidia detail actions ended at y=2037 px. The bar began at y=2090 px. Back returned from detail to the list and from Scan and Jar to Explore.
- The icon contrast ratios are 10.9 to 1 on charcoal and 16.3 to 1 on the selected disc. The dock adds no gradient, accent, card or visible copy. The quarter-scale review preserved the three distinct glyphs and selected disc.
- The mobile suite passed 261 tests in 25 files. TypeScript, Expo lint, Prettier and the x86_64 debug assembly passed. Separate local checks exercised router Back handling, prevented presses and the 280 ms timing and reduced-motion branches with mocked animation hooks. The screenshots do not measure duration. TalkBack speech, live camera, connected wallet and signing were outside this check.
