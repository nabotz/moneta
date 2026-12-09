import type { CatalogItem, WalletSummary } from '@moneta/shared'
import { responses } from '@moneta/shared/fixtures'
import { describe, expect, it } from 'vitest'

import { decodeJarState, readJarState, writeJarState, type JarStorage } from '../data-access/jar-store'
import { localWeekKey, nextJarDate } from './jar-calendar'
import { emptyJarPlan, parseJarBasket, validateJarPlan, type JarPlan, type JarScope } from './jar-plan'
import { confirmedJarReceipts, type JarBuyReceipt } from './jar-receipts'
import {
  applyJarPlan,
  carryJarBudget,
  getNextJarSave,
  prepareJarBuy,
  reconcileJarReceipts,
  type JarState,
} from './jar-save'
import { scopeJarRecap, valueDemoJar, valueDemoPortfolio, valueMainnetJar } from './jar-valuation'

const now = new Date(2026, 11, 9, 10)
const scope: JarScope = { walletAddress: responses.wallet.data.address, mode: 'mainnet' }
const demoScope: JarScope = { ...scope, mode: 'demo' }
const plan: JarPlan = {
  targets: [
    { assetId: 'apple', weightBps: 6000 },
    { assetId: 'nvidia', weightBps: 4000 },
  ],
  weeklyCents: 500,
  weekday: 3,
  reminderEnabled: false,
}
const catalog = new Map(
  responses.catalog.data.map((item): [string, CatalogItem] => [
    item.id,
    { ...item, quote: item.quote && { ...item.quote, updatedAt: now.toISOString() } },
  ]),
)
const ids = new Set(catalog.keys())

function state(draft: JarPlan = plan): JarState {
  return { version: 1, plan: draft, weeks: {} }
}

function wallet(values: Partial<WalletSummary> = {}, stale = false) {
  return {
    data: {
      data: { ...responses.wallet.data, updatedAt: now.toISOString(), ...values },
      meta: { stale },
    },
  }
}

function saveInputs(holdings = wallet({ holdings: [] }), items = catalog, date = now, draft = plan) {
  return {
    scope,
    now: date,
    catalog: items,
    catalogStatus: 'ready' as const,
    valuation: valueMainnetJar(draft.targets, items, holdings, scope.walletAddress, date),
  }
}

function receipt(options: Partial<JarBuyReceipt> = {}): JarBuyReceipt {
  return {
    ...scope,
    intentId: 'demo-test-intent',
    signature: 'demo-test-signature',
    confirmedAt: now.toISOString(),
    assetId: 'apple',
    spentCents: 500,
    quantityUi: '0.0144',
    ...options,
  }
}

