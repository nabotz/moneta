# Moneta website

Static product site for Moneta's native Android app. The generated site has a landing page, `/terms/` and `/privacy/`. It runs on a static HTTPS host without a server runtime or installed packages.

The canonical public origin is [https://monetaown.xyz](https://monetaown.xyz). Each page emits its own absolute canonical and Open Graph URL. Navigation and assets resolve on the host serving the page, including [www](https://www.monetaown.xyz), the [Workers fallback](https://moneta-long-tail.kelavosy.workers.dev) and local previews.

## Build and preview

Run from the repository root with Node 24 and Python 3. Python is only used here for the preview server.

```sh
node apps/website/build.mjs
python -m http.server 4173 --bind 127.0.0.1 --directory apps/website/dist
```

Open `http://127.0.0.1:4173`. The build copies the existing Moneta icon and licensed Geist font from the repository. It also copies the selected [Camera to company banner](../../docs/release/assets/banner-proposals/01-camera-to-company.png) to `dist/assets/camera-to-company.png`. Home, Terms, and Privacy use that 1200 × 600 PNG for their social cards with an absolute apex URL. Only deploy the generated `dist` directory.

The landing page uses named slots for the signed v4 emulator captures in `C:/Users/nabotz/moneta-release/screenshots-emu/`. The source screenshots are 1080 × 2400 PNGs with the 9:41 status bar and current app data. Keep that status bar visible when preparing replacements. Do not add invented or generated screenshots. The existing phone frames, radii, and alignment remain unchanged.

| Slot | WebP file | v4 source | Output size |
| --- | --- | --- | --- |
| Hero overview | `static/assets/scan-entry.webp` | `01-intro.png` | 672 × 1195 |
| Hero scan and walkthrough scan | `static/assets/scan.webp` | `03-scan-results.png` | 672 × 1195 |
| Hero and walkthrough Explore | `static/assets/explore.webp` | `02-explore.png` | 672 × 1195 |
| Hero and walkthrough Jar | `static/assets/jar.webp` | `07-jar.png` | 672 × 1195 |
| Widget image slot | `static/assets/widget-next-save.webp` | `04-company-detail.png` | 720 × 1528 |
| Phone story price alert | `static/assets/price-move-notification.webp` | Existing capture retained | 720 × 1528 |
| Weekly-save Jar | `static/assets/jar-ring.webp` | `07-jar.png` | 720 × 1528 |
| Weekly-save review | `static/assets/weekly-save-mix.webp` | `05b-buy-review-skr.png` | 720 × 1528 |

The v4 widget is charcoal, but the supplied set has no widget capture. The widget image slot temporarily shows `04-company-detail.png`; the notification frame remains alongside it. The weekly review uses the SKR variant. The `studio-phone.webp` editorial hero background and the 1200 × 600 social banner remain unchanged.

Keep the social banner at 1200 × 600 for its declared dimensions. [Screenshot sources and review](../../docs/evidence/T12/website/surface-redesign/README.md#capture-sources)

To preview the publisher, support address and release values locally, pass the public values below. `--out-dir` overrides the destination for a separate build.

```sh
node apps/website/build.mjs --publisher "Moneta Team" --support-email support@monetaown.xyz --apk-arm64-url "https://example.com/moneta-arm64-v8a.apk" --apk-universal-url "https://example.com/moneta-universal.apk" --apk-arm64-sha256 "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef" --apk-universal-sha256 "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef" --apk-arm64-size "86 MB" --apk-universal-size "92 MB" --video-url "https://www.youtube.com/watch?v=abcdefghijk" --github-url "https://github.com/monetaown/moneta"
```

The legal pages default to `Moneta Team`. If a release, video or GitHub URL is omitted, the site shows a short pending state or renders that link only when its flag is present. The dApp Store listing requires public HTTPS policy links and working contact details. [Submission guide](https://docs.solanamobile.com/dapp-store/submit-new-app)

## Cloudflare Workers release

The production site is the **`moneta-long-tail`** Worker with Static Assets. The [checked-in Wrangler config](wrangler.jsonc) serves `./dist` relative to this directory. It uses directory indexes at `/`, `/terms/` and `/privacy/`, and returns 404 for missing assets. [Static Assets configuration](https://developers.cloudflare.com/workers/static-assets/binding/) [HTML routing](https://developers.cloudflare.com/workers/static-assets/routing/advanced/html-handling/)

Claude's initial deployment from `1499f43` is Worker version `ef4c668f-fce8-4cb8-a0ed-2b2cd873097d`. It used `Moneta Team` and `support@monetaown.xyz` and displays the pending download state. Read-only checks on 13 December 2026 returned HTTP 200 for the three pages on the apex, `www` and the `workers.dev` fallback, with all canonical and Open Graph URLs pointing at the apex.

### Owner-approved updates

Get owner approval before each production deployment. From the repository root, build with the final public HTTPS URLs, file sizes, and SHA-256 values. Until release values are available, omit their flags to retain the pending states. Supply the published YouTube URL and GitHub repository URL when those are ready.


From the repository root, use the Cloudflare account that hosts `moneta-long-tail`. The explicit config path targets the website Worker and keeps the API Worker separate. [Workers deploy command](https://developers.cloudflare.com/workers/wrangler/commands/workers/#wrangler-deploy)

```sh
npx wrangler deploy --config apps/website/wrangler.jsonc
```

### Custom domains and verification

The Worker has Custom Domain routes for both `monetaown.xyz` and `www.monetaown.xyz`. Both serve the site directly over HTTPS. Cloudflare manages the DNS records and edge certificates for these routes. Keep `workers_dev: true` for the public fallback. [Worker Custom Domains](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/) [workers.dev configuration](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/)

After an approved deployment, check `/`, `/terms/` and `/privacy/` on all three hosts. Confirm the metadata points to the corresponding apex URL, the policies show `Moneta Team`, the support link uses `support@monetaown.xyz` and the download state matches APK availability. Use the apex links in the [listing kit](../../docs/release/dapp-store-kit.md) and [Superteam submission](../../docs/release/superteam-submission.md).

### Support email routing

After the owner approves the setup and the zone is active, open **Compute → Email Service → Email Routing** and onboard `monetaown.xyz`. Review the mail records Cloudflare will add. Add the owner's destination inbox under **Destination Addresses** and verify it using Cloudflare's email. [Cloudflare Email Routing setup](https://developers.cloudflare.com/email-service/get-started/route-emails/)

Under **Routing Rules**, create `support` on `monetaown.xyz`, choose **Send to an email**, and select the verified destination inbox. Keep that inbox address private. Test `support@monetaown.xyz` by sending from a separate mailbox and confirming forwarding. Email Routing handles inbound forwarding. If replies need to come from `support@monetaown.xyz`, configure an outbound sender separately. [Email routing rules](https://developers.cloudflare.com/email-service/configuration/email-routing-addresses/)

## Design references and assets

- [Google Lens](https://search.google/ways-to-search/lens/) uses the camera action to explain the product. [Cash App Stocks](https://cash.app/stocks) shows the product UI next to plain-language investing steps. [xStocks](https://xstocks.com/) provides a reference for distinguishing tokens from their underlying assets.
- The fixed visual in [The Pudding's scrollytelling example](https://pudding.cool/process/scrollytelling-sticky/) inspired the single pinned hero. Native scroll moves through Overview, Scan, Explore and Jar. Browser keyframes synchronize photo framing, the scan sweep, phone perspective, real screenshots and the market and receipt callouts. The scene buttons seek the same sequence.
- Reduced Motion, short viewports and browsers without the Web Animations API use the static hero and selectable previews. [Motion accessibility guidance](https://webkit.org/blog/7551/responsive-design-for-motion/) and [cinematic QA](../../docs/evidence/T12/website/cinema.md)
- The landing page uses Moneta's peacock blue and pin gold, its Geist typeface and its original Argus icon. The [capture audit](../../docs/evidence/T12/website/surface-redesign/README.md#capture-sources) lists the Android evidence behind each preview. The scan preview contains [Pang Kakit's iPhone photo](https://commons.wikimedia.org/wiki/File:Iphone_back.jpg) under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0).
- The editorial image in `static/assets/studio-phone.webp` was made with the built-in ImageGen tool from the prompt below.

> Use case: photorealistic-natural. Asset: photographic hero background, landscape 3:2, for Moneta, a camera-first Android application. Create a premium editorial still-life photograph of one muted burnished copper/rose-gold smartphone, backside and triple camera assembly visible with its three dark glass lenses and subtle metallic rims. The phone lies back-side up on a deep peacock-blue studio surface and is positioned primarily in the LEFT half of the composition, roughly x=32% y=52%; its camera bump is near the top-middle-left and its bottom part extends diagonally toward the bottom-left. Keep the right half fairly simple in a dark peacock hue, to leave room for a separate real device screenshot which will be added later in HTML. Real afternoon directional light from upper left, diagonal soft edged shadows, lightly textured matte studio surface, copper anodized metal and edge reflections. Dark peacock (#0b3742) and muted copper, not orange, restrained product photography with believable camera geometry, suitable for a polished editorial brand page. No writing, no marks, no readable logo, no other device, no hands, no graphic overlay, no text, no watermarks.
