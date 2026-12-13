import { MONETA_JAR_LINK } from '@moneta/shared'
import { requireOptionalNativeModule } from 'expo'
import { formatMoney, formatSignedWeekChange } from '../../explore/util/format'
import { formatCents, WEEKDAY_LABELS } from '../../jar/ui/jar-ui-format'
import type { LauncherWidgetPayload } from '../util/widget-payload'
import { widgetSaveLink } from './widget-save-link'

const WIDGET_ATTRIBUTION_LABEL = 'Source: CoinGecko'
const OPEN_JAR_COPY = 'Open Jar to plan your weekly save'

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

export async function renderMonetaWidget(payload?: LauncherWidgetPayload, now = new Date()) {
  if (!module) return
  if (!payload || (!payload.columns.length && !payload.updatedAt && payload.kind === 'movers')) {
    await module.setSnapshot(null)
    return
  }
  const next = payload.kind === 'jar' ? payload.nextSave : null
  const amount = next?.status === 'ready' && next.amountCents && next.name ? formatCents(next.amountCents) : null
  const caption =
    payload.kind === 'movers'
      ? 'No Jar yet'
      : next
        ? amount
          ? weeklySaveLabel(next.day, now.getDay(), payload.saveDetails?.inReview === true)
          : `Weekly save on ${next.day}`
        : 'Your Jar'
  const title =
    payload.kind === 'movers'
      ? 'Moving this week'
      : next?.status === 'done'
        ? 'Saved this week'
        : (amount ?? OPEN_JAR_COPY)
  const subtitle =
    amount && next?.name ? `into ${next.name}${payload.saveDetails?.assetType === 'stock' ? ' stock' : ''}` : undefined
  const action =
    payload.kind === 'movers'
      ? { label: 'Start a Jar', description: 'Start a Jar', url: MONETA_JAR_LINK }
      : next?.canReview && amount && subtitle
        ? {
            label: 'Save now',
            description: `Save ${amount} ${subtitle} now`,
            url: widgetSaveLink(payload.mode),
          }
        : null
  await module.setSnapshot(
    JSON.stringify({
      caption,
      title,
      subtitle,
      action,
      description:
        title === OPEN_JAR_COPY
          ? `${caption}. ${title}.`
          : `${caption}. ${[title, subtitle].filter(Boolean).join(' ')}. Open Jar.`,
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
