# Moneta demo video

This is the current plan for the submission video. It replaces the earlier 2:56 and v4 plans. Narration and captions live in [`video/narration.json`](video/narration.json), and the edit is the Remotion project in [`/video`](../../video/README.md).

## Decisions

- **Runtime about 1:53.** Each scene lasts as long as its narration take plus 0.6 seconds, so the narration sets the length. The hard limit is 2:50.
- **Demo mode only.** No Mainnet purchase appears in the video.
- **The owner's own voice.** One recording per scene, cleaned and level-matched, saved as `video/public/audio/<id>.mp3`. The published video is [youtu.be/1rkL4GT6KAc](https://youtu.be/1rkL4GT6KAc).
- **Coca-Cola is the hero product.** Clips 1 to 5 all use Coca-Cola: it is buyable through xStocks and easy to buy at any minimarket. The fallback screenshots in the Remotion project still show Apple, so clips 1 to 5 must all be recorded.
- **Edited with Remotion, not HyperFrames.** The project already handles timing, captions, the SRT export, the phone frame and the end card.

## Clips

Record on the Samsung A55 with Do not disturb, Dark mode, Show taps, 1080p and no audio. Each clip plays from its first frame and is cut when the next scene starts, so start the action immediately and trim waiting time before use.

| Clip | Required | On screen | Content |
| --- | --- | --- | --- |
| `A-hook` | Replaced by the motion hook below once it exists | about 5 s | Coca-Cola close-up, landscape |
| `1-scan` | Yes | about 7 s | Scan a Coca-Cola can or bottle, results appear |
| `2-detail` | Yes | about 6 s | Coca-Cola detail, chart scrub, 7-day card, CoinGecko credit |
| `3-review` | Yes | about 9 s | Buy $5, Why this $5?, USDC and SKR |
| `4-wallet` | Yes | about 8 s | Wallet prompt held 2 to 3 s, then approve |
| `5-success-jar` | Yes | about 6 s | Demo buy confirmed, View Jar, ring and total |
| `7-widget` | Yes | about 6 s | 4x2 widget, tap Save now, review opens |
| `6-explore` | Optional | about 10 s | Balance, Weekly movers, Companies |
| `8-alert` | Optional | about 6 s | Price-move notification opens the review |
| `9-intro` | Optional, record last | about 5 s | Intro screen after clearing app data |

The owner's step-by-step recording guide is `PANDUAN-REKAM-MONETA.txt`, kept outside the repository.

## Planned: motion-graphics hook

Build this later. It replaces the `A-hook` clip and the iPhone fallback photo, so the video no longer needs a hand-held opening shot.

**Reference.** The owner shared a third-party ad as a style reference: kinetic serif typography with an italic accent word, rows of small image tiles sliding across the frame, and the tiles wrapping into a globe and then a world map. Take the style only. Do not use or commit the reference footage.

**Moneta version, about 6 seconds, timed to the `01-hook` narration:**

| Time | Picture | Narration |
| --- | --- | --- |
| 0 to 2 s | Rows of everyday brand logos slide across the frame: Coca-Cola, Apple, Alphabet, McDonald's, Nike, Microsoft, Amazon and others. Centered text: "You use these *every day*." | "I use these every day." |
| 2 to 4 s | The tiles shrink and gather into the multi-colored Jar ring. | |
| 4 to 6 s | The ring settles in the center. Text: "Do you *own* any of them?", with *own* in gold. | "Do I actually own any of them?" |
| 6 s onward | Cut to the `02-intro` scene. | "Moneta turns what you see..." |

**Style.**

- Background #0a0a0b, accent gold #e9b44c, Geist for body text.
- One italic serif for the accent words only. Bundle the font under an open license, as Geist is bundled now.
- Movement is fast but smooth. No flashes and no glitch effects.

**Assets.** Use the token logos for catalog companies that the app already shows. These are CoinGecko coin images for each `solana.coinId`, served through the Worker `/logos` route. Bundle the downloaded images in `video/public/hook/` and credit CoinGecko.

**Implementation.**

- Add a `HookMosaic` scene in `video/src`. Use it for `01-hook` when `public/clips/A-hook.mp4` is missing.
- The Jar ring should match the app's ring colors, so the opening echoes the Jar scene later in the video.
- Keep the scene length driven by the `01-hook` audio, as every other scene is.

**Done when:**

- preview stills at 1 s, 3 s and 5 s match the storyboard;
- the typecheck and `npm run preview` pass;
- the owner approves the stills before the final render.

## Upload

1. Run `npm run render` and `npm run captions` in `video/`.
2. Upload to YouTube as unlisted or public, never private. Add the SRT as captions.
3. Test the link in a signed-out browser.
4. Add the link to the README, the GitHub release, the website (`--video-url`) and the Superteam submission before 15 December 2026 23:59 UTC.
