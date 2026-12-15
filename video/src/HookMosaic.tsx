import {AbsoluteFill, Easing, Img, Interactive, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {FADE_FRAMES, type TimedScene} from './timeline';

// Clockwise, equal weights. Dark Jar palette from jar-ring.ts (LOGO_HUES,
// neutral fallbacks and 45° collision turns, OKLCH lightness 0.74, chroma 0.13).
const brands = [
  ['coca-cola', '#f2897e'],
  ['amazon', '#e39849'],
  ['nvidia', '#91bb5e'],
  ['microsoft', '#50b5f3'],
  ['nike', '#ca91e3'],
  ['apple', '#00c3cb'],
  ['mcdonald-s', '#51c490'],
  ['meta-platforms', '#70adfb'],
  ['alphabet-class-a', '#f2897b'],
  ['intel', '#5db2f7'],
  ['tesla', '#f28881'],
  ['coinbase', '#e987b2'],
] as const;

const step = 360 / brands.length;
const radius = 384;
const stroke = radius * 21 / 109;
const tile = 174;
const pitch = 230;
const ease = Easing.inOut(Easing.sin);
const progress = (time: number, start: number, end: number) =>
  interpolate(time, [start, end], [0, 1], {
    easing: ease, extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
  });

export function JarRing({draw, orbit = radius}: {draw: number; orbit?: number}) {
  // Grow outward from each tile's landing point, leaving the Jar's 14° breaks.
  const span = (step - 14) * draw;
  return (
    <svg width="100%" height="100%" viewBox="-960 -540 1920 1080"
      style={{position: 'absolute', scale: orbit / radius}}>
      <defs>
        {brands.map(([id, color]) => (
          <radialGradient key={id} id={`rim-${id}`} gradientUnits="userSpaceOnUse" cx="0" cy="0" r={radius + stroke / 2}>
            <stop offset="87%" stopColor={color} stopOpacity={0.66} />
            <stop offset="94%" stopColor={color} stopOpacity={0.93} />
            <stop offset="100%" stopColor={color} />
          </radialGradient>
        ))}
      </defs>
      {brands.map(([id], index) => (
        <circle key={id} r={radius} fill="none" stroke={`url(#rim-${id})`} strokeLinecap="round"
          strokeWidth={stroke} pathLength={360}
          strokeDasharray={`${span} 360`} opacity={progress(draw, 0.08, 0.7)}
          transform={`rotate(${(index + 0.5) * step - 90 - span / 2})`} />
      ))}
    </svg>
  );
}

// Each row feeds one semicircle in reading order. Surplus tiles leave at the edges.
function LogoRow({time, top, orbit}: {time: number; top: boolean; orbit: number}) {
  const direction = top ? -1 : 1;
  const travel = Math.min(time - 2, 0) * 310 + 52 * progress(time, 2, 2.65);
  // The middle six slots in each row follow the ring. Offset the outer repeats.
  const row = top ? [6, 3, 7, 9, 10, 11, 0, 1, 2, 5, 8, 4] : [1, 9, 2, 8, 7, 6, 5, 4, 3, 10, 11, 0];
  return row.map((index, i) => {
    const column = i - 3;
    const slot = column - 2.5;
    const [id] = brands[index];
    const extra = column < 0 || column > 5;
    const delay = Math.abs(slot) * 0.06;
    const gather = progress(time, 2 + delay, 3.27 + delay);
    const dissolve = extra ? progress(time, 2, 2.7) : progress(time, 3.46 + delay, 3.94 + delay);
    if (dissolve === 1) return null;

    const angle = ((index + 0.5) * step - 18 * (1 - gather)) * Math.PI / 180;
    const x = slot * pitch - direction * travel;
    const y = direction * 314;
    const amount = extra ? 0 : gather;
    const dx = x + (orbit * Math.sin(angle) - x) * amount;
    const dy = y - (orbit * Math.cos(angle) + y) * amount;
    const edge = interpolate(Math.abs(dx), [655, 1030], [1, 0.08], {
      extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
    });
    return (
      <div key={i} style={{
        position: 'absolute', width: tile, height: tile, overflow: 'hidden',
        left: 960 + dx - tile / 2, top: 540 + dy - tile / 2,
        borderRadius: `${23 + 27 * gather}%`, opacity: edge * (1 - dissolve),
        outline: `${6 * gather}px solid var(--base)`,
        scale: (1 - 0.5 * gather) * (1 - 0.66 * dissolve),
      }}>
        <Img src={staticFile(`hook/${id}.png`)} alt={id}
          style={{width: '100%', height: '100%', scale: id === 'nike' || id === 'mcdonald-s' ? 1.52 : 1}} />
      </div>
    );
  });
}

export function HookMosaic({scene}: {scene: TimedScene}) {
  const frame = useCurrentFrame();
  const {frames, start, cues} = scene;
  const everyday = cues[1].start - start;
  const ownership = cues[2].start - start;
  // Keep the rows moving through the list. Gather just before the question
  // so the ring and title appear together on the third sentence.
  const gather = ownership - Math.round(cues[1].frames * 0.4);
  const time = interpolate(frame, [0, gather, ownership, frames], [0, 2, 3.24, 6], {
    extrapolateRight: 'clamp',
  });
  const enter = progress(frame, everyday - 3, everyday + 8);
  const accent = progress(frame, everyday + 2, everyday + 15);
  const exit = progress(frame, gather, ownership - 2);
  const question = progress(time, 3.24, 3.96);
  const release = progress(frame, frames - 6, frames + FADE_FRAMES);
  const orbit = radius * (1 + 0.035 * (1 - progress(time, 3.3, 4.35)));
  return (
    <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', opacity: 1 - release,
      scale: 1 + 0.55 * release}}>
      <JarRing draw={progress(time, 3, 3.66)} orbit={orbit} />
      <LogoRow time={time} orbit={orbit} top />
      <LogoRow time={time} orbit={orbit} top={false} />
      {exit < 1 && (
        <Interactive.Div name="Everyday brands" className="hook-title" style={{
          fontSize: 144, opacity: enter * (1 - exit),
          translate: `0 ${28 * (1 - enter) - 25 * exit}px`,
          scale: 1 - 0.09 * exit,
        }}>
          You use these <em style={{display: 'inline-block', opacity: accent,
            translate: `0 ${36 * (1 - accent)}px`}}>every day.</em>
        </Interactive.Div>
      )}
      {question > 0 && (
        <Interactive.Div name="Ownership question" className="hook-title" style={{
          fontSize: 96, opacity: question * (1 - progress(time, 5.52, 6)),
          translate: `0 ${22 * (1 - question)}px`,
        }}>
          Do you <em>own</em><br />any of them?
        </Interactive.Div>
      )}
    </AbsoluteFill>
  );
}
