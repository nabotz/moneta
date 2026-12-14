import { Linking, Text, TextInput, View } from 'react-native'
import { useCSSVariable } from 'uniwind'
import { Note, PreferenceHeading, PreferenceRow } from '@/features/settings/preferences'
import { PreferenceSegments, PreferenceToggle } from '@/features/settings/preference-controls'
import { ShellUiAction } from '@/features/shell/ui/shell-ui-action'
import { typography } from '@/theme/typography'
import { parseAmountInput, WEEKDAY_LABELS } from './jar-ui-format'
import type { JarUiPlan, JarUiReminder } from './jar-ui-types'

const days = [1, 2, 3, 4, 5, 6, 0].map((day) => ({ id: String(day), label: WEEKDAY_LABELS[day] }))

export function JarSchedule({
  draft,
  reminder,
  onChange,
  onAlerts,
  onRequestReminderPermission,
  input,
  onInput,
}: {
  draft: JarUiPlan
  reminder: JarUiReminder
  onChange(next: JarUiPlan): void
  onAlerts?: () => void
  onRequestReminderPermission?: () => void
  input: string
  onInput(value: string): void
}) {
  const muted = useCSSVariable('--moneta-secondary') as string
  const blocked = reminder.state === 'denied'
  return (
    <>
      <View className="mt-4 gap-1">
        <Text className="text-moneta-secondary" style={typography.strong}>
          Weekly amount in USD
        </Text>
        <TextInput
          accessibilityLabel="Weekly amount in dollars"
          className="min-h-[58px] rounded-[28px] bg-moneta-panel px-4 text-foreground"
          style={[typography.quote, typography.amount]}
          inputMode="decimal"
          keyboardType="decimal-pad"
          placeholder="5.00"
          placeholderTextColor={muted}
          value={input}
          onChangeText={(text) => {
            onInput(text)
            onChange({ ...draft, weeklyCents: parseAmountInput(text) ?? 0 })
          }}
        />
      </View>
      <PreferenceHeading>Save day</PreferenceHeading>
      <View className="mb-2 mt-1">
        <PreferenceSegments
          days
          options={days}
          value={String(draft.weekday)}
          onChange={(id) => onChange({ ...draft, weekday: Number(id) })}
        />
      </View>
      <PreferenceRow
        title="Weekly reminder"
        detail={blocked ? 'Notifications blocked' : WEEKDAY_LABELS[draft.weekday] + ' at 9 am'}
        checked={draft.reminderEnabled}
        accessory={<PreferenceToggle value={draft.reminderEnabled} />}
        onPress={() => onChange({ ...draft, reminderEnabled: !draft.reminderEnabled })}
      />
      {draft.reminderEnabled && blocked ? (
        <ShellUiAction
          primary={false}
          label="Open settings"
          onPress={() => void Linking.openSettings().catch(() => undefined)}
        />
      ) : null}
      {draft.reminderEnabled && reminder.state === 'permission-required' && onRequestReminderPermission ? (
        <ShellUiAction primary={false} label="Allow reminders" onPress={onRequestReminderPermission} />
      ) : null}
      {onAlerts ? (
        <PreferenceRow
          title="Price moves"
          detail={draft.priceAlerts?.enabled ? draft.priceAlerts.threshold + '% in 7 days' : 'Off'}
          onPress={onAlerts}
        />
      ) : null}
      <Note>Each purchase needs your wallet approval. You can skip a week.</Note>
    </>
  )
}
