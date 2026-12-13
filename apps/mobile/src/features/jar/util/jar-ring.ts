/**
 * Jar ring colours. Each company keeps the hue of its own logo, so the logo in the mix list is the legend.
 * Pure and free of React Native imports so it can be unit tested.
 */

/**
 * Dominant logo hue in OKLCH degrees for each buyable asset, sampled on 13 Dec 2026 from the logos the
 * Moneta proxy serves. null marks a black, white or grey logo.
 */
export const LOGO_HUES: Readonly<Record<string, number | null>> = {
  alibaba: 44,
  'alphabet-class-a': 29,
  amazon: 65,
  'amc-entertainment': 22,
  amd: null,
  'anduril-pre-ipo': null,
  'anthropic-pre-ipo': 57,
  apple: null,
  'berkshire-hathaway': 274,
  broadcom: 22,
  'circle-internet-group': null,
  'coca-cola': 27,
  coinbase: 263,
  'cypherpunk-technologies': 142,
  draftkings: 52,
  'eli-lilly': 27,
  gamestop: null,
  'global-x-copper-miners-etf': 48,
  gold: 89,
  'hims-hers-health': null,
  intel: 245,
  'invesco-qqq-etf': null,
  'kalshi-pre-ipo': 127,
  'marvell-technology': null,
  'mcdonald-s': 26,
  'meta-platforms': 255,
  'micron-technology': 319,
  microsoft: 239,
  microstrategy: 23,
  'nebius-group': 119,
  'neuralink-pre-ipo': null,
  nike: null,
  nvidia: 129,
  'openai-pre-ipo': null,
  'palantir-technologies': null,
  'polymarket-pre-ipo': 266,
  'quantum-computing': null,
  'robinhood-markets': 143,
  roblox: null,
  robostrategy: null,
  'rocket-lab': null,
  'roundhill-memory-etf': 277,
  sandisk: 29,
  'sk-hynix': 54,
  spacex: null,
  'spacex-pre-ipo': 252,
  'spdr-gold-shares': 48,
  'spdr-s-p-500-etf-trust': 23,
  'strategy-pp-variable': 44,
  'take-two-interactive-software': null,
  tesla: 25,
  'trump-media-technology-group': 263,
}

/**
 * Spread around the wheel for neutral logos and for assets listed after the sample. Greens and reds are left
 * out so a neutral logo never reads as a gain or a loss.
 */
const FALLBACK_HUES = [250, 300, 200, 340, 75, 225, 280, 190]
const MIN_HUE_GAP = 32
const CHROMA = 0.13

export type RingSlice = { assetId: string; weight: number }
export type RingArc = { assetId: string; color: string; length: number; offset: number }

export const RING_RADIUS = 109
export const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS
const BREAK = (RING_CIRCUMFERENCE * 14) / 360

/** Centre each break on its boundary. Round caps would overwhelm a very small holding. */
export function allocationRing(slices: readonly RingSlice[], lightness: number) {
  const spans = ringArcs(slices, RING_CIRCUMFERENCE, 0, lightness)
  const smallest = Math.min(...spans.map(({ length }) => length))
  const rounded = spans.length > 1 && smallest >= BREAK * 1.5
  const gap = spans.length < 2 ? 0 : rounded ? BREAK : Math.min(4, smallest / 4)
  const arcs = spans.map((span) => ({
    ...span,
    offset: span.offset - gap / 2,
    length: span.length - gap,
  }))
  return { arcs, rounded }
}

/** Points are relative to the centre. Split the small gap evenly between neighbouring touch targets. */
export function ringHit(arcs: readonly RingArc[], x: number, y: number) {
  if (Math.abs(Math.hypot(x, y) - RING_RADIUS) > 23) return undefined
  const angle = (Math.atan2(x, -y) + 2 * Math.PI) % (2 * Math.PI)
  const distance = angle * RING_RADIUS
  const halfGap = -(arcs[0]?.offset ?? 0)
  return arcs.find((arc) => distance < arc.length - arc.offset + halfGap)?.assetId
}

export function hueDistance(a: number, b: number) {
  const d = Math.abs(a - b) % 360
  return d > 180 ? 360 - d : d
}

function fallbackHue(assetId: string) {
  let hash = 0
  for (const char of assetId) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  return FALLBACK_HUES[hash % FALLBACK_HUES.length]
}

/** Larger slices keep their logo hue. A later slice that lands too close to an earlier one turns 45 degrees. */
export function ringHues(slices: readonly RingSlice[]) {
  const used: number[] = []
  const hues = new Map<string, number>()
  for (const { assetId } of [...slices].sort((a, b) => b.weight - a.weight)) {
    let hue = LOGO_HUES[assetId] ?? fallbackHue(assetId)
    for (let turn = 0; turn < 8 && used.some((other) => hueDistance(other, hue) < MIN_HUE_GAP); turn += 1) {
      hue = (hue + 45) % 360
    }
    used.push(hue)
    hues.set(assetId, hue)
  }
  return hues
}

/** Arcs in drawing order, as stroke lengths and offsets along a circle of the given circumference. */
export function ringArcs(
  slices: readonly RingSlice[],
  circumference: number,
  gap: number,
  lightness: number,
): RingArc[] {
  const visible = slices.filter((slice) => slice.weight > 0)
  const total = visible.reduce((sum, slice) => sum + slice.weight, 0)
  if (total <= 0) return []
  const hues = ringHues(visible)
  const space = visible.length > 1 ? gap : 0
  let start = 0
  return visible.map((slice) => {
    const span = (slice.weight / total) * circumference
    const arc = {
      assetId: slice.assetId,
      color: oklchToHex(lightness, CHROMA, hues.get(slice.assetId) ?? 0),
      length: Math.max(0, span - space),
      offset: -start,
    }
    start += span
    return arc
  })
}

function toSrgb(linear: number) {
  const value = Math.min(1, Math.max(0, linear))
  const encoded = value <= 0.0031308 ? 12.92 * value : 1.055 * value ** (1 / 2.4) - 0.055
  return Math.round(encoded * 255)
}

export function oklchToHex(lightness: number, chroma: number, hue: number) {
  const a = chroma * Math.cos((hue * Math.PI) / 180)
  const b = chroma * Math.sin((hue * Math.PI) / 180)
  const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3
  const rgb = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ]
  return '#' + rgb.map((channel) => toSrgb(channel).toString(16).padStart(2, '0')).join('')
}
