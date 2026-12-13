import type { WidgetPayload } from '@moneta/shared'
import { beforeEach, expect, it, vi } from 'vitest'
import { renderMonetaWidget } from './widget-native'

const { setSnapshot } = vi.hoisted(() => ({
  setSnapshot: vi.fn<(snapshot: string | null) => Promise<void>>().mockResolvedValue(undefined),
}))

vi.mock('expo', () => ({ requireOptionalNativeModule: () => ({ setSnapshot }) }))

const updatedAt = '2026-12-13T10:07:00.000Z'
const jarWidget = {
  kind: 'jar',
  mode: 'demo',
  nextSave: { status: 'ready', day: 'Wednesday', name: 'Apple', amountCents: 525, canReview: true },
  columns: [
    { assetId: 'apple', name: 'Apple', symbol: 'AAPL', currency: 'usd', price: 340.77, change7d: -1.4, updatedAt },
  ],
  updatedAt,
  stale: false,
} satisfies WidgetPayload

beforeEach(() => {
  setSnapshot.mockClear()
})

it('sends the contribution, schedule and widget credit separately', async () => {
  await renderMonetaWidget(jarWidget)
  expect(setSnapshot).toHaveBeenCalledOnce()
  expect(JSON.parse(setSnapshot.mock.lastCall?.[0] ?? 'null')).toMatchObject({
    caption: 'Next save',
    title: '$5.25',
    subtitle: 'Apple on Wednesday',
    action: {
      label: 'Save now',
      description: 'Save $5.25 of Apple now',
      url: 'moneta://buy?source=widget&mode=demo',
    },
    attributionLabel: 'Source: CoinGecko',
    updatedAt: Date.parse(updatedAt),
    columns: [{ symbol: 'AAPL', price: '$340.77', change: '−1.4%', direction: -1 }],
  })
})

it('sends completion without a save amount or action', async () => {
  await renderMonetaWidget({
    ...jarWidget,
    nextSave: { status: 'done', day: 'Wednesday', name: null, amountCents: null, canReview: false },
  })
  const snapshot = JSON.parse(setSnapshot.mock.lastCall?.[0] ?? 'null')
  expect(snapshot).toMatchObject({ caption: 'Next save on Wednesday', title: 'Saved this week', action: null })
  expect(snapshot).not.toHaveProperty('subtitle')
})
