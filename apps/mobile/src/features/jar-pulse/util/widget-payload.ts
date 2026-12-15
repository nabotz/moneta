import {
  type AssetType,
  type CatalogItem,
  type JarPulseMode,
  type PulseQuote,
  type WidgetColumn,
  type WidgetPayload,
} from '@moneta/shared'

import { exploreHighlights, type WeeklyMover } from '../../explore/util/explore-highlights'
import { localWeekKey } from '../../jar/util/jar-calendar'
import type { JarTarget } from '../../jar/util/jar-plan'
import type { JarNextSave } from '../../jar/util/jar-save'
import { isFreshPulseQuote } from './price-alert-rules'

type WidgetPlan = { mode: JarPulseMode; nextSave: JarNextSave; targets: readonly JarTarget[] }

export type LauncherWidgetPayload = WidgetPayload & {
  saveDetails?: { assetType: AssetType; inReview: boolean }
}

export function expireWidgetSave(
  widget: LauncherWidgetPayload,
  week: string | undefined,
  now: Date,
): LauncherWidgetPayload {
  if (widget.kind !== 'jar' || !widget.nextSave || week === localWeekKey(now)) return widget
  return {
    ...widget,
    nextSave: { ...widget.nextSave, status: 'unavailable', name: null, amountCents: null, canReview: false },
  }
}

function column(item: CatalogItem | undefined, pulseQuote?: PulseQuote): WidgetColumn | undefined {
  if (!item) return undefined
  const quote = pulseQuote ?? item.quote
  if (!quote || !Number.isFinite(quote.price) || quote.price <= 0 || !Number.isFinite(quote.change7d)) return undefined
  const updatedAt = Date.parse(quote.updatedAt)
  if (!Number.isFinite(updatedAt)) return undefined
  return {
    assetId: item.id,
    name: item.name,
    symbol: item.symbol,
    price: quote.price,
    change7d: quote.change7d,
    currency: quote.currency,
    updatedAt: new Date(updatedAt).toISOString(),
  }
}

export function buildWidgetPayload({
  items,
  plan,
  pulse,
  previous,
  movers,
  catalogIndex,
  stale,
  now,
}: {
  items: readonly CatalogItem[]
  plan?: WidgetPlan
  pulse?: readonly PulseQuote[]
  previous?: WidgetPayload
  movers?: readonly WeeklyMover[]
  catalogIndex?: ReadonlyMap<string, CatalogItem>
  stale: boolean
  now: Date
}): LauncherWidgetPayload {
  const byId = catalogIndex ?? new Map(items.map((item) => [item.id, item]))
  const quotes = new Map(pulse?.map((quote) => [quote.assetId, quote]))
  const isJar = Boolean(plan?.targets.length)
  const sameKind = previous?.kind === (isJar ? 'jar' : 'movers')
  const canUsePrevious = sameKind && (previous?.kind !== 'jar' || previous.mode === plan?.mode)
  const previousColumns = new Map(canUsePrevious ? previous?.columns.map((item) => [item.assetId, item]) : undefined)
  const ids =
    isJar && plan
      ? [...plan.targets]
          .sort((a, b) => b.weightBps - a.weightBps || a.assetId.localeCompare(b.assetId))
          .slice(0, 3)
          .map(({ assetId }) => assetId)
      : pulse && canUsePrevious
        ? [...previousColumns.keys()]
        : (movers ?? exploreHighlights(items)).map(({ id }) => id)
  const columns = ids.flatMap((id) => {
    const last = previousColumns.get(id)
    const live = !pulse || quotes.has(id) ? column(byId.get(id), quotes.get(id)) : undefined
    return (stale ? (last ?? live) : (live ?? last)) ?? []
  })
  const updatedAt = columns.reduce<string | null>(
    (oldest, item) => (!oldest || item.updatedAt < oldest ? item.updatedAt : oldest),
    null,
  )
  const data = {
    columns,
    updatedAt,
    stale: stale || columns.some((item) => !isFreshPulseQuote(item, now)),
  }
  if (!isJar || !plan) return { kind: 'movers', ...data }

  const save = plan.nextSave
  const day = save.nextDate.toLocaleDateString('en-US', { weekday: 'long' })
  const ready = save.status === 'ready' || save.status === 'review'
  const confirmed = save.status === 'confirmed' ? save.receipt : undefined
  const asset = ready ? byId.get(save.assetId) : confirmed ? byId.get(confirmed.assetId) : undefined
  const name = asset?.name ?? null
  return {
    kind: 'jar',
    mode: plan.mode,
    nextSave: {
      status: ready && name ? 'ready' : save.status === 'confirmed' ? 'done' : 'unavailable',
      day,
      name,
      amountCents: ready ? save.amountCents : (confirmed?.amountCents ?? null),
      canReview: ready && Boolean(name),
    },
    saveDetails: asset ? { assetType: asset.type, inReview: save.status === 'review' } : undefined,
    ...data,
  }
}
