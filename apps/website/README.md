# Moneta website

Static product site for Moneta's native Android app. The generated site has a landing page, `/terms/` and `/privacy/`. It runs on a static HTTPS host without a server runtime or installed packages.

The canonical public origin is [https://monetaown.xyz](https://monetaown.xyz). Each page emits its own absolute canonical and Open Graph URL. Navigation and assets resolve on the host serving the page, so previews and the Pages fallback work while the apex is being set up.

## Build and preview

Run from the repository root with Node 24 and Python 3. Python is only used here for the preview server.

```sh
node apps/website/build.mjs
python -m http.server 4173 --bind 127.0.0.1 --directory apps/website/dist
```

Open `http://127.0.0.1:4173`. The build copies the existing Moneta icon and licensed Geist font from the repository. Only deploy the generated `dist` directory.

To preview the publisher and support address locally, pass the public values below. `--apk-url` accepts an HTTPS release page or direct APK URL when available. `--out-dir` overrides the destination for a separate build.

```sh
node apps/website/build.mjs --publisher "Moneta Team" --support-email support@monetaown.xyz
```

The legal pages default to `Moneta Team`. If the support address or APK URL is omitted, the site shows the corresponding pending state. The dApp Store listing requires public HTTPS policy links and working contact details. [Submission guide](https://docs.solanamobile.com/dapp-store/submit-new-app)

## Cloudflare Pages release

Use Cloudflare Pages Direct Upload with project **`moneta-long-tail`** and production branch **`main`**. Its expected fallback URL is `https://moneta-long-tail.pages.dev`. Confirm the hostname Cloudflare actually assigns. Direct Upload uses the locally built files and can be used before a Git repository is connected. [Cloudflare Direct Upload](https://developers.cloudflare.com/pages/get-started/direct-upload/)

The owner approved publishing to `monetaown.xyz` once the Cloudflare zone is active. Claude runs the release build from the repository root on the approved release source. Replace `[RELEASE_URL]` with the HTTPS APK or GitHub Release URL. The generated site includes the publisher name, support address and release link in its HTML.

```sh
node apps/website/build.mjs --publisher "Moneta Team" --support-email support@monetaown.xyz --apk-url "[RELEASE_URL]"
```

On the owner account, sign in to Wrangler and create the Pages project once. If the account already has the intended Direct Upload project, confirm its name and branch and skip the create command.

```sh
npx wrangler login
npx wrangler pages project create moneta-long-tail --production-branch main
```

Once the Cloudflare zone is active, Claude uploads the built directory to the named Pages project. The same command publishes later updates.

```sh
npx wrangler pages deploy apps/website/dist --project-name moneta-long-tail --branch main
```

Check the assigned `.pages.dev` origin, `/terms/` and `/privacy/` in a signed-out browser. Confirm the policy titles, publisher name, support link and APK link. Leave the Pages production address available as a fallback. [Wrangler Pages command reference](https://developers.cloudflare.com/workers/wrangler/commands/pages/) [Pages URL serving](https://developers.cloudflare.com/pages/configuration/serving-pages/)

### Custom domain and www redirect

Use the `monetaown.xyz` Cloudflare zone in the same account as the Worker and the Pages project. The registry already lists the Cloudflare nameservers. Confirm Cloudflare shows the zone as **Active** before publishing. [Pages apex requirements](https://developers.cloudflare.com/pages/configuration/custom-domains/#add-a-custom-apex-domain)

1. In **Workers & Pages → moneta-long-tail → Custom domains**, choose **Set up a custom domain** and enter `monetaown.xyz`. Let Pages provision its DNS record and certificate, then confirm the hostname is active and opens over HTTPS. [Pages custom domains](https://developers.cloudflare.com/pages/configuration/custom-domains/)
2. In the `monetaown.xyz` zone, use a proxied `www` record. For a new record, use a **CNAME** named `www` pointing to `monetaown.xyz` with proxy status **Proxied**. Confirm Cloudflare can serve HTTPS for `www.monetaown.xyz`. [Proxy status](https://developers.cloudflare.com/dns/proxy-status/)
3. In **Rules → Redirect Rules**, use a **Single Redirect** that matches `http.host eq "www.monetaown.xyz"`. Choose a dynamic target expression of `concat("https://monetaown.xyz", http.request.uri.path)`, status **301**, with **Preserve query string** enabled. This sends both HTTP and HTTPS `www` requests to the same path on the HTTPS apex. [Redirect rule setup](https://developers.cloudflare.com/rules/url-forwarding/single-redirects/create-dashboard/) [Dynamic URL redirects](https://developers.cloudflare.com/rules/url-forwarding/single-redirects/settings/#dynamic-url-redirect)
4. Check the [landing page](https://monetaown.xyz), [Terms of Service](https://monetaown.xyz/terms/), and [Privacy Policy](https://monetaown.xyz/privacy/) while signed out. Confirm a `www` request such as `https://www.monetaown.xyz/terms/?source=qa` redirects to `https://monetaown.xyz/terms/?source=qa`. Recheck the Pages hostname directly. Use the apex links in the [listing kit](../../docs/release/dapp-store-kit.md) and [Superteam submission](../../docs/release/superteam-submission.md).

### Support email routing

After the owner approves the setup and the zone is active, open **Compute → Email Service → Email Routing** and onboard `monetaown.xyz`. Review the mail records Cloudflare will add. Add the owner's destination inbox under **Destination Addresses** and verify it using Cloudflare's email. [Cloudflare Email Routing setup](https://developers.cloudflare.com/email-service/get-started/route-emails/)

Under **Routing Rules**, create `support` on `monetaown.xyz`, choose **Send to an email**, and select the verified destination inbox. Keep that inbox address private. Test `support@monetaown.xyz` by sending from a separate mailbox and confirming forwarding. Email Routing handles inbound forwarding. If replies need to come from `support@monetaown.xyz`, configure an outbound sender separately. [Email routing rules](https://developers.cloudflare.com/email-service/configuration/email-routing-addresses/)

## Design references and assets

- [Google Lens](https://search.google/ways-to-search/lens/) uses the camera action to explain the product. [Cash App Stocks](https://cash.app/stocks) shows the product UI next to plain-language investing steps. [xStocks](https://xstocks.com/) provides a reference for distinguishing tokens from their underlying assets.
- The fixed visual in [The Pudding's scrollytelling example](https://pudding.cool/process/scrollytelling-sticky/) inspired the single pinned hero. Native scroll moves through Overview, Scan, Explore and Jar. Browser keyframes synchronize photo framing, the scan sweep, phone perspective, real screenshots and the market and receipt callouts. The scene buttons seek the same sequence.
- Reduced Motion, short viewports and browsers without the Web Animations API use the static hero and selectable previews. [Motion accessibility guidance](https://webkit.org/blog/7551/responsive-design-for-motion/) and [cinematic QA](../../docs/evidence/T12/website/cinema.md)
- The landing page uses Moneta's peacock blue and pin gold, its Geist typeface and its original Argus icon. The product previews are derived from the [signed Android release captures](../../docs/evidence/T12/listing/README.md). The scan preview contains [Pang Kakit's iPhone photo](https://commons.wikimedia.org/wiki/File:Iphone_back.jpg) under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0).
- The editorial image in `static/assets/studio-phone.webp` was made with the built-in ImageGen tool from the prompt below.

> Use case: photorealistic-natural. Asset: photographic hero background, landscape 3:2, for Moneta, a camera-first Android application. Create a premium editorial still-life photograph of one muted burnished copper/rose-gold smartphone, backside and triple camera assembly visible with its three dark glass lenses and subtle metallic rims. The phone lies back-side up on a deep peacock-blue studio surface and is positioned primarily in the LEFT half of the composition, roughly x=32% y=52%; its camera bump is near the top-middle-left and its bottom part extends diagonally toward the bottom-left. Keep the right half fairly simple in a dark peacock hue, to leave room for a separate real device screenshot which will be added later in HTML. Real afternoon directional light from upper left, diagonal soft edged shadows, lightly textured matte studio surface, copper anodized metal and edge reflections. Dark peacock (#0b3742) and muted copper, not orange, restrained product photography with believable camera geometry, suitable for a polished editorial brand page. No writing, no marks, no readable logo, no other device, no hands, no graphic overlay, no text, no watermarks.
