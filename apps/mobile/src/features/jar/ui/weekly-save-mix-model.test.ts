import type { CatalogItem } from '@moneta/shared'
import { catalogItems } from '@moneta/shared/fixtures'
import { expect, it } from 'vitest'

import type { JarPlan, JarScope } from '../util/jar-plan'
import type { JarBuyReceipt } from '../util/jar-receipts'
import { getNextJarSave, prepareJarBuy, type JarSaveInputs, type JarState } from '../util/jar-save'
import { valueDemoJar } from '../util/jar-valuation'
import { estimateWeeklySaveMix } from './weekly-save-mix-model'

const now = new Date('2026-12-12T10:00:00Z')
const buy = { sample: false, now: now.getTime() }
const scope: JarScope = { mode: 'demo', walletAddress: 'fixture-wallet' }
const plan: JarPlan = {
  targets: [
    { assetId: 'a', weightBps: 5000 },
    { assetId: 'b', weightBps: 5000 },
  ],
  weeklyCents: 500,
  weekday: 6,
  reminderEnabled: false,
}
const catalog = new Map<string, CatalogItem>(
  plan.targets.map(({ assetId }, index) => {
    const item = catalogItems[index]
    if (!item.quote) throw new Error('Expected a priced catalog fixture')
    return [
      assetId,
      {
        ...item,
        id: assetId,
        name: assetId.toUpperCase(),
        quote: { ...item.quote, price: 1, updatedAt: now.toISOString() },
      },
    ]
  }),
)

function pricedJar(aUsd: number, bUsd: number) {
  const receipts: JarBuyReceipt[] = [aUsd, bUsd, 25].map((usd, index) => ({
    ...scope,
    assetId: plan.targets[index]?.assetId ?? 'outside-plan',
    intentId: `intent-${index}`,
    signature: `signature-${index}`,
    confirmedAt: now.toISOString(),
    spentCents: usd * 100,
    quantityUi: String(usd),
  }))
  return valueDemoJar(plan.targets, catalog, receipts, now, true)
}

function weeklyReview(aUsd = 7, bUsd = 3, carryCents = 0) {
  const valuation = pricedJar(aUsd, bUsd)
  const state: JarState = {
    version: 1,
    plan: { ...plan, weeklyCents: plan.weeklyCents - carryCents },
    weeks: carryCents ? { '2026-11-29': { kind: 'carried', amountCents: carryCents } } : {},
  }
  const inputs = { scope, now, catalog, valuation, catalogStatus: 'ready' } satisfies JarSaveInputs
  const reserved = prepareJarBuy(state, inputs)
  if (!reserved.route) throw new Error('Expected a reserved fixture save')
  const { assetId, amountCents, jarOccurrenceId } = reserved.route.params
  const jar = {
    ...inputs,
    catalog: [...catalog.values()],
    plan: state.plan,
    planError: null,
    nextSave: getNextJarSave(reserved.state, inputs),
  }
  return { jar, review: { occurrenceId: jarOccurrenceId, assetId, amountCents: Number(amountCents) } }
}

it.each([
  { aUsd: 7, bUsd: 3, selected: 'B', current: [70, 30], after: [47, 53] },
  { aUsd: 7, bUsd: 13, selected: 'A', current: [35, 65], after: [48, 52] },
])('projects the actual $5 reservation for A=$aUsd and B=$bUsd', ({ aUsd, bUsd, selected, current, after }) => {
  const { jar, review } = weeklyReview(aUsd, bUsd)
  expect(review.amountCents).toBe(500)
  const mix = estimateWeeklySaveMix(jar, scope, review, buy)
  expect(mix?.selectedName).toBe(selected)
  expect(mix?.rows.map((row) => row.targetBps)).toEqual([5000, 5000])
  expect(mix?.rows.map((row) => row.current.percent)).toEqual(current)
  expect(mix?.rows.map((row) => row.after.percent)).toEqual(after)
})

it('keeps the reserved asset when the current valuation changes', () => {
  const { jar, review } = weeklyReview()
  const mix = estimateWeeklySaveMix({ ...jar, valuation: pricedJar(7, 13) }, scope, review, buy)
  expect(mix?.selectedName).toBe('B')
  expect(mix?.rows.map((row) => row.after.percent)).toEqual([28, 72])
})

it('uses the entire reserved $5 when the $4.50 plan includes $0.50 of carry', () => {
  const { jar, review } = weeklyReview(7, 3, 50)
  expect(review.amountCents).toBe(500)
  expect(estimateWeeklySaveMix(jar, scope, review, buy)?.rows.map((row) => row.after.percent)).toEqual([47, 53])
})

it('rounds a three-asset mix to whole percentages that add up to 100', () => {
  const { jar, review } = weeklyReview()
  const [first, second] = jar.valuation.rows
  const valuation = {
    ...jar.valuation,
    totalCents: 300,
    rows: [
      { ...first, valueCents: 100, weightBps: 3333 },
      { ...second, valueCents: 100, weightBps: 3333 },
      { ...first, assetId: 'c', name: 'C', valueCents: 100, weightBps: 3334 },
    ],
  }
  const mix = estimateWeeklySaveMix(
    {
      ...jar,
      catalog: [...jar.catalog, { ...jar.catalog[0], id: 'c', name: 'C' }],
      plan: { ...jar.plan, targets: valuation.rows },
      valuation,
    },
    scope,
    review,
    buy,
  )
  expect(mix?.rows.map((row) => row.current.percent)).toEqual([33, 34, 33])
  expect(mix?.rows.map((row) => row.current.fraction)).toEqual([1 / 3, 1 / 3, 1 / 3])
  expect(mix?.rows.map((row) => row.after.percent)).toEqual([13, 75, 12])
})

