import { DEFAULT_PRICE_ALERT_SETTINGS, MAX_PULSE_IDS, type JarPulseMode, type PriceAlertSettings } from '@moneta/shared'
import { Button } from 'heroui-native/button'
import { Switch } from 'heroui-native/switch'
import { useEffect, useRef, useState } from 'react'
import { AppState, Linking, Text, View } from 'react-native'
import { useCSSVariable } from 'uniwind'
import { monetaApi } from '@/features/api/data-access/moneta-api'
import { ShellUiSegmentedControl } from '@/features/shell/ui/shell-ui-segmented-control'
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
  const [muted, foreground] = useCSSVariable(['--muted', '--foreground']) as [string, string]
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

  return (
    <View className="gap-3">
      <View className="flex-row items-center justify-between gap-3">
        <View className="flex-1 gap-0.5">
          <Text className="text-foreground" style={typography.body}>
            Price moves
          </Text>
          <Text className="text-muted" style={typography.caption}>
            Tell me when a company in my Jar moves this much in a week.
          </Text>
        </View>
        <Switch
          accessibilityLabel="Price moves"
          animation={{ backgroundColor: { value: [muted, foreground] } }}
          hitSlop={12}
          isSelected={settings.enabled}
          onSelectedChange={(enabled) => {
            onChange({ ...settings, enabled })
            setMessage(undefined)
            if (enabled)
              void priceMovesPermission(true)
                .then(setPermission)
                .catch(() => setPermission('denied'))
          }}
        />
      </View>
      {settings.enabled ? (
        <>
          <ShellUiSegmentedControl
            active={String(settings.threshold) as keyof typeof thresholds}
            onChange={(id) => onChange({ ...settings, threshold: thresholds[id] })}
            options={options}
          />
          <Text className="text-muted" style={typography.caption}>
            At most one alert per company a day, and none between 21:00 and 08:00.
          </Text>
          {permission === 'denied' ? (
            <>
              <Text className="text-muted" style={typography.body}>
                Notifications are off for Moneta
              </Text>
              <Button
                className="min-h-12 rounded-full"
                onPress={() => void Linking.openSettings().catch(() => undefined)}
                variant="outline"
              >
                Open settings
              </Button>
            </>
          ) : (
            <Button
              className="min-h-12 rounded-full"
              isDisabled={sending}
              onPress={() => void sendTest()}
              variant="outline"
            >
              Send a test alert
            </Button>
          )}
          {message ? (
            <Text accessibilityLiveRegion="polite" className="text-muted" style={typography.caption}>
              {message}
            </Text>
          ) : null}
        </>
      ) : null}
    </View>
  )
}
