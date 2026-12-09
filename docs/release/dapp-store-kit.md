# dApp Store kit

Everything the Solana dApp Store submission needs, with the current official requirements, what we already have, and what is missing. Requirements were read on 9 December 2026 from the pages linked in [Official references](#official-references).

The owner submits. A worker prepares text, assets and checks only.

## 1. Verified current requirements

### From the submission page

Source: [Submit a New App](https://docs.solanamobile.com/dapp-store/submit-new-app).

| Requirement                              | Detail                                                                                                             |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Signed release APK                       | Debug builds are rejected. Must support `arm64-v8a`. At most 2 GB                                                  |
| Icon                                     | 512 x 512, with a background color, no transparency                                                                |
| Banner                                   | 1200 x 600                                                                                                         |
| Screenshots or videos                    | 4 to 8 items                                                                                                       |
| Public website                           | About the app, the company or the developer. Must be reachable                                                     |
| Terms of service                         | Its own publicly reachable HTTPS page                                                                              |
| Privacy policy                           | Its own publicly reachable HTTPS page                                                                              |
| Publisher wallet                         | A browser extension wallet such as Phantom or Solflare, with a small SOL balance, used only for publishing         |
| Publisher account                        | Email sign-up, publisher profile, and KYC (individual) or KYB (company) before adding a dApp                       |
| Publisher policy and Developer Agreement | Read before submitting                                                                                             |
| Package name                             | Must match the application id in the APK exactly, is case-sensitive, cannot be reused, and cannot be changed later |
| Release notes                            | "What's New" text per version                                                                                      |

The portal mints an App NFT and publishes each release onchain, so the publisher wallet signs several transactions. Review results arrive by email from `publishersupport@dappstore.solanamobile.com`, typically within 3 to 4 business days. Common rejection reasons are an unreachable or irrelevant publisher website and broken terms or privacy links.

### From the listing guidelines

Source: [Listing Page Guidelines](https://docs.solanamobile.com/dapp-store/listing-page-guidelines). These are stricter than the short list on the submission page, so treat them as the binding numbers.

| Asset             | Requirement                                                                                                                                                                                                          |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Banner            | 1200 x 600 px                                                                                                                                                                                                        |
| Icon              | 512 x 512 px with a background color, no transparency                                                                                                                                                                |
| App name          | At most 25 characters                                                                                                                                                                                                |
| Short description | At most 50 characters                                                                                                                                                                                                |
| Long description  | Concise overview of features and use                                                                                                                                                                                 |
| Screenshots       | 4 to 8 images or videos. JPG, PNG, GIF or WebP, at most 3 MB each. Portrait 9:16 or landscape 16:9 for the first item, and every later item must match its dimensions. At least 1080 px on both edges is recommended |
| Video             | `.mp4`, at most 30 MB, 1920 x 1080 strongly recommended                                                                                                                                                              |
| App Info          | Developer website, terms of service and privacy policy links, all publicly reachable                                                                                                                                 |

### Track requirements that overlap

The Long Tail Seeker track adds rules the store review does not cover, in [the track text](../../docs/tracks/long-tail-seeker-mobile-apps-with-coingecko-data.md):

- Started from the official template via `npx solana-mobile@latest create`. Done: the `expo-kit-wallet` template.
- Native Android, no wrapped web app. Done: Expo and React Native with native tabs.
- Working wallet flow on APK install. Verified with Fake Wallet only.
- CoinGecko data at the core and attributed wherever shown.
- No API key in the APK. Done: both keys are Worker secrets.
- Bonus: SKR, Seeker Genesis Token, and a project ready to submit to the dApp Store.

## 2. What we have

| Asset                        | Status                                                                                                                                                | Where                                                |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| App name                     | **Moneta**, 6 characters, under the 25 limit                                                                                                          | `app.json` `expo.name`                               |
| Package name                 | `app.moneta.own`                                                                                                                                      | `app.json` `expo.android.package`                    |
| Version                      | `versionName "0.0.0"`, `versionCode 1` in the generated project; `package.json` version `0.0.0`                                                       | This should be raised before the first store release |
| Icon source                  | 1024 x 1024 RGBA PNG, but with a small alpha range (237 to 255) rather than full opacity, which is not the "flat background color" the store asks for | `apps/mobile/assets/images/icon.png`                 |
| Adaptive icon set            | Background 512 x 512, foreground 512 x 512, monochrome 432 x 432                                                                                      | `apps/mobile/assets/images/android-icon-*.png`       |
| Short description candidates | "Own what you see." 17 chars, "Point, see the company, save weekly." 36 chars, "Scan things. Own the companies behind them." 43 chars, all under 50   | below                                                |
| Long description draft       | Yes                                                                                                                                                   | below                                                |
| Privacy policy text          | Drafted and updated for the live two-provider scan, needs hosting and a contact email. The page itself is unpublished                                 | [privacy-policy.md](privacy-policy.md)               |
| Terms of service text        | Not drafted. Needs a page even though the app has no accounts                                                                                         | missing                                              |
| Signed release APK           | Not built                                                                                                                                             | [android-apk.md](android-apk.md)                     |
| Publisher website            | Not built                                                                                                                                             | missing                                              |
| Banner 1200 x 600            | Not produced                                                                                                                                          | missing                                              |
| Store-ready screenshot set   | Candidates exist but not in store dimensions                                                                                                          | [evidence candidates](#4-evidence-candidates)        |
| Demo video                   | Owner records it                                                                                                                                      | missing                                              |

### Realistic gaps, stated plainly

1. **The icon does not meet the requirement as it stands.** The 1024 px source has partial alpha (min 237), and the requirement is a 512 x 512 icon with a flat background color and no transparency. The adaptive background and foreground images exist, but a store listing icon is a single flat PNG. Fix by exporting a 512 x 512 icon flattened onto the brand background color `#E6F4FE` (the adaptive icon background in `app.json`) or the splash blue `#208AEF`. This is a design-owned change, not a code change.
2. **Screenshots are 1080 x 2400.** That is 9:20, not 9:16, and the guidelines require every preview to match the first one exactly, either portrait 9:16 or landscape 16:9. They satisfy "at least 1080 px on both edges" and the file-size limit, but a strict reviewer can reject them on aspect ratio. Either pad or crop to 1080 x 1920, or accept the risk and submit 9:20 consistently across all four to eight items. Recommend exporting a 9:16 set.
3. **No terms of service page.** The portal checks two separate HTTPS URLs. A short terms page is needed even with no accounts.
4. **No publisher website.** The most common rejection reason is an unreachable or irrelevant website, so this is not optional.
5. **The privacy policy text is ready but unpublished.** The store requires it on its own public HTTPS URL, and the portal checks the link. The text is in [privacy-policy.md](privacy-policy.md); hosting and the contact email are owner actions.
6. **The APK is not signed yet** and the release identity is not verified. See [android-apk.md](android-apk.md) phases C to F.
7. **Version is 0.0.0.** Bump `versionName` and `versionCode` in `app.json` and the generated project before the first release, and remember that every later store update needs a higher `versionCode`.
8. **Scan now has two AI providers.** The live Worker sends a photo to Gemini first and to Cloudflare Workers AI after two Gemini 503 responses or two timeouts. The privacy policy draft and the in-app notice both say so. A store reviewer reading the listing should not be told the app has a single vision provider.

## 3. Listing copy

All copy is English, sentence case, no em dashes and no middle dots, matching the house rules in [ANTI_SLOP.md](../ANTI_SLOP.md).

### App name

```text
Moneta
```

### Short description, pick one

```text
Own what you see.
```

```text
Point, see the company, save weekly.
```

The second is the better store subtitle: it names the phone gesture and the saving habit in 36 of 50 characters.

### Long description

```text
Moneta turns a photo into a list of companies and a $5 weekly saving plan.

Point your camera at something you use. A phone, a pair of shoes, a can of soda. Moneta recognises the product, finds the listed companies behind it, and shows the tokenized stock you can buy on Solana for each one. If you would rather browse, Explore lists 1,092 tokenized stocks, ETFs and commodities with a Stocks, ETFs and Gold tab, search, and a clear label on every row that says whether it can be bought on Solana right now.

Every price, change and liquidity figure comes from the CoinGecko API, attributed on the screen where it appears. Each asset has a 1W, 1M and 1Y price chart, a sourced "Why it moved" note, and a plain "About this token" panel with its issuer, token program, decimals and whether the issuer can freeze transfers or change supply.

Buying is one signed transaction. Choose an amount, review the price, the minimum output, the price impact and the network fee, and approve it in your Solana wallet through Mobile Wallet Adapter. Moneta never holds your keys.

Then save weekly. Set one weekly amount from $1, pick the companies you want, and let the Jar tell you which one is most underweight before each save. Turn on an optional weekly reminder. Your holdings, the next save, and a weekly recap of how each one moved stay in one place.

Try it without spending anything. Demo mode signs a plain wallet message instead of a transaction, adds a simulated holding, and costs no SOL and no fee. It is the fastest way to see the whole app.

Seeker owners see their .skr name and a Seeker verified badge for the Seeker Genesis Token on the Jar and on every receipt.

Not financial advice. Tokenized stocks are permissioned tokens and the issuer can usually freeze transfers or change supply. Market data by the CoinGecko API.
```

Word count is about 300, which is a reasonable store long description. Trim the Demo and Seeker paragraphs if a shorter listing is wanted.

### What's New for the first release

```text
First public release. Scan a photo to find the companies behind it, explore tokenized stocks with CoinGecko data, buy with Mobile Wallet Adapter, and save weekly into your Jar. Demo mode needs no funds.
```

### Category

The dApp Store assigns a category on approval. Suggest **Finance** and mention the camera use in the description so a reviewer does not read it as a photography app.

### Required links

| Field             | Value                      | State                       |
| ----------------- | -------------------------- | --------------------------- |
| Developer website | `<owner HTTPS origin>`     | Missing, owner hosts        |
| Support email     | `<owner email>`            | Missing, owner supplies     |
| Contact email     | `<owner email>`            | Missing, owner supplies     |
| Terms of use      | `https://<origin>/terms`   | Missing, draft needed       |
| Privacy policy    | `https://<origin>/privacy` | Text ready, hosting missing |

## 4. Evidence candidates

The store needs four to eight items that share one aspect ratio. These are the strongest existing Android captures, with what each proves and its gap. All are PNG at 1080 x 2400 and well under 3 MB.

| Candidate              | File                                                     | What it proves                                                                          | Gap                                                                                               |
| ---------------------- | -------------------------------------------------------- | --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| 1. Live scan with tags | `docs/evidence/T9/04-live-apple-scan.png`                | The hero moment: ticker tags on the user's own photo, live CoinGecko price, attribution | Live production capture, but from the dev client; a release-build recapture is better             |
| 2. Demo review         | `docs/evidence/T9/05-live-apple-demo-review.png`         | The $5 review with token price, simulated holding size and attribution                  | Same dev-client caveat                                                                            |
| 3. Wallet signature    | `docs/evidence/T9/06-fake-wallet-sign-message.png`       | MWA message signing in a compatible wallet, one payload                                 | Shows Fake Wallet, which is honest for judge reproduction but a real wallet looks more convincing |
| 4. Receipt             | `docs/evidence/T9/07-demo-receipt.png`                   | Confirmed state, `.skr` or address, signature, attribution                              | No Genesis badge because the test wallet has no token                                             |
| 5. First Jar holding   | `docs/evidence/T9/08-first-demo-apple-holding.png`       | The $5 simulated holding in the Jar before any plan is set                              | Dev-client memo panel is visible on devnet                                                        |
| 6. Explore list        | `docs/evidence/T8/shots/01-explore-stocks.png`           | Catalog with buyability labels and attribution                                          | Taken against fixtures                                                                            |
| 7. Asset detail        | `docs/evidence/T8/shots/06-detail-nvidia.png`            | Chart, token facts and issuer controls                                                  | Taken against fixtures                                                                            |
| 8. ETF holdings        | `docs/evidence/T8/shots/10-etf-holdings.png`             | Fund overview with sectors and holdings, plus the leveraged warning on the fund         | Fixture data; only one fund profile is bundled                                                    |
| 9. Weekly save         | `docs/evidence/T7/integration/02-weekly-save-nvidia.png` | Weekly plan and next save                                                               | Dev client                                                                                        |

Recommended store set of six, in story order: 1, 2, 3, 4, 5, 8. Drop 6 and 7 if eight feels long, or add them for nine which exceeds the maximum, so pick at most eight.

A better set is available after the release APK exists: recapture 1, 2, 4, 5 and 8 from the signed build on a clean device with live data, and add one Explore capture from the same run. That removes the dev-client caveat and the fixture caveat at once.

## 5. Open attribution questions

Two items should be settled before the store submission, because the store review and the CoinGecko track rules both care.

1. **The attribution string is a paraphrase.** The [CoinGecko attribution guide](https://brand.coingecko.com/resources/attribution-guide) lists four accepted text forms for price and market data: "Data provided by Coingecko", "Price data by Coingecko", "Source: Coingecko" and "Powered by Coingecko API". Our shipped string is `Data by CoinGecko API`, which is close but not one of the four. Changing it means changing `ATTRIBUTION` in `packages/shared/src/schemas.ts`, which is a contract change owned by the coordinator.
2. **Two data layers share one string.** Holders, DEX liquidity, token security and wallet balances come from CoinGecko's onchain layer, which the guide attributes to GeckoTerminal separately, and its onchain section does accept "Powered by Coingecko API" as one option. A stricter reading would show a GeckoTerminal credit on the About this token and Jar sections. This is a decision for the coordinator, not a worker.

A logo credit with a hyperlink is also accepted by the guide, but the guide warns against overloading a screen with attributions, so one clear footer string is the current choice.

## 6. Submission checklist

Ordered the way the portal asks for it.

- [ ] Publisher account created and KYC or KYB approved
- [ ] Publisher website live and about Moneta
- [ ] Terms of service page live on its own HTTPS URL
- [ ] Privacy policy page live on its own HTTPS URL, contact email filled in, and it names both scan providers
- [ ] In-app scan notice matches the hosted policy wording
- [ ] Icon exported at 512 x 512 with a flat background, no transparency
- [ ] Banner exported at 1200 x 600
- [ ] Four to eight screenshots, all the same aspect ratio, first one 9:16 or 16:9
- [ ] Signed release APK, `arm64-v8a` present, under 2 GB, verifies with `apksigner`
- [ ] Package name confirmed as `app.moneta.own`
- [ ] `versionName` and `versionCode` raised from `0.0.0` / `1`
- [ ] Short description chosen, 50 characters or fewer
- [ ] Long description pasted
- [ ] "What's New" text pasted
- [ ] Publisher wallet funded with a small SOL balance
- [ ] Publisher Policy and Developer Agreement read
- [ ] Every wallet transaction approved during submission, none skipped
- [ ] Release monitored in the portal until it reads In Review, then until the review email arrives

## 7. What only the owner can do

| Action                                                            | Why                                          |
| ----------------------------------------------------------------- | -------------------------------------------- |
| Host the website, terms and privacy pages                         | Needs a domain and a host the owner controls |
| Generate the release keystore and sign                            | Key custody                                  |
| Create the GitHub repository and release                          | Publishing after gate G3                     |
| Sign up to the publisher portal and complete KYC or KYB           | Identity                                     |
| Connect the publisher wallet and approve the onchain transactions | Funds and custody                            |
| Record and upload the demo video                                  | Device and accounts                          |
| Submit the listing                                                | Final act of the entry                       |

## Official references

Verified read on 9 December 2026.

- dApp Store overview: https://docs.solanamobile.com/dapp-store/intro
- Build and sign an APK: https://docs.solanamobile.com/dapp-store/build-and-sign-an-apk
- Submit a new app: https://docs.solanamobile.com/dapp-store/submit-new-app
- Listing page guidelines: https://docs.solanamobile.com/dapp-store/listing-page-guidelines
- Publishing CLI, for later updates: https://docs.solanamobile.com/dapp-store/publishing-cli
- Publisher Policy: https://docs.solanamobile.com/dapp-store/publisher-policy and https://solanamobile.com/publisher-policy-web
- Developer Agreement: https://docs.solanamobile.com/dapp-store/agreement
- dApp Store terms of use: https://docs.solanamobile.com/dapp-store/tou
- Solana Mobile device and dApp Store privacy policy: https://docs.solanamobile.com/dapp-store/privacy-policy
- CoinGecko attribution guide: https://brand.coingecko.com/resources/attribution-guide
- CoinGecko brand kit, for logos: https://brand.coingecko.com/resources/brand-kit
- MWA dApp identity verification: https://solana-mobile.github.io/mobile-wallet-adapter/spec/spec.html#dapp-identity-verification
- Track rules: [docs/tracks/long-tail-seeker-mobile-apps-with-coingecko-data.md](../tracks/long-tail-seeker-mobile-apps-with-coingecko-data.md)
