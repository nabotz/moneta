# Moneta website surface redesign

Compare matching Chrome viewports from local builds with `Moneta Team`, `support@monetaown.xyz`, and the download pending. Before is local `main` at `a117ca2`. The desktop viewport is 1440 × 940 and mobile is 390 × 844.

| View | Desktop before | Desktop after | Mobile before | Mobile after |
| --- | --- | --- | --- | --- |
| Landing, header and hero | [Before](before-desktop-landing-hero.jpg) | [After](after-desktop-landing-hero.jpg) | [Before](before-mobile-landing-hero.jpg) | [After](after-mobile-landing-hero.jpg) |
| Landing, Android section | [Before](before-desktop-landing-android.jpg) | [After](after-desktop-landing-android.jpg) | [Before](before-mobile-landing-android.jpg) | [After](after-mobile-landing-android.jpg) |
| Privacy Policy | [Before](before-desktop-privacy.jpg) | [After](after-desktop-privacy.jpg) | [Before](before-mobile-privacy.jpg) | [After](after-mobile-privacy.jpg) |

## Anti-slop pre-flight

1. The hero pairs a real phone photo with the Moneta Android Scan screen. The peacock band marks where the reader can try that flow.
2. One accent, Moneta gold. One active photo scrim in the cinematic hero. Zero content card wrappers, bordered tints, or outlined pills across Home, Terms, and Privacy. The camera brackets and solid phone bezel belong to the product visual.
3. Checked visible copy for em dashes, middle dots, emojis, and all-caps labels. Uppercase remains for acronyms and the Apple ticker. Android navigation is a text link. Each section has at most one filled action.
4. Twelve axe scans reported zero WCAG A/AA violations across the three routes at desktop and mobile sizes in both motion settings. Standalone nav links, actions, selectors, and FAQ controls measured at least 44 CSS px. The gold fill against the pale page tests at 1.76:1, so the gold action sits on the dark hero.
5. At 25% scale the phone photo, app screen, and gold action still define the landing silhouette. The Android band reads as its own section, and the policies read as plain documents with a clear title and contents.

## Checks

| Action | Text against fill | Lowest measured fill against surface |
| --- | --- | --- |
| Gold tour action | 10.46:1 | 4.88:1 |
| Light Android download action | 12.15:1 | 12.15:1 |

Button boundaries were sampled from rendered pixels with the action hidden. The light download action was tested with a local sample URL. The screenshots use the current pending state. Title and secondary text on the peacock band measure 12.15:1 and 9.74:1 respectively.

- Built both pending and configured site output. Checked Home, Terms, and Privacy from 320 to 1440 CSS px with no horizontal overflow or broken same-page links.
- Exercised the cinematic tour, Android anchor, FAQ, and Privacy contents links. Checked keyboard skip navigation and rendered text contrast in all four cinematic scenes at 360, 390, and 1440 CSS px. With Reduced Motion enabled, the static hero shows only the saved Scan result, and the preview controls switch screenshots without a transition.
- JavaScript syntax checks and `git diff --check` passed. `npx vitest run packages/shared` passed all 24 tests across 3 files.
- No new dependencies. The owner reviews these screenshots before Claude redeploys.
