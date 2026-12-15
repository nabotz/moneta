# Moneta demo video

`MonetaDemo` runs at 1920 × 1080 and 30 fps. [`narration.json`](../docs/release/video/narration.json) defines the sequence, voice lines and on-screen copy. The [release brief](../docs/release/demo-video.md) has the recording guardrails; use the JSON rather than the older shot list for this edit.

## Narration

1. The narrated cut uses JSON2Video with `elevenlabs-v4` and [Miles, Technical, Precise and British](https://json2video.com/ai-voices/elevenlabs/voices/rNzVNTrvSffyxdrTbLKv/). Keep the same voice and settings for all takes.
2. Use each scene's `tts` value. Remove bracketed directions such as `[curious]` and `[warm, smiling]` before sending the text to the voice generator. Keep the original JSON intact. Use the `caption` field for subtitles.
3. Export one MP3 per scene to `public/audio/<id>.mp3`. There are ten takes from `01-hook.mp3` through `11-end.mp3`, skipping `09-alert`. Listen for spoken tags, rushed acronyms and excess silence. Regenerate or trim the take if needed.

Each scene adds about 0.6 seconds after the voice line. Without audio, timing estimates the take at 2.6 spoken words per second without counting the tags. A cut longer than 2:50 fails export.

## Music and motion

The soundtrack is *Deep Techno Ambience* by Alejandro Magaña (A. M.) from [Mixkit](https://mixkit.co/free-stock-music/tag/technology/). Copy the supplied `mixkit-deep-techno-ambience-134.mp3` to `public/music.mp3` locally. The edit starts at the first beat of the file. The music fades in over 0.5 seconds, ducks from a maximum gain of 0.10 to 0.06 under speech and fades out over the final two seconds. The speech gain is 1.3 for the level-matched Miles recordings. If you swap the track, check the mix and adjust the 125 BPM pulse in [Motion.tsx](src/Motion.tsx).

The opening ring expands around the arriving phone. The phone frame stays in place while a soft diagonal wipe changes the screen over 15 frames. Headlines leave before the next title rises into view. All transitions run within the narration timeline so the SRT stays aligned.

## Opening animation

With no `A-hook.mp4`, `HookMosaic` fits the sliding rows, Jar ring and question to the duration of `01-hook`. The animation displays the storyboard titles and the SRT retains the exact narration caption. The logo paths and timing are computed in [HookMosaic.tsx](src/HookMosaic.tsx). The ring uses the dark Jar colors for twelve equal slices in clockwise order.

The token images in [public/hook](public/hook/) come from [CoinGecko](https://www.coingecko.com/en/api) via the Moneta Worker's `/assets/<id>` and `/logos` routes. The render uses local copies. The italic accents use [Instrument Serif Italic](https://github.com/google/fonts/tree/main/ofl/instrumentserif) under the [SIL Open Font License](public/brand/OFL-InstrumentSerif.txt).

## Clip names

Put MP4s in `public/clips/` with the exact names below. Capture app shots in portrait at native aspect ratio. Clips are muted. A short clip holds its last frame. A long one plays from the start until the next cut. For the A55 Scan take, the edit can skip up to 1.2 seconds of photo review and 0.7 seconds of loading to keep the company match visible. Recheck these cuts in `MonetaDemo.tsx` if you replace the recording. Keep the Demo wallet connect and signature prompt in the same wallet take. Use Demo mode for submission.

| File | Show |
| --- | --- |
| `A-hook.mp4` | Optional landscape shot that overrides the motion hook. |
| `1-scan.mp4` | Camera and company match. Keep the saved-example label legible on a Demo take. |
| `2-detail.mp4` | Company detail, token price and price history chart with CoinGecko credit. |
| `3-review.mp4` | Weekly save review, with the amount, chosen company and payment options actually available in the take. |
| `4-wallet.mp4` | Demo wallet connect with Mobile Wallet Adapter, then signing the Demo message and returning to Moneta. |
| `5-success-jar.mp4` | Demo confirmation and the resulting holding in the Jar ring. |
| `6-explore.mp4` | Explore, weekly movers and the market-data credit. |
| `7-widget.mp4` | Home-screen Moneta Jar widget opening the weekly review. |
| `9-intro.mp4` | Optional recording of the Moneta introduction. |

The end card uses the app's Argus icon and needs no clip. Preview and final exports warn once per missing clip. The missing hook warning is expected for the animation. Missing app clips use emulator screenshots with a slow push-in. Several show Apple, so keep all five Coca-Cola takes together. The wallet fallback shows the review before signing and the widget fallback shows Jar. These stills do not demonstrate the actions.

## Render locally

From `video/` only:

```sh
npm ci --workspaces=false
npm run studio
npm run preview
npm run render
npm run captions
```

`preview` renders `out/preview/moneta-demo.mp4` at 960 × 540 and saves full-resolution `hook-1s.png`, `hook-3s.png`, `hook-5s.png`, wallet and end card PNGs beside it. If a take ends before a requested still, the exporter warns and uses the last hook frame.

Wait for the owner's approval of the hook stills and add the voice takes before running `render`. It writes the full-size H.264 `out/moneta-demo.mp4`. Rerun `captions` to write `out/moneta-demo.srt` with the final timing. Remotion may download headless Chromium on the first export. Refresh Studio after adding or replacing assets. Check that the Demo wallet prompt and CoinGecko credit remain readable and that captions match the final voice takes.
