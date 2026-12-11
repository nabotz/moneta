# Anti-slop checklist (Moneta)

For v3, use the owner-approved Geist, camera scrim, control-specific haptics and brief Scan and purchase feedback described in [DESIGN.md](DESIGN.md#applying-v3). Apply the rest of this checklist to each screen.

Every screen, mockup and UI PR is checked against this list before it's shown. Sources: Anthropic `frontend-design` skill, draftbit `mobile-taste` + its 42 mobile tells, `avoid-ai-design` (funboy322), Mowgli "15 tells", Fountain Institute "7 signs", Luca Di Domenico "6 signs" (researched 8 Dec 2026).

Root cause everywhere: **with no rules, a model picks the statistical default.** The fix is decisions grounded in the product's subject (photos of real objects → the companies behind them; Moneta = the Roman mint), written down here and in `docs/DESIGN.md`.

## Color
- ✗ Purple/indigo → blue gradients (`#6366F1`, `#7C3AED`, `#8B5CF6`), gradient text, gradient CTAs or balance cards.
- ✗ The "tasteful" defaults: cream + serif + terracotta/warm accent; near-black + one acid/neon accent; emerald fallback; one-note single-hue palettes; slate / espresso / beige-sand.
- ✗ Several saturated colors competing; multicolored side bars; meaningless status dots.
- ✓ One dominant neutral, **one** accent, one text color. Green/red only on numbers. **Max one gradient in the whole app**, with a reason (ours: the Solana confirmation moment).
- ✓ Secondary text passes WCAG AA (4.5:1). Dark mode = tinted dark neutrals, not pure black by accident.

## Type
- ✗ Inter/Geist by reflex; the "tasteful free font" set (Space Grotesk, Geist, Instrument Serif, **Fraunces**); Poppins/Nunito on mobile.
- ✗ Everything in one narrow band (14–18 px, regular/medium); Title Case Everywhere; centered text blocks.
- ✗ One colored or italic word in a headline; ALL-CAPS tracked eyebrows; monospace metadata chrome.
- ✓ Android system font for UI is legitimate on mobile; personality comes from **scale jumps (3×+)**, weight and layout. Tabular figures for every amount. Left-aligned content; centered only for empty/auth/interstitial screens.

## Layout & surfaces
- ✗ Card-stack screens (bg + identical white rounded shadowed cards), cards inside cards, one radius on everything, `rounded-2xl shadow-lg` reflex, glass/blur on cards or tab bars.
- ✗ Icon in a tinted rounded square on every row; pastel initials avatars everywhere; badge confetti (pills on every row, "New ✨").
- ✗ Stat-triplet / KPI rows ("+20.1% from last month"); big number + small label + gradient as the default hero.
- ✗ Floating full-width pill CTA hovering over content; decorative orbs, grids, fake window dots.
- ✓ Group with whitespace, hairlines and plain lists. A card = one discrete, tappable object. Enlarge the primary item; rules for secondary info. Show the product's core object (the user's photo, the company) first.

## Icons & imagery
- ✗ Emoji as icons; sparkle icon for "AI"; generic Lucide-everywhere look; check marks in tinted circles; pulsing dots.
- ✓ One icon family matching the platform (Android → Material Symbols), icons only where they label an action. Real photos (the user's own) over illustration.

## Motion
- ✗ Fade-up on every section/card, bounce easing, count-up numbers, typing headlines, shimmer/pulse loops, hover-lift everything, ignoring reduced motion.
- ✓ One orchestrated moment (ours: tags appearing on the scanned photo). Motion answers an action. UI-thread animations; reduced motion honored.

## Copy
- ✗ "Elevate / seamless / powerful / supercharge", "Not X. Y.", "Welcome back, Sarah! 👋", exclamation onboarding, three-slide onboarding, "Something went wrong", "No projects yet", "AI Insights" banners, "Tip of the day", arrows welded to buttons, Acme / Jane Doe / fake-precise numbers.
- ✗ Em dashes (—) and middle-dot meta strings ("A · B · C").
- ✓ Plain verbs, sentence case, active voice. CTA = verb + object ("Add Apple to your Jar"). Errors say what happened and how to fix it. Coingecko insights are shown as sourced news ("Coingecko, 2 days ago"), not as an "AI" banner.

## Mobile chrome & states
- ✗ Custom-painted tab bar with a center FAB by default; five tabs + FAB; manual "< Back" text; hamburger/web navbar; magic `paddingTop`; content under the Android nav bar.
- ✗ Spinner-only loading; missing empty/error/offline states; `Alert.alert` for success; haptics on every tap; permissions asked on cold start.
- ✓ Native-feeling chrome (standard tab bar, native header back); skeletons for content; every data screen has loading/empty/error; camera permission asked when the user taps Scan.

## Pre-flight (answer before showing any screen)
1. Which single element is the bold one, and is it grounded in the subject?
2. Count gradients (≤1 app-wide), accents (1), card wrappers on non-feed screens (≤3).
3. Grep visible strings for `—`, ` · `, ALL CAPS labels, emoji.
4. Is any text smaller than AA contrast? Any tap target under 44 pt?
5. Squint test at 25% scale: does the silhouette read as *this* app, or as any app?
