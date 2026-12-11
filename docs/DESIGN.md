# Moneta design

[Design v3](design/moneta-v3-spec.md) is the owner-approved direction for the next UI pass. The v2 baseline below describes the current app and its original references. Review each change against [ANTI_SLOP.md](ANTI_SLOP.md).

## Applying v3

- Load Geist at weights 400, 500, 600 and 700 with `expo-font` from the licensed Google Fonts files under `apps/mobile/assets/fonts`. Use tabular figures for amounts and respect system font scaling.
- Keep the approved dark palette. In light mode use `#087A3C` for gains, `#C6251A` for losses and `#A76D12` for pin gold graphics. Show signed percentage text and use a visible selection mark in segmented controls. Use a dark fill and white text for selected light-mode chips. De-emphasize cached images and surfaces while keeping prices and labels readable.
- Start press feedback within 100 ms. The general 300 ms cap in the v3 motion rules governs the success pin. Run its pop and gold ring together within that duration. Honor Reduce Motion by keeping color feedback and removing scale and travel. Start segmented feedback on press and settle the indicator in 180 ms. Use haptics only for the shutter, verified wallet approval and saving a Jar plan. Android uses system haptic feedback for those actions.
- Use the Scan camera scrim as the sole v3 gradient. Use a solid pin-gold rule on the purchase confirmation and keep the receipt details and actions.
- Open the app on Explore and return there with Android Back from another top-level tab. In Scan, camera permission is requested from the shutter action.
- On Explore, put Search above three equal-width cards for the largest eligible weekly moves. Stack the cards at larger text sizes and hide them when searching or when fewer than three assets qualify. Categories filter the Companies list, which is ordered by quoted liquidity. Dim cached movers and rows with legible text and preserve CoinGecko attribution. Scan is available from the center tab.
- Use the existing labeled slots for tags on the Scan photo. The Scan contract supplies company matches without object positions. Keep the Demo confirmation explicitly simulated. Preserve unavailable-price and buyability states, sourced insights, CoinGecko attribution and leveraged-ETF warnings.
- Use monograms when an asset has no image. The coordinator owns the optional catalog logo field and all CoinGecko requests go through the Moneta proxy.

## v2 baseline (8 Dec)

Figma: https://www.figma.com/design/hAlmL1zZ1Ap1lbz4BjSCn8 — page **"v2 Design"** (v2 components top row, v2 screens below). v1 stays on the other pages for comparison only; **do not implement v1**.
The editable Penpot copy is **Moneta — D1 Design System & Key Screens** in the **Moneta** project. The first page contains the six v2 boards.
Every UI change is checked against `docs/ANTI_SLOP.md` before it's reported.

### The one bold move
The user's own photo is the interface. Results pin each listed company onto the object it belongs to (gold pin + ink ticker tag), then a plain list explains them. The only orchestrated motion in the app: tags appear one by one after the shot. Everything else stays quiet and native.

### Color (light · dark)
| Token | Light | Dark | Use |
|---|---|---|---|
| bg/base | `#FFFFFF` | `#0C0F14` | screens |
| bg/sunken | `#F4F5F7` | `#151A21` | search field, bar tracks |
| line/hairline | `#E3E6EA` | `#252C35` | 1 px list separators, tab bar top line |
| text/primary | `#14213D` | `#F3F5F7` | text, filled button bg, active tab, chart line |
| text/secondary | `#5A6472` | `#A3ADB9` | meta, inactive tabs (AA on base) |
| action/on-primary | `#FFFFFF` | `#0C0F14` | filled button text, tag text |
| accent/gold | `#C8A24A` | `#D4B25E` | **graphics only**: tag pins, mix bars, chart end dot, wordmark coin, warning icon. Never body text. |
| status/up / down | `#0F8242` / `#D23B40` | `#3CCB7F` / `#FF6B6F` | price changes on the base background (AA-safe) |
| Solana gradient | `#9945FF → #14F195` | same | **exactly once**: the 2 px rule on the "Confirmed" receipt |

### Type
Android system font **Roboto** (React Native default; no custom font loading). Personality comes from scale jumps, not typefaces.
| Style | Spec | Use |
|---|---|---|
| Hero | Medium 48/52, −1 | price on asset detail, Jar total |
| Title | Medium 22/28 | screen titles, statements |
| Body | Regular 16/24 | sentences, list values |
| Body strong | Medium 16/24 | names, prices in lists, button labels |
| Label | Medium 14/20, +0.1 | changes, reasons, tabs |
| Caption | Regular 12/16, +0.2 | sources ("Coingecko, 2 days ago"), attribution, tab labels |
| Tag | Medium 12/16, +0.3 | ticker on photo tags |
Use `fontVariant: ['tabular-nums']` on every amount.

### Shape & spacing
Screen padding 16. Lists: rows 12–14 px vertical padding, 1 px hairline bottom. Radius: 12 (buttons, search, photo), 6 (tags), 2 (bars). No cards on any v2 screen; no shadows except none. Buttons: Filled (ink, full width in a footer with a hairline top) and Text (no background).

### Components (Figma `v2/*`)
Tag (pin + ticker) · Button (Filled · Text) · CompanyRow (name, reason sentence, price, change) · MixRow (name, "31%, aiming for 40%", 4 px gold bar) · TabBar (native style: Scan · Explore · Jar, icon + label, no FAB) · Attribution · Icons: Material Icons (back, search, explore, crop-free as Scan, photo library, warning, open-in-new) + a custom jar.

### Screens (v2)
01 Scan — full-bleed camera, small "moneta" wordmark with gold coin, translucent control band ("Point at something you use", gallery, shutter), native tab bar.
02 Behind this photo — photo with AAPL / KO / NKE tags, "3 listed companies, all buyable on Solana", plain rows, footer button "Add 3 companies to your Jar", attribution.
03 Asset (Apple) — hero price, "Up $7.15 (2.1%) this week", frameless chart with gold end dot, 1W/1M/1Y underline tabs, "Why it moved" as sourced lines, "About this token" facts (token, holders on Solana, issuer controls), footer "Buy $5 of Apple" + "Add to Jar".
04 Jar — hero total, next save as a sentence + "Save $5 now", "Your mix" bars, "This week" plain notes, tab bar.
05 Explore — search, Stocks/ETFs/Gold underline tabs, QQQ: price, one-line description, largest holdings bars, fee + yield, leverage note with warning icon.
06 Confirmed — the user's photo with the bought tag, "You now own 0.0144 Apple", "Saved $5 at $347.51 a share.", the single Solana gradient rule, receipt rows, Done / View on Solana explorer.

### Copy rules (from ANTI_SLOP)
Sentence case, plain verbs, no em dashes, no middle-dot meta strings, no ALL CAPS labels, CTA = verb + object, insights shown as "Coingecko, 2 days ago".

### Known Figma issues (not design decisions)
- v2 TabBar icons render as filled squares in the mockups (icon frame got tinted); in code, tint only the glyph. The Figma Starter plan's MCP call limit was reached on 8 Dec before the fix — fix by hand in Figma or ignore.
  The Penpot copy clears the wrapper fills in all three TabBar variants and renders the original glyph paths.
- Figma Starter: one variable mode (dark values are in descriptions and above) and 3 pages max.
- Mock prices for KO/NKE are placeholders. Photo generated with Figma AI (1 image).
