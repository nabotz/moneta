import {useEffect, type CSSProperties} from 'react';
import {
  AbsoluteFill, Freeze, Html5Audio, Img, OffthreadVideo, Sequence,
  staticFile, useCurrentFrame, useDelayRender,
} from 'remotion';
import {FADE_FRAMES, musicLevel, treatmentFor, type DemoProps, type TimedScene} from './timeline';
import {HookMosaic} from './HookMosaic';
import {ease, KineticTitle, OrbitStage, SceneCue} from './Motion';
import './style.css';

const CREDIT = 'Powered by CoinGecko API';
const fill: CSSProperties = {height: '100%', width: '100%'};
let fonts: Promise<FontFace[]> | undefined;

function EndCard({headline}: {headline: string}) {
  const f = useCurrentFrame();
  const icon = ease(f, 0, 17);
  const title = ease(f, 4, 21);
  const links = ease(f, 10, 27);
  return (
    <div className="end-card">
      <Img className="argus" src={staticFile('brand/argus.png')} alt="Argus"
        style={{scale: 0.68 + icon * 0.32, opacity: icon, translate: `0 ${95 * (1 - icon)}px`}} />
      <h1 style={{opacity: title, translate: `0 ${28 * (1 - title)}px`}}>
        {headline.slice(0, headline.lastIndexOf(' '))} <em>{headline.split(' ').at(-1)}</em>
      </h1>
      <div style={{opacity: links, translate: `0 ${18 * (1 - links)}px`}}>
        <p className="site">monetaown.xyz</p>
        <p>Android APK on GitHub: github.com/nabotz/moneta</p>
        <p className="credits">Built for Solana Seeker. {CREDIT}.</p>
      </div>
    </div>
  );
}

function Footage({scene}: {scene: TimedScene}) {
  const frame = useCurrentFrame();
  const {id, video, videoFrames, frames} = scene;
  const hook = id === '01-hook';
  const treatment = treatmentFor(id);
  const mediaStyle: CSSProperties = {...fill, objectFit: hook || !video ? 'cover' : 'contain'};

  // In the A55 scan take, shorten only the still photo review and loading holds
  // if the narration would cut off the company match. Keep the camera at 1x.
  const overflow = id === '03-scan' ? Math.max(0, (videoFrames ?? frames) - frames) : 0;
  const reviewSkip = Math.min(overflow, 36);
  const loadingSkip = Math.min(overflow - reviewSkip, 21);
  const skip = (frame >= 100 ? reviewSkip : 0) + (frame + reviewSkip >= 165 ? loadingSkip : 0);
  const lastVideoFrame = Math.min(frames, (videoFrames ?? frames) - skip) - 1;
  const media = video ? (
    <Freeze frame={lastVideoFrame} active={frame > lastVideoFrame}>
      <OffthreadVideo src={video} trimBefore={skip} muted style={mediaStyle} />
    </Freeze>
  ) : hook ? <HookMosaic frames={frames} /> : (
    <Img src={staticFile(`fallback/${treatment.fallback}`)}
      style={{...mediaStyle, scale: 1 + 0.045 * ease(frame, 0, frames)}} />
  );

  if (hook) return <AbsoluteFill style={{opacity: video ? 1 - ease(frame, frames, frames + FADE_FRAMES) : 1}}>{media}</AbsoluteFill>;
  // Reveal only the new screen, keeping the bezel and text out of the wipe.
  const wipe = id === '02-intro' ? 1 : ease(frame, 0, FADE_FRAMES);
  const edge = 120 * wipe - 10;
  return (
    <AbsoluteFill style={{background: 'var(--base)', maskImage: wipe === 1 ? undefined :
      `linear-gradient(258deg, black ${edge - 10}%, transparent ${edge + 10}%)`}}>
      {media}
    </AbsoluteFill>
  );
}

