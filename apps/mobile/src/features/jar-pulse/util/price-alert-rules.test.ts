import { describe, expect, it, vi } from 'vitest'
import {
  deliverPriceAlerts,
  emptyPriceAlertState,
  evaluatePriceAlerts,
  largestPriceTestAlert,
  priceMoveMessage,
  recordPriceAlertDelivery,
} from './price-alert-rules'

const at = (hour: number, minute = 0, day = 12) => new Date(2026, 11, day, hour, minute)
const quote = (assetId: string, change7d: number, updatedAt: Date) => ({
  assetId,
  name: assetId,
  price: 200,
  change7d,
  updatedAt: updatedAt.toISOString(),
  currency: 'usd' as const,
})
const settings = { enabled: true, threshold: 5 as const }

describe('Jar price alerts', () => {
  it('seeds a baseline, triggers either edge, deduplicates and prioritizes the largest two crossings', () => {
    const first = at(9)
    const second = at(10)
    const state = evaluatePriceAlerts({
      settings,
      state: emptyPriceAlertState(),
      quotes: ['a', 'b', 'c'].map((id) => quote(id, 1, first)),
      now: first,
      stale: false,
    })
    expect(state.alerts).toEqual([])
    const quotes = [quote('a', 5, second), quote('b', -7, second), quote('b', 20, first), quote('c', 11, second)]
    const crossed = evaluatePriceAlerts({ settings, state: state.state, quotes, now: second, stale: false })
    expect(crossed.alerts.map(({ assetId, direction }) => [assetId, direction])).toEqual([
      ['c', 'up'],
      ['b', 'down'],
    ])
    const delivered = crossed.alerts.reduce(
      (memory, alert) => recordPriceAlertDelivery(memory, alert, second),
      crossed.state,
    )
    expect(evaluatePriceAlerts({ settings, state: delivered, quotes, now: second, stale: false }).alerts).toEqual([])
    const nextDay = at(8, 0, 13)
    expect(
      evaluatePriceAlerts({
        settings,
        state: delivered,
        quotes: [quote('a', 5, nextDay)],
        now: nextDay,
        stale: false,
      }).alerts.map(({ assetId }) => assetId),
    ).toEqual(['a'])
  })

  it('rejects stale, disabled and out-of-order prices and observes quiet hours from 21:00 to 08:00', () => {
    const s = emptyPriceAlertState()
    s.observations.apple = { change7d: 1, updatedAt: at(7).toISOString() }
    for (const now of [at(7, 59), at(21)]) {
      expect(
        evaluatePriceAlerts({ settings, state: s, quotes: [quote('apple', -6, now)], now, stale: false }).alerts,
      ).toEqual([])
    }
    const now = at(8)
    const input = { settings, state: s, quotes: [quote('apple', -6, now)], now, stale: false }
    expect(evaluatePriceAlerts(input).alerts).toHaveLength(1)
    expect(evaluatePriceAlerts({ ...input, stale: true }).state).toBe(s)
    expect(evaluatePriceAlerts({ ...input, settings: { ...settings, enabled: false } }).state).toBe(s)
    expect(evaluatePriceAlerts({ ...input, quotes: [quote('apple', -6, at(5))] }).alerts).toEqual([])
  })

  it('keeps the daily cap and an elapsed cooldown past local midnight', () => {
    const yesterday = at(20)
    const up = (id: string, date: Date) => ({ ...quote(id, 6, date), direction: 'up' as const })
    const first = recordPriceAlertDelivery(emptyPriceAlertState(), up('apple', yesterday), yesterday)
    const state = recordPriceAlertDelivery(first, up('tesla', yesterday), yesterday)
    expect(recordPriceAlertDelivery(state, up('nike', yesterday), yesterday)).toBe(state)
    const now = at(9, 0, 13)
    state.observations.apple = { change7d: 1, updatedAt: yesterday.toISOString() }
    const cooling = evaluatePriceAlerts({ settings, state, quotes: [quote('apple', 6, now)], now, stale: false })
    expect(cooling.alerts).toEqual([])
    const after = at(20, 0, 13)
    expect(
      evaluatePriceAlerts({
        settings,
        state: cooling.state,
        quotes: [quote('apple', 6, after)],
        now: after,
        stale: false,
      }).alerts,
    ).toHaveLength(1)
    expect(recordPriceAlertDelivery(state, up('apple', after), after).day?.count).toBe(1)
  })

  it('charges the cap and advances a crossing only after Android accepts that notification', async () => {
    const previous = at(9)
    const now = at(10)
    let state = evaluatePriceAlerts({
      settings,
      state: emptyPriceAlertState(),
      quotes: [quote('apple', 1, previous), quote('tesla', 2, previous)],
      now: previous,
      stale: false,
    }).state
    const quotes = [quote('apple', 12, now), quote('tesla', -8, now)]
    const input = { settings, quotes, now, stale: false }
    const send = vi.fn().mockRejectedValueOnce(new Error('Android schedule rejected')).mockResolvedValue('ok')
    await deliverPriceAlerts(
      evaluatePriceAlerts({ ...input, state }),
      now,
      send,
      (next) => {
        state = next
      },
      () => true,
    )
    expect(send).toHaveBeenCalledTimes(2)
    expect(state.observations.apple).toMatchObject({ change7d: 1 })
    expect(state.observations.tesla).toMatchObject({ change7d: -8 })
    expect(Object.keys(state.lastDeliveredAt)).toEqual(['tesla'])
    expect(state.day?.count).toBe(1)
    expect(evaluatePriceAlerts({ ...input, state }).alerts.map(({ assetId }) => assetId)).toEqual(['apple'])
  })

  it('rechecks a night crossing in the morning and drops moves that reversed', () => {
    const state = emptyPriceAlertState()
    state.observations.apple = { change7d: 1, updatedAt: at(20).toISOString() }
    const night = at(23)
    const later = evaluatePriceAlerts({
      settings,
      state,
      quotes: [quote('apple', -6, night)],
      now: night,
      stale: false,
    })
    expect(later.alerts).toEqual([])
    const morning = at(8, 0, 13)
    const input = { settings, state: later.state, now: morning, stale: false }
    expect(evaluatePriceAlerts({ ...input, quotes: [quote('apple', -6, morning)] }).alerts).toHaveLength(1)
    expect(evaluatePriceAlerts({ ...input, quotes: [quote('apple', -2, morning)] }).alerts).toEqual([])
  })

  it('selects a fresh test alert even below the ordinary alert threshold', () => {
    const now = at(9)
    expect(
      largestPriceTestAlert([quote('apple', 2.1, now), quote('tesla', -2.2, now), quote('nike', 12, at(6))], now),
    ).toMatchObject({ assetId: 'tesla', direction: 'down' })
    expect(largestPriceTestAlert([quote('apple', 0.04, now)], now)).toBeUndefined()
  })

  it('uses the approved body and direction for both variants', () => {
    const now = at(12)
    const apple = { ...quote('apple', 5.4, now), name: 'Apple' }
    const nike = { ...quote('nike', -6.2, now), name: 'Nike' }
    expect(priceMoveMessage({ ...apple, direction: 'up' })).toMatchObject({
      title: 'Apple is up 5.4% this week',
      body: 'See what moved it.',
    })
    expect(priceMoveMessage({ ...nike, direction: 'down' })).toMatchObject({
      title: 'Nike is down 6.2% this week',
      body: 'Your $5 buys more today.',
      subtitle: 'Powered by CoinGecko API',
    })
  })
})
