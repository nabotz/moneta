# Moneta website QA

The screenshots show the default local build with the public contact and APK link pending. The website uses the existing Android release screens as product previews.

- [Landing page desktop, 1440 px](desktop-landing.jpg)
- [Landing page mobile, 390 px](mobile-landing.jpg)
- [Terms desktop](desktop-terms.jpg)
- [Privacy desktop](desktop-privacy.jpg)

## Verification

```text
node apps/website/build.mjs
Built Moneta website in apps/website/dist
desktop /: HTTP 200, fits viewport, anchors valid, 0 axe violations
desktop /terms/: HTTP 200, fits viewport, anchors valid, 0 axe violations
desktop /privacy/: HTTP 200, fits viewport, anchors valid, 0 axe violations
mobile /: HTTP 200, fits viewport, anchors valid, 0 axe violations
mobile /terms/: HTTP 200, fits viewport, anchors valid, 0 axe violations
mobile /privacy/: HTTP 200, fits viewport, anchors valid, 0 axe violations
Keyboard walkthrough, FAQ, policy navigation, narrow layouts and console checks passed.
Configured URL, email and publisher render correctly. Non-HTTPS release URL rejected.
npx vitest run packages/shared
Test Files  3 passed (3)
Tests  24 passed (24)
```

Chrome also checked landing layout at 320, 360, 768 and 1,024 pixels. Playwright and axe were used from a temporary QA directory. The site adds zero project dependencies.

## Design pre-flight

- The hero shows the visual relationship between an everyday object and a saved scan in the real Android app. It remains legible at quarter scale.
- Solid peacock blue, pin gold used as a graphic accent, hairline grouping, and no gradients or decorative motion.
- Sentence case and plain action labels. No decorative badges. Navigation and interactive controls use at least 44 px targets, with visible keyboard focus. The automated scan reported no WCAG A or AA violations in its checked pages.

Public hosting, the publisher's final Terms and Privacy review, a public email address, and a public Android release link are pending.
