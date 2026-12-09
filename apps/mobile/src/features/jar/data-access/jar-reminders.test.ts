import { describe, expect, it, vi } from 'vitest'

import { createJarReminderManager, type JarReminderAdapter, type JarReminderSchedule } from './jar-reminders'

function fakeReminder() {
  let next = 0
  let schedules: JarReminderSchedule[] = []
  const adapter = {
    getPermission: vi.fn(async () => ({ granted: true, canAskAgain: true })),
    requestPermission: vi.fn(async () => ({ granted: true })),
    list: vi.fn(async () => schedules),
    cancel: vi.fn(async (identifier: string) => {
      schedules = schedules.filter((item) => item.identifier !== identifier)
    }),
    schedule: vi.fn(async (trigger: Omit<JarReminderSchedule, 'identifier'>) => {
      schedules = [...schedules, { ...trigger, identifier: String(++next) }]
    }),
  } satisfies JarReminderAdapter
  return { adapter, manager: createJarReminderManager(adapter) }
}

describe('Jar reminders', () => {
  it('requests permission only when prompted by a user action', async () => {
    const { adapter, manager } = fakeReminder()
    adapter.getPermission.mockResolvedValue({ granted: false, canAskAgain: true })
    expect(await manager.sync(0)).toBe('permission-required')
    expect(adapter.requestPermission).not.toHaveBeenCalled()
    expect(await manager.sync(0, true)).toBe('scheduled')
    expect(adapter.requestPermission).toHaveBeenCalledTimes(1)
    expect(await adapter.list()).toEqual([{ identifier: '1', weekday: 0, hour: 9, minute: 0 }])
  })

  it('serializes syncs, deduplicates and replaces only the Jar reminder', async () => {
    const { adapter, manager } = fakeReminder()
    await adapter.schedule({ weekday: 2, hour: 9, minute: 0 })
    await adapter.schedule({ weekday: 2, hour: 9, minute: 0 })
    expect(await Promise.all([manager.sync(2), manager.sync(2)])).toEqual(['scheduled', 'scheduled'])
    expect(await adapter.list()).toEqual([{ identifier: '1', weekday: 2, hour: 9, minute: 0 }])
    expect(await manager.sync(6)).toBe('scheduled')
    expect(await adapter.list()).toEqual([{ identifier: '3', weekday: 6, hour: 9, minute: 0 }])
    expect(await manager.sync(null)).toBe('off')
    expect(await adapter.list()).toEqual([])
  })

  it('reports denial, cleans up old schedules and can retry after a failure', async () => {
    const { adapter, manager } = fakeReminder()
    expect(await manager.sync(1)).toBe('scheduled')
    adapter.getPermission.mockResolvedValueOnce({ granted: false, canAskAgain: true })
    adapter.requestPermission.mockResolvedValueOnce({ granted: false })
    expect(await manager.sync(1, true)).toBe('denied')
    expect(await adapter.list()).toEqual([])
    adapter.schedule.mockRejectedValueOnce(new Error('schedule failed'))
    expect(await manager.sync(1)).toBe('error')
    expect(await manager.sync(1)).toBe('scheduled')
  })
})
