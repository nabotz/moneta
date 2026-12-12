import { REMINDER_HOUR } from '../util/jar-calendar'

export const JAR_REMINDER_KEY = 'moneta.jar.weekly'
export const JAR_REMINDER_ROUTE = '/jar'

export type JarReminderSchedule = { identifier: string; weekday: number; hour: number; minute: number }
export type JarReminderAdapter = {
  getPermission(): Promise<{ granted: boolean; canAskAgain: boolean; denied?: boolean }>
  requestPermission(): Promise<{ granted: boolean }>
  list(): Promise<JarReminderSchedule[]>
  cancel(identifier: string): Promise<void>
  schedule(trigger: Omit<JarReminderSchedule, 'identifier'>): Promise<void>
  reconcilePrice?(weekday: number): Promise<void>
}
export type JarReminderStatus = 'off' | 'scheduled' | 'permission-required' | 'denied' | 'error'

export function createJarReminderManager(adapter: JarReminderAdapter) {
  let queue: Promise<unknown> = Promise.resolve()

  return {
    sync(weekday: number | null, requestPermission = false): Promise<JarReminderStatus> {
      const operation = queue
        .then(async (): Promise<JarReminderStatus> => {
          const existing = await adapter.list()
          if (weekday === null) {
            for (const { identifier } of existing) await adapter.cancel(identifier)
            return 'off'
          }

          const permission = await adapter.getPermission()
          const canRequest = !permission.granted && permission.canAskAgain
          const granted =
            canRequest && requestPermission ? (await adapter.requestPermission()).granted : permission.granted
          if (!granted) {
            for (const { identifier } of existing) await adapter.cancel(identifier)
            return canRequest && !permission.denied && !requestPermission ? 'permission-required' : 'denied'
          }

          const match = existing.find(
            (item) => item.weekday === weekday && item.hour === REMINDER_HOUR && item.minute === 0,
          )
          for (const { identifier } of existing) {
            if (identifier !== match?.identifier) await adapter.cancel(identifier)
          }
          if (!match) await adapter.schedule({ weekday, hour: REMINDER_HOUR, minute: 0 })
          await adapter.reconcilePrice?.(weekday)
          return 'scheduled'
        })
        .catch(() => 'error' as const)
      queue = operation
      return operation
    },
  }
}
