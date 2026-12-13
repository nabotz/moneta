import {
  MAX_PULSE_IDS,
  PriceAlertState,
  WidgetPayload,
  type JarPulseMode,
  type PriceAlertSettings,
  type PulseQuote,
} from '@moneta/shared'
import * as BackgroundTask from 'expo-background-task'
import * as TaskManager from 'expo-task-manager'
import { Platform } from 'react-native'
import { createMMKV } from 'react-native-mmkv'
import { isMockApi, monetaApi } from '../../api/data-access/moneta-api'
import { syncWeeklyCopy } from '../../jar/data-access/expo-jar-reminders'
import {
  emptyPriceAlertState,
  deliverPriceAlerts,
  evaluatePriceAlerts,
  isFreshPulseQuote,
} from '../util/price-alert-rules'
import { weeklyPriceCopy } from '../util/weekly-price'
import { expireWidgetSave, type LauncherWidgetPayload } from '../util/widget-payload'
import { priceMovesPermission, registerPriceNotificationActions, sendPriceMove } from './price-notifications'
import { withPulseTimeout } from './pulse-timeout'
import { hasMonetaWidget, renderMonetaWidget } from './widget-native'

export const JAR_PULSE_TASK = 'moneta-jar-pulse'
const storage = createMMKV({ id: 'moneta-pulse' })

export type PulseContext = {
  scopeKey: string
  connected?: boolean
  mode?: JarPulseMode
  settings?: PriceAlertSettings
  watched: { assetId: string; name: string }[]
  widget: LauncherWidgetPayload
  saveWeek?: string
  weekly?: { weekday: number; assetId?: string }
}

function readJson(key: string): unknown {
  try {
    return JSON.parse(storage.getString(key) ?? 'null')
  } catch {
    return null
  }
}

let queue: Promise<unknown> = Promise.resolve()

function enqueue<T>(operation: () => Promise<T>): Promise<T> {
  const job = queue.then(operation, operation)
  queue = job.catch(() => undefined)
  return job
}

async function updateWeeklyReminder(input: PulseContext, quote?: PulseQuote) {
  if (!input.weekly || !input.mode || input.widget.kind !== 'jar') {
    await syncWeeklyCopy(null, null)
    return
  }
  const save = input.widget.nextSave
  const name = save?.name
  const amount = save?.amountCents
  if (!save || !name || !amount) {
    await syncWeeklyCopy(input.weekly.weekday, null, input.mode)
    return
  }
  const copy = weeklyPriceCopy(
    { day: save.day, name, amountCents: amount, mode: input.mode },
    new Date(),
    input.widget.stale ? undefined : quote,
  )
  await syncWeeklyCopy(input.weekly.weekday, copy, input.mode)
}

export function publishPulseContext(input: PulseContext) {
  return enqueue(async () => {
    const previous = readJson('context') as PulseContext | null
    if (
      input.widget.stale &&
      previous?.scopeKey === input.scopeKey &&
      previous.widget.kind === input.widget.kind &&
      previous.widget.columns.length
    ) {
      const watched = new Set(input.watched.map(({ assetId }) => assetId))
      const previousColumns = previous.widget.columns.filter(
        ({ assetId }) => input.widget.kind === 'movers' || watched.has(assetId),
      )
      if (previousColumns.length) {
        input = {
          ...input,
          widget: {
            ...input.widget,
            columns: previousColumns,
            updatedAt: previous.widget.updatedAt,
          },
        }
      }
    }
    storage.set('context', JSON.stringify(input))
    await renderMonetaWidget(input.widget, new Date(), input.connected !== false)
    await updateWeeklyReminder(
      input,
      input.widget.columns.find(({ assetId }) => assetId === input.weekly?.assetId),
    )
    if (Platform.OS !== 'android' || !(await TaskManager.isAvailableAsync())) return
    const registered = await TaskManager.isTaskRegisteredAsync(JAR_PULSE_TASK)
    if (!registered) await BackgroundTask.registerTaskAsync(JAR_PULSE_TASK, { minimumInterval: 60 })
  })
}

