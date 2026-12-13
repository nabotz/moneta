import { MAX_PULSE_QUOTE_AGE_MS, type JarPulseMode, type PulseQuote } from '@moneta/shared'
import { ATTRIBUTION_LABEL } from '../../api/util/attribution-copy'
import { formatMoney } from '../../explore/util/format'
import { formatCents } from '../../jar/ui/jar-ui-format'
import { nextJarDate } from '../../jar/util/jar-calendar'
import { isFreshPulseQuote } from './price-alert-rules'

export const WEEKLY_PRICE_FALLBACK = 'Open your Jar to review this week’s save.'

export type WeeklyPriceCopy = {
  title: string
  body?: string
  validUntil?: number
  mode: JarPulseMode
}

export function weeklyPriceCopy(
  save: { day: string; name: string; amountCents: number; mode: JarPulseMode },
  now: Date,
  quote?: PulseQuote,
): WeeklyPriceCopy {
  const title = `${save.day} save: ${formatCents(save.amountCents)} of ${save.name}`
  if (!quote || !isFreshPulseQuote(quote, now)) return { title, mode: save.mode }
  const change = Number(quote.change7d.toFixed(1))
  const move = change === 0 ? 'unchanged' : `${change < 0 ? 'down' : 'up'} ${Math.abs(change).toFixed(1)}%`
  return {
    title,
    body: `${save.name} ${formatMoney(quote.price, quote.currency)}, ${move} this week.`,
    validUntil: Date.parse(quote.updatedAt) + MAX_PULSE_QUOTE_AGE_MS,
    mode: save.mode,
  }
}

export function weeklyPriceOccurrence(copy: WeeklyPriceCopy | null, weekday: number, now: Date) {
  const date = nextJarDate(now, weekday, false).getTime()
  if (!copy?.body || date <= now.getTime() || (copy.validUntil ?? 0) < date) return null
  return { date, title: copy.title, body: copy.body, subtitle: ATTRIBUTION_LABEL, mode: copy.mode }
}
