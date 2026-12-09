/**
 * The tag ticker is the only orchestrated motion in Moneta, so its timing lives in one place.
 *
 * Everything here is pure: given the platform's reduce-motion setting and the number of tags it
 * returns the delays to use and whether anything animates at all. Nothing in this file touches
 * React Native, so Vitest can cover the reduced-motion rule directly.
 */

/** Gap between two ticker tags when the ticker is allowed to animate. */
export const TAG_TICKER_STEP_MS = 260
/** How long a single tag takes to fade and settle into place. */
export const TAG_TICKER_DURATION_MS = 320
/** Offset a tag travels while it appears. Four pixels reads as a settle, not a bounce. */
export const TAG_TICKER_TRAVEL_PX = 4

export function shouldAnimateTags(reduceMotion: boolean) {
  return !reduceMotion
}

/**
 * Per-tag start offsets in milliseconds. Reduced motion gives every tag `0`, which together with
 * `shouldAnimateTags` keeps the whole overlay static while the tags stay readable.
 */
export function tagTickerDelays(count: number, reduceMotion: boolean): number[] {
  const total = Number.isFinite(count) ? Math.max(0, Math.floor(count)) : 0
  return Array.from({ length: total }, (_, index) => (reduceMotion ? 0 : index * TAG_TICKER_STEP_MS))
}

/** Total time from the first tag appearing to the last one settling, for tests and copy. */
export function tagTickerTotalMs(count: number, reduceMotion: boolean) {
  const total = Number.isFinite(count) ? Math.max(0, Math.floor(count)) : 0
  if (total === 0) return 0
  return tagTickerDelays(total, reduceMotion)[total - 1] + TAG_TICKER_DURATION_MS
}
