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

## Phone story alignment

These captures compare the deployed phone-story layout, reproduced from `9c59e63`, with the follow-up. They show the full section at 1440 and 390 CSS px using local builds with `Moneta Team` and `support@monetaown.xyz`.

| Width | Before | After |
| --- | --- | --- |
| 1440 px | [Desktop before](before-desktop-phone-story-alignment.jpg) | [Desktop after](after-desktop-phone-story-alignment.jpg) |
| 390 px | [Mobile before](before-mobile-phone-story-alignment.jpg) | [Mobile after](after-mobile-phone-story-alignment.jpg) |

Chrome checked widths from 320 to 1440 CSS px. At 1440 px, the title-to-media offset is 0 px for both rows. The shared media edges also match at 390 px, where the copy and images stack. Rule padding measures 44 px per side on desktop and 24 px per side on mobile. All four phone frames share the same dimensions and radius at each width. The section passed axe A/AA checks at both review widths.

The first row pairs the launcher screen with an expanded price-move notification. The second pairs Jar with the weekly buy review. Both use equal two-column grids on desktop and stack on narrow screens. The website build with `--publisher "Moneta Team" --support-email support@monetaown.xyz` passed.

## Capture sources

| Asset | Used in | Source and visible details |
| --- | --- | --- |
| `studio-phone.webp` | Home hero | Editorial still life generated for the site. [Image prompt](../../../../../apps/website/README.md#design-references-and-assets) |
| `scan-entry.webp` | Home hero Overview | Dark v3 Scan at default Android text size with the gold viewfinder, current privacy line, Gallery and Try a sample photo. [Android capture](android-dark-scan-entry.png) |
| `scan.webp` | Home hero Scan and static preview | Powered by CoinGecko API and gold Review $5 demo buy of Apple. [T7 Dark saved Scan](../../../T7/jar-ring/08-scan-demo-buy.png) |
| `explore.webp` | Home hero Explore and static preview | Dark Explore with sparklines and Powered by CoinGecko API above the company list. [T13 Explore](../../../T13/widget-fixes/13-final-explore-100.png) |
| `market-detail.webp` | Home hero Explore callout | Crop of company quotes and Powered by CoinGecko API from the same Explore screen. [T13 Explore](../../../T13/widget-fixes/13-final-explore-100.png) |
| `jar.webp` | Home hero Jar and static preview | Dark Jar with both holdings, the mix ring and gold Save $5.25 now. [T7 Dark Jar](../../../T7/jar-ring/01-jar-dark.png) |
| `receipt.webp` | Home hero Jar callout | Dark Demo confirmation summary with the simulated amount and gold receipt rule. [T13 signed QA receipt](../../../T13/signed-f8f3054/qa/10-apple-demo-confirmed.png) |
| `widget-next-save.webp` | Home phone story | Full-width two-quote launcher at 100% text with Weekly save on Wednesday, $5.25 into Apple stock, gold Save now and the CoinGecko timestamp. Source `14eda19:docs/evidence/T13/widget-fixes/31-weekly-save-full-width-100.png`. |
| `price-move-notification.webp` | Home phone story | Expanded Android notification for a Tesla price move, shown with the original notification subtitle. [T13 price alert](../../../T13/alert-down.png) |
| `jar-ring.webp` | Home phone story | Dark Jar at 100% text with its screen heading, ring, gold Save $5.00 now and Your mix. Source `ab3a705:docs/evidence/T14/ui-polish/after-jar-dark-100.png`. |
| `weekly-save-mix.webp` | Home phone story | Dark weekly review at 100% text with the Review demo buy heading, Current mix and After this save rails with gold target ticks, and gold Review demo amount. Source `ab3a705:docs/evidence/T14/ui-polish/after-buy-dark-100.png`. |
| `moneta-icon.png` | Header, footer and favicon on Home, Terms and Privacy | The approved Argus brand mark. [Source icon](../../../../release/assets/moneta-icon-512.png) |
| `camera-to-company.png` | Social preview on Home, Terms and Privacy | Native 1200 × 600 banner with Powered by CoinGecko API and the gold demo buy action in the phone. [Selected banner](../../../../release/assets/banner-proposals/01-camera-to-company.png) |

The Scan entry was captured from the current app source on an isolated Android API 36 emulator at 100% text in Dark. Only the Scan tab was opened. The website crop keeps the viewfinder, current disclosure and both actions in the visible phone area. Current in-app buy and save actions use gold. The launcher uses its approved “Source: CoinGecko” footer, and the archived notification shows the original “Prices by CoinGecko” subtitle. After the freeze, replace all on-page app captures and the image inside the banner with final signed APK captures.

## Anti-slop pre-flight

1. The hero pairs a real phone photo with the Moneta Android Scan screen. The phone story shows the launcher widget, a price alert, the Jar ring, and the weekly mix comparison. The social preview uses the same camera-to-company composition.
2. One accent, Moneta gold. One active photo scrim in the cinematic hero. Zero content card wrappers, bordered tints, or outlined pills across Home, Terms, and Privacy. The phone story uses two rows with a hairline rule. On desktop, each heading aligns to the top of its media. Both image groups share outer edges at all widths and stack on narrow screens.
3. Checked visible copy for em dashes, middle dots, emojis, and all-caps labels. Uppercase remains for acronyms and the Apple ticker. Android navigation is a text link. Each section has at most one filled action.
4. Twelve axe scans reported zero WCAG A/AA violations across the three routes at desktop and mobile sizes in both motion settings. Standalone nav links, actions, selectors, and FAQ controls measured at least 44 CSS px. The gold fill against the pale page tests at 1.76:1, so the gold action sits on the dark hero.
5. At 25% scale the phone photo, gold Scan viewfinder, and gold tour action define the landing silhouette. The hero headline has wider word breaks at its existing type size. The widget, split ring, and paired rails remain distinguishable, and the banner retains the headline, photo and Android screen.

## Checks

| Action | Text against fill | Lowest measured fill against surface |
| --- | --- | --- |
| Gold tour action | 10.46:1 | 4.88:1 |
| Light Android download action | 12.15:1 | 12.15:1 |

Button boundaries were sampled from rendered pixels with the action hidden. The light download action was tested with a local sample URL. The screenshots use the current pending state. Title and secondary text on the peacock band measure 12.15:1 and 9.74:1 respectively.

- Built both pending and configured site output. Checked Home, Terms, and Privacy from 320 to 1440 CSS px with no horizontal overflow or broken same-page links.
- Exercised the cinematic tour, Android anchor, FAQ, and Privacy contents links. Checked keyboard skip navigation and rendered text contrast in all four cinematic scenes at 360, 390, and 1440 CSS px. With Reduced Motion enabled, the static hero shows only the saved Scan result, and the preview controls switch screenshots without a transition.
- Verified that the rendered Overview uses the Dark Scan capture at desktop and mobile widths. The measured space between “Own” and “what” increased from 15.36 to 25.33 CSS px at 1440 px and from 6.95 to 11.44 CSS px at 390 px. The font size stayed the same.
- The phone story passed desktop and mobile section-level axe scans. Chrome decoded all four phone-story images and verified their dimensions. The pairs share a top edge on desktop and a left edge when stacked on mobile. Copy was checked against the Android widget size and deep link, the on-device price alert scheduling and limits, and the Jar and Buy review code.
- All three pages emitted the expected absolute `og:image`, 1200 × 600 dimensions, alt text, and X card tags. The local asset response was `image/png` and byte-identical to the approved banner.
- JavaScript syntax checks and `git diff --check` passed. `npx vitest run packages/shared` passed all 24 tests across 3 files.
- No new dependencies.

## Production deployment

The owner approved the combined website from `42eaf82` on 13 December 2026. That source is included in `main` at `47b571d`. The build uses Moneta Team and `support@monetaown.xyz` with the Android download pending. The first rollout used the app captures in the original review set.

The initial rollout `14b2e2d5-435e-48f1-a6e1-61b36ec2e83b` served a Cloudflare Web Analytics script on the custom domains. The Privacy Policy says the website has no analytics scripts. The build now includes the static `_headers` file and serves Home, Terms and Privacy with `Cache-Control: public, max-age=0, must-revalidate, no-transform`. The three pages and eighteen assets are byte-identical to the approved build. [Cloudflare Web Analytics setup](https://developers.cloudflare.com/web-analytics/get-started/) [Workers static asset headers](https://developers.cloudflare.com/workers/static-assets/headers/)

The `moneta-long-tail` Worker serves 100% of traffic on version `df1470ee-ee0e-4f72-a57e-d9da7b27e6f2`. All nine HTML responses matched the approved build, including the apex canonical and social metadata, and carried the `no-transform` directive. The checks also matched the Dark Scan capture and 1200 × 600 banner on all hosts. [Home](https://monetaown.xyz/) [Terms](https://monetaown.xyz/terms/) [Privacy](https://monetaown.xyz/privacy/)

```text
node --check apps/website/build.mjs          passed
node --check apps/website/static/cinema.js   passed
node --check apps/website/static/preview.js  passed
git diff --check                             passed
wrangler deploy --dry-run                    passed
vitest run packages/shared                   3 files passed, 24 tests passed
monetaown.xyz                                21 HTTP 200, SHA-256 matched
www.monetaown.xyz                             5 HTTP 200, SHA-256 matched
moneta-long-tail.kelavosy.workers.dev          5 HTTP 200, SHA-256 matched
Missing path and /_headers                   HTTP 404
```

Claude replaced the price-move notification on 13 Dec after the worker's last capture. The new image comes from [a clean Dark capture](../../../T13/alert-down-dark-full.png) with only the Moneta alert visible, cropped below the status bar and scaled to 720 × 1528 like the widget frame. Claude regenerated the desktop after capture with headless Chrome at 1440 px. The mobile after capture predates the swap; only the notification image changed, and the layout is the same.

Claude deployed `e5196b7` to `monetaown.xyz` and `www.monetaown.xyz` as Worker version `149cd5ab-aa3e-4a87-88a7-1335179fde9b`, with owner approval given in advance. The build used publisher Moneta Team and `support@monetaown.xyz`. Live checks returned HTTP 200 for the home page, both hosts, Terms, Privacy and both phone-story images. Terms and Privacy name Moneta Team, and no analytics beacon appears in the page.
