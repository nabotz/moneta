import * as Notifications from 'expo-notifications'
import { AndroidImportance } from 'expo-notifications'
import type { JarPulseMode } from '@moneta/shared'
import { useEffect } from 'react'
import { createMMKV } from 'react-native-mmkv'
import { PRICE_MOVES_KIND, priceNotificationDestination } from '../../jar-pulse/data-access/price-notifications'
import { deferWeeklyFallback } from '../../jar-pulse/data-access/widget-native'
import { WEEKLY_PRICE_FALLBACK, weeklyPriceOccurrence, type WeeklyPriceCopy } from '../../jar-pulse/util/weekly-price'

import {
  createJarReminderManager,
  JAR_REMINDER_KEY,
  JAR_REMINDER_ROUTE,
  type JarReminderAdapter,
} from './jar-reminders'

const CHANNEL_ID = 'jar-reminders'
const NOTIFICATION_ACCENT = '#198785'
const WEEKLY_CATEGORY = 'moneta-jar-weekly'
const WEEKLY_REVIEW = 'weekly-review'
const PRICED_ID = `${JAR_REMINDER_KEY}.price`
const reminderData = createMMKV({ id: 'moneta-jar-reminder-content' })

function weeklyCopy(weekday: number) {
  try {
    const saved = JSON.parse(reminderData.getString('content') ?? 'null') as {
      weekday: number | null
      copy: WeeklyPriceCopy | null
      mode?: JarPulseMode
    } | null
    return saved?.weekday === weekday ? saved : null
  } catch {
    return null
  }
}

function weeklyContent(weekday: number) {
  const mode = weeklyCopy(weekday)?.mode ?? null
  return {
    title: 'Time to save',
    body: WEEKLY_PRICE_FALLBACK,
    color: NOTIFICATION_ACCENT,
    subtitle: mode === 'demo' ? 'Demo' : undefined,
    categoryIdentifier: WEEKLY_CATEGORY,
    data: { kind: JAR_REMINDER_KEY, mode },
  }
}

function isJarNotification(request: Notifications.NotificationRequest) {
  return request.identifier === JAR_REMINDER_KEY || request.content.data?.kind === JAR_REMINDER_KEY
}

export const expoJarReminderAdapter: JarReminderAdapter = {
  async getPermission() {
    const permission = await Notifications.getPermissionsAsync()
    const channel = await Notifications.getNotificationChannelAsync(CHANNEL_ID)
    if (channel?.importance === AndroidImportance.NONE) return { granted: false, canAskAgain: false }
    return { granted: permission.granted, canAskAgain: permission.canAskAgain, denied: permission.status === 'denied' }
  },
  async requestPermission() {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Jar reminders',
      importance: AndroidImportance.DEFAULT,
    })
    return Notifications.requestPermissionsAsync()
  },
  async list() {
    const requests = await Notifications.getAllScheduledNotificationsAsync()
    if (
      !requests.some(({ identifier }) => identifier === JAR_REMINDER_KEY) &&
      requests.some(({ identifier }) => identifier === PRICED_ID)
    ) {
      await Notifications.cancelScheduledNotificationAsync(PRICED_ID)
    }
    return requests
      .filter((request) => isJarNotification(request) && request.identifier !== PRICED_ID)
      .map(({ identifier, trigger, content }) => {
        const weekly = trigger && 'type' in trigger && trigger.type === 'weekly' ? trigger : null
        const weekday = (weekly?.weekday ?? 0) - 1
        const expected = weeklyContent(weekday)
        const matches =
          content.title === expected.title &&
          (content.subtitle ?? undefined) === expected.subtitle &&
          content.body === expected.body &&
          content.categoryIdentifier === WEEKLY_CATEGORY &&
          content.data?.mode === expected.data.mode
        return {
          identifier,
          weekday,
          hour: matches ? (weekly?.hour ?? -1) : -1,
          minute: weekly?.minute ?? -1,
        }
      })
  },
  async cancel(identifier) {
    await Notifications.cancelScheduledNotificationAsync(identifier)
    if (identifier === JAR_REMINDER_KEY) await Notifications.cancelScheduledNotificationAsync(PRICED_ID)
  },
  async schedule({ weekday, hour, minute }) {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Jar reminders',
      importance: AndroidImportance.DEFAULT,
    })
    await Notifications.setNotificationCategoryAsync(WEEKLY_CATEGORY, [
      { identifier: WEEKLY_REVIEW, buttonTitle: 'Review save', options: { opensAppToForeground: true } },
    ])
    await Notifications.scheduleNotificationAsync({
      identifier: JAR_REMINDER_KEY,
      content: weeklyContent(weekday),
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
        channelId: CHANNEL_ID,
        weekday: weekday + 1,
        hour,
        minute,
      },
    })
  },
  async reconcilePrice(weekday) {
    if (!deferWeeklyFallback) return
    const now = new Date()
    const saved = weeklyCopy(weekday)
    const occurrence = weeklyPriceOccurrence(saved?.copy ?? null, weekday, now)
    if (!occurrence) {
      const pending = (await Notifications.getAllScheduledNotificationsAsync()).find(
        ({ identifier }) => identifier === PRICED_ID,
      )
      // Android may still deliver a best-effort alarm after the nominal time.
      if (
        pending?.trigger &&
        'type' in pending.trigger &&
        pending.trigger.type === 'date' &&
        'value' in pending.trigger &&
        typeof pending.trigger.value === 'number' &&
        pending.trigger.value <= now.getTime() &&
        pending.content.data?.mode === saved?.mode
      )
        return
      await deferWeeklyFallback(JAR_REMINDER_KEY, null)
      await Notifications.cancelScheduledNotificationAsync(PRICED_ID)
      return
    }
    const { date, mode, ...copy } = occurrence
    await Notifications.scheduleNotificationAsync({
      identifier: PRICED_ID,
      content: {
        ...weeklyContent(weekday),
        ...copy,
        title: mode === 'demo' ? `Demo: ${copy.title}` : copy.title,
        data: { kind: JAR_REMINDER_KEY, mode },
      },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date, channelId: CHANNEL_ID },
    })
    try {
      await deferWeeklyFallback(JAR_REMINDER_KEY, date)
    } catch (error) {
      await Notifications.cancelScheduledNotificationAsync(PRICED_ID)
      throw error
    }
  },
}