describe('Jar plan and persistence', () => {
  it('validates integer amounts, weekdays and catalog IDs', () => {
    expect(validateJarPlan(plan, ids)).toEqual({ ok: true, value: plan })
    expect(validateJarPlan({ ...plan, weeklyCents: 0.5 }, ids)).toMatchObject({ error: 'invalid-weekly-amount' })
    expect(validateJarPlan({ ...plan, weekday: 7 }, ids)).toMatchObject({ error: 'invalid-weekday' })
    expect(validateJarPlan({ ...plan, targets: [{ assetId: 'aapl', weightBps: 10_000 }] }, ids)).toMatchObject({
      error: 'unknown-asset',
    })
  })

  it('parses the T8 proposal as a separate draft and rejects malformed weights', () => {
    const proposal = [{ assetId: 'nvidia', weightBps: 10_000 }]
    expect(parseJarBasket(JSON.stringify(proposal), ids)).toEqual({ ok: true, value: proposal })
    expect(plan.targets).toHaveLength(2)
    expect(parseJarBasket('{"targets":[]}', ids)).toMatchObject({ error: 'invalid-targets' })
    expect(parseJarBasket(['[]', '[]'], ids)).toMatchObject({ error: 'invalid-targets' })
    expect(parseJarBasket(JSON.stringify([plan.targets[0], plan.targets[0]]), ids)).toMatchObject({
      error: 'duplicate-asset',
    })
    expect(parseJarBasket(JSON.stringify([{ assetId: 'apple', weightBps: 0 }]), ids)).toMatchObject({
      error: 'invalid-weight',
    })
    expect(parseJarBasket(JSON.stringify([plan.targets[0]]), ids)).toMatchObject({ error: 'invalid-total-weight' })
  })

  it('restores an empty plan for malformed or unsupported data', () => {
    const fallback = state(emptyJarPlan())
    expect(decodeJarState('{bad', scope)).toEqual(fallback)
    expect(decodeJarState('{"version":2,"plan":{}}', scope)).toEqual(fallback)
    expect(decodeJarState('{"targets":[null],"weeklyUsd":0.77,"weekday":3,"network":"mainnet"}', scope)).toEqual(
      fallback,
    )
    expect(
      decodeJarState(
        JSON.stringify({ version: 1, plan: null, weeks: { '2026-12-06': { kind: 'carried', amountCents: 60 } } }),
        scope,
      ),
    ).toEqual({ ...fallback, weeks: { '2026-12-06': { kind: 'carried', amountCents: 60 } } })
  })

  it('migrates the documented fractional legacy plan within the matching scope', () => {
    const old = JSON.stringify({
      targets: [
        { assetId: 'apple', weight: 0.6 },
        { assetId: 'nvidia', weight: 0.4 },
      ],
      weeklyUsd: 1.005,
      weekday: 3,
      network: 'mainnet',
    })
    expect(decodeJarState(old, scope)).toEqual(state({ ...plan, weeklyCents: 101 }))
    expect(decodeJarState(old, demoScope)).toEqual(state(emptyJarPlan()))
  })

  it('isolates wallet and mode keys', () => {
    const memory = new Map<string, string>()
    const storage: JarStorage = {
      getString: (key) => memory.get(key),
      set: (key, value) => void memory.set(key, value),
    }
    writeJarState(storage, scope, state())
    expect(readJarState(storage, scope)).toEqual(state())
    expect(readJarState(storage, demoScope)).toEqual(state(emptyJarPlan()))
    expect(readJarState(storage, { ...scope, walletAddress: 'another-wallet' })).toEqual(state(emptyJarPlan()))
  })
})

