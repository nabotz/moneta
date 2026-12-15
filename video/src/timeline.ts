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
  '06-wallet': {fallback: '05-buy-review.png', market: true},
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

// Sentence starts after the first, in seconds from the start of each take.
// FFmpeg silencedetect (-35 dB, 150 ms), checked against the spoken phrases.
const sentenceStarts: Record<string, number[]> = {
  '01-hook': [5.51, 7.37],
  '02-intro': [3.55],
  '03-scan': [2.42, 5.63],
  '04-detail': [3.56],
  '05-review': [1.60, 4.01],
  '06-wallet': [7.27, 11.25],
  '07-jar': [3.66],
  '08-widget': [4.76],
  '10-explore': [4.38],
  '11-end': [1.04, 7.06],
};

function captionLines(sentence: string) {
  if (sentence.length <= 60) return sentence;
  const middle = Math.floor(sentence.length / 2);
  const before = sentence.lastIndexOf(' ', middle);
  const after = sentence.indexOf(' ', middle);
  const split = middle - before <= after - middle ? before : after;
  return `${sentence.slice(0, split)}\n${sentence.slice(split + 1)}`;
}

function cueOffsets(id: string, sentences: string[], speech: number, recorded: boolean) {
  const starts = sentenceStarts[id];
  if (recorded && starts?.length === sentences.length - 1 && starts.every(s => Math.round(s * FPS) < speech)) {
    return [0, ...starts.map(s => Math.round(s * FPS))];
  }
  // Studio without audio, or a script with no reliable pause markers.
  const words = sentences.map(sentence => sentence.split(/\s+/).length);
  const total = words.reduce((sum, count) => sum + count, 0);
  let spoken = 0;
  return words.map(count => {
    const offset = Math.round(speech * spoken / total);
    spoken += count;
    return offset;
  });
}

function positionScenes(scenes: Omit<TimedScene, 'start' | 'cues'>[]): TimedScene[] {
  let start = 0;
  return scenes.map((scene) => {
    const sentences = scene.caption.split(/(?<=[.!?])\s+/);
    const speech = scene.voiceFrames || scene.frames - TAIL_SECONDS * FPS;
    const offsets = cueOffsets(scene.id, sentences, speech, Boolean(scene.audio));
    const cues = offsets.map((offset, i) => ({
      start: start + offset,
      frames: (offsets[i + 1] ?? scene.frames) - offset,
      caption: captionLines(sentences[i]),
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
  // The -7.3 LUFS track sits near -38 LUFS under the owner's -20 to -18
  // LUFS mono takes. Ease up only slightly between scenes.
  const rampFrames = 12;
  let level = 0.05;
  for (const {start, voiceFrames} of scenes) {
    if (!voiceFrames) continue;
    const afterVoice = frame - (start + voiceFrames - 1);
    const distance = Math.max(start - frame, afterVoice, 0);
    const release = (1 - Math.cos(Math.PI * Math.min(distance / rampFrames, 1))) / 2;
    level = Math.min(level, 0.03 + 0.02 * release);
  }
  const remaining = totalFrames(scenes) - 1 - frame;
  const fade = Math.max(0, Math.min(1, frame / (0.5 * FPS), remaining / (2 * FPS)));
  return level * fade;
}
