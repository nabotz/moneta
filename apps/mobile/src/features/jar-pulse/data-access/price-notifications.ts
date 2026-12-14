import { JarPulseMode, PulseAssetId } from '@moneta/shared'
import * as Notifications from 'expo-notifications'
import { AndroidImportance } from 'expo-notifications'
import * as TaskManager from 'expo-task-manager'
import { Platform } from 'react-native'
import { priceMoveMessage, type PriceAlert } from '../util/price-alert-rules'

export const PRICE_MOVES_KIND = 'moneta.jar.price-move'
const CHANNEL = 'jar-price-moves'
const NOTIFICATION_ACCENT = '#198785'
const REVIEW = 'review'
const DISMISS = 'dismiss'
const UP = 'jar-price-up'
const DOWN = 'jar-price-down'
const DISMISS_TASK = 'moneta-price-dismiss'

if (Platform.OS === 'android') {
  TaskManager.defineTask<Notifications.NotificationTaskPayload>(DISMISS_TASK, async ({ data }) => {
    if (!data || !('actionIdentifier' in data) || data.actionIdentifier !== DISMISS) return
    const { request } = data.notification
    if (request.content.data?.kind === PRICE_MOVES_KIND) {
      await Notifications.dismissNotificationAsync(request.identifier)
    }
  })
}

export async function priceMovesPermission(prompt = false) {
  await Notifications.setNotificationChannelAsync(CHANNEL, {
    name: 'Price moves',
    importance: AndroidImportance.DEFAULT,
  })
  const channel = await Notifications.getNotificationChannelAsync(CHANNEL)
  if (channel?.importance === AndroidImportance.NONE) return 'denied' as const
  let permission = await Notifications.getPermissionsAsync()
  if (prompt && !permission.granted && permission.canAskAgain)
    permission = await Notifications.requestPermissionsAsync()
  return permission.granted
    ? ('granted' as const)
    : permission.canAskAgain && permission.status === 'undetermined' && !prompt
      ? ('ask' as const)
      : ('denied' as const)
}

export async function registerPriceNotificationActions() {
  if (Platform.OS === 'android' && !(await TaskManager.isTaskRegisteredAsync(DISMISS_TASK))) {
    await Notifications.registerTaskAsync(DISMISS_TASK)
  }
  for (const [category, title] of [
    [UP, 'Why it moved'],
    [DOWN, 'Review $5 buy'],
  ]) {
    await Notifications.setNotificationCategoryAsync(category, [
      { identifier: REVIEW, buttonTitle: title, options: { opensAppToForeground: true } },
      { identifier: DISMISS, buttonTitle: 'Not now', options: { opensAppToForeground: false } },
    ])
  }
}

export async function sendPriceMove(alert: PriceAlert, mode: JarPulseMode, identifier: string) {
  const down = alert.direction === 'down'
  const copy = priceMoveMessage(alert)
  return Notifications.scheduleNotificationAsync({
    identifier,
    content: {
      ...copy,
      color: NOTIFICATION_ACCENT,
      title: mode === 'demo' ? `Demo: ${copy.title}` : copy.title,
      categoryIdentifier: down ? DOWN : UP,
      data: { kind: PRICE_MOVES_KIND, assetId: alert.assetId, direction: alert.direction, mode },
    },
    trigger: { channelId: CHANNEL },
  })
}

export function priceNotificationDestination(response: Notifications.NotificationResponse) {
  const { data } = response.notification.request.content
  if (
    data?.kind !== PRICE_MOVES_KIND ||
    ![REVIEW, Notifications.DEFAULT_ACTION_IDENTIFIER].includes(response.actionIdentifier)
  )
    return undefined
  const assetId = PulseAssetId.safeParse(data.assetId)
  const mode = JarPulseMode.safeParse(data.mode)
  if (!assetId.success || !mode.success) return undefined
  if (data.direction === 'up') return { pathname: '/explore/[assetId]' as const, params: { assetId: assetId.data } }
  if (data.direction === 'down')
    return {
      pathname: '/buy' as const,
      params: { assetId: assetId.data, amountCents: '500', mode: mode.data, source: 'price-alert' },
    }
}
