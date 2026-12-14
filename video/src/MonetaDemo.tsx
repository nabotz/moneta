import {useEffect, type CSSProperties} from 'react';
import {
  AbsoluteFill, Easing, Freeze, Html5Audio, Img, OffthreadVideo, Sequence,
  interpolate, staticFile, useCurrentFrame, useDelayRender,
} from 'remotion';
import {FADE_FRAMES, musicLevel, treatmentFor, type DemoProps, type TimedScene} from './timeline';
import './style.css';

const CREDIT = 'Powered by CoinGecko API';
const fill: CSSProperties = {height: '100%', width: '100%'};
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const ease = Easing.bezier(0.2, 0, 0, 1);
let geist: Promise<FontFace> | undefined;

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

function Shot({scene, first}: {scene: TimedScene; first: boolean}) {
  const frame = useCurrentFrame();
  const {id, video, videoFrames, frames, chapter, headline} = scene;
  const hook = id === '01-hook';
  const end = scene.clip === 'end-card';
  const treatment = treatmentFor(id);
  const opacity = first ? 1 : interpolate(frame, [0, FADE_FRAMES], [0, 1], {
    ...clamp, easing: Easing.inOut(Easing.sin),
  });
  const scale = interpolate(frame, [0, frames - 1], [1, treatment?.detailZoom ? 1.12 : video ? 1 : 1.045], {
    ...clamp, easing: ease,
  });
  const mediaStyle: CSSProperties = {...fill, objectFit: hook || !video ? 'cover' : 'contain'};

  const lastVideoFrame = Math.min(frames, videoFrames ?? frames) - 1;
  const media = video ? (
    <Freeze frame={lastVideoFrame} active={frame > lastVideoFrame}>
      <OffthreadVideo src={video} muted style={mediaStyle} />
    </Freeze>
  ) : end ? null : (
    <Img src={staticFile(`fallback/${treatment.fallback}`)} style={mediaStyle} />
  );

  return (
    <AbsoluteFill className="shot" style={{opacity}}>
      {end ? <EndCard headline={headline} /> : hook ? (
        <>
          <AbsoluteFill style={{transform: `scale(${scale})`}}>{media}</AbsoluteFill>
          {!video && <div className="photo-credit">Photo by Pang Kakit, cropped. CC BY-SA 4.0.</div>}
        </>
      ) : (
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
    const handle = delayRender('Loading Geist');
    if (!geist) {
      geist = new FontFace('Geist', `url(${staticFile('brand/Geist-Variable.ttf')})`, {weight: '100 900'}).load();
    }
    void geist.then((font) => {
      document.fonts.add(font);
      continueRender(handle);
    }, cancelRender);
    return () => continueRender(handle);
  }, [delayRender, continueRender, cancelRender]);

  const current = scenes.find(({start, frames}) => frame >= start && frame < start + frames);
  return (
    <AbsoluteFill className="moneta-demo">
      {scenes.map((scene, i) => (
        <Sequence key={scene.id} name={scene.id} from={scene.start}
          durationInFrames={scene.frames + (i < scenes.length - 1 ? FADE_FRAMES : 0)}>
          <Shot scene={scene} first={i === 0} />
        </Sequence>
      ))}
      {scenes.map(({id, audio, start, voiceFrames}) => audio && (
        <Sequence key={id} name={`${id} narration`} from={start} durationInFrames={voiceFrames}>
          <Html5Audio src={audio} />
        </Sequence>
      ))}
      {music && <Html5Audio src={music} loop loopVolumeCurveBehavior="extend" volume={(f) => musicLevel(f, scenes)} />}
      <div className="caption"><span>{current?.caption}</span></div>
    </AbsoluteFill>
  );
}
