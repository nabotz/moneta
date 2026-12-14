import { afterEach, expect, it, vi } from 'vitest'
import { syncWeeklyCopy } from './expo-jar-reminders'

const { requests, store, defer, cancel } = vi.hoisted(() => {
  const requests = new Map<string, { identifier: string; trigger: object; content: object }>()
  return {
    requests,
    store: new Map<string, string>(),
    defer: vi.fn(),
    cancel: vi.fn(async (id: string) => {
      requests.delete(id)
    }),
  }
})

vi.mock('expo-notifications', () => ({
  AndroidImportance: { DEFAULT: 3, NONE: 0 },
  SchedulableTriggerInputTypes: { DATE: 'date', WEEKLY: 'weekly' },
  getPermissionsAsync: async () => ({ granted: true }),
  getNotificationChannelAsync: async () => ({ importance: 3 }),
  getAllScheduledNotificationsAsync: async () => [...requests.values()],
  setNotificationChannelAsync: vi.fn(),
  setNotificationCategoryAsync: vi.fn(),
  cancelScheduledNotificationAsync: cancel,
  scheduleNotificationAsync: async (request: {
    identifier: string
    trigger: { type: string; date?: number }
    content: object
  }) => {
    const { trigger } = request
    requests.set(request.identifier, { ...request, trigger: { ...trigger, value: trigger.date } })
  },
}))
vi.mock('react-native-mmkv', () => ({
  createMMKV: () => ({ getString: store.get.bind(store), set: store.set.bind(store) }),
}))
vi.mock('../../jar-pulse/data-access/price-notifications', () => ({ PRICE_MOVES_KIND: 'price-move' }))
vi.mock('../../jar-pulse/data-access/widget-native', () => ({ deferWeeklyFallback: defer }))

afterEach(() => {
  vi.useRealTimers()
  requests.clear()
  store.clear()
  vi.clearAllMocks()
})

it('prices only the dated occurrence and leaves an overdue Android alarm to finish delivery', async () => {
  const weekday = 3
  const date = new Date(2026, 11, 16, 9).getTime()
  const recurring = 'moneta.jar.weekly'
  const priced = `${recurring}.price`
  vi.useFakeTimers().setSystemTime(date - 30 * 60_000)
  expect(
    await syncWeeklyCopy(
      weekday,
      {
        title: 'Wednesday save: $5.25 of Apple',
        body: 'Apple $209.28, down 2.1% this week.',
        validUntil: date + 60 * 60_000,
        mode: 'demo',
      },
      'demo',
    ),
  ).toBe('scheduled')
  expect(requests.get(priced)).toMatchObject({
    trigger: { type: 'date', date },
    content: { subtitle: 'Powered by CoinGecko API', title: 'Demo: Wednesday save: $5.25 of Apple' },
  })
  expect(requests.get(recurring)).toMatchObject({
    trigger: { type: 'weekly' },
    content: { title: 'Time to save', subtitle: 'Demo', body: expect.stringContaining('Open your Jar') },
  })
  expect(defer).toHaveBeenLastCalledWith(recurring, date)

  vi.setSystemTime(date + 10 * 60_000)
  expect(await syncWeeklyCopy(weekday, null, 'demo')).toBe('scheduled')
  expect(cancel).not.toHaveBeenCalled()
  expect(requests.has(priced)).toBe(true)

  expect(await syncWeeklyCopy(null, null)).toBe('off')
  expect(requests.size).toBe(0)
})
