import * as Notifications from 'expo-notifications'
import { AndroidImportance } from 'expo-notifications'
import { useEffect } from 'react'

import {
  createJarReminderManager,
  JAR_REMINDER_KEY,
  JAR_REMINDER_ROUTE,
  type JarReminderAdapter,
} from './jar-reminders'

const CHANNEL_ID = 'jar-reminders'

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
    return requests.filter(isJarNotification).map(({ identifier, trigger }) => {
      const weekly = trigger && 'type' in trigger && trigger.type === 'weekly' ? trigger : null
      return { identifier, weekday: (weekly?.weekday ?? 0) - 1, hour: weekly?.hour ?? -1, minute: weekly?.minute ?? -1 }
    })
  },
  cancel: Notifications.cancelScheduledNotificationAsync,
  async schedule({ weekday, hour, minute }) {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Jar reminders',
      importance: AndroidImportance.DEFAULT,
    })
    await Notifications.scheduleNotificationAsync({
      identifier: JAR_REMINDER_KEY,
      content: {
        title: 'Time to save',
        body: 'Open your Jar to review this week’s save.',
        data: { kind: JAR_REMINDER_KEY },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
        channelId: CHANNEL_ID,
        weekday: weekday + 1,
        hour,
        minute,
      },
    })
  },
}

export const jarReminderManager = createJarReminderManager(expoJarReminderAdapter)

/** Mount once at the app shell after the navigator is ready to handle cold and warm taps. */
export function useJarReminderNavigation(open: (path: typeof JAR_REMINDER_ROUTE) => void) {
  useEffect(() => {
    let active = true
    let lastTap: string | undefined
    const handle = (response: Notifications.NotificationResponse | null) => {
      if (!active || !response || response.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return
      const { request, date } = response.notification
      const tap = `${request.identifier}:${date}`
      if (!isJarNotification(request) || tap === lastTap) return
      lastTap = tap
      open(JAR_REMINDER_ROUTE)
      void Notifications.clearLastNotificationResponseAsync().catch(() => {})
    }
    Notifications.setNotificationHandler({
      handleNotification: async (notification) => {
        const show = isJarNotification(notification.request)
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
