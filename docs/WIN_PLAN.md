# Win plan (owner decision, 9 Dec): optimise for winning the Seeker track

The goal is first place in the Seeker track. Prioritize what judges see, install or score. Criteria come from `docs/tracks/long-tail-seeker-mobile-apps-with-coingecko-data.md`.

## How judges score, and what we do about each criterion

| Criterion | What judges do | Our move |
|---|---|---|
| **Execution** | They install the APK and run connect + sign themselves | Build a **judge path** that works in about 60 seconds on a fresh phone with no funds. Start on Explore, enter Demo, open Scan for a sample photo, approve the simulated $5 purchase via MWA message signing, and see it in Jar. The signature authorizes only the local simulation and incurs no network fee. Ship a **signed release APK** on GitHub Releases. Test it on a clean emulator from the release link with Fake Wallet, and with Phantom or Solflare if possible. Put a "Judge quickstart" at the very top of the README. |
| **Only makes sense on a phone** (track lens) | They judge whether the app needs a phone | Show Explore on launch, then open Scan so the camera and tags show why the app needs a phone. Add a gallery pick and a bundled sample photo so judges can scan without having objects nearby. |
| **Coingecko data at work** | They check that the data drives the product | Every screen is driven by Coingecko data: the RWA catalog powers scan matching and buyability, onchain prices and liquidity decide what is buyable, holders and issuer controls fill "About this token", `/insights` powers "Why it moved", ETF holdings fill Explore, and wallet balances (with the multiplier fix) fill the Jar. The README lists each endpoint next to the feature it powers. Attribution appears on every data screen. |
| **Solana integration** | They look for meaningful use through MWA | Show a **real mainnet Jupiter buy of an xStock** (about $1–5) in the video, with the explorer link. Also cover the Token-2022 multiplier handling and the fee-free Demo wallet signature. In the README, the "How Solana Mobile is used" section must name MWA explicitly. |
| **Bonus: SKR, Genesis Token, dApp Store-ready** | Bonus points | Keep `.skr` and the Genesis badge on Jar and receipts. The Genesis perk is native sharing of confirmed receipts for a verified wallet. Scan, Buy and Jar work with any compatible wallet. Prepare the **dApp Store kit** with an icon, 4+ screenshots, short and long descriptions, a privacy policy page and a signed APK. |
| **Usefulness** | They ask whether someone would use it next week | The user is a retail saver who wants to own the brands they already use, with $5 weekly saves. The video and README tell that story in one sentence. |
| **Design & demo** | They watch a 3-minute story | **The video is a deliverable as important as the code.** Record it on a real Android phone. Script: open on Explore, then switch to Scan and point at a phone, a Coke and Nike shoes → tap Apple → "Why it moved" → buy $5 → Confirmed → Jar weekly save → Explore an ETF, then close on the Seeker bonus features. |

## V3 demo narration

Use these lines with the corresponding screen captures.

| On screen | Narration |
| --- | --- |
| Camera and photo result | "From Explore, I open Scan and point the camera at something I use. The tags help me recognize the companies behind the photo." |
| Explore categories and asset detail | "I can tap Stocks or ETFs with one thumb. The token price and its signed change sit together, and sourced insights appear when available." |
| Cached Explore recovery | "The banner tells me when these prices loaded. I can keep browsing the saved list and retry when the connection returns." |
| Jar setup | "I choose my mix first, then set the weekly amount and day. I review each save before approving it." |
| Demo receipt | "The gold tag marks confirmation. This is a simulated buy, and my receipt shows the amount and wallet proof." |

Label the bundled Scan result as a saved example when using it. Capture a live result or a Mainnet purchase only after owner approval.

## Pitch close

"Our icon is the eye from Juno's peacock, with a gold ring that recalls the coins made near her temple. Moneta brings those two ideas together. Own what you see."

[Ovid, Book 1](https://ovid.lib.virginia.edu/book1.html), [British Museum](https://artsandculture.google.com/asset/silver-denarius-showing-juno-moneta/hgHWq91k6IPIug)

## Scope rules from now on
- **Must work flawlessly:** the judge path, MWA connect + sign, scan with the sample photo, buy (Demo mode and a real mainnet buy), the Jar, attribution, and the README quickstart.
- **Cut first if behind:** the custom basket in T8, the recap, settings extras, and every second variant of a screen.
- Freeze features on 13 Dec at the end of the day. 14–15 Dec is only for the APK, README, video, dApp Store kit and submission.
- The owner approved starting T3 scan AI and eval (proxy side) as soon as a worker slot frees up. Codex runs the Gemini Flash-Lite eval. T5 (camera UI) stays after T6–T8.

## Submission checklist
Public GitHub repo, signed APK on GitHub Releases, demo video of 3 minutes or less (YouTube or X), one-line pitch, "How CoinGecko API is used", "How Solana Mobile is used" (MWA), 2–4 screenshots or GIFs, `.env.example` with no real keys, and the live proxy health link. Before the deadline: grep the repo and its git history for keys, then submit before 15 Dec 23:59 UTC (16 Dec 06:59 WIB).
