import {getAudioDurationInSeconds, getVideoMetadata} from '@remotion/media-utils';
import {getStaticFiles, type CalculateMetadataFunction} from 'remotion';
import narration from '../../docs/release/video/narration.json';

export const FPS = 30;
export const FADE_FRAMES = 15;
const MAX_SECONDS = 170;
const TAIL_SECONDS = 0.6;

const treatment: Record<string, {fallback: string; market?: boolean; detailZoom?: boolean}> = {
  '02-intro': {fallback: '01-intro.png'},
  '03-scan': {fallback: '03-scan-results.png', market: true},
  '04-detail': {fallback: '04-company-detail.png', market: true},
  '05-review': {fallback: '05b-buy-review-skr.png', market: true},
  '06-wallet': {fallback: '05-buy-review.png', market: true, detailZoom: true},
  '07-jar': {fallback: '07-jar.png', market: true},
  '08-widget': {fallback: '07-jar.png', market: true, detailZoom: true},
  '09-alert': {fallback: '02-explore.png', market: true},
  '10-explore': {fallback: '02-explore.png', market: true},
};

type SourceScene = (typeof narration.scenes)[number];
export type TimedScene = SourceScene & {
  start: number;
  cues: {start: number; frames: number; caption: string}[];
  frames: number;
  voiceFrames: number;
  audio?: string;
  video?: string;
  videoFrames?: number;
};
export type DemoProps = {scenes: TimedScene[]; music?: string};

export const treatmentFor = (id: string) => treatment[id];
export const totalFrames = (scenes: TimedScene[]) => scenes.reduce((n, s) => n + s.frames, 0);

function estimatedSeconds(tts: string) {
  return tts.replace(/\[[^\]]*\]/g, '').trim().split(/\s+/).length / 2.6;
}

function positionScenes(scenes: Omit<TimedScene, 'start' | 'cues'>[]): TimedScene[] {
  let start = 0;
  return scenes.map((scene) => {
    // The first two pauses in Miles' 9.64s review take separate the
    // weekly choice, the example and the payment options.
    const sentences = scene.caption.split(/(?<=\.)\s+/);
    const review = scene.id === '05-review' && sentences.length === 3;
    const speech = scene.voiceFrames || scene.frames - TAIL_SECONDS * FPS;
    const offsets = review ? [0, Math.round(speech * 2.2 / 9.64), Math.round(speech * 4.1 / 9.64)] : [0];
    const cues = offsets.map((offset, i) => ({
      start: start + offset,
      frames: (offsets[i + 1] ?? scene.frames) - offset,
      caption: review ? sentences[i] : scene.caption,
    }));
    const positioned = {...scene, start, cues};
    start += scene.frames;
    return positioned;
  });
}

const framesWithTail = (seconds: number) => Math.ceil((seconds + TAIL_SECONDS) * FPS);

export const defaultProps: DemoProps = {
  scenes: positionScenes(narration.scenes.map((scene) => ({
    ...scene,
    frames: framesWithTail(estimatedSeconds(scene.tts)),
    voiceFrames: 0,
  }))),
};

export const calculateMetadata: CalculateMetadataFunction<DemoProps> = async () => {
  const files = new Map(getStaticFiles().map(({name, src}) => [name, src]));
  const scenes = positionScenes(await Promise.all(narration.scenes.map(async (scene) => {
    const audio = files.get(`audio/${scene.id}.mp3`);
    const video = scene.clip === 'end-card' ? undefined : files.get(`clips/${scene.clip}.mp4`);
    const [seconds, clipInfo] = await Promise.all([
      audio ? getAudioDurationInSeconds(audio) : estimatedSeconds(scene.tts),
      video ? getVideoMetadata(video) : undefined,
    ]);
    if (!Number.isFinite(seconds) || seconds <= 0) {
      throw new Error(`Invalid narration duration: ${scene.id}`);
    }
    return {
      ...scene,
      audio,
      video,
      frames: framesWithTail(seconds),
      voiceFrames: audio ? Math.ceil(seconds * FPS) : 0,
      videoFrames: clipInfo ? Math.max(1, Math.floor(clipInfo.durationInSeconds * FPS)) : undefined,
    };
  })));
  const durationInFrames = totalFrames(scenes);
  if (durationInFrames > MAX_SECONDS * FPS) {
    throw new Error(`MonetaDemo is ${(durationInFrames / FPS).toFixed(2)}s. Shorten the takes to fit 2:50 without cutting off narration.`);
  }
  return {durationInFrames, props: {scenes, music: files.get('music.mp3')}};
};

export function musicLevel(frame: number, scenes: TimedScene[]) {
  // Deep Techno Ambience is mastered at about -7 LUFS. Keep it behind Miles
  // and use a curved release so the short gaps between lines don't pump.
  const rampFrames = 12;
  let level = 0.1;
  for (const {start, voiceFrames} of scenes) {
    if (!voiceFrames) continue;
    const afterVoice = frame - (start + voiceFrames - 1);
    const distance = Math.max(start - frame, afterVoice, 0);
    const release = (1 - Math.cos(Math.PI * Math.min(distance / rampFrames, 1))) / 2;
    level = Math.min(level, 0.06 + 0.04 * release);
  }
  const remaining = totalFrames(scenes) - 1 - frame;
  const fade = Math.max(0, Math.min(1, frame / (0.5 * FPS), remaining / (2 * FPS)));
  return level * fade;
}
