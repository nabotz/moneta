# Moneta v4 delivery plan

This is a proposal for the coordinator. The branch contains design files only. [Compare the two directions](index.html#direction), [inspect tokens](index.html#tokens) or [replay motion](prototype.html). Open the HTML from a checkout so the relative paths to evidence, photos and fonts resolve.

## Before the working freeze

Plan for one implementer from 07:00 to about 18:00 WIB on 14 December 2026. I chose Explore, Jar and Buy review because they cover first launch, the return visit and the last decision before signing. Prioritize those three over route changes. [Balance](index.html#explore) is the revised visual proposal after inspecting the full-resolution reference. It puts a wallet summary above the movers, pairs a smaller ring with its legend, and groups payment details under a centred mark. [Compare the three screens offline](balance-preview.png). Keep the earlier Focus and Compact options for scope fallback. Leave the confirmed balance static for this cut.

These estimates assume existing data and navigation. Do not add a new wallet read to the critical path. Show discovery first for disconnected users. If reusing the wallet state or changing the filter requires more work, keep the current route and change only the layout. Satoshi in the study comes from Fontshare. For Android, use Geist until an original unmodified Satoshi asset and large-type pass are approved. See the [licence and width comparison](fonts.html).

| WIB | Hours | Order and acceptance |
| --- | ---: | --- |
| 07:00–08:00 | 1.00 | Map [tokens](index.html#tokens) to existing theme roles. Use bundled Geist as the release fallback, tabular numerals, typed USD formatting and native insets. Scope density changes to the three screens. Keep the Light action pair and the existing System preference. |
| 08:00–09:45 | 1.75 | [Explore](index.html#explore). Update heading, search, list rhythm, price emphasis and neutral chart strokes. Reuse existing logo paths and the three cached 7-day series. Check no eligible movers, search, cached mode and stacked large text. |
| 09:45–12:00 | 2.25 | [Jar](index.html#jar). Use the existing SVG and hue calculation. Resize stroke and gaps, align the centre, render list values once and keep next save in reach. Place the total inside the ring and the two-column legend below. Move oversized totals above the ring and stack the legend at large font scales. Keep an empty track while unresolved. Check zero, planned, stale, one holding, many holdings and long values. Keep the existing ring if large text or small slices fail review. |
| 12:00–13:30 | 1.50 | [Buy review](index.html#buy). Show current and projected percentages on each row. Use one projected allocation bar per company and mark its target in white. Preserve the reservation check, USDC default, [SKR](index.html#skr) freshness, Demo copy, disclosures, credit and separate wallet approval. Keep mainnet USDC only. |
| 13:30–15:00 | 1.50 | Run existing type, lint and targeted tests. Compare dark and light at 100% and 200%, 320 dp and Seeker width. On a physical Android build, check TalkBack, Back, camera entry, widget deep links, quote expiry, cancellation, signed Demo and no repeat save. |
| 15:00–16:00 | 1.00 | Address regressions. Give the coordinator before/after captures and a decision on each independently revertible change. Keep the current implementation for any screen that fails wallet, visibility or accessibility checks. |
| 16:00–18:00 | 2.00 | Reserve for build, owner review and rollback. Stop adding visual scope. |

**Total** 9 hours of implementation and verification plus 2 hours of reserve. If approval arrives late, preserve verification time. Cut logo overlays first, then retain the existing Buy layout. No contract, signing, dependency or API changes are needed.

## After submission

| Order | Hours | Change | Main risk and check |
| --- | ---: | --- | --- |
| 1 | 3 | Optional [introduction](index.html#intro), wallet entry, Settings and network | Preserve direct Explore startup, wallet cancellation and real-funds language. |
| 2 | 4 | [Scan](index.html#scan), recognition, labeled slots, results, retry and permission recovery | Keep shutter-only permission, sample credits and privacy copy. No bounding boxes are available. |
| 3 | 4 | Search, swipeable Focus strip, [company](index.html#company) and fund details | Avoid extra detail fetches. Check simultaneous chart and scroll gestures, absent profiles, signed price direction and the leverage warning. |
| 4 | 3 | [Ring focus](index.html#focused), weekly recap, plan editor and picker | Share selection by asset ID. Keep target weights independent of market value. Test long names and tiny arcs. |
| 5 | 3 | [Approval return](index.html#success), receipt and Genesis preview | Show success only for verified receipts. Preserve exact signed units. Gate the share affordance by the receipt wallet. Inspect the Android chooser for private data. |
| 6 | 3 | [Launcher widget](index.html#widget), reminder and price alert variants | Match native RemoteViews constraints. Verify stale payload, local week rollover, quiet hours, text wrapping and cold and warm links. |
| 7 | 3 | [Motion](prototype.html) and gesture polish across routes | Use existing Reanimated shared values and native navigation. Respect system motion settings. Cancel interrupted work. Count only an approved save if the owner chooses that exception. |
| 8 | 2 | State and accessibility pass across all routes | Verify font scale, Screen Reader, large amounts, missing images, offline recovery, attribution and disabled states on Android. |

**Total** 26.5 hours including the floating bar. These are estimates for implementation, separate from this design review.

## Floating navigation

The owner requested the [floating bar](floating-tabs.png) on 13 December. Balance keeps the Explore, Scan and Jar routes and native Back behaviour. The 218 × 62 dp charcoal bar (#2b2b30) clears the system inset by 8 dp. Keep the labelled native bar in the current build until the custom presentation has passed Android checks. Budget 1.5 additional hours after submission for the bar, accessible names and selection state, 280 ms selection motion and reduced-motion support. Test gesture and three-button system navigation with the shutter, attribution and large text.

## Data and transitions

- In the gallery the Explore capture and history sample represent different market snapshots. Production must use the current token quote and timestamps for the selected asset. An old series must never replace a newer quote. No interpolation of missing prices.
- During a failed or empty quote read, leave chart space quiet, label the unavailable price and disable review. Keep cached facts and attribution readable offline. Preserve the query, photo or draft on retry. Static loading shapes reserve the same footprint.
- Display scaled token UI amounts. In the Jar, only a complete holdings read can become a planned preview. A focused value never replaces the actual amount used by review. Animate from the previous settled total to the reconciled total, which can differ from old total plus cost.
- In Buy, stale SKR or changed reservations remove estimated mix and block signing. A Mainnet receipt retains its explorer action. The optional Genesis share payload contains the asset, mode and verification line only. Never derive it from rendered receipt text.
- Keep the in-app CoinGecko credit linked. Keep the approved short source and time in the launcher and plain credit in notifications. The sample license and exact design sources are in [Choices](index.html#direction). [Onboarding, Scan and market detail](balance-discovery.png) use the original Argus icon and a cropped view of [Pang Kakit’s Iphone back](https://commons.wikimedia.org/wiki/File:Iphone_back.jpg) under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

## Design preflight

- The 25% silhouettes lead with the mover strip, the owner’s photo, the token curve, the two-company ring or the proposed payment. Whitespace groups plain lists. Three tappable movers are the maximum repeated tiles. Focus and Compact keep the single camera scrim. Balance adds a neutral tonal fade behind mover prices and charts plus the branded welcome orbit, following slices 6 and 7. The polished Balance treatment adds charcoal lighting to controls and a loading shimmer. Allocation graphics repeat the ring hues and use white target ticks. Gold marks the financial action.
- The label on gold measures 10.46:1 at rest and 8.44:1 pressed in Dark, 5.55:1 and 4.92:1 in Light. Secondary text on selection is 5.77:1. Cents on base are 7.01:1. The down figure on peacock is 5.56:1.
- Local Chrome checked 51 catalog entries and 15 linked details across the treatments. All referenced evidence, images and type loaded. No horizontal phone overflow or sub-44 dp button, input or link was found. Detail pages and offline lists scroll. Visible phone copy was checked for em dashes, middle-dot chains, emoji and uppercase labels. Tickers, units, network abbreviations and chart intervals retain their standard case.
- The revised [Balance screens](balance-preview.png) use a [260 dp ring](jar-clean.png) with a 21 dp stroke, rounded ends and soft shading along the inner edge. [Focus and confirmation](balance-states.png) reuse the same company marks. The expanded [prototype](prototype.html) exercises the privacy toggle, plan validation, tap and drag, cancellation, simulated signing and the return to Jar. Plan fields and alert thresholds are local previews. The font comparison keeps the earlier layout to preserve its measured widths.
- The interaction check exercised Focus and Compact, hourly scrubbing and reset, arc selection and clearing, all three tabs, the intermediate and final save amount, and reduced motion. These are HTML studies. Native camera, wallet, live quotes, notification delivery and actual sharing were outside this pass. No app tests, builds or emulator runs. The Balance study uses Fontshare’s hosted CSS with a local Geist fallback. No app dependencies added.
