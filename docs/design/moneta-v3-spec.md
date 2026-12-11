# Moneta design v3 spec (owner-approved 11 Dec 2026)

Owner approval, relayed by Claude, covers three things:
- the v3 visual direction below;
- installing `expo-haptics`;
- adding the Geist font files (SIL OFL, from Google Fonts) under `apps/mobile/assets/fonts`.

Anything else that needs an install still needs a separate approval.

The owner's feedback from phone QA on b2a3f25:
- The UI looks outdated.
- The bottom menu shows a square Material ripple when pressed.
- There is too much text.
- The font is too basic.

The owner asked for designs grounded in HCI principles. References are listed at the end.

Visual references (HTML, open in a browser) are in `C:\Users\nabotz\moneta-release\desain-referensi\`:
- `moneta-v3-mockup.html`: Explore, Asset detail and Jar.
- `hci-moneta.html`: the HCI rationale, plus Scan, Scan result and Explore offline.
- `moneta-interaction.html`: interactive press states.

## Order (feature freeze is end of 13 Dec)

1. The 4 owner bugs (msg_4ce8f3e975f8):
   - the Jar picker does not scroll;
   - the Explore tabs are hard to tap;
   - "Why it moved" is empty;
   - raw exception text appears when offline.
2. Theme and shared components: tokens, font, list row, segmented control, buttons, chips, tab bar and press states. All screens inherit these.
3. Scan camera-first, and the Scan result.
4. Explore rows, the offline banner and Asset detail.
5. The Jar setup flow, and the purchase end moment.

Keep every existing flow and test green. Before any build request, show the owner emulator screenshots through Claude.

## Tokens

Dark is the primary, designed mode.

| Role | Dark | Light (derive and verify) |
|---|---|---|
| background | #0A0A0B | #FFFFFF |
| surface-1 (fields, segmented track, pressed row) | #141416 | #F4F4F5 |
| surface-2 (segment indicator, tag chip) | #1D1D20 | #E9E9EC |
| hairline | #26262B | #E4E4E7 |
| text | #F4F4F5 | #0A0A0B |
| muted text | #8B8B94 (5.8:1 on bg) | #5F5F68 |
| accent, pin gold (dots, indicators, bars only, never body text) | #E9B44C | darker gold that reaches ≥3:1 on white |
| up | #3DD68C | #12A150 |
| down | #FF6B6B | #D92D20 |
| primary button | bg #F4F4F5, label #0A0A0B, pressed #D4D4D8 | bg #0A0A0B, label #FFFFFF |

Contrast rules: text ≥4.5:1, and meaningful non-text UI ≥3:1.

There is one accent color and no gradients, except the camera scrim on Scan.

## Typography

Font: Geist 400/500/600/700, loaded with expo-font. All numbers use `fontVariant: ['tabular-nums']`.

| Style | Size / line height | Weight | Letter spacing |
|---|---|---|---|
| hero number | 40/44 | 600 | -1.2 |
| screen title | 28/34 | 600 | -0.5 |
| section | 20/26 | 600 | |
| body | 15/22 | 400 | |
| strong | 15/22 | 500 | |
| label | 13/18 | 500 | |
| caption | 12/16 | 400 | |

Respect system font scaling. Big numbers may cap at maxFontSizeMultiplier ≈ 1.6. Check every screen at the largest system font size.

## Layout

- Spacing uses a 4pt grid. Screen padding is 16 to 18.
- Radii:
  - pill buttons and chips: 999
  - segmented track: 12, indicator: 9
  - pressed row and search field: 14
  - cards: 18
- Use lists with hairlines (inset 60 when there is a logo), not stacks of identical cards.
- Every touch target is at least 48dp.

## Components and press states

General motion rules:
- Press feedback lands in under 100 ms.
- Animations run 150 to 250 ms, never more than 300 ms.
- When reduce motion is on, keep the color changes and drop scale and motion. Use `useReducedMotion` from reanimated.
- Use no Material ripple anywhere (`android_ripple` off). Pressed styling comes from Pressable state or reanimated.

Components:
- **Primary button.**
  - Shape: white pill, height ≥52, full width at the bottom thumb zone.
  - Press: scale 0.97 and background #D4D4D8, taking 90 ms in and 160 ms out.
  - Haptic: `impactAsync(Light)`.
  - After tapping, the label becomes a spinner, which prevents double submits.
  - Disabled: opacity 0.4.
- **Secondary (ghost) button.** Text only. On press, it gets a surface-2 pill background and scales to 0.98.
- **List row.**
  - Layout: a 38px logo circle, then name (15/500) with the ticker (12 muted) below. Price (15/500) and change (12, up or down color) sit on the right.
  - Press: surface-1 background with radius 14, fading out over 180 ms.
  - No haptic.
  - Navigate with the standard stack slide.
- **Segmented control.**
  - Used for Stocks/ETFs/Gold and for 1W/1M/1Y.
  - Each segment is ≥48dp tall and full width.
  - The indicator slides over 240 ms with cubic-bezier(.2,.8,.2,1).
  - Haptic: `selectionAsync`.
  - This replaces ExploreUiUnderlineTabs.
- **Chips** (Jar mix).
  - A toggle with a check icon when selected (white fill, dark label), so the state is never shown by color alone.
  - Press: scale 0.95.
  - Haptic: `selectionAsync`.
- **Bottom tab bar.**
  - No ripple, shadow or box.
  - Pressing scales the icon to 0.88.
  - The active tab turns its icon and label to the text color and shows a 4px gold dot below, with a spring "pop".
  - Haptic: `selectionAsync`.
  - If NativeTabs cannot drop the ripple and indicator (for example via a transparent rippleColor and indicator), switch to JS tabs with a custom tab bar.
- **Scan shutter.**
  - A 72dp white circle with a translucent ring.
  - Press: scale 0.9.
  - Release: a white flash overlay for 260 ms, plus `impactAsync(Medium)`.
- **Success tag (signature element).**
  - The gold-dot ticker tag ("pin").
  - On appear: a spring pop over 420 ms, plus a gold ring ripple from the dot.
  - Used for Scan result tags, for ticker chips on the detail screen, and for the purchase end moment.

## Screens

- **Scan.**
  - Camera-first and full screen, following the Google Lens pattern.
  - Corner guides, with the hint "Point at something you use".
  - The shutter is centered at the bottom. Gallery is on the left; "Try a sample photo" is on the right.
  - The camera permission-denied state is a clear message with a Settings action.
- **Scan result.**
  - The photo, with pin tags on the objects.
  - A caption line, "N companies behind this photo".
  - Rows of companies, and one primary CTA at the bottom.
- **Explore.**
  - Title, then search ("Search companies"), then the segmented control.
  - A column header row: "Buyable on Solana" on the left and "7D" on the right.
  - Rows show only "+2.1%" or "−17.5%". Do not repeat "Buyable on Solana" or "over the last 7 days" in each row.
  - When offline:
    - Show a banner: "You're offline", "Prices from HH:MM", and a Retry pill.
    - Keep the cached list visible at 60% opacity.
    - Never show exception text.
- **Asset detail.**
  - Back arrow, then logo, name and pin ticker chip.
  - Hero price, then change, then a chart: a white line with a gold end dot, and 1W/1M/1Y as a segmented control.
  - An About table.
  - Hide "Why it moved" when it has no items. Never show an empty heading.
  - Bottom CTA "Buy $5 of <Name>", with a ghost "Add to Jar".
- **Jar.**
  - Hero total, and the weekly change.
  - A "Next save" card (surface-1) with a white pill "Save $5 now".
  - "Your mix" rows with thin gold progress bars, labelled "31% of 40%".
  - The setup flow is step by step: chips of suggested companies first, then search. The whole list must scroll.
- **Purchase end (peak-end).** "You now own 0.0144 Apple", with the pin tag pop. Keep the receipt details below.

## Copy rules

- Use short, human sentences.
- No raw exception text on any screen. Only API-provided messages may be shown verbatim.
- No middle-dot meta strings, no ALL-CAPS eyebrows, and no em dashes in UI copy.

## Logos

- Show a company logo in every row and header.
- Preferred source: the CoinGecko `image` URL for each xStock or asset. This needs a `packages/shared` catalog contract change (coordinator-only) and proxy enrichment.
- Render with React Native Image (expo-image is not installed).
- Fallback: a monogram circle.

## HCI rationale (for the README and the demo narration)

| Principle | Where it applies |
|---|---|
| Fitts's law | Large segmented tabs and bottom CTAs |
| Hick's law | One primary action per screen, and the stepwise Jar setup |
| Recognition over recall (Nielsen #6) | Logos, and tags on the photo |
| Visibility of system status (#1) | The offline banner and loading spinners |
| Match the real world (#2) | Human error copy |
| Aesthetic and minimalist design (#8) | Column headers instead of repeated text |
| Jakob's law | Lens-style Scan, and a standard bottom nav |
| Norman's feedback and affordance | Press states and haptics |
| Gestalt proximity | Price and change grouped, lists with hairlines |
| Accessibility | WCAG 2.2 contrast, 48dp targets, font scaling, reduce motion |
| Peak-end rule | The purchase end moment |

## References

- Hill by Jeremy Blaze for Never Before Seen: https://dribbble.com/shots/27355774
- Tessel by Zakariya Buhari: https://dribbble.com/shots/27855622
- Kinix by Sadekur Rahman: https://dribbble.com/shots/27451046