export const jarReminderManager = createJarReminderManager(expoJarReminderAdapter)

export function syncWeeklyCopy(weekday: number | null, copy: WeeklyPriceCopy | null, mode?: JarPulseMode) {
  reminderData.set('content', JSON.stringify({ weekday, copy, mode }))
  return jarReminderManager.sync(weekday)
}

/** Mount once at the app shell after the navigator is ready to handle cold and warm taps. */
export type JarNotificationDestination =
  | typeof JAR_REMINDER_ROUTE
  | NonNullable<ReturnType<typeof priceNotificationDestination>>
  | { pathname: '/jar'; params: { reviewSave: 'demo' | 'mainnet' } }

export function useJarReminderNavigation(open: (path: JarNotificationDestination) => void) {
  useEffect(() => {
    let active = true
    let lastTap: string | undefined
    const handle = (response: Notifications.NotificationResponse | null) => {
      if (!active || !response) return
      const { request, date } = response.notification
      const tap = `${request.identifier}:${date}`
      const priceMove = request.content.data?.kind === PRICE_MOVES_KIND
      if ((!isJarNotification(request) && !priceMove) || tap === lastTap) return
      lastTap = tap
      if (priceMove) {
        const destination = priceNotificationDestination(response)
        if (destination) open(destination)
        void Notifications.dismissNotificationAsync(request.identifier).catch(() => {})
      } else {
        const mode = request.content.data?.mode
        if (response.actionIdentifier === WEEKLY_REVIEW && (mode === 'demo' || mode === 'mainnet')) {
          open({ pathname: '/jar', params: { reviewSave: mode } })
        } else if (
          response.actionIdentifier === Notifications.DEFAULT_ACTION_IDENTIFIER ||
          response.actionIdentifier === WEEKLY_REVIEW
        ) {
          open(JAR_REMINDER_ROUTE)
        }
      }
      void Notifications.clearLastNotificationResponseAsync().catch(() => {})
    }
    Notifications.setNotificationHandler({
      handleNotification: async (notification) => {
        const show =
          isJarNotification(notification.request) || notification.request.content.data?.kind === PRICE_MOVES_KIND
        return { shouldShowBanner: show, shouldShowList: show, shouldPlaySound: show, shouldSetBadge: false }
      },
    })
    const listener = Notifications.addNotificationResponseReceivedListener(handle)
    void Notifications.getLastNotificationResponseAsync()
      .then(handle)
      .catch(() => {})
    return () => {
      active = false
      listener.remove()
      Notifications.setNotificationHandler(null)
    }
  }, [open])
}
