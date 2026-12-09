/**
 * Chart geometry for the frameless Explore sparkline. Kept pure so a test can assert the polyline
 * without rendering React Native SVG.
 */
/** The contract's chart point: unix ms and a price. Kept structural for tests. */
type Point = { t: number; p: number }

export interface ChartGeometry {
  points: { x: number; y: number }[]
  label: string
}

/**
 * Map price points into a viewBox. Returns `null` for fewer than two usable points, because a single
 * dot is not a trend and the screen shows "chart unavailable" instead.
 */
export function chartGeometry(points: readonly Point[], width: number, height: number): ChartGeometry | null {
  const usable = points.filter((point) => Number.isFinite(point.p) && Number.isFinite(point.t))
  if (usable.length < 2 || width <= 0 || height <= 0) return null

  const times = usable.map((point) => point.t)
  const prices = usable.map((point) => point.p)
  const firstT = Math.min(...times)
  const lastT = Math.max(...times)
  const minP = Math.min(...prices)
  const maxP = Math.max(...prices)
  const spanT = lastT - firstT
  const spanP = maxP - minP
  // Inset by 2 px so the 2 px stroke and the gold end dot never clip against the viewBox edge.
  const pad = 2
  const innerHeight = Math.max(1, height - pad * 2)

  return {
    label: `${formatPrice(minP)} to ${formatPrice(maxP)}`,
    points: usable.map((point) => ({
      x: spanT === 0 ? width / 2 : ((point.t - firstT) / spanT) * width,
      y: spanP === 0 ? height / 2 : pad + (1 - (point.p - minP) / spanP) * innerHeight,
    })),
  }
}

function formatPrice(value: number) {
  if (!Number.isFinite(value)) return 'n/a'
  if (Math.abs(value) >= 1) return value.toFixed(2)
  return value.toPrecision(4)
}

/** The change across the visible window, which can differ from the quote's own 7-day change. */
export function chartChange(points: readonly Point[]) {
  const usable = points.filter((point) => Number.isFinite(point.p))
  if (usable.length < 2) return undefined
  const first = usable[0].p
  const last = usable[usable.length - 1].p
  if (first === 0) return undefined
  return ((last - first) / first) * 100
}
