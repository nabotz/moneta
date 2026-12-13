import { MONETA_JAR_LINK, type WidgetPayload } from '@moneta/shared'
import { requireOptionalNativeModule } from 'expo'
import { formatMoney, formatSignedWeekChange } from '../../explore/util/format'
import { formatCents } from '../../jar/ui/jar-ui-format'
import { widgetSaveLink } from './widget-save-link'

const WIDGET_ATTRIBUTION_LABEL = 'Source: CoinGecko'

const module = requireOptionalNativeModule<{
  hasWidget(): boolean
  setSnapshot(encoded: string | null): Promise<void>
  deferWeeklyFallback(identifier: string, skipAt: number | null): Promise<void>
}>('MonetaWidget')

export const hasMonetaWidget = () => module?.hasWidget() ?? false
export const deferWeeklyFallback = module?.deferWeeklyFallback?.bind(module)

export async function renderMonetaWidget(payload?: WidgetPayload) {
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
      : amount
        ? 'Next save'
        : next?.day
          ? `Next save on ${next.day}`
          : 'Your Jar'
  const title =
    payload.kind === 'movers'
      ? 'Moving this week'
      : next?.status === 'done'
        ? 'Saved this week'
        : (amount ?? 'Open Jar to plan your save')
  const subtitle = amount && next?.name ? `${next.name} on ${next.day}` : undefined
  const action =
    payload.kind === 'movers'
      ? { label: 'Start a Jar', description: 'Start a Jar', url: MONETA_JAR_LINK }
      : next?.canReview && amount
        ? {
            label: 'Save now',
            description: `Save ${amount} of ${next.name} now`,
            url: widgetSaveLink(payload.mode),
          }
        : null
  await module.setSnapshot(
    JSON.stringify({
      caption,
      title,
      subtitle,
      action,
      description: `${[caption, title, subtitle].filter(Boolean).join(', ')}. Open Jar`,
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