it('uses Buy quote freshness even when the Jar valuation is still ready', () => {
  const { jar, review } = weeklyReview()
  expect(estimateWeeklySaveMix(jar, scope, review, { ...buy, now: buy.now + 300_000 })).not.toBeNull()
  expect(estimateWeeklySaveMix(jar, scope, review, { ...buy, now: buy.now + 300_001 })).toBeNull()
  const unavailable = { ...jar, catalog: jar.catalog.filter((entry) => entry.id !== review.assetId) }
  expect(estimateWeeklySaveMix(unavailable, scope, review, buy)).toBeNull()
})

it('omits estimates for another wallet, mode, asset or amount', () => {
  const { jar, review } = weeklyReview()
  expect(estimateWeeklySaveMix(jar, { ...scope, walletAddress: 'other-wallet' }, review, buy)).toBeNull()
  expect(estimateWeeklySaveMix(jar, { ...scope, mode: 'mainnet' }, review, buy)).toBeNull()
  expect(estimateWeeklySaveMix(jar, scope, { ...review, occurrenceId: 'other-occurrence' }, buy)).toBeNull()
  expect(estimateWeeklySaveMix(jar, scope, { ...review, assetId: 'a' }, buy)).toBeNull()
  expect(estimateWeeklySaveMix(jar, scope, { ...review, amountCents: 501 }, buy)).toBeNull()
  expect(estimateWeeklySaveMix({ ...jar, nextSave: null }, scope, review, buy)).toBeNull()
})

it('omits estimates for partial, stale, cost-only, zero or inconsistent valuations', () => {
  const { jar, review } = weeklyReview()
  const { valuation } = jar
  const [first, second] = valuation.rows
  expect(estimateWeeklySaveMix({ ...jar, catalogStatus: 'stale-catalog' }, scope, review, buy)).toBeNull()
  for (const invalid of [
    { ...valuation, status: 'stale-holdings' as const },
    { ...valuation, status: 'unpriced-holdings' as const },
    { ...valuation, rows: [{ ...first, valueCents: null }, second] },
    { ...valuation, totalCents: second.valueCents, rows: [second] },
    { ...valuation, rows: [{ ...first, basis: 'demo-cost' as const }, second] },
    { ...valuation, rows: [{ ...first, basis: null }, second] },
    { ...valuation, totalCents: 0 },
    { ...valuation, totalCents: 1001 },
    { ...valuation, rows: [{ ...first, valueCents: -1 }, second] },
    { ...valuation, rows: [{ ...first, quantityUi: 0 }, second] },
    { ...valuation, rows: [{ ...first, quantityUi: Number.NaN }, second] },
    {
      ...valuation,
      rows: [
        { ...first, weightBps: 4000 },
        { ...second, weightBps: 6000 },
      ],
    },
    { ...valuation, rows: [{ ...first, weightBps: 4000 }, second] },
  ]) {
    expect(estimateWeeklySaveMix({ ...jar, valuation: invalid }, scope, review, buy)).toBeNull()
  }
})

it('hides the mix before the first holding when the Jar can already reserve a save', () => {
  const { jar, review } = weeklyReview(0, 0)
  const valuation = valueDemoJar(jar.plan.targets, catalog, [], now, true)
  expect(jar.nextSave.status).toBe('review')
  expect(valuation.totalCents).toBe(0)
  expect(estimateWeeklySaveMix({ ...jar, valuation }, scope, review, buy)).toBeNull()
})

it('keeps an unheld plan company in a complete mix', () => {
  const { jar, review } = weeklyReview(10, 0)
  const valuation = valueDemoJar(
    jar.plan.targets,
    catalog,
    [
      {
        ...scope,
        assetId: 'a',
        intentId: 'a',
        signature: 'a',
        confirmedAt: now.toISOString(),
        spentCents: 1000,
        quantityUi: '10',
      },
    ],
    now,
    true,
  )
  const mix = estimateWeeklySaveMix({ ...jar, valuation }, scope, review, buy)
  expect(mix?.rows.map((row) => row.current.percent)).toEqual([100, 0])
  expect(mix?.rows.map((row) => row.after.percent)).toEqual([67, 33])
})

it('ages out a held Demo company even with a fresh quote for the reserved company', () => {
  const { jar, review } = weeklyReview()
  const staleAt = buy.now + 15 * 60_000 + 1
  const freshBuy = jar.catalog.map((company) =>
    company.id === review.assetId && company.quote
      ? { ...company, quote: { ...company.quote, updatedAt: new Date(staleAt).toISOString() } }
      : company,
  )
  expect(
    estimateWeeklySaveMix({ ...jar, catalog: freshBuy }, scope, review, { sample: false, now: staleAt }),
  ).toBeNull()
  expect(
    estimateWeeklySaveMix({ ...jar, catalog: freshBuy }, scope, review, { sample: true, now: staleAt }),
  ).not.toBeNull()
})

it.each([0, 99, -500, 500.5, Number.NaN, Number.MAX_SAFE_INTEGER])(
  'hides an invalid or overflowing reserved contribution of %s cents',
  (amountCents) => {
    const { jar, review } = weeklyReview()
    const nextSave = jar.nextSave
    if (nextSave.status !== 'review') throw new Error('Expected a reservation')
    expect(
      estimateWeeklySaveMix({ ...jar, nextSave: { ...nextSave, amountCents } }, scope, { ...review, amountCents }, buy),
    ).toBeNull()
  },
)
