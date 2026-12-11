import { Button } from 'heroui-native/button'
import { Input } from 'heroui-native/input'
import { Select } from 'heroui-native/select'
import { Switch } from 'heroui-native/switch'
import { Keyboard, Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native'

import { typography } from '@/theme/typography'

import {
  centsToAmountInput,
  formatCents,
  formatWeightPercent,
  parseAmountInput,
  parseWeightInput,
  weightInputText,
  WEEKDAY_LABELS,
  WEEKDAY_SHORT_LABELS,
} from './jar-ui-format'
import { availablePickerOptions, pickerListMaxHeight } from './jar-ui-picker'
import type { JarUiAssetOption, JarUiDataState, JarUiPlan, JarUiReminder } from './jar-ui-types'
import {
  canCommitJarDraft,
  normalizeWeights,
  remainingWeightBps,
  totalWeightBps,
  validateJarDraft,
} from './jar-ui-validation'

/** Monday first, because a saving week reads better that way. */
const WEEKDAY_ORDER = [1, 2, 3, 4, 5, 6, 0] as const

type JarPlanEditorProps = {
  draft: JarUiPlan
  catalog: JarUiAssetOption[]
  catalogState?: JarUiDataState
  catalogMessage?: string
  reminder: JarUiReminder
  draftSource?: 'editor' | 'basket'
  onChange(next: JarUiPlan): void
  onCommit(next: JarUiPlan): void
  onCancel(): void
  onRequestReminderPermission?(): void
}

export function JarPlanEditor({
  draft,
  catalog,
  catalogState = 'ready',
  catalogMessage,
  reminder,
  draftSource = 'editor',
  onChange,
  onCommit,
  onCancel,
  onRequestReminderPermission,
}: JarPlanEditorProps) {
  const issues = validateJarDraft(
    draft,
    catalogState === 'ready' ? new Set(catalog.map((item) => item.assetId)) : undefined,
  )
  const canCommit = canCommitJarDraft(draft) && catalogState === 'ready'
  const remaining = remainingWeightBps(draft.targets)
  const available = availablePickerOptions(catalog, draft.targets)
  const byId = new Map(catalog.map((item) => [item.assetId, item]))
  const { height: windowHeight } = useWindowDimensions()

  function setWeight(assetId: string, weightBps: number | null) {
    onChange({
      ...draft,
      targets: draft.targets.map((target) =>
        target.assetId === assetId ? { ...target, weightBps: weightBps ?? 0 } : target,
      ),
    })
  }

  return (
    <View className="gap-6">
      <View className="gap-1">
        <Text className="text-foreground" style={typography.title}>
          {draftSource === 'basket' ? 'Add this basket' : 'Your plan'}
        </Text>
        <Text className="text-muted" style={typography.body}>
          {draftSource === 'basket'
            ? 'These targets came from the photo. Adjust them, then save to keep the basket.'
            : 'Pick the share of each save and the day it happens.'}
        </Text>
      </View>

      <View className="gap-2">
        <Text className="text-muted" style={typography.label}>
          Each week
        </Text>
        <Input
          accessibilityLabel="Weekly amount in dollars"
          className="text-foreground"
          inputMode="decimal"
          keyboardType="decimal-pad"
          onChangeText={(text) => {
            const cents = parseAmountInput(text)
            onChange({ ...draft, weeklyCents: cents ?? 0 })
          }}
          placeholder="5.00"
          value={draft.weeklyCents > 0 ? centsToAmountInput(draft.weeklyCents) : ''}
        />
        <Text className="text-muted" style={typography.caption}>
          One save a week, from $1. We never buy without you tapping Save now.
        </Text>
      </View>

      <View className="gap-2">
        <Text className="text-muted" style={typography.label}>
          Save day
        </Text>
        <View className="flex-row flex-wrap gap-2">
          {WEEKDAY_ORDER.map((weekday) => {
            const active = draft.weekday === weekday
            return (
              <Pressable
                accessibilityLabel={WEEKDAY_LABELS[weekday]}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                className={`min-h-11 items-center justify-center rounded-xl border px-3 ${
                  active ? 'border-foreground bg-foreground' : 'border-border'
                }`}
                key={weekday}
                onPress={() => onChange({ ...draft, weekday })}
              >
                <Text className={active ? 'text-background' : 'text-foreground'} style={typography.label}>
                  {WEEKDAY_SHORT_LABELS[weekday]}
                </Text>
              </Pressable>
            )
          })}
        </View>
      </View>

      <View className="gap-3">
        <View className="flex-row items-baseline justify-between gap-3">
          <Text className="text-muted" style={typography.label}>
            Mix
          </Text>
          <Text
            className={remaining === 0 ? 'text-muted' : 'text-foreground'}
            style={[typography.label, typography.amount]}
          >
            {remaining === 0
              ? '100% set'
              : `${formatWeightPercent(Math.abs(remaining))} ${remaining > 0 ? 'left' : 'over'}`}
          </Text>
        </View>

        {draft.targets.length === 0 ? (
          <Text className="text-muted" style={typography.body}>
            Add the first company below.
          </Text>
        ) : null}

        {draft.targets.map((target) => {
          const item = byId.get(target.assetId)
          return (
            <View className="flex-row items-center gap-3 border-b border-border py-2" key={target.assetId}>
              <View className="flex-1 gap-0.5">
                <Text className="text-foreground" style={typography.strong} numberOfLines={1}>
                  {item?.name ?? target.assetId}
                </Text>
                <Text className="text-muted" style={typography.caption}>
                  {item ? item.symbol : 'Not in the catalog'}
                  {item && !item.buyable ? ' (not tradable on Solana)' : ''}
                </Text>
              </View>
              <Input
                accessibilityLabel={`Share for ${item?.name ?? target.assetId} in percent`}
                className="w-20 text-right text-foreground"
                inputMode="decimal"
                keyboardType="decimal-pad"
                onChangeText={(text) => setWeight(target.assetId, parseWeightInput(text))}
                value={target.weightBps > 0 ? weightInputText(target.weightBps) : ''}
              />
              <Pressable
                accessibilityLabel={`Remove ${item?.name ?? target.assetId}`}
                accessibilityRole="button"
                className="min-h-11 min-w-11 items-center justify-center"
                hitSlop={8}
                onPress={() =>
                  onChange({ ...draft, targets: draft.targets.filter((entry) => entry.assetId !== target.assetId) })
                }
              >
                <Text className="text-muted" style={typography.body}>
                  Remove
                </Text>
              </Pressable>
            </View>
          )
        })}

        {draft.targets.length > 0 && totalWeightBps(draft.targets) !== 10_000 ? (
          <View>
            <Button
              className="min-h-11 rounded-xl"
              onPress={() => onChange({ ...draft, targets: normalizeWeights(draft.targets) })}
              size="sm"
              variant="outline"
            >
              Split evenly to 100%
            </Button>
          </View>
        ) : null}

        {available.length > 0 && catalogState === 'ready' ? (
          <Select
            onValueChange={(option) => {
              if (!option) return
              const next = draft.targets.length ? 1000 : 10_000
              onChange({
                ...draft,
                targets: [...draft.targets, { assetId: option.value, weightBps: next }],
              })
            }}
            value={undefined}
          >
            <Select.Trigger className="w-full" onPress={Keyboard.dismiss}>
              <Select.Value placeholder="Add a company" />
            </Select.Trigger>
            <Select.Portal>
              <Select.Overlay />
              <Select.Content align="start" placement="bottom" presentation="popover" width="trigger">
                <Select.ListLabel>Buyable on Solana</Select.ListLabel>
                {/**
                 * The dropdown is positioned by its measured height, so an
                 * unbounded list runs past the window and its later rows cannot
                 * be reached. Bound the list and let it scroll inside that bound.
                 * `flexGrow: 0` keeps the ScrollView at its content height under
                 * that bound; the default `flexGrow: 1` has no free space to
                 * claim inside an auto-height popover. `keyboardShouldPersistTaps`
                 * keeps the first row tap from being spent on dismissing the
                 * amount keyboard.
                 */}
                <ScrollView
                  accessibilityLabel="Companies you can add"
                  keyboardShouldPersistTaps="handled"
                  style={{ flexGrow: 0, maxHeight: pickerListMaxHeight(windowHeight) }}
                >
                  {available.map((item) => (
                    <Select.Item key={item.assetId} label={item.name} value={item.assetId}>
                      <View className="flex-1 gap-1">
                        <Select.ItemLabel />
                        <Select.ItemDescription>
                          {item.symbol}
                          {item.leveraged ? ' (leveraged)' : ''}
                        </Select.ItemDescription>
                      </View>
                    </Select.Item>
                  ))}
                </ScrollView>
              </Select.Content>
            </Select.Portal>
          </Select>
        ) : null}
        {catalogState !== 'ready' ? (
          <Text className="text-muted" style={typography.caption}>
            {catalogMessage ??
              (catalogState === 'loading'
                ? 'Loading the catalog.'
                : 'The catalog is unavailable, so the mix is on hold.')}
          </Text>
        ) : null}
      </View>

      <View className="flex-row items-center justify-between gap-3">
        <View className="flex-1 gap-0.5">
          <Text className="text-foreground" style={typography.body}>
            Weekly reminder
          </Text>
          <Text className="text-muted" style={typography.caption}>
            {reminder.state === 'denied'
              ? 'Notifications are off for Moneta in system settings.'
              : `A local notification at 9 in the morning on ${WEEKDAY_LABELS[draft.weekday]}.`}
          </Text>
        </View>
        <Switch
          accessibilityLabel="Weekly reminder"
          isSelected={draft.reminderEnabled}
          onSelectedChange={(enabled) => onChange({ ...draft, reminderEnabled: enabled })}
        />
      </View>
      {draft.reminderEnabled && reminder.state === 'permission-required' && onRequestReminderPermission ? (
        <View>
          <Button className="min-h-11 rounded-xl" onPress={onRequestReminderPermission} size="sm" variant="ghost">
            Allow reminders
          </Button>
        </View>
      ) : null}

      {issues.length > 0 ? (
        <View className="gap-1">
          {issues.map((issue) => (
            <Text className="text-foreground" key={`${issue.field}-${issue.message}`} style={typography.caption}>
              {issue.message}
            </Text>
          ))}
        </View>
      ) : null}

      <View className="gap-2">
        <Button className="min-h-12 rounded-xl" isDisabled={!canCommit} onPress={() => onCommit(draft)}>
          {draft.weeklyCents > 0 ? `Save plan, ${formatCents(draft.weeklyCents)} a week` : 'Save plan'}
        </Button>
        <View>
          <Button className="min-h-11 rounded-xl" onPress={onCancel} variant="ghost">
            Cancel
          </Button>
        </View>
      </View>
    </View>
  )
}
