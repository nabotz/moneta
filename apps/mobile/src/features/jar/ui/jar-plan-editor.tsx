import MaterialIcons from '@expo/vector-icons/MaterialIcons'
import type { JarPulseMode } from '@moneta/shared'
import { Button } from 'heroui-native/button'
import { Input } from 'heroui-native/input'
import { Select } from 'heroui-native/select'
import { Switch } from 'heroui-native/switch'
import { useState } from 'react'
import { Keyboard, Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native'
import Animated from 'react-native-reanimated'
import { useCSSVariable } from 'uniwind'

import { ShellUiAction, usePressScale } from '@/features/shell/ui/shell-ui-action'
import { PriceMovesSettings } from '@/features/jar-pulse/ui/price-moves-settings'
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
  addAssetToMix,
  normalizeWeights,
  remainingWeightBps,
  totalWeightBps,
  validateJarDraft,
} from './jar-ui-validation'

/** Monday first, because a saving week reads better that way. */
const WEEKDAY_ORDER = [1, 2, 3, 4, 5, 6, 0] as const
const SUGGESTED_SYMBOLS = ['AAPL', 'NVDA', 'KO', 'TSLA', 'QQQ', 'XAU']

type JarPlanEditorProps = {
  mode?: JarPulseMode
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
  mode,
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
  const [step, setStep] = useState<'mix' | 'schedule'>('mix')
  const [search, setSearch] = useState('')
  const [weeklyInput, setWeeklyInput] = useState(() =>
    draft.weeklyCents > 0 ? centsToAmountInput(draft.weeklyCents) : '',
  )
  const [weightInputs, setWeightInputs] = useState<Partial<Record<string, string>>>({})
  const issues = validateJarDraft(
    draft,
    catalogState === 'ready' ? new Set(catalog.map((item) => item.assetId)) : undefined,
  )
  const canCommit = issues.length === 0 && catalogState === 'ready'
  const mixIssues = issues.filter(({ field }) => field === 'targets' || field === 'total')
  const remaining = remainingWeightBps(draft.targets)
  const available = availablePickerOptions(catalog, draft.targets)
  const needle = search.trim().toLowerCase()
  const matches = available.filter(({ name, symbol }) => `${name} ${symbol}`.toLowerCase().includes(needle))
  const suggestions = SUGGESTED_SYMBOLS.flatMap(
    (symbol) => catalog.find((item) => item.symbol === symbol && item.buyable) ?? [],
  )
  const byId = new Map(catalog.map((item) => [item.assetId, item]))
  const { fontScale, height: windowHeight } = useWindowDimensions()
  const [muted, foreground] = useCSSVariable(['--muted', '--foreground']) as [string, string]

  function toggleAsset(assetId: string) {
    setWeightInputs({})
    if (draft.targets.some((target) => target.assetId === assetId)) {
      onChange({ ...draft, targets: draft.targets.filter((target) => target.assetId !== assetId) })
      return
    }
    const balanced = remaining === 0 || draft.targets.length === 0
    const weightBps = remaining > 0 ? Math.min(1000, remaining) : 1000
    const targets = balanced ? addAssetToMix(draft.targets, assetId) : undefined
    onChange({ ...draft, targets: targets ?? [...draft.targets, { assetId, weightBps }] })
  }

  function setWeight(assetId: string, text: string) {
    setWeightInputs({ ...weightInputs, [assetId]: text })
    const weightBps = parseWeightInput(text) ?? 0
    onChange({
      ...draft,
      targets: draft.targets.map((target) => (target.assetId === assetId ? { ...target, weightBps } : target)),
    })
  }

  return (
    <View className="gap-6">
      <View className="gap-1">
        <Text className="text-muted" style={typography.caption}>
          {step === 'mix' ? 'Step 1 of 2' : 'Step 2 of 2'}
        </Text>
        <Text className="text-foreground" style={typography.title}>
          {step === 'schedule'
            ? 'Set your weekly save'
            : draftSource === 'basket'
              ? 'Review this mix'
              : 'Choose companies'}
        </Text>
        <Text className="text-muted" style={typography.body}>
          {step === 'mix' ? 'Choose what each weekly save goes toward.' : 'Pick an amount and a day to review it.'}
        </Text>
      </View>

      {step === 'schedule' ? (
        <>
          <View className="gap-2">
            <Text className="text-muted" style={typography.label}>
              Each week
            </Text>
            <Input
              accessibilityLabel="Weekly amount in dollars"
              className="min-h-12 font-sans text-foreground"
              inputMode="decimal"
              keyboardType="decimal-pad"
              onChangeText={(text) => {
                setWeeklyInput(text)
                const cents = parseAmountInput(text)
                onChange({ ...draft, weeklyCents: cents ?? 0 })
              }}
              placeholder="5.00"
              value={weeklyInput}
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
                    className={`min-h-12 items-center justify-center rounded-xl border px-3 ${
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
        </>
      ) : null}

      {step === 'mix' ? (
        <View className="gap-3">
          {catalogState === 'ready' && suggestions.length > 0 ? (
            <View className="flex-row flex-wrap gap-2" accessibilityLabel="Suggested companies">
              {suggestions.map((item) => (
                <JarAssetChip
                  key={item.assetId}
                  name={item.name}
                  symbol={item.symbol}
                  selected={draft.targets.some((target) => target.assetId === item.assetId)}
                  onToggle={() => toggleAsset(item.assetId)}
                />
              ))}
            </View>
          ) : null}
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
                <View className="min-w-0 flex-1 gap-0.5">
                  <Text className="text-foreground" style={typography.strong}>
                    {item?.name ?? target.assetId}
                  </Text>
                  <Text className="text-muted" style={typography.caption}>
                    {item ? item.symbol : 'Not in the catalog'}
                    {item && !item.buyable ? ' (not tradable on Solana)' : ''}
                  </Text>
                </View>
                <View className="shrink-0 flex-row items-center gap-1">
                  <Input
                    accessibilityLabel={`Share for ${item?.name ?? target.assetId} in percent`}
                    className={`min-h-12 font-sans text-right text-foreground ${fontScale >= 1.5 ? 'w-24 px-2' : 'w-20'}`}
                    inputMode="decimal"
                    keyboardType="decimal-pad"
                    onChangeText={(text) => setWeight(target.assetId, text)}
                    value={
                      weightInputs[target.assetId] ?? (target.weightBps > 0 ? weightInputText(target.weightBps) : '')
                    }
                  />
                  <Text
                    accessible={false}
                    importantForAccessibility="no"
                    className="text-muted"
                    style={typography.body}
                  >
                    %
                  </Text>
                </View>
                <Pressable
                  accessibilityLabel={`Remove ${item?.name ?? target.assetId}`}
                  accessibilityRole="button"
                  className="min-h-12 min-w-12 items-center justify-center"
                  hitSlop={8}
                  onPress={() => toggleAsset(target.assetId)}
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
                className="min-h-12 rounded-xl"
                onPress={() => {
                  setWeightInputs({})
                  onChange({ ...draft, targets: normalizeWeights(draft.targets) })
                }}
                size="sm"
                variant="outline"
              >
                Adjust weights to 100%
              </Button>
            </View>
          ) : null}

          {available.length > 0 && catalogState === 'ready' ? (
            <Select
              onOpenChange={(open) => {
                if (!open) {
                  setSearch('')
                  Keyboard.dismiss()
                }
              }}
              onValueChange={(option) => {
                if (option) toggleAsset(option.value)
              }}
            >
              <Select.Trigger className="w-full" onPress={Keyboard.dismiss}>
                <Text className="flex-1 text-foreground" style={typography.body}>
                  Add a company
                </Text>
                <Select.TriggerIndicator />
              </Select.Trigger>
              <Select.Portal>
                <Select.Overlay />
                <Select.Content align="start" placement="bottom" presentation="popover" width="trigger">
                  <Select.ListLabel>Buyable on Solana</Select.ListLabel>
                  <Input
                    accessibilityLabel="Search Jar companies"
                    autoCapitalize="none"
                    className="min-h-12 font-sans"
                    onChangeText={setSearch}
                    placeholder="Search companies"
                    value={search}
                  />
                  <ScrollView
                    accessibilityLabel="Companies you can add"
                    keyboardShouldPersistTaps="handled"
                    style={{ flexGrow: 0, maxHeight: pickerListMaxHeight(windowHeight) }}
                  >
                    {matches.length === 0 ? (
                      <Text className="px-3 py-4 text-muted" style={typography.label}>
                        No matching companies.
                      </Text>
                    ) : null}
                    {matches.map((item) => (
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
      ) : null}

      {step === 'schedule' ? (
        <>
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
              animation={{ backgroundColor: { value: [muted, foreground] } }}
              hitSlop={12}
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
          {mode ? (
            <PriceMovesSettings
              mode={mode}
              settings={draft.priceAlerts}
              targets={draft.targets.map(({ assetId }) => ({ assetId, name: byId.get(assetId)?.name ?? assetId }))}
              onChange={(priceAlerts) => onChange({ ...draft, priceAlerts })}
            />
          ) : null}
        </>
      ) : null}

      {(step === 'mix' ? mixIssues : issues).length > 0 ? (
        <View className="gap-1">
          {(step === 'mix' ? mixIssues : issues).map((issue) => (
            <Text className="text-foreground" key={`${issue.field}-${issue.message}`} style={typography.caption}>
              {issue.message}
            </Text>
          ))}
        </View>
      ) : null}

      <View className="gap-2">
        {step === 'mix' ? (
          <ShellUiAction
            disabled={mixIssues.length > 0 || catalogState !== 'ready'}
            label="Continue"
            onPress={() => {
              Keyboard.dismiss()
              setStep('schedule')
            }}
          />
        ) : (
          <>
            <ShellUiAction
              disabled={!canCommit}
              label={draft.weeklyCents > 0 ? `Save plan, ${formatCents(draft.weeklyCents)} a week` : 'Save plan'}
              onPress={() => onCommit(draft)}
            />
            <ShellUiAction
              label="Back to companies"
              onPress={() => {
                Keyboard.dismiss()
                setStep('mix')
              }}
              primary={false}
            />
          </>
        )}
        <ShellUiAction label="Cancel" onPress={onCancel} primary={false} />
      </View>
    </View>
  )
}

function JarAssetChip({
  name,
  onToggle,
  selected,
  symbol,
}: {
  name: string
  onToggle(): void
  selected: boolean
  symbol: string
}) {
  const motion = usePressScale(0.95)
  const background = useCSSVariable('--background') as string
  return (
    <Animated.View style={motion.style}>
      <Pressable
        accessibilityLabel={name}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: selected }}
        className={`min-h-12 flex-row items-center gap-1 rounded-full border px-3 ${selected ? 'border-foreground bg-foreground' : 'border-border'}`}
        onPress={onToggle}
        onPressIn={motion.pressIn}
        onPressOut={motion.pressOut}
      >
        {selected ? <MaterialIcons accessible={false} color={background} name="check" size={16} /> : null}
        <Text className={selected ? 'text-background' : 'text-foreground'} style={typography.label}>
          {symbol}
        </Text>
      </Pressable>
    </Animated.View>
  )
}