export function refreshJarPulse() {
  return enqueue(async () => {
    const startingSnapshot = storage.getString('context')
    const matchesActiveContext = () => storage.getString('context') === startingSnapshot
    const context = readJson('context') as PulseContext | null
    if (!context) return
    if (!hasMonetaWidget() && !context.settings?.enabled && !context.weekly) return
    const checked = WidgetPayload.safeParse(context.widget)
    if (!checked.success) return
    const widget = expireWidgetSave(
      { ...checked.data, saveDetails: context.widget.saveDetails },
      context.saveWeek,
      new Date(),
    )
    const ids = [...new Set([...widget.columns, ...context.watched].map(({ assetId }) => assetId))].sort()
    let refreshed: LauncherWidgetPayload = { ...widget, stale: true }
    let reminderQuote: PulseQuote | undefined
    try {
      if (!ids.length) return
      const groups = Array.from({ length: Math.ceil(ids.length / MAX_PULSE_IDS) }, (_, i) =>
        ids.slice(i * MAX_PULSE_IDS, (i + 1) * MAX_PULSE_IDS),
      )
      const responses = await withPulseTimeout((signal) =>
        Promise.all(groups.map((group) => monetaApi.pulse(group, signal))),
      )
      const now = new Date()
      const stale = responses.some(({ meta }) => meta.stale)
      const fresh = new Map(
        responses
          .flatMap(({ data }) => data)
          .filter((quote) => isFreshPulseQuote(quote, now))
          .map((quote) => [quote.assetId, quote]),
      )
      if (!stale) {
        const columns = widget.columns.map((column) => ({ ...column, ...fresh.get(column.assetId) }))
        const updatedAt = columns.reduce<string | null>(
          (oldest, column) => (!oldest || column.updatedAt < oldest ? column.updatedAt : oldest),
          null,
        )
        refreshed = { ...widget, columns, updatedAt, stale: columns.some((column) => !isFreshPulseQuote(column, now)) }
        reminderQuote = context.weekly?.assetId ? fresh.get(context.weekly.assetId) : undefined
      }
      const mode = context.mode
      if (
        !isMockApi &&
        context.settings?.enabled &&
        mode &&
        (await priceMovesPermission()) === 'granted' &&
        matchesActiveContext()
      ) {
        const scope = `observations:${context.scopeKey}`
        const base = emptyPriceAlertState()
        const state =
          PriceAlertState.safeParse({
            ...base,
            ...(readJson('device-alerts') ?? {}),
            observations: readJson(scope) ?? base.observations,
          }).data ?? base
        const watched = context.watched.flatMap(({ assetId, name }) => {
          const quote = fresh.get(assetId)
          return quote ? [{ ...quote, name }] : []
        })
        const evaluated = evaluatePriceAlerts({ settings: context.settings, state, quotes: watched, now, stale })
        if (evaluated.alerts.length) await registerPriceNotificationActions()
        await deliverPriceAlerts(
          evaluated,
          now,
          (alert) => sendPriceMove(alert, mode, `moneta-price-${alert.assetId}-${Date.parse(alert.updatedAt)}`),
          ({ observations, lastDeliveredAt, day }) => {
            storage.set('device-alerts', JSON.stringify({ lastDeliveredAt, day }))
            storage.set(scope, JSON.stringify(observations))
          },
          matchesActiveContext,
        )
      }
    } finally {
      if (matchesActiveContext()) {
        refreshed = expireWidgetSave(refreshed, context.saveWeek, new Date())
        const updatedContext: PulseContext = { ...context, widget: refreshed }
        storage.set('context', JSON.stringify(updatedContext))
        await renderMonetaWidget(refreshed, new Date(), context.connected !== false)
        await updateWeeklyReminder(updatedContext, reminderQuote)
      }
    }
  })
}

if (Platform.OS === 'android') {
  TaskManager.defineTask(JAR_PULSE_TASK, async () => {
    try {
      await refreshJarPulse()
      return BackgroundTask.BackgroundTaskResult.Success
    } catch {
      return BackgroundTask.BackgroundTaskResult.Failed
    }
  })
}
