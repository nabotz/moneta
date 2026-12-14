import { MONETA_JAR_LINK } from '@moneta/shared'
import { requireOptionalNativeModule } from 'expo'
import { formatMoney, formatSignedWeekChange } from '../../explore/util/format'
import { formatCents, WEEKDAY_LABELS } from '../../jar/ui/jar-ui-format'
import type { LauncherWidgetPayload } from '../util/widget-payload'
import { widgetSaveLink } from './widget-save-link'

const WIDGET_ATTRIBUTION_LABEL = 'Source: CoinGecko'
const OPEN_JAR_COPY = 'Open Jar to plan your weekly save'

/** A completed save carries receipt details but never a Save now action. */
export type WidgetState = 'save' | 'done' | 'empty' | 'not-connected' | 'stale' | 'unavailable'

const module = requireOptionalNativeModule<{
  hasWidget(): boolean
  setSnapshot(encoded: string | null): Promise<void>
  deferWeeklyFallback(identifier: string, skipAt: number | null): Promise<void>
}>('MonetaWidget')

export const hasMonetaWidget = () => module?.hasWidget() ?? false
export const deferWeeklyFallback = module?.deferWeeklyFallback?.bind(module)

function weeklySaveLabel(day: string, today: number, inReview: boolean) {
  const weekday = WEEKDAY_LABELS.findIndex((label) => label === day)
  if (inReview || (weekday >= 0 && weekday < today)) return 'Weekly save is ready'
  if (weekday === today) return 'Weekly save today'
  return `Weekly save on ${day}`
}

export async function renderMonetaWidget(payload?: LauncherWidgetPayload, now = new Date(), connected = true) {
  if (!module) return
  if (!payload || (!payload.columns.length && !payload.updatedAt && payload.kind === 'movers')) {
    await module.setSnapshot(null)
    return
  }
  const next = payload.kind === 'jar' ? payload.nextSave : null
  const amount = next?.status === 'ready' && next.canReview && next.amountCents ? formatCents(next.amountCents) : null
  const company = next?.name ? `into ${next.name}${payload.saveDetails?.assetType === 'stock' ? ' stock' : ''}` : null
  const caption =
    payload.kind === 'movers'
      ? ''
      : next
        ? amount
          ? weeklySaveLabel(next.day, now.getDay(), payload.saveDetails?.inReview === true)
          : `Weekly save on ${next.day}`
        : 'Your Jar'
  const state: WidgetState = !connected
    ? 'not-connected'
    : amount && company
      ? 'save'
      : payload.kind === 'movers'
        ? 'empty'
        : next?.status === 'done'
          ? 'done'
          : payload.stale
            ? 'stale'
            : 'unavailable'
  const title =
    state === 'save'
      ? amount!
      : state === 'done'
        ? 'Saved this week'
        : state === 'empty'
          ? 'Moving this week'
          : state === 'not-connected'
            ? 'Open Moneta to connect a wallet'
            : state === 'stale'
              ? 'Prices may be out of date'
              : OPEN_JAR_COPY
  const action =
    state === 'save'
      ? { label: 'Save now', url: widgetSaveLink(payload.kind === 'jar' ? payload.mode : 'demo') }
      : state === 'empty'
        ? { label: 'Start a Jar', url: MONETA_JAR_LINK }
        : state === 'not-connected'
          ? { label: 'Connect wallet', url: MONETA_JAR_LINK }
          : { label: 'Open Jar', url: MONETA_JAR_LINK }
  await module.setSnapshot(
    JSON.stringify({
      state,
      caption,
      title,
      subtitle: state === 'save' || state === 'done' ? company : null,
      savedAmount: state === 'done' && next?.amountCents ? formatCents(next.amountCents) : undefined,
      nextSaveDay: state === 'done' && next ? `Next save on ${next.day}` : undefined,
      action,
      updatedAt: payload.updatedAt ? Date.parse(payload.updatedAt) : null,
      attributionLabel: WIDGET_ATTRIBUTION_LABEL,
      stale: payload.stale,
      columns: payload.columns.map(({ assetId, name, symbol, change7d, price, currency }) => {
        const rounded = Number(change7d.toFixed(1))
        const money = formatMoney(price, currency)
        const move = rounded === 0 ? '0.0% change' : `${rounded < 0 ? 'down' : 'up'} ${Math.abs(rounded).toFixed(1)}%`
        return {
          symbol,
          direction: Math.sign(rounded),
          change: formatSignedWeekChange(change7d),
          price: money,
          description: `${name}, ${symbol}, ${move} over 7 days, ${money}`,
          url: `moneta://explore/${encodeURIComponent(assetId)}`,
        }
      }),
    }),
  )
}
