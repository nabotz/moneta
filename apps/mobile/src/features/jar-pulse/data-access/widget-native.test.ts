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

const snapshot = () => JSON.parse(setSnapshot.mock.lastCall?.[0] ?? 'null')

beforeEach(() => {
  setSnapshot.mockClear()
})

it('sends the amount, company and one Save now action for a ready save', async () => {
  await renderMonetaWidget(jarWidget, monday)
  expect(setSnapshot).toHaveBeenCalledOnce()
  expect(snapshot()).toMatchObject({
    state: 'save',
    caption: 'Weekly save on Wednesday',
    title: '$5.25',
    subtitle: 'into Apple stock',
    action: { label: 'Save now', url: 'moneta://buy?source=widget&mode=demo' },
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
  expect(snapshot()).toMatchObject({ state: 'save', caption })
})

it('marks an existing review as ready before the plan day', async () => {
  await renderMonetaWidget({ ...jarWidget, saveDetails: { assetType: 'stock', inReview: true } }, monday)
  expect(snapshot()).toMatchObject({ state: 'save', caption: 'Weekly save is ready' })
})

it.each(['Invesco QQQ ETF', 'Precious Metals Basket'])('uses the investment name for %s', async (name) => {
  await renderMonetaWidget(
    { ...jarWidget, nextSave: { ...jarWidget.nextSave, name }, saveDetails: { assetType: 'etf', inReview: false } },
    monday,
  )
  expect(snapshot()).toMatchObject({ state: 'save', subtitle: `into ${name}` })
})

it('keeps the investment name when an older snapshot has no asset type', async () => {
  await renderMonetaWidget({ ...jarWidget, saveDetails: undefined }, monday)
  expect(snapshot()).toMatchObject({ state: 'save', subtitle: 'into Apple' })
})

it('uses one Open Jar action when the weekly save is unavailable', async () => {
  await renderMonetaWidget({ ...jarWidget, nextSave: null, saveDetails: undefined }, monday)
  expect(snapshot()).toMatchObject({
    state: 'unavailable',
    title: 'Open Jar to plan your weekly save',
    action: { label: 'Open Jar', url: 'moneta://jar' },
  })
})

it('sends the confirmed amount, company and next day without a buy action', async () => {
  await renderMonetaWidget(
    {
      ...jarWidget,
      nextSave: { status: 'done', day: 'Wednesday', name: 'Apple', amountCents: 525, canReview: false },
    },
    monday,
  )
  expect(snapshot()).toMatchObject({
    state: 'done',
    title: 'Saved this week',
    savedAmount: '$5.25',
    subtitle: 'into Apple stock',
    nextSaveDay: 'Next save on Wednesday',
    action: { label: 'Open Jar', url: 'moneta://jar' },
  })
})

it('does not substitute a market mover for a confirmed company missing from the catalog', async () => {
  await renderMonetaWidget(
    {
      ...jarWidget,
      nextSave: { status: 'done', day: 'Wednesday', name: null, amountCents: 525, canReview: false },
      saveDetails: undefined,
    },
    monday,
  )
  expect(snapshot()).toMatchObject({
    state: 'done',
    savedAmount: '$5.25',
    subtitle: null,
    action: { label: 'Open Jar', url: 'moneta://jar' },
  })
})

it('offers Start a Jar when there is no plan yet', async () => {
  const movers: LauncherWidgetPayload = {
    kind: 'movers',
    columns: jarWidget.columns,
    updatedAt,
    stale: false,
  }
  await renderMonetaWidget(movers, monday)
  expect(snapshot()).toMatchObject({
    state: 'empty',
    caption: '',
    action: { label: 'Start a Jar', url: 'moneta://jar' },
  })
})

it('offers Connect wallet when no wallet is connected', async () => {
  await renderMonetaWidget(jarWidget, monday, false)
  expect(snapshot()).toMatchObject({
    state: 'not-connected',
    title: 'Open Moneta to connect a wallet',
    action: { label: 'Connect wallet', url: 'moneta://jar' },
  })
})

it('shows stale prices as one line with one action', async () => {
  await renderMonetaWidget(
    {
      ...jarWidget,
      nextSave: { status: 'unavailable', day: 'Wednesday', name: null, amountCents: null, canReview: false },
      stale: true,
    },
    monday,
  )
  expect(snapshot()).toMatchObject({
    state: 'stale',
    title: 'Prices may be out of date',
    action: { label: 'Open Jar', url: 'moneta://jar' },
  })
})