describe('Jar valuation and allocation', () => {
  it('uses post-deposit gaps, ignores off-Jar holdings and rounds to cents', () => {
    const original = responses.wallet.data.holdings
    const holdings = [
      { ...original[0], valueUsd: 40 },
      { ...original[1], valueUsd: 53 },
      {
        ...original[0],
        assetId: 'micron-technology',
        mint: catalog.get('micron-technology')!.solana!.mint,
        valueUsd: 1000,
      },
    ]
    // V = $93, D = $5, Apple gap $5.80, Nvidia gap -$0.80.
    const input = saveInputs(wallet({ holdings, totalUsd: 1093 }))
    expect(input.valuation.totalCents).toBe(9300)
    expect(getNextJarSave(state(), input)).toMatchObject({ status: 'ready', assetId: 'apple', amountCents: 500 })
    expect(input.valuation.rows.find((row) => row.assetId === 'nvidia')).toMatchObject({
      quantityUi: original[0].amount,
    })
  })

  it('can select a different asset than the largest pre-deposit gap', () => {
    const original = responses.wallet.data.holdings
    const holdings = [
      { ...original[0], valueUsd: 65 },
      { ...original[1], valueUsd: 35 },
    ]
    const nvidiaHeavy = {
      ...plan,
      targets: [
        { assetId: 'apple', weightBps: 4000 },
        { assetId: 'nvidia', weightBps: 6000 },
      ],
      weeklyCents: 10_000,
    }
    expect(
      getNextJarSave(state(nvidiaHeavy), saveInputs(wallet({ holdings }), catalog, now, nvidiaHeavy)),
    ).toMatchObject({
      status: 'ready',
      assetId: 'nvidia',
    })
  })

  it('handles zero holdings and resolves equal positive gaps by catalog ID', () => {
    const tie = {
      ...plan,
      targets: [
        { assetId: 'nvidia', weightBps: 5000 },
        { assetId: 'apple', weightBps: 5000 },
      ],
    }
    expect(getNextJarSave(state(), saveInputs())).toMatchObject({ status: 'ready', assetId: 'apple' })
    expect(getNextJarSave(state(tie), saveInputs(wallet({ holdings: [] }), catalog, now, tie))).toMatchObject({
      status: 'ready',
      assetId: 'apple',
    })
  })

  it('skips unavailable quotes and distinguishes stale holdings and unpriced holdings', () => {
    const items = new Map(catalog)
    items.set('apple', { ...items.get('apple')!, quote: null })
    expect(getNextJarSave(state(), saveInputs(wallet({ holdings: [] }), items))).toMatchObject({ assetId: 'nvidia' })
    items.set('nvidia', { ...items.get('nvidia')!, quote: null })
    expect(getNextJarSave(state(), saveInputs(wallet({ holdings: [] }), items))).toMatchObject({
      status: 'missing-quotes',
    })
    expect(getNextJarSave(state(), saveInputs(wallet({}, true)))).toMatchObject({ status: 'stale-holdings' })
    expect(getNextJarSave(state(), saveInputs(wallet({ updatedAt: 'bad' })))).toMatchObject({
      status: 'stale-holdings',
    })
    const holdings = [{ ...responses.wallet.data.holdings[0], valueUsd: 0 }]
    expect(getNextJarSave(state(), saveInputs(wallet({ holdings })))).toMatchObject({ status: 'unpriced-holdings' })
  })

  it('distinguishes no eligible listing from no positive eligible gap', () => {
    const items = new Map(catalog)
    items.set('apple', { ...items.get('apple')!, solana: null })
    const holdings = [{ ...responses.wallet.data.holdings[0], valueUsd: 100 }]
    expect(getNextJarSave(state(), saveInputs(wallet({ holdings }), items))).toMatchObject({
      status: 'no-positive-gap',
    })
    items.set('nvidia', { ...items.get('nvidia')!, solana: null })
    expect(getNextJarSave(state(), saveInputs(wallet({ holdings }), items))).toMatchObject({
      status: 'no-eligible-asset',
    })
  })

  it('values confirmed simulated receipts at a current quote or labeled receipt cost', () => {
    const apple = receipt({ mode: 'demo', quantityUi: '0.1' })
    const real = receipt({ intentId: 'real', signature: 'real', quantityUi: '1000' })
    const demo = confirmedJarReceipts([apple, apple, real], demoScope)
    const current = valueDemoJar(plan.targets, catalog, demo, now, true)
    const cost = valueDemoJar(plan.targets, catalog, demo, now, false)
    expect(current.rows[0]).toMatchObject({ quantityUi: 0.1, valueCents: 3475, basis: 'demo-quote' })
    expect(cost.rows[0]).toMatchObject({ quantityUi: 0.1, valueCents: 500, basis: 'demo-cost' })
  })

  it('scopes the proxy recap to held Jar targets and suppresses wallet-wide change', () => {
    const one = valueMainnetJar([plan.targets[0]], catalog, wallet(), scope.walletAddress, now)
    const recap = scopeJarRecap({ data: responses.recap }, one, scope.walletAddress)
    expect(recap?.items.map((item) => item.assetId)).toEqual(['apple'])
    expect(recap?.weekChangePct).toBeNull()
  })
})

