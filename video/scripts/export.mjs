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
      const srt = scenes.map(({start, frames, caption}, i) => (
        `${i + 1}\n${timestamp(start)} --> ${timestamp(start + frames)}\n${caption}\n`
      )).join('\n');
      await writeFile(resolve(out, 'moneta-demo.srt'), srt, 'utf8');
      console.log(`out/moneta-demo.srt: ${scenes.length} cues`);
    } else {
      const preview = mode === 'preview';
      if (preview) {
        await mkdir(resolve(out, 'preview'), {recursive: true});
        for (const [id, name] of [['01-hook', 'hook'], ['06-wallet', 'wallet'], ['11-end', 'end-card']]) {
          const {start, frames} = scenes.find((scene) => scene.id === id);
          const output = `out/preview/${name}.png`;
          await renderStill({...options, composition, frame: start + Math.floor(frames * 0.75), output: resolve(root, output)});
          console.log(output);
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
