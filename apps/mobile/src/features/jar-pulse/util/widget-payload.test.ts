import { WidgetPayload } from '@moneta/shared'
import { catalogItems } from '@moneta/shared/fixtures'
import { expect, it } from 'vitest'
import { buildWidgetPayload, expireWidgetSave } from './widget-payload'

const now = new Date('2026-12-12T09:02:00Z')
const updatedAt = new Date('2026-12-12T09:00:00Z').toISOString()
const items = catalogItems.map((item) => ({ ...item, quote: item.quote ? { ...item.quote, updatedAt } : null }))

it('uses the Explore movers and keeps their previous values when a refresh fails', () => {
  const widget = buildWidgetPayload({ items, now, stale: false })
  expect(WidgetPayload.parse(widget).kind).toBe('movers')
  expect(widget.columns).toHaveLength(3)
  const failed = buildWidgetPayload({ items, previous: widget, pulse: [], stale: true, now })
  expect(failed).toEqual({ ...widget, stale: true })
})

it('displays the scheduled Jar save and preserves target order by size', () => {
  const widget = buildWidgetPayload({
    items,
    now,
    stale: false,
    plan: {
      mode: 'demo',
      targets: [
        { assetId: 'nvidia', weightBps: 1000 },
        { assetId: 'apple', weightBps: 9000 },
      ],
      nextSave: {
        status: 'ready',
        assetId: 'apple',
        amountCents: 525,
        availableCents: 525,
        week: '2026-12-13',
        nextDate: now,
      },
    },
  })
  expect(WidgetPayload.parse(widget)).toMatchObject({
    kind: 'jar',
    mode: 'demo',
    nextSave: { amountCents: 525, name: 'Apple', canReview: true },
  })
  expect(widget.columns.map(({ assetId }) => assetId)).toEqual(['apple', 'nvidia'])
  expect(widget.saveDetails).toEqual({ assetType: 'stock', inReview: false })
})

it('takes the investment type and review state from the planned save', () => {
  const assetId = 'invesco-qqq-etf'
  const widget = buildWidgetPayload({
    items,
    now,
    stale: false,
    plan: {
      mode: 'demo',
      targets: [{ assetId, weightBps: 10000 }],
      nextSave: {
        status: 'review',
        assetId,
        amountCents: 525,
        availableCents: 525,
        week: '2026-12-13',
        nextDate: now,
      },
    },
  })
  expect(widget).toMatchObject({
    nextSave: { name: 'Invesco QQQ ETF', canReview: true },
    saveDetails: { assetType: 'etf', inReview: true },
  })
})

it('distinguishes a confirmed save and leaves fresh columns fresh when another target has no quote', () => {
  const widget = buildWidgetPayload({
    items,
    now,
    stale: false,
    plan: {
      mode: 'demo',
      targets: [
        { assetId: 'apple', weightBps: 9000 },
        { assetId: 'missing', weightBps: 1000 },
      ],
      nextSave: {
        status: 'confirmed',
        availableCents: 0,
        week: '2026-12-13',
        nextDate: now,
        receipt: {
          kind: 'confirmed',
          assetId: 'apple',
          amountCents: 525,
          carryCents: 0,
          intentId: 'demo',
          signature: 'demo',
          confirmedAt: updatedAt,
        },
      },
    },
  })
  expect(WidgetPayload.parse(widget)).toMatchObject({
    kind: 'jar',
    stale: false,
    nextSave: { status: 'done', name: 'Apple', amountCents: 525, canReview: false },
  })
  expect(widget.columns).toHaveLength(1)
  const saturday = new Date(2026, 11, 19, 23, 59)
  const sunday = new Date(2026, 11, 20)
  expect(expireWidgetSave(widget, '2026-12-13', saturday)).toBe(widget)
  const expired = expireWidgetSave(widget, '2026-12-13', sunday)
  expect(expired).toEqual({
    ...widget,
    nextSave: {
      status: 'unavailable',
      day: widget.kind === 'jar' ? widget.nextSave?.day : undefined,
      name: null,
      amountCents: null,
      canReview: false,
    },
  })
  expect(expireWidgetSave(widget, undefined, saturday)).toEqual(expired)
})
