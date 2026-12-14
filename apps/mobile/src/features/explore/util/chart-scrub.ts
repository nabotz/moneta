export type PriceSample = { t: number; p: number }

/** Keep real timestamps and positive finite history. For overlapping points keep the last recorded value. */
export function priceSamples(points: readonly PriceSample[]) {
  const byTime = new Map<number, PriceSample>()
  for (const point of points) {
    if (Number.isFinite(point.t) && Math.abs(point.t) <= 8.64e15 && Number.isFinite(point.p) && point.p > 0)
      byTime.set(point.t, point)
  }
  return [...byTime.values()].sort((a, b) => a.t - b.t)
}

/** Find the nearest recorded position even when the observations are irregularly spaced. */
export function nearestSample(positions: readonly number[], x: number) {
  'worklet'
  if (!positions.length) return -1
  let low = 0,
    high = positions.length - 1
  while (low < high) {
    const mid = (low + high) >> 1
    if (positions[mid] < x) low = mid + 1
    else high = mid
  }
  return low > 0 && x - positions[low - 1] <= positions[low] - x ? low - 1 : low
}

export function priceSummary(points: readonly PriceSample[]) {
  if (points.length < 2) return undefined
  const prices = points.map(({ p }) => p)
  return { first: prices[0], high: Math.max(...prices), last: prices[prices.length - 1], low: Math.min(...prices) }
}
