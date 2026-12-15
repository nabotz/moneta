# V1 Demo video finish

Finish the submission video in the standalone Remotion project in `video/`. Read `docs/release/demo-video.md` (the plan and the motion-hook storyboard), `video/README.md` and `docs/release/video/narration.json` first. The project works today: the typecheck passes, and `npm run preview` renders 1:03 with the owner's real clips and no audio.

## Owned paths

- `video/**`
- `docs/release/video/narration.json`, only to fix a caption, and only with the owner's approval
- `docs/DECISIONS.md`, append only

Do not touch `apps/`, `packages/`, `scripts/` or `data/`. Do not push and do not merge. The coordinator, Claude, reviews and merges.

## Inputs already in place (ignored by git, do not commit)

- `video/public/clips/`: `1-scan` through `7-widget`, cut from the A55 recordings. Clips 1 to 5 use Coca-Cola. There is no `A-hook` and no `8-alert`, and the `09-alert` scene has been removed from the narration.
- `video/public/audio/`: the owner adds ten ElevenLabs MP3s named by scene id. Until they arrive, timing uses the 2.6 words per second estimate.
- `video/public/music.mp3`: optional, added by the owner.

## Work

1. **Motion-graphics hook.**
   - Build the `HookMosaic` scene exactly as specified under "Planned: motion-graphics hook" in `docs/release/demo-video.md`.
   - Use it for `01-hook` whenever `public/clips/A-hook.mp4` is missing.
   - Remove the iPhone fallback photo and its attribution chip from the default path.
   - Logos:
     - Fetch each company's logo once with `GET https://moneta-proxy.kelavosy.workers.dev/assets/<id>`. The response's `data.logoPath` is a path on the same host.
     - Save the files under `video/public/hook/`, which is committed. Use at least 12 buyable companies, with Coca-Cola, Apple, Alphabet, McDonald's and Nike included.
     - Credit CoinGecko as the image source in `video/README.md`.
   - Ring colors: take the Jar ring colors from the app's logic in `apps/mobile/src/features/jar/util/jar-ring.ts` (`LOGO_HUES`). Read it; do not import across the boundary.
   - Accent font: bundle one open-licensed italic serif with its license file, the way Geist is bundled.
2. **Music fade.** Fade `music.mp3` in over 0.5 s and out over the last 2 s of the composition, and keep the existing ducking. Without the file, nothing changes.
3. **Fallback honesty.** The remaining fallback stills show Apple. Leave them, but print one warning per missing clip during `render`, so a final render with missing clips is visible.

## Constraints

- Follow `AGENTS.md`. No secrets. English copy. Keep "Powered by CoinGecko API" wherever market data appears.
- Style: background #0a0a0b, gold #e9b44c, Geist. No flashes, glitch effects or em dashes in on-screen text.
- Keep every scene's length driven by its audio, and keep the 2:50 hard limit.
- Add a dependency only with a one-line reason.

## Done when

- `npm run typecheck`, `npm run captions` and `npm run preview` pass. Paste their output.
- Preview stills of the hook at 1 s, 3 s and 5 s are saved in `video/out/preview/` and committed, and they match the storyboard.
- There are no black frames in the preview: run `ffmpeg -i out/preview/moneta-demo.mp4 -vf blackdetect=d=0.05 -f null -` and report zero hits outside intentional fades.
- The report lists changed files, the decisions made, and anything not done.
- Work is committed on branch `nabotz/demo-video-final`.

The final render with audio happens after the owner approves the hook stills. The deadline is 15 December 2026 23:59 UTC.
