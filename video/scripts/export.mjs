import {mkdir, rm, writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {bundle} from '@remotion/bundler';
import {openBrowser, renderMedia, renderStill, selectComposition} from '@remotion/renderer';

const mode = process.argv[2];
if (!['captions', 'preview', 'render'].includes(mode)) throw new Error('Expected captions, preview or render.');
const root = fileURLToPath(new URL('../', import.meta.url));
const out = resolve(root, 'out');
const logLevel = 'error';
const inputProps = {};
const serveUrl = await bundle({entryPoint: resolve(root, 'src/index.ts'), publicDir: resolve(root, 'public')});

try {
  const puppeteerInstance = await openBrowser('chrome', {logLevel});
  try {
    const options = {serveUrl, inputProps, puppeteerInstance, logLevel};
    const composition = await selectComposition({...options, id: 'MonetaDemo'});
    const {fps, durationInFrames, props: {scenes}} = composition;
    await mkdir(out, {recursive: true});

    if (mode === 'captions') {
      const timestamp = (frame) => {
        const ms = Math.round(frame * 1000 / fps);
        return new Date(ms).toISOString().slice(11, 23).replace('.', ',');
      };
      const cues = scenes.flatMap(scene => scene.cues);
      const srt = cues.map(({start, frames, caption}, i) => (
        `${i + 1}\n${timestamp(start)} --> ${timestamp(start + frames)}\n${caption}\n`
      )).join('\n');
      await writeFile(resolve(out, 'moneta-demo.srt'), srt, 'utf8');
      console.log(`out/moneta-demo.srt: ${cues.length} cues`);
    } else {
      const preview = mode === 'preview';
      for (const {id, clip, video} of scenes) {
        if (!video && clip !== 'end-card') {
          const fallback = id === '01-hook' ? 'the planned HookMosaic animation' : 'a fallback screenshot';
          console.warn(`Warning: missing clips/${clip}.mp4 for ${id}. Using ${fallback}.`);
        }
      }
      if (preview) {
        await mkdir(resolve(out, 'preview'), {recursive: true});
        const still = async (name, frame) => {
          const output = `out/preview/${name}.png`;
          await renderStill({...options, composition, frame, output: resolve(root, output)});
          console.log(output);
        };
        const hook = scenes.find((scene) => scene.id === '01-hook');
        for (const seconds of [1, 3, 5]) {
          const offset = Math.min(seconds * fps, hook.frames - 1);
          if (offset < seconds * fps) console.warn(`Hook ends before ${seconds}s. Capturing its last frame.`);
          await still(`hook-${seconds}s`, hook.start + offset);
        }
        for (const [id, name] of [['06-wallet', 'wallet'], ['11-end', 'end-card']]) {
          const {start, frames} = scenes.find((scene) => scene.id === id);
          await still(name, start + Math.floor(frames * 0.75));
        }
      }
      const output = preview ? 'out/preview/moneta-demo.mp4' : 'out/moneta-demo.mp4';
      await renderMedia({
        ...options,
        composition,
        codec: 'h264',
        pixelFormat: 'yuv420p',
        concurrency: 4,
        scale: preview ? 0.5 : 1,
        x264Preset: preview ? 'ultrafast' : 'medium',
        outputLocation: resolve(root, output),
      });
      console.log(output);
    }
    console.log(`MonetaDemo: ${durationInFrames} frames at ${fps} fps (${(durationInFrames / fps).toFixed(2)}s)`);
  } finally {
    await puppeteerInstance.close({silent: true});
  }
} finally {
  await rm(serveUrl, {recursive: true, force: true});
}
