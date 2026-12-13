# Moneta website

Static product site for Moneta's native Android app. The generated site has a landing page, `/terms/` and `/privacy/`. It runs on a static HTTPS host without a server runtime or installed packages.

## Build and preview

Run from the repository root with Node 24 and Python 3. Python is only used here for the preview server.

```sh
node apps/website/build.mjs
python -m http.server 4173 --bind 127.0.0.1 --directory apps/website/dist
```

Open `http://127.0.0.1:4173`. The build copies the existing Moneta icon and licensed Geist font from the repository. Only deploy the generated `dist` directory.

Before publishing, review the policy drafts for the final app build and hosting provider. Pass the verified public publisher name, contact email and (when available) APK release URL as public build arguments. The APK argument accepts a release-page URL as well as a direct APK URL. `--out-dir` overrides the destination for a separate build.

```sh
node apps/website/build.mjs --publisher "Publisher name" --support-email support@example.com --apk-url https://example.com/android-release
```

Without those values the site identifies the Moneta team and shows the pending contact and download states. The dApp Store listing requires public HTTPS policy links and working contact details. [Submission guide](https://docs.solanamobile.com/dapp-store/submit-new-app)

## Cloudflare Pages release

Use Cloudflare Pages Direct Upload with project **`moneta-long-tail`**, production branch **`main`** and expected production URL `https://moneta-long-tail.pages.dev`. Confirm the hostname Cloudflare actually assigns. Direct Upload uses the locally built files and can be used before a Git repository is connected. [Cloudflare Direct Upload](https://developers.cloudflare.com/pages/get-started/direct-upload/)

After the owner approves publication, run from the repository root on the approved release source. Replace the bracketed public values with the verified publisher name, support email and HTTPS APK or GitHub Release URL. The generated site publishes all three values in its HTML.

```sh
node apps/website/build.mjs --publisher "[PUBLISHER_NAME]" --support-email "[SUPPORT_EMAIL]" --apk-url "[RELEASE_URL]"
```

On the owner account, sign in to Wrangler and create the Pages project once. If the account already has the intended Direct Upload project, confirm its name and branch and skip the create command.

```sh
npx wrangler login
npx wrangler pages project create moneta-long-tail --production-branch main
```

Upload the built directory to the named Pages project after approval. This same command publishes later updates.

```sh
npx wrangler pages deploy apps/website/dist --project-name moneta-long-tail --branch main
```

Check the assigned `.pages.dev` origin, `/terms/` and `/privacy/` in a signed-out browser. Confirm the policy titles, publisher name, mailto link and APK link, then use those HTTPS URLs in the [listing kit](../../docs/release/dapp-store-kit.md) and [Superteam submission](../../docs/release/superteam-submission.md). [Wrangler Pages command reference](https://developers.cloudflare.com/workers/wrangler/commands/pages/) [Pages URL serving](https://developers.cloudflare.com/pages/configuration/serving-pages/)

## Design references and assets

- [Google Lens](https://search.google/ways-to-search/lens/) uses the camera action to explain the product. [Cash App Stocks](https://cash.app/stocks) shows the product UI next to plain-language investing steps. [xStocks](https://xstocks.com/) provides a reference for distinguishing tokens from their underlying assets.
- The fixed visual in [The Pudding's scrollytelling example](https://pudding.cool/process/scrollytelling-sticky/) inspired the single pinned hero. Native scroll moves through Overview, Scan, Explore and Jar. Browser keyframes synchronize photo framing, the scan sweep, phone perspective, real screenshots and the market and receipt callouts. The scene buttons seek the same sequence.
- Reduced Motion, short viewports and browsers without the Web Animations API use the static hero and selectable previews. [Motion accessibility guidance](https://webkit.org/blog/7551/responsive-design-for-motion/) and [cinematic QA](../../docs/evidence/T12/website/cinema.md)
- The landing page uses Moneta's peacock blue and pin gold, its Geist typeface and its original Argus icon. The product previews are derived from the [signed Android release captures](../../docs/evidence/T12/listing/README.md). The scan preview contains [Pang Kakit's iPhone photo](https://commons.wikimedia.org/wiki/File:Iphone_back.jpg) under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0).
- The editorial image in `static/assets/studio-phone.webp` was made with the built-in ImageGen tool from the prompt below.

> Use case: photorealistic-natural. Asset: photographic hero background, landscape 3:2, for Moneta, a camera-first Android application. Create a premium editorial still-life photograph of one muted burnished copper/rose-gold smartphone, backside and triple camera assembly visible with its three dark glass lenses and subtle metallic rims. The phone lies back-side up on a deep peacock-blue studio surface and is positioned primarily in the LEFT half of the composition, roughly x=32% y=52%; its camera bump is near the top-middle-left and its bottom part extends diagonally toward the bottom-left. Keep the right half fairly simple in a dark peacock hue, to leave room for a separate real device screenshot which will be added later in HTML. Real afternoon directional light from upper left, diagonal soft edged shadows, lightly textured matte studio surface, copper anodized metal and edge reflections. Dark peacock (#0b3742) and muted copper, not orange, restrained product photography with believable camera geometry, suitable for a polished editorial brand page. No writing, no marks, no readable logo, no other device, no hands, no graphic overlay, no text, no watermarks.
