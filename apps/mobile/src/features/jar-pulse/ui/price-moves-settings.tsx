import { DEFAULT_PRICE_ALERT_SETTINGS, MAX_PULSE_IDS, type JarPulseMode, type PriceAlertSettings } from '@moneta/shared'
import { useEffect, useRef, useState } from 'react'
import { AppState, Linking, Text, View } from 'react-native'
import { monetaApi } from '@/features/api/data-access/moneta-api'
import { PreferenceHeading, PreferenceRow, Note } from '@/features/settings/preferences'
import { PreferenceSegments, PreferenceToggle } from '@/features/settings/preference-controls'
import { Attribution } from '@/features/api/ui/attribution'
import { ShellUiAction } from '@/features/shell/ui/shell-ui-action'
import { typography } from '@/theme/typography'
import {
  priceMovesPermission,
  registerPriceNotificationActions,
  sendPriceMove,
} from '../data-access/price-notifications'
import { largestPriceTestAlert } from '../util/price-alert-rules'
import { withPulseTimeout } from '../data-access/pulse-timeout'

const options = [
  { id: '3', label: '3%' },
  { id: '5', label: '5%' },
  { id: '10', label: '10%' },
] as const
const thresholds = { '3': 3, '5': 5, '10': 10 } as const

export function PriceMovesSettings({
  mode,
  settings = DEFAULT_PRICE_ALERT_SETTINGS,
  targets,
  onChange,
}: {
  mode: JarPulseMode
  settings?: PriceAlertSettings
  targets: readonly { assetId: string; name: string }[]
  onChange(settings: PriceAlertSettings): void
}) {
  const [permission, setPermission] = useState<'granted' | 'ask' | 'denied'>('ask')
  const [message, setMessage] = useState<string>()
  const [sending, setSending] = useState(false)
  const inFlight = useRef(false)

  useEffect(() => {
    if (!settings.enabled) return
    const check = () =>
      void priceMovesPermission()
        .then(setPermission)
        .catch(() => setPermission('denied'))
    check()
    const listener = AppState.addEventListener('change', (status) => {
      if (status === 'active') check()
    })
    return () => listener.remove()
  }, [settings.enabled])

  async function sendTest() {
    if (inFlight.current) return
    inFlight.current = true
    setSending(true)
    setMessage(undefined)
    try {
      const allowed = await priceMovesPermission(true)
      setPermission(allowed)
      if (allowed !== 'granted') return
      const ids = new Map(targets.map((target) => [target.assetId, target.name]))
      const watched = [...ids.keys()]
      const groups = Array.from({ length: Math.ceil(watched.length / MAX_PULSE_IDS) }, (_, index) =>
        watched.slice(index * MAX_PULSE_IDS, (index + 1) * MAX_PULSE_IDS),
      )
      const responses = await withPulseTimeout((signal) =>
        Promise.all(groups.map((group) => monetaApi.pulse(group, signal))),
      )
      const now = new Date()
      const alert = !responses.some(({ meta }) => meta.stale)
        ? largestPriceTestAlert(
            responses.flatMap(({ data }) =>
              data.map((quote) => ({ ...quote, name: ids.get(quote.assetId) ?? quote.assetId })),
            ),
            now,
          )
        : undefined
      if (!alert) {
        setMessage('Prices are not loaded yet.')
        return
      }
      await registerPriceNotificationActions()
      await sendPriceMove(alert, mode, `moneta-price-test-${now.getTime()}`)
      setMessage('Test alert sent.')
    } catch {
      setMessage('Prices are not loaded yet.')
    } finally {
      inFlight.current = false
      setSending(false)
    }
  }

  const blocked = settings.enabled && permission === 'denied'
  return (
    <View>
      <Text accessibilityRole="header" className="text-foreground" style={typography.screenTitle}>
        Jar price alerts
      </Text>
      <Text className="mb-3 mt-2 text-moneta-secondary" style={typography.body}>
        Get an alert when a company in your Jar moves up or down over 7 days.
      </Text>
      <PreferenceRow
        title="Price moves"
        detail={
          blocked
            ? 'Notifications blocked'
            : settings.enabled
              ? permission === 'granted'
                ? 'Notifications on'
                : 'Permission required'
              : 'Notifications off'
        }
        accessory={<PreferenceToggle value={settings.enabled && !blocked} />}
        checked={settings.enabled && !blocked}
        onPress={() => {
          const enabled = !settings.enabled
          onChange({ ...settings, enabled })
          setMessage(undefined)
          if (enabled)
            void priceMovesPermission(true)
              .then(setPermission)
              .catch(() => setPermission('denied'))
        }}
      />
      {blocked ? (
        <View className="mt-3 gap-4">
          <Note>Allow notifications in Android Settings to receive alerts.</Note>
          <ShellUiAction
            label="Open settings"
            onPress={() =>
              void Linking.openSettings().catch(() =>
                setMessage('Open Android Settings and allow Moneta notifications.'),
              )
            }
          />
        </View>
      ) : settings.enabled ? (
        <View>
          <PreferenceHeading>Alert threshold</PreferenceHeading>
          <PreferenceSegments
            value={String(settings.threshold) as keyof typeof thresholds}
            onChange={(id) => onChange({ ...settings, threshold: thresholds[id] })}
            options={options}
          />
          <PreferenceHeading>Delivery</PreferenceHeading>
          <Note>At most one alert per company and two in total each day. No alerts between 9 pm and 8 am.</Note>
          <View className="mt-4">
            <ShellUiAction
              label="Send a test alert"
              busy={sending}
              disabled={targets.length === 0}
              onPress={() => void sendTest()}
            />
          </View>
        </View>
      ) : null}
      {message ? (
        <Text accessibilityLiveRegion="polite" className="mt-2 text-moneta-secondary" style={typography.label}>
          {message}
        </Text>
      ) : null}
      <View className="mt-4">
        <Note>Save your weekly plan to apply changes.</Note>
      </View>
      <Attribution />
    </View>
  )
}
