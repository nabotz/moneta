import {AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {JarRing} from './HookMosaic';
import type {TimedScene} from './timeline';

export const ease = (f: number, from: number, to: number) => interpolate(f, [from, to], [0, 1], {
  extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.bezier(0.4, 0, 0.18, 1),
});

// One continuous clock across cuts. The kick in the supplied track lands
// about 160 ms into each 480 ms beat.
export function OrbitStage({intro, end}: {intro: number; end: number}) {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const beats = (frame / fps - 0.16) * 125 / 60;
  const pulse = ((1 + Math.cos(2 * Math.PI * beats)) / 2) ** 3;
  const reveal = ease(frame, intro - 12, intro + 18);
  const close = ease(frame, end - 9, end + 21);
  return (
    <AbsoluteFill className="orbit-stage" style={{opacity: 0.35 + reveal * 0.65}}>
      <svg viewBox="-960 -540 1920 1080" width="100%" height="100%" fill="none"
        style={{scale: 1.35 - 0.35 * reveal + close * 0.58, translate: `0 ${-42 * reveal - 126 * close}px`}}>
        <defs>
          <radialGradient id="amber">
            <stop stopColor="#e9b44c" stopOpacity=".24" />
            <stop offset=".55" stopColor="#c88326" stopOpacity=".08" />
            <stop offset="1" stopColor="#b57a2a" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="arc-light" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop stopColor="#efc376" stopOpacity=".04" />
            <stop offset=".46" stopColor="#efc376" stopOpacity=".5" />
            <stop offset="1" stopColor="#efc376" stopOpacity=".04" />
          </linearGradient>
        </defs>
        <circle r={508 + pulse * 8} fill="url(#amber)" />
        {[295, 356, 428].map((r, i) => (
          <g key={r} transform={`rotate(${i * 132 + beats * (i === 1 ? -3 : 2)})`}>
            <circle r={r} stroke="#e9b44c" strokeOpacity={0.15 - i * 0.035} />
            <circle r={r} stroke="url(#arc-light)" strokeWidth="2" pathLength="360" strokeDasharray="72 288" />
            <circle cx={r} r={3.5 + pulse} fill="#f2c574" />
            <circle cx={r} r={9 + pulse * 4} fill="#edb854" opacity=".1" />
          </g>
        ))}
      </svg>
    </AbsoluteFill>
  );
}

// Reveal the list of names individually. Other headlines open with two words.
export function KineticTitle({scene}: {scene: TimedScene}) {
  const f = useCurrentFrame();
  const words = scene.headline.split(' ');
  const rows = scene.id === '10-explore' ? words : [words.slice(0, 2).join(' '), words.slice(2).join(' ')];
  const enter = ease(f, 0, 16);
  const exit = ease(f, scene.frames - 12, scene.frames);
  return (
    <div className="scene-title" style={{opacity: 1 - exit, translate: `0 ${-28 * exit}px`}}>
      <p className="chapter" style={{opacity: enter}}>
        <span style={{scale: `${enter} 1`}} />{scene.chapter}
      </p>
      <h1 style={{fontSize: scene.id === '05-review' ? 86 : undefined}}>{rows.map((row, i) => {
        const show = ease(f, 2 + i * 3, 20 + i * 3);
        return (
          <span className="title-mask" key={i}>
            <span style={{display: 'block', opacity: Math.min(1, show * 2), translate: `0 ${(1 - show) * 142}%`}}>
              {i === rows.length - 1 ? <em>{row}</em> : row}
            </span>
          </span>
        );
      })}</h1>
    </div>
  );
}

function Mark({id, size = 94}: {id: string; size?: number}) {
  return <Img src={staticFile(id === 'argus' ? 'brand/argus.png' : `hook/${id}.png`)}
    style={{width: size, height: size, borderRadius: '26%'}} />;
}

// A single visual cue beside each phone take. No market values are simulated.
function Illustration({scene, f}: {scene: TimedScene; f: number}) {
  const draw = ease(f, 11, 39);
  const t = f / scene.frames;
  const line = {stroke: 'currentColor', strokeWidth: 5, strokeLinecap: 'round', fill: 'none'} as const;
  switch (scene.id) {
    case '02-intro':
      return <div style={{rotate: `${(1 - draw) * -18}deg`}}><Mark id="argus" size={140} /></div>;
    case '03-scan':
      return <>
        <div style={{scale: 0.85 + draw * 0.15}}><Mark id={scene.video ? 'coca-cola' : 'apple'} /></div>
        <svg viewBox="0 0 240 240" {...line}>
          <path pathLength="1" strokeDasharray={`${draw} 1`}
            d="M73 40H58Q40 40 40 58V73 M167 40H182Q200 40 200 58V73 M40 167V182Q40 200 58 200H73 M200 167V182Q200 200 182 200H167" />
          <path strokeWidth="3" d={`M48 ${120 - 66 * Math.cos(t * Math.PI * 4)}h144`}
            opacity={draw * (1 - ease(t, 0.7, 0.82))} />
        </svg>
      </>;
    case '04-detail':
      return <svg viewBox="0 0 240 240" {...line} strokeLinejoin="round">
        <path d="M36 46V176Q36 190 50 190H204" opacity="0.6"
          pathLength="1" strokeDasharray={`${draw} 1`} />
        <path d="M62 132L94 92L126 122L163 69L198 99" strokeWidth="7"
          pathLength="1" strokeDasharray={`${ease(f, 20, 50)} 1`} />
        <circle cx="198" cy="99" r="7" fill="currentColor" opacity={ease(f, 47, 54)} />
      </svg>;
    case '05-review':
      return <>
        <svg viewBox="0 0 240 240" {...line}>
          <circle cx="120" cy="120" r="101" pathLength="1" strokeWidth="3" transform="rotate(-90 120 120)"
            strokeDasharray={`${draw} 1`} />
          <circle cx="120" cy="120" r="90" opacity={0.65 * draw} strokeWidth="6" pathLength="360"
            strokeDasharray="0.8 5.2" strokeLinecap="butt" transform={`rotate(${60 * t} 120 120)`} />
        </svg>
        <span style={{scale: 0.78 + draw * 0.22}}>$5</span>
      </>;
    case '06-wallet':
      return <svg viewBox="0 0 240 240" {...line} strokeLinejoin="round">
        <path pathLength="1" strokeDasharray={`${draw} 1`} d="M120 35 Q155 54 190 60V114Q190 171 120 207 Q50 171 50 114V60Q85 54 120 35Z" />
        <rect x="91" y="111" width="58" height="44" rx="10" opacity={draw} />
        <path d="M102 111V95A18 18 0 0 1 138 95V111 M120 129V136"
          pathLength="1" strokeDasharray={`${ease(f, 28, 49)} 1`} />
      </svg>;
    case '07-jar':
      return <div style={{position: 'absolute', inset: 0, scale: 2.05, rotate: `${(1 - draw) * -48}deg`}}>
        <JarRing draw={draw} />
      </div>;
    case '08-widget':
      return <svg viewBox="0 0 240 240" {...line}>
        <rect x="38" y="48" width="164" height="82" rx="20" pathLength="1" strokeDasharray={`${draw} 1`} />
        <circle cx="81" cy="89" r="19" opacity={draw} />
        <path d="M124 82H171 M124 97H153" opacity={draw} />
        {[0, 1, 2, 3].map(i => <rect key={i} x={38 + i * 44} y="156" width="32" height="32" rx="9"
          strokeWidth="3" opacity={ease(f, 19 + i * 3, 32 + i * 3)} />)}
      </svg>;
    case '10-explore': {
      const turn = ease(t, 0.23, 0.35) + ease(t, 0.56, 0.68) + ease(t, 0.8, 0.92);
      return <>{['apple', 'coca-cola', 'microsoft'].map((id, i) => {
        const angle = (i - 1 + turn) * Math.PI * 2 / 3;
        const depth = (1 + Math.cos(angle)) / 2;
        return (
          <div key={id} style={{position: 'absolute', translate: `${Math.sin(angle) * 107 * draw}px ${22 - depth * 42}px`,
            scale: 0.68 + 0.37 * depth, rotate: `${Math.sin(angle) * 13}deg`, zIndex: Math.round(depth * 100)}}>
            <Mark id={id} size={110} />
          </div>
        );
      })}</>;
    }
    default: return null;
  }
}

export function SceneCue({scene}: {scene: TimedScene}) {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  // Start the coin with "Let's start with five dollars", not the weekly choice.
  const example = scene.id === '05-review' ? scene.cues[1] : undefined;
  const delay = example ? example.start - scene.start : 0;
  const show = ease(f - delay, example ? 0 : 6, example ? 15 : 24) * (1 - ease(f, scene.frames - 14, scene.frames));
  return (
    <div className="scene-cue" style={{opacity: show, scale: 0.88 + show * 0.12,
      translate: `0 ${-7 * Math.sin(f / fps * 2)}px`}}>
      <Illustration scene={scene} f={f - delay} />
      {scene.id === '06-wallet' && <p className="demo-label">Demo, no funds needed</p>}
    </div>
  );
}
