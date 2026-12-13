import { MAX_PULSE_QUOTE_AGE_MS, type PriceAlertSettings, type PriceAlertState, type PulseQuote } from '@moneta/shared'
import { ATTRIBUTION_LABEL } from '../../api/util/attribution-copy'

const DAY_MS = 24 * 60 * 60 * 1000
const MAX_ALERTS_PER_DAY = 2

export type WatchedQuote = PulseQuote & { name: string }
export type PriceAlert = WatchedQuote & { direction: 'up' | 'down' }

export function emptyPriceAlertState(): PriceAlertState {
  return { observations: {}, lastDeliveredAt: {}, day: null }
}

export function isFreshPulseQuote(quote: PulseQuote, now: Date): boolean {
  const age = now.getTime() - Date.parse(quote.updatedAt)
  return Number.isFinite(age) && age >= -60_000 && age <= MAX_PULSE_QUOTE_AGE_MS
}

function localDay(now: Date): string {
  return [now.getFullYear(), now.getMonth() + 1, now.getDate()].join('-')
}

const rankMoves = (a: PulseQuote, b: PulseQuote) =>
  Math.abs(b.change7d) - Math.abs(a.change7d) || a.assetId.localeCompare(b.assetId)

function priceAlert(quote: WatchedQuote): PriceAlert {
  return { ...quote, direction: quote.change7d < 0 ? 'down' : 'up' }
}

export function priceMoveMessage(alert: PriceAlert) {
  const down = alert.direction === 'down'
  return {
    title: `${alert.name} is ${alert.direction} ${Math.abs(alert.change7d).toFixed(1)}% this week`,
    body: down ? 'Your $5 buys more today.' : 'See what moved it.',
    subtitle: ATTRIBUTION_LABEL,
  }
}

export function evaluatePriceAlerts({
  settings,
  state,
  quotes,
  now,
  stale,
}: {
  settings: PriceAlertSettings
  state: PriceAlertState
  quotes: readonly WatchedQuote[]
  now: Date
  stale: boolean
}): { state: PriceAlertState; alerts: PriceAlert[] } {
  if (!settings.enabled || stale) return { state, alerts: [] }

  const time = now.getTime()
  const day = localDay(now)
  const left = MAX_ALERTS_PER_DAY - (state.day?.key === day ? state.day.count : 0)
  const quiet = now.getHours() >= 21 || now.getHours() < 8
  const observations = { ...state.observations }
  const candidates: PriceAlert[] = []
  const seen = new Set<string>()
  const threshold = settings.threshold
  for (const quote of [...quotes].sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))) {
    const { assetId, change7d, updatedAt } = quote
    if (seen.has(assetId) || !isFreshPulseQuote(quote, now) || !Number.isFinite(change7d)) continue
    seen.add(assetId)
    const previous = observations[assetId]
    if (previous && Date.parse(previous.updatedAt) >= Date.parse(updatedAt)) continue
    const crossed =
      previous &&
      ((previous.change7d < threshold && change7d >= threshold) ||
        (previous.change7d > -threshold && change7d <= -threshold))
    if (!crossed) {
      observations[assetId] = { change7d, updatedAt }
    } else if (!quiet && left > 0 && time - (state.lastDeliveredAt[assetId] ?? -Infinity) >= DAY_MS) {
      candidates.push(priceAlert(quote))
    }
  }

  return { state: { ...state, observations }, alerts: candidates.sort(rankMoves).slice(0, left) }
}

export function recordPriceAlertDelivery(state: PriceAlertState, alert: PriceAlert, now: Date): PriceAlertState {
  const { assetId, change7d, updatedAt } = alert
  const time = now.getTime()
  const key = localDay(now)
  const count = state.day?.key === key ? state.day.count : 0
  const lastDeliveredAt = Object.fromEntries(
    Object.entries(state.lastDeliveredAt).filter(([, value]) => time - value < DAY_MS),
  )
  if (count >= MAX_ALERTS_PER_DAY || Object.prototype.hasOwnProperty.call(lastDeliveredAt, assetId)) return state
  return {
    observations: { ...state.observations, [assetId]: { change7d, updatedAt } },
    lastDeliveredAt: { ...lastDeliveredAt, [assetId]: time },
    day: { key, count: count + 1 },
  }
}

export async function deliverPriceAlerts(
  evaluation: ReturnType<typeof evaluatePriceAlerts>,
  now: Date,
  send: (alert: PriceAlert) => Promise<unknown>,
  persist: (state: PriceAlertState) => void,
  isCurrent: () => boolean,
) {
  let { state } = evaluation
  if (!isCurrent()) return
  persist(state)
  for (const alert of evaluation.alerts) {
    if (!isCurrent()) return
    try {
      await send(alert)
    } catch {
      continue
    }
    state = recordPriceAlertDelivery(state, alert, now)
    persist(state)
  }
}

export function largestPriceTestAlert(quotes: readonly WatchedQuote[], now: Date): PriceAlert | undefined {
  const quote = quotes
    .filter(
      (item) =>
        Number.isFinite(item.change7d) && Number(item.change7d.toFixed(1)) !== 0 && isFreshPulseQuote(item, now),
    )
    .sort(rankMoves)[0]
  return quote ? priceAlert(quote) : undefined
}
