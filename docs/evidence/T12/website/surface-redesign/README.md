# Moneta website review

Compare local Chrome builds with `Moneta Team`, `support@monetaown.xyz`, and the download pending. Before is local `main` at `a117ca2`. The owner approved the surface design in `cd268e8`. After includes that design, the phone story, and the social preview. The desktop viewport is 1440 × 940 and mobile is 390 × 844. The phone story crops show the full section at those widths.

| View | Desktop before | Desktop after | Mobile before | Mobile after |
| --- | --- | --- | --- | --- |
| Landing, header and hero | [Before](before-desktop-landing-hero.jpg) | [After](after-desktop-landing-hero.jpg) | [Before](before-mobile-landing-hero.jpg) | [After](after-mobile-landing-hero.jpg) |
| Landing, home screen and weekly save | [Before](before-desktop-phone-story.jpg) | [After](after-desktop-phone-story.jpg) | [Before](before-mobile-phone-story.jpg) | [After](after-mobile-phone-story.jpg) |
| Landing, Android section | [Before](before-desktop-landing-android.jpg) | [After](after-desktop-landing-android.jpg) | [Before](before-mobile-landing-android.jpg) | [After](after-mobile-landing-android.jpg) |
| Privacy Policy | [Before](before-desktop-privacy.jpg) | [After](after-desktop-privacy.jpg) | [Before](before-mobile-privacy.jpg) | [After](after-mobile-privacy.jpg) |
| Social preview | [Before](before-desktop-social-preview.jpg) | [After](after-desktop-social-preview.jpg) | [Before](before-mobile-social-preview.jpg) | [After](after-mobile-social-preview.jpg) |

The social previews are local renders from the built landing page metadata. Home, Terms, and Privacy all use the same banner and declare `summary_large_image`.

## Capture sources

| Landing image | Pre-final source | Visible credit and actions |
| --- | --- | --- |
| Scan entry | [Signed Scan entry](../../01-release-scan-entry.png) | Photo license and a neutral sample action. |
| Saved Apple Scan result | [T7 Dark saved scan](../../../T7/jar-ring/08-scan-demo-buy.png) | Powered by CoinGecko API and gold Review $5 demo buy of Apple. |
| Explore and market snapshot | [T13 Explore after the widget fix](../../../T13/widget-fixes/13-final-explore-100.png) | Powered by CoinGecko API above the company quotes. |
| Jar walkthrough and ring | [T7 Dark Jar](../../../T7/jar-ring/01-jar-dark.png) | Gold Save $5.25 now. The page links the credit next to the walkthrough and phone story. |
| Receipt summary | [T13 signed QA receipt](../../../T13/signed-f8f3054/qa/10-apple-demo-confirmed.png) | Simulated amount and the gold receipt rule. |
| 4 × 2 Moneta Jar widget | [T13 fixed Dark widget](../../../T13/widget-fixes/18-after-dark-100.png) | Powered by CoinGecko API and the native light Save now control. The image follows the actual rounded tile with transparent corners. |
| Current mix and After this save | [T14 Dark weekly review opened from the widget](../../../T14/04-widget-dark-100.png) | Powered by CoinGecko API and gold Review demo amount. |
| Social image | [Owner-selected Camera to company banner](../../../../release/assets/banner-proposals/01-camera-to-company.png) | Powered by CoinGecko API and the gold demo buy action in the phone. |

The example review shows a $5.25 reservation because the app uses the reserved amount in its heading. Every visible CoinGecko credit uses the current wording. In-app buy and save actions use gold. After the freeze, replace all on-page app captures and the image inside the banner with final signed APK captures.

## Anti-slop pre-flight

1. The hero pairs a real phone photo with the Moneta Android Scan screen. The phone story shows the actual launcher widget, Jar ring, and paired weekly mix. The social preview uses the same camera-to-company composition.
2. One accent, Moneta gold. One active photo scrim in the cinematic hero. Zero content card wrappers, bordered tints, or outlined pills across Home, Terms, and Privacy. The phone story uses two rows with a hairline rule. The weekly images share a top edge and height at desktop width and stack at mobile width.
3. Checked visible copy for em dashes, middle dots, emojis, and all-caps labels. Uppercase remains for acronyms and the Apple ticker. Android navigation is a text link. Each section has at most one filled action.
4. Twelve axe scans reported zero WCAG A/AA violations across the three routes at desktop and mobile sizes in both motion settings. Standalone nav links, actions, selectors, and FAQ controls measured at least 44 CSS px. The gold fill against the pale page tests at 1.76:1, so the gold action sits on the dark hero.
5. At 25% scale the phone photo, app screen, and gold action still define the landing silhouette. The widget, split ring, and paired rails are distinguishable, and the banner retains the headline, photo and Android screen.

## Checks

| Action | Text against fill | Lowest measured fill against surface |
| --- | --- | --- |
| Gold tour action | 10.46:1 | 4.88:1 |
| Light Android download action | 12.15:1 | 12.15:1 |

Button boundaries were sampled from rendered pixels with the action hidden. The light download action was tested with a local sample URL. The screenshots use the current pending state. Title and secondary text on the peacock band measure 12.15:1 and 9.74:1 respectively.

- Built both pending and configured site output. Checked Home, Terms, and Privacy from 320 to 1440 CSS px with no horizontal overflow or broken same-page links.
- Exercised the cinematic tour, Android anchor, FAQ, and Privacy contents links. Checked keyboard skip navigation and rendered text contrast in all four cinematic scenes at 360, 390, and 1440 CSS px. With Reduced Motion enabled, the static hero shows only the saved Scan result, and the preview controls switch screenshots without a transition.
- The phone story passed desktop and mobile section-level axe scans. Chrome decoded every landing capture and matched its intrinsic dimensions to the markup. The weekly captures measured equal height with the same top edge on desktop and the same left edge when stacked on mobile. A pixel check verified that the widget has four transparent corners and an opaque tile face. Copy was checked against the Android widget size and deep link, the on-device price alert scheduling and limits, and the Jar and Buy review code.
- All three pages emitted the expected absolute `og:image`, 1200 × 600 dimensions, alt text, and X card tags. The local asset response was `image/png` and byte-identical to the approved banner.
- JavaScript syntax checks and `git diff --check` passed. `npx vitest run packages/shared` passed all 24 tests across 3 files.
- No new dependencies. The owner reviews these screenshots before Claude redeploys.
