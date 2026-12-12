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

## Design references and assets

- [Google Lens](https://search.google/ways-to-search/lens/) uses the camera action to explain the product. [Cash App Stocks](https://cash.app/stocks) shows the product UI next to plain-language investing steps. [xStocks](https://xstocks.com/) provides a reference for distinguishing tokens from their underlying assets.
- The walkthrough borrows the fixed visual and scrolling chapters from [The Pudding's sticky example](https://pudding.cool/process/scrollytelling-sticky/). Wide viewports advance the preview as each chapter crosses the viewport center. Small and short viewports use direct Scan, Explore and Jar controls. [Responsive scrollytelling](https://pudding.cool/process/responsive-scrollytelling/)
- In browsers that support CSS view timelines, the hero photo, phone and viewfinder move as the hero leaves the viewport. Reduced Motion disables hero movement, screen transitions and the sticky walkthrough. Manual chapter selection is available in both modes. [WebKit's scroll animation guide](https://webkit.org/blog/17101/a-guide-to-scroll-driven-animations-with-just-css/) and [motion accessibility guidance](https://webkit.org/blog/7551/responsive-design-for-motion/)
- The landing page uses Moneta's peacock blue and pin gold, its Geist typeface and its original Argus icon. The product previews are derived from the [signed Android release captures](../../docs/evidence/T12/listing/README.md). The scan preview contains [Pang Kakit's iPhone photo](https://commons.wikimedia.org/wiki/File:Iphone_back.jpg) under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0).
- The editorial image in `static/assets/studio-phone.webp` was made with the built-in ImageGen tool from the prompt below.

> Use case: photorealistic-natural. Asset: photographic hero background, landscape 3:2, for Moneta, a camera-first Android application. Create a premium editorial still-life photograph of one muted burnished copper/rose-gold smartphone, backside and triple camera assembly visible with its three dark glass lenses and subtle metallic rims. The phone lies back-side up on a deep peacock-blue studio surface and is positioned primarily in the LEFT half of the composition, roughly x=32% y=52%; its camera bump is near the top-middle-left and its bottom part extends diagonally toward the bottom-left. Keep the right half fairly simple in a dark peacock hue, to leave room for a separate real device screenshot which will be added later in HTML. Real afternoon directional light from upper left, diagonal soft edged shadows, lightly textured matte studio surface, copper anodized metal and edge reflections. Dark peacock (#0b3742) and muted copper, not orange, restrained product photography with believable camera geometry, suitable for a polished editorial brand page. No writing, no marks, no readable logo, no other device, no hands, no graphic overlay, no text, no watermarks.
