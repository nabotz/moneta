# Moneta design (D1)

Figma: https://www.figma.com/design/hAlmL1zZ1Ap1lbz4BjSCn8 — pages **Foundations**, **Components**, **Screens**.
Status: built 8 Dec, waiting for owner approval (gate G1). Builders implement screens from these mockups and the tokens below — no ad-hoc styling.

## Direction
Clean & calm finance app. Identity = **ink + antique gold on ivory** (Moneta = the Roman mint → coins). The **official Solana gradient** appears only on blockchain moments: Connect wallet, "On Solana" / "Seeker verified" badges, the wallet chip, and "Confirmed on Solana". Green/red are reserved for price changes.

## Color tokens (light · dark)
| Token | Light | Dark | Use |
|---|---|---|---|
| bg/canvas | `#FAF8F3` | `#0E1424` | screen background |
| bg/surface | `#FFFFFF` | `#16203A` | cards, tab bar, action bar |
| bg/subtle | `#F1EDE3` | `#1C2846` | chips, search, tracks, logo circles |
| bg/camera | `#0B1020` | `#0B1020` | scan screen |
| text/primary | `#14213D` | `#F4F1EA` | |
| text/secondary | `#5B6478` | `#A8B0C2` | meta, captions |
| text/inverse | `#FAF8F3` | `#14213D` | text on camera/ink |
| action/primary | `#14213D` | `#C8A24A` | primary button bg, active chip |
| action/on-primary | `#FAF8F3` | `#14213D` | primary button text |
| brand/ink | `#14213D` | `#E8E4D8` | |
| brand/gold | `#C8A24A` | `#D4B25E` | viewfinder, shutter ring, bars, active tab icon |
| brand/gold-subtle | `#F3EAD3` | `#3A3220` | relation chips, "this week's pick", warnings |
| border/default | `#E6E1D6` | `#26324F` | card borders, dividers |
| status/up | `#12A150` | `#2BC46B` | price up (numbers only) |
| status/down | `#E5484D` | `#FF6B6F` | price down (numbers only) |
| status/warning | `#B7791F` | `#E0A84A` | leveraged-ETF badge text |
| solana/purple → solana/green | `#9945FF` → `#14F195` | same | gradient at 135°, chain moments only; text on it `#0B1020` |

## Typography (Google Fonts: Fraunces, Inter)
| Style | Font | Size/line | Use |
|---|---|---|---|
| Display | Fraunces SemiBold | 32/38, −0.5 | marketing / empty states |
| Title | Fraunces SemiBold | 22/28, −0.2 | screen titles, wordmark "Moneta" |
| Number/XL | Inter Semi Bold | 36/40, −1 | prices, Jar total |
| Heading | Inter Semi Bold | 17/22 | section titles |
| Body | Inter Regular | 15/22 | |
| Body/Strong | Inter Semi Bold | 15/22 | names, values, button labels |
| Label | Inter Medium | 13/18 | chips, changes |
| Caption | Inter Medium | 12/16, +0.1 | meta, attribution |
Expo: `@expo-google-fonts/fraunces`, `@expo-google-fonts/inter`.

## Spacing & radius
Space 4 · 8 · 12 · 16 · 20 · 24 · 32 · 40. Screen padding 16. Radius sm 8 · md 12 · lg 16 (cards) · xl 24 · pill 999 (buttons, chips, badges). Tab bar 76 high with a 60 px centre Scan button (ink, soft shadow).

## Components (Figma → code)
Button (Primary · Secondary · Solana) · Badge (OnSolana · NotOnSolana · Leveraged · Relation) · AssetLogo (initials circle) · AssetRow · CompanyCard (scan result: logo, name, ticker + relation, "why" sentence, price/change, On Solana badge, Add) · InsightItem ("why it moved") · AllocationRow (name, % vs target, gold bar) · TabBar (Active = Scan · Explore · Jar) · Attribution ("Data by CoinGecko API") · Icons (Lucide: scan, compass, chevron-left, search, image, shield, check; custom jar).

## Screens
01 Scan (dark camera, gold viewfinder, shutter, gallery, last scan) · 02 Results "Behind this photo" · 03 Asset detail (price, 7D/30D/1Y chart, On Solana + issuer, why it moved, holders + freeze note, Buy $5 / Add to Jar) · 04 Jar (total, this week's pick + Save $5 now, your mix, why your Jar moved) · 05 Explore / ETF (search, Stocks/ETFs/Gold, QQQ what's inside + sectors, leveraged warning) · 06 Confirmed (Solana gradient success, receipt rows, Done / View on Solana explorer).

## Notes for builders
- Figma Starter allows one variable mode → dark values live in each variable's description and in the table above; implement both in `src/theme/`.
- Every screen showing Coingecko data ends with the Attribution line.
- Photos in the mockups are placeholders; no Figma AI credits were used.
