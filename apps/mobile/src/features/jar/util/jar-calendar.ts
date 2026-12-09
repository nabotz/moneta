export const REMINDER_HOUR = 9

function localDateKey(date: Date) {
  return [
    String(date.getFullYear()).padStart(4, '0'),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-')
}

export function localWeekKey(now: Date): string {
  const sunday = new Date(now)
  sunday.setDate(now.getDate() - now.getDay())
  return localDateKey(sunday)
}

export function isLocalWeekKey(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(`${value}T12:00:00`)
  return date.getDay() === 0 && localDateKey(date) === value
}

export function nextJarDate(now: Date, weekday: number, currentWeekUsed: boolean): Date {
  const date = new Date(now)
  date.setHours(REMINDER_HOUR, 0, 0, 0)
  date.setDate(now.getDate() - now.getDay() + weekday)
  if (currentWeekUsed || date < now) date.setDate(date.getDate() + 7)
  return date
}