describe('Jar weekly save and receipts', () => {
  it('rolls a below-minimum budget forward once, then includes it in the next review', () => {
    const original = state({ ...plan, weeklyCents: 60 })
    expect(getNextJarSave(original, saveInputs())).toMatchObject({ status: 'below-minimum', availableCents: 60 })
    const carried = carryJarBudget(original, now)
    expect(carryJarBudget(carried, now)).toBe(carried)
    expect(getNextJarSave(carried, saveInputs())).toMatchObject({ status: 'carried', availableCents: 60 })
    const later = new Date(2026, 11, 13, 8)
    const nextCatalog = new Map(
      [...catalog].map(([id, item]) => [
        id,
        { ...item, quote: item.quote && { ...item.quote, updatedAt: later.toISOString() } },
      ]),
    )
    const inputs = saveInputs(wallet({ holdings: [], updatedAt: later.toISOString() }), nextCatalog, later)
    expect(prepareJarBuy(carried, inputs).route?.params.amountCents).toBe('120')
  })

  it('recomputes a carried week when its weekly amount changes and preserves older carry', () => {
    const earlier = carryJarBudget(state({ ...plan, weeklyCents: 20 }), new Date(2026, 11, 2, 10))
    const current = carryJarBudget(earlier, now)
    const raised = applyJarPlan(current, { ...plan, weeklyCents: 500 }, now)

    expect(raised.weeks).toEqual(earlier.weeks)
    expect(getNextJarSave(raised, saveInputs())).toMatchObject({ status: 'ready', availableCents: 520 })
    expect(current.weeks[localWeekKey(now)]).toEqual({ kind: 'carried', amountCents: 20 })
  })

  it('uses local Sunday boundaries across years and calendar date arithmetic across DST', () => {
    expect(localWeekKey(new Date(2027, 0, 1, 12))).toBe('2026-12-27')
    expect(localWeekKey(new Date(2027, 0, 2, 23, 59, 59))).toBe('2026-12-27')
    expect(localWeekKey(new Date(2027, 0, 3, 0, 0))).toBe('2027-01-03')
    expect(nextJarDate(new Date(2026, 2, 7, 20), 0, false)).toEqual(new Date(2026, 2, 8, 9))
    expect(nextJarDate(new Date(2026, 2, 8, 8), 0, true)).toEqual(new Date(2026, 2, 15, 9))
  })

  it('keeps the same review on repeated taps, cancel and pending through restart', () => {
    const original = prepareJarBuy(state(), saveInputs())
    expect(original.route).toEqual({
      pathname: '/buy',
      params: {
        assetId: 'apple',
        amountCents: '500',
        jarOccurrenceId: `jar:mainnet:${scope.walletAddress}:2026-12-06`,
      },
    })
    const persisted = decodeJarState(JSON.stringify(original.state), scope)
    const changedPlan = { ...persisted, plan: { ...plan, weekday: 5, weeklyCents: 999 } }
    expect(prepareJarBuy(changedPlan, saveInputs()).route).toEqual(original.route)
    const later = new Date(2026, 11, 13, 12)
    const pending = {
      ...saveInputs(undefined, catalog, later),
      pendingOccurrenceId: original.route!.params.jarOccurrenceId,
    }
    expect(prepareJarBuy(changedPlan, pending).route).toEqual(original.route)
  })

  it('matches scoped confirmed receipts and credits a weekly occurrence only once', () => {
    const first = prepareJarBuy(state(), saveInputs())
    const matched = receipt({ jarOccurrenceId: first.route!.params.jarOccurrenceId })
    const input = [
      { ...matched, spentCents: 300, intentId: 'different-amount', signature: 'different-amount' },
      { ...matched, assetId: 'nvidia', intentId: 'different-asset', signature: 'different-asset' },
      { ...matched, walletAddress: 'other-wallet' },
      { ...matched, mode: 'demo' as const },
    ]
    expect(reconcileJarReceipts(first.state, scope, input)).toBe(first.state)
    const credited = reconcileJarReceipts(first.state, scope, [...input, matched, matched])
    expect(getNextJarSave(credited, saveInputs())).toMatchObject({ status: 'confirmed', receipt: { amountCents: 500 } })
    expect(credited.weeks['2026-12-06']).toMatchObject({
      kind: 'confirmed',
      amountCents: 500,
      signature: matched.signature,
    })
    expect(prepareJarBuy(credited, saveInputs()).route).toBeNull()
    expect(reconcileJarReceipts(credited, scope, [matched])).toBe(credited)
  })
})

it('shows the first Demo receipt before a plan without counting it in the target mix', () => {
  const demo = confirmedJarReceipts([receipt({ mode: 'demo' })], demoScope)

  expect(valueDemoPortfolio(catalog, demo, now, false)).toMatchObject({
    totalCents: 500,
    rows: [{ assetId: 'apple', valueCents: 500, quantityUi: 0.0144, basis: 'demo-cost' }],
  })
  expect(valueDemoJar([], catalog, demo, now, false)).toEqual({ status: 'ready', totalCents: 0, rows: [] })
})