function Phone({shots, end}: {shots: TimedScene[]; end: number}) {
  const frame = useCurrentFrame();
  const enter = ease(frame, shots[0].start - 4, shots[0].start + 21);
  const exit = ease(frame, end - 9, end + 11);
  const detail = shots.find(s => treatmentFor(s.id)?.detailZoom && frame >= s.start && frame < s.start + s.frames);
  const push = detail ? ease(frame, detail.start, detail.start + 32) *
    (1 - ease(frame, detail.start + detail.frames - 23, detail.start + detail.frames)) : 0;
  return (
    <div className="phone-anchor" style={{opacity: enter * (1 - exit)}}>
      <div className="phone" style={{scale: 0.82 + 0.26 * enter + 0.06 * push - 0.35 * exit,
        translate: `0 ${58 * (1 - enter) - 42 * exit}px`}}>
        <div className="screen">
          {shots.map(scene => (
            <Sequence key={scene.id} from={scene.start} durationInFrames={scene.frames + FADE_FRAMES} name={scene.id}>
              <Footage scene={scene} />
            </Sequence>
          ))}
        </div>
      </div>
    </div>
  );
}

export function MonetaDemo({scenes, music}: DemoProps) {
  const frame = useCurrentFrame();
  const {delayRender, continueRender, cancelRender} = useDelayRender();
  useEffect(() => {
    const handle = delayRender('Loading Geist and Instrument Serif');
    fonts ??= Promise.all([
      new FontFace('Geist', `url(${staticFile('brand/Geist-Variable.ttf')})`, {weight: '100 900'}).load(),
      new FontFace('Instrument Serif', `url(${staticFile('brand/InstrumentSerif-Italic.ttf')})`, {style: 'italic'}).load(),
    ]);
    void fonts.then((loaded) => {
      loaded.forEach((font) => document.fonts.add(font));
      continueRender(handle);
    }, cancelRender);
    return () => continueRender(handle);
  }, [delayRender, continueRender, cancelRender]);

  const current = scenes.find(({start, frames}) => frame >= start && frame < start + frames);
  const hook = scenes[0];
  const shots = scenes.slice(1, -1);
  const firstMarket = shots.find(s => treatmentFor(s.id)?.market);
  const end = scenes[scenes.length - 1];
  const cue = current?.cues.find(({start, frames}) => frame >= start && frame < start + frames);
  const captionAge = frame - (cue?.start ?? 0);
  const captionRemaining = (cue?.frames ?? 0) - captionAge;
  // The mosaic carries its own two title beats. Keep the verbatim voice line in the SRT.
  const mosaic = current?.id === '01-hook' && !current.video;
  return (
    <AbsoluteFill className="moneta-demo">
      <OrbitStage intro={shots[0].start} end={end.start} />
      <Sequence name="Hook" durationInFrames={hook.frames + FADE_FRAMES}>
        <Footage scene={hook} />
      </Sequence>
      <Phone shots={shots} end={end.start} />
      {shots.map(scene => (
        <Sequence key={scene.id} name={scene.chapter} from={scene.start} durationInFrames={scene.frames}>
          <KineticTitle scene={scene} />
          <SceneCue scene={scene} />
        </Sequence>
      ))}
      {firstMarket && <p className="credit" style={{opacity: ease(frame, firstMarket.start - 8, firstMarket.start) *
        (1 - ease(frame, end.start, end.start + 11))}}>{CREDIT}</p>}
      <Sequence name="End card" from={end.start} durationInFrames={end.frames}>
        <EndCard headline={end.headline} />
      </Sequence>
      {scenes.map(({id, audio, start, voiceFrames}) => audio && (
        <Sequence key={id} name={`${id} narration`} from={start} durationInFrames={voiceFrames}>
          <Html5Audio src={audio} volume={1.3} />
        </Sequence>
      ))}
      {music && <Html5Audio src={music} loop loopVolumeCurveBehavior="extend" volume={(f) => musicLevel(f, scenes)} />}
      {!mosaic && <div className="caption" style={{opacity: ease(captionAge, -1, 5) * ease(captionRemaining, 0, 6)}}>
        <span>{cue?.caption}</span>
      </div>}
    </AbsoluteFill>
  );
}
