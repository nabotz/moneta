# Moneta demo video

`MonetaDemo` runs at 1920 × 1080 and 30 fps. [`narration.json`](../docs/release/video/narration.json) defines the sequence, voice lines and on-screen copy. The [release brief](../docs/release/demo-video.md) has the recording guardrails; use the JSON rather than the older shot list for this edit.

## Narration in ElevenLabs v3

1. In ElevenLabs Text to Speech, choose **Eleven v3** and a warm, curious voice. Keep the same voice and settings for all takes.
2. For each scene, paste its `tts` value verbatim, including bracketed audio tags such as `[curious]` and `[warm, smiling]`. They guide delivery. Do not paste the `caption` value into the voice generator.
3. Export one MP3 per scene to `public/audio/<id>.mp3`, from `01-hook.mp3` through `11-end.mp3`. Listen for spoken tags, rushed acronyms and excess silence; regenerate or trim the take if needed.

Each scene adds about 0.6 seconds after the voice line. Without audio, timing estimates the take at 2.6 spoken words per second without counting the tags. A cut longer than 2:50 fails export rather than cutting off narration. Optionally add a licensed instrumental bed as `public/music.mp3`. It loops and drops from 0.30 to 0.12 during the narration takes.

## Clip names

Put MP4s in `public/clips/` with the exact names below. Film the hook in landscape and capture app shots in portrait at native aspect ratio. Clips are muted. A short clip holds its last frame; a long one plays from the start until the next cut. Keep the Demo wallet connect and signature prompt in the same wallet take. Do not use Mainnet or Live Scan footage without the separate approvals in the release brief.

| File | Show |
| --- | --- |
| `A-hook.mp4` | Full-bleed camera shot of an everyday object or phone in hand. |
| `1-scan.mp4` | Camera and company match. Keep the saved-example label legible on a Demo take. |
| `2-detail.mp4` | Company detail, token price and seven-day chart with CoinGecko credit. |
| `3-review.mp4` | Weekly save review, with the amount, chosen company and payment options actually available in the take. |
| `4-wallet.mp4` | Demo wallet connect with Mobile Wallet Adapter, then signing the Demo message and returning to Moneta. |
| `5-success-jar.mp4` | Demo confirmation and the resulting holding in the Jar ring. |
| `6-explore.mp4` | Explore, weekly movers and the market-data credit. |
| `7-widget.mp4` | Home-screen Moneta Jar widget opening the weekly review. |
| `8-alert.mp4` | Price-move test notification and its route back into Moneta. |
| `9-intro.mp4` | Opening Moneta, with the introduction visible. |

The end card uses the app's Argus icon and does not need a clip. Missing clips use emulator screenshots with a slow push-in. In the fallback preview only, the wallet scene shows the review before signing, the widget scene shows Jar, and the alert scene shows Explore. These stills do not demonstrate the actions. Replace them with recorded clips before submission. The full-bleed hook fallback uses the photograph shown in the Scan still: [Iphone back.jpg](https://commons.wikimedia.org/wiki/File:Iphone_back.jpg) by Pang Kakit, cropped for the frame, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0).

## Render locally

From `video/` only:

```sh
npm ci --workspaces=false
npm run studio
npm run preview
npm run render
npm run captions
```

`preview` renders `out/preview/moneta-demo.mp4` at 960 × 540 and saves full-resolution hook, wallet and end card PNGs beside it. `render` writes the full-size H.264 `out/moneta-demo.mp4`. `captions` writes `out/moneta-demo.srt` using the same frame timing and captions as the composition. Remotion may download headless Chromium on the first export. Refresh Studio after adding or replacing assets. Check that the Demo wallet prompt and CoinGecko credit remain readable and that captions match the final voice takes.
