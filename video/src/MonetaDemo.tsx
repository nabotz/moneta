import {useEffect, type CSSProperties} from 'react';
import {
  AbsoluteFill, Easing, Freeze, Html5Audio, Img, OffthreadVideo, Sequence,
  interpolate, staticFile, useCurrentFrame, useDelayRender,
} from 'remotion';
import {FADE_FRAMES, musicLevel, treatmentFor, type DemoProps, type TimedScene} from './timeline';
import {HookMosaic} from './HookMosaic';
import './style.css';

const CREDIT = 'Powered by CoinGecko API';
const fill: CSSProperties = {height: '100%', width: '100%'};
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const ease = Easing.bezier(0.2, 0, 0, 1);
let fonts: Promise<FontFace[]> | undefined;

function EndCard({headline}: {headline: string}) {
  return (
    <div className="end-card">
      <Img className="argus" src={staticFile('brand/argus.png')} alt="Argus" />
      <h1>{headline}</h1>
      <p className="site">monetaown.xyz</p>
      <p>Android APK on GitHub: github.com/nabotz/moneta</p>
      <p className="credits">Built for Solana Seeker. {CREDIT}.</p>
    </div>
  );
}

function Shot({scene, cut}: {scene: TimedScene; cut: boolean}) {
  const frame = useCurrentFrame();
  const {id, video, videoFrames, frames, chapter, headline} = scene;
  const hook = id === '01-hook';
  const end = scene.clip === 'end-card';
  const treatment = treatmentFor(id);
  const opacity = cut ? 1 : interpolate(frame, [0, FADE_FRAMES], [0, 1], {
    ...clamp, easing: Easing.inOut(Easing.sin),
  });
  const scale = interpolate(frame, [0, frames - 1], [1, treatment?.detailZoom ? 1.12 : video ? 1 : 1.045], {
    ...clamp, easing: ease,
  });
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
  ) : end ? null : hook ? <HookMosaic frames={frames} /> : (
    <Img src={staticFile(`fallback/${treatment.fallback}`)} style={mediaStyle} />
  );

  return (
    <AbsoluteFill className="shot" style={{opacity}}>
      {end ? <EndCard headline={headline} /> : hook ? media : (
        <>
          <div className="scene-title">
            <p className="chapter">{chapter}</p>
            <h1>{headline}</h1>
          </div>
          <div className="phone-anchor">
            <div className="phone" style={{transform: `scale(${scale})`}}>
              <div className="screen">{media}</div>
            </div>
          </div>
          {(treatment?.market || id === '06-wallet') && (
            <div className="scene-labels">
              {id === '06-wallet' && <p className="demo-label">Demo, no funds needed</p>}
              {treatment?.market && <p>{CREDIT}</p>}
            </div>
          )}
        </>
      )}
    </AbsoluteFill>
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
  // The mosaic carries its own two title beats. Keep the verbatim voice line in the SRT.
  const mosaic = current?.id === '01-hook' && !current.video;
  return (
    <AbsoluteFill className="moneta-demo">
      {scenes.map((scene, i) => (
        <Sequence key={scene.id} name={scene.id} from={scene.start}
          durationInFrames={scene.frames + (scene.id !== '01-hook' && i < scenes.length - 1 ? FADE_FRAMES : 0)}>
          <Shot scene={scene} cut={i === 0 || scenes[i - 1].id === '01-hook'} />
        </Sequence>
      ))}
      {scenes.map(({id, audio, start, voiceFrames}) => audio && (
        <Sequence key={id} name={`${id} narration`} from={start} durationInFrames={voiceFrames}>
          <Html5Audio src={audio} />
        </Sequence>
      ))}
      {music && <Html5Audio src={music} loop loopVolumeCurveBehavior="extend" volume={(f) => musicLevel(f, scenes)} />}
      {!mosaic && <div className="caption"><span>{current?.caption}</span></div>}
    </AbsoluteFill>
  );
}
