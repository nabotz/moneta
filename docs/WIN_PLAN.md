# Win plan (owner decision, 9 Dec): optimise for winning the Seeker track

The goal is first place, not a long-term product. Every remaining hour goes to what judges see, install or score. Anything a judge never touches is cut first. Criteria come from `docs/tracks/long-tail-seeker-mobile-apps-with-coingecko-data.md`.

## How judges score, and what we do about each criterion

| Criterion | What judges do | Our move |
|---|---|---|
| **Execution** | They install the APK and run connect + sign themselves | Build a **judge path** that works in about 60 seconds on a fresh phone with no funds: install, then Demo mode (devnet), then scan a sample photo, buy $5 (simulated, devnet memo signed through MWA), and see the Jar. Ship a **signed release APK** on GitHub Releases, not a debug build. Test it on a clean emulator from the release link with Fake Wallet, and with Phantom or Solflare if possible. Put a "Judge quickstart" at the very top of the README. |
| **Only makes sense on a phone** (track lens) | They judge whether the app needs a phone | The camera scan with tags appearing on the photo is the hero. It opens the video and the README. Add a gallery pick and a bundled sample photo so judges can scan without having objects nearby. |
| **Coingecko data at work** | They check that the data drives the product | Every screen is driven by Coingecko data: the RWA catalog powers scan matching and buyability, onchain prices and liquidity decide what is buyable, holders and issuer controls fill "About this token", `/insights` powers "Why it moved", ETF holdings fill Explore, and wallet balances (with the multiplier fix) fill the Jar. The README lists each endpoint next to the feature it powers. Attribution appears on every data screen. |
| **Solana integration** | They look for meaningful use through MWA | Show a **real mainnet Jupiter buy of an xStock** (about $1–5) in the video, with the explorer link. Also cover the Token-2022 multiplier handling and the devnet Demo mode. In the README, the "How Solana Mobile is used" section must name MWA explicitly. |
| **Bonus: SKR, Genesis Token, dApp Store-ready** | Bonus points | Keep the template's `.skr` name and Genesis badge, and show the `.skr` name on the Jar and the receipt. Add one small **Genesis perk**, for example an extra "Seeker basket" in Explore or a badge on the Confirmed screen. Prepare the **dApp Store kit**: icon, 4+ screenshots, short and long description, a privacy policy page and a signed release APK. |
| **Usefulness** | They ask whether someone would use it next week | The user is a retail saver who wants to own the brands they already use, with $5 weekly saves. The video and README tell that story in one sentence. |
| **Design & demo** | They watch a 3-minute story | **The video is a deliverable as important as the code.** Record it on a real Android phone. Script: hook (point at a phone, a Coke and Nike shoes, and the tags appear) → tap Apple → "Why it moved" → buy $5 → Confirmed → Jar weekly save → Explore an ETF, then close on the Seeker bonus features. |

## Scope rules from now on
- **Must work flawlessly:** the judge path, MWA connect + sign, scan with the sample photo, buy (Demo mode and a real mainnet buy), the Jar, attribution, and the README quickstart.
- **Cut first if behind:** the custom basket in T8, the recap, settings extras, and every second variant of a screen.
- Freeze features on 13 Dec at the end of the day. 14–15 Dec is only for the APK, README, video, dApp Store kit and submission.
- Proposed, **waiting for the owner**: start the T3 scan AI and eval (proxy side) as soon as a worker slot frees up, instead of waiting for 12 Dec, because scan is the hero feature and the riskiest one. T5 (camera UI) stays after T6–T8.

## Submission checklist
Public GitHub repo, signed APK on GitHub Releases, demo video of 3 minutes or less (YouTube or X), one-line pitch, "How CoinGecko API is used", "How Solana Mobile is used" (MWA), 2–4 screenshots or GIFs, `.env.example` with no real keys, and the live proxy health link. Before the deadline: grep the repo and its git history for keys, then submit before 15 Dec 23:59 UTC (16 Dec 06:59 WIB).
