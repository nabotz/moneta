/**
 * Chart geometry for the frameless Explore sparkline. Kept pure so a test can assert the polyline
 * without rendering React Native SVG.
 */
/** The contract's chart point: unix ms and a price. Kept structural for tests. */
type Point = { t: number; p: number }

export function chartWithQuote(
  points: readonly Point[],
  quote: { price: number; updatedAt: string } | null,
): readonly Point[] {
  if (!quote || !Number.isFinite(quote.price) || quote.price <= 0 || points.length < 2) return points

  const sorted = [...points].sort((a, b) => a.t - b.t)
  const latest = sorted[sorted.length - 1]
  const quotedAt = Date.parse(quote.updatedAt)
  // A cached quote can predate the last chart sample. Put the displayed price at the right edge.
  const t = Number.isFinite(quotedAt) ? Math.max(latest.t, quotedAt) : latest.t
  return [...sorted, { t, p: quote.price }]
}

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
  // Leave space for the end dot at both price extremes and the right edge.
  const pad = Math.min(3, width / 2, height / 2)
  const innerHeight = height - pad * 2
  const innerWidth = width - pad * 2

  return {
    label: `${formatPrice(minP)} to ${formatPrice(maxP)}`,
    points: usable.map((point) => ({
      x: spanT === 0 ? width / 2 : pad + ((point.t - firstT) / spanT) * innerWidth,
      y: spanP === 0 ? height / 2 : pad + (1 - (point.p - minP) / spanP) * innerHeight,
    })),
  }
}

export function sparklinePath(points: readonly Point[], width: number, height: number) {
  const geometry = chartGeometry(points, width, height)
  if (!geometry) return null

  return geometry.points.map(({ x, y }, index) => `${index === 0 ? 'M' : 'L'}${x.toFixed(2)},${y.toFixed(2)}`).join(' ')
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
