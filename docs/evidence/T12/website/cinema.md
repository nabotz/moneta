# Moneta cinematic walkthrough QA

- [12-second Chrome recording](cinema-preview.mp4)
- [Desktop Overview](cinema-desktop-overview.jpg)
- [Desktop Scan](cinema-desktop-scan.jpg)
- [Desktop Explore](cinema-desktop-explore.jpg)
- [Desktop Jar](cinema-desktop-jar.jpg)
- [Mobile Explore](cinema-mobile-explore.jpg)

The Web Animations API drives a single sequence from native page scroll. The sequence reframes the studio photo, sweeps the viewfinder, reveals the saved Scan results, marks Apple, turns the handset in perspective and transitions between the signed Android screenshots. The Explore and Jar chapters bring forward proportional crops from the original market and Demo receipt captures. The walkthrough buttons seek to each scene, and the Android link jumps to the install section.

## Verification

```text
Built Moneta website in apps/website/dist
Desktop Explore: 0 axe violations, fits viewport
Desktop: 3D poses, sweep, ticker, screen changes, receipt, sticky framing, reverse scroll, keyboard and bypass passed.
Mobile Explore: 0 axe violations, fits viewport
Mobile: direct scene navigation and the full scroll sequence passed.
Reduced Motion: 0 axe violations, fits viewport
Compact screen, Reduced Motion, static markup and console passed.
/ 200
/terms/ 200
/privacy/ 200
Test Files  3 passed (3)
Tests  24 passed (24)
```

Chrome was tested at 1440 × 940, 390 × 844 and 360 × 640. The page uses system Reduced Motion, with a static hero and working preview controls in that mode. The cinematic code adds zero project dependencies.

The pre-flight checked a single motion sequence tied to scanning and comparing an asset, one camera scrim, gold as the sole accent, and sentence-case labels. The four scene buttons have visible focus and at least 44 px targets. The stage was reviewed visually on desktop and on both mobile sizes.
