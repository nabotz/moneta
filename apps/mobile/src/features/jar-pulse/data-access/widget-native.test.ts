import { beforeEach, expect, it, vi } from 'vitest'
import type { LauncherWidgetPayload } from '../util/widget-payload'
import { renderMonetaWidget } from './widget-native'

const { setSnapshot } = vi.hoisted(() => ({
  setSnapshot: vi.fn<(snapshot: string | null) => Promise<void>>().mockResolvedValue(undefined),
}))

vi.mock('expo', () => ({ requireOptionalNativeModule: () => ({ setSnapshot }) }))

const updatedAt = '2026-12-13T10:07:00.000Z'
const monday = new Date(2026, 11, 14, 12)
const jarWidget = {
  kind: 'jar',
  mode: 'demo',
  nextSave: { status: 'ready', day: 'Wednesday', name: 'Apple', amountCents: 525, canReview: true },
  saveDetails: { assetType: 'stock', inReview: false },
  columns: [
    { assetId: 'apple', name: 'Apple', symbol: 'AAPL', currency: 'usd', price: 340.77, change7d: -1.4, updatedAt },
  ],
  updatedAt,
  stale: false,
} satisfies LauncherWidgetPayload

beforeEach(() => {
  setSnapshot.mockClear()
})

it('sends the contribution, schedule and widget credit separately', async () => {
  await renderMonetaWidget(jarWidget, monday)
  expect(setSnapshot).toHaveBeenCalledOnce()
  expect(JSON.parse(setSnapshot.mock.lastCall?.[0] ?? 'null')).toMatchObject({
    caption: 'Weekly save on Wednesday',
    title: '$5.25',
    subtitle: 'into Apple stock',
    description: 'Weekly save on Wednesday. $5.25 into Apple stock. Open Jar.',
    action: {
      label: 'Save now',
      description: 'Save $5.25 into Apple stock now',
      url: 'moneta://buy?source=widget&mode=demo',
    },
    attributionLabel: 'Source: CoinGecko',
    updatedAt: Date.parse(updatedAt),
    columns: [{ symbol: 'AAPL', price: '$340.77', change: '−1.4%', direction: -1 }],
  })
})

it.each([
  [new Date(2026, 11, 16, 12), 'Weekly save today'],
  [new Date(2026, 11, 17, 9), 'Weekly save is ready'],
])('uses the local plan day to describe a due or overdue save', async (now, caption) => {
  await renderMonetaWidget(jarWidget, now)
  expect(JSON.parse(setSnapshot.mock.lastCall?.[0] ?? 'null')).toMatchObject({
    caption,
    description: `${caption}. $5.25 into Apple stock. Open Jar.`,
  })
})

it('marks an existing review as ready before the plan day', async () => {
  await renderMonetaWidget({ ...jarWidget, saveDetails: { assetType: 'stock', inReview: true } }, monday)
  expect(JSON.parse(setSnapshot.mock.lastCall?.[0] ?? 'null')).toMatchObject({
    caption: 'Weekly save is ready',
    action: { label: 'Save now' },
  })
})

it.each(['Invesco QQQ ETF', 'Precious Metals Basket'])('uses the investment name for %s', async (name) => {
  await renderMonetaWidget(
    { ...jarWidget, nextSave: { ...jarWidget.nextSave, name }, saveDetails: { assetType: 'etf', inReview: false } },
    monday,
  )
  expect(JSON.parse(setSnapshot.mock.lastCall?.[0] ?? 'null')).toMatchObject({
    subtitle: `into ${name}`,
    action: { description: `Save $5.25 into ${name} now` },
  })
})

it('keeps the investment name when an older snapshot has no asset type', async () => {
  await renderMonetaWidget({ ...jarWidget, saveDetails: undefined }, monday)
  expect(JSON.parse(setSnapshot.mock.lastCall?.[0] ?? 'null')).toMatchObject({
    subtitle: 'into Apple',
    description: 'Weekly save on Wednesday. $5.25 into Apple. Open Jar.',
  })
})

it('uses the weekly save fallback when an amount is unavailable', async () => {
  await renderMonetaWidget({ ...jarWidget, nextSave: null, saveDetails: undefined }, monday)
  expect(JSON.parse(setSnapshot.mock.lastCall?.[0] ?? 'null')).toMatchObject({
    title: 'Open Jar to plan your weekly save',
    description: 'Your Jar. Open Jar to plan your weekly save.',
    action: null,
  })
})

it('sends completion without a save amount or action', async () => {
  await renderMonetaWidget({
    ...jarWidget,
    nextSave: { status: 'done', day: 'Wednesday', name: null, amountCents: null, canReview: false },
  })
  const snapshot = JSON.parse(setSnapshot.mock.lastCall?.[0] ?? 'null')
  expect(snapshot).toMatchObject({ caption: 'Weekly save on Wednesday', title: 'Saved this week', action: null })
  expect(snapshot).not.toHaveProperty('subtitle')
})
