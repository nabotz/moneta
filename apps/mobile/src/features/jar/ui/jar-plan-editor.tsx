import MaterialIcons from '@expo/vector-icons/MaterialIcons'
import type { JarPulseMode } from '@moneta/shared'
import { useFocusEffect } from 'expo-router'
import { useCallback, useState } from 'react'
import { BackHandler, Keyboard, Text, TextInput, useWindowDimensions, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useCSSVariable } from 'uniwind'
import { Attribution } from '@/features/api/ui/attribution'
import { JarCompanyMark } from './jar-company-mark'
import { PriceMovesSettings } from '@/features/jar-pulse/ui/price-moves-settings'
import {
  Note,
  PreferenceFrame,
  PreferenceHeading,
  PreferencePress,
  PreferenceTool,
} from '@/features/settings/preferences'
import { ShellUiAction } from '@/features/shell/ui/shell-ui-action'
import { typography } from '@/theme/typography'
import { ringArcs } from '../util/jar-ring'
import { JarAssetPicker, jarAssetSearchLabel } from './jar-asset-picker'
import { JarSchedule } from './jar-schedule'
import {
  centsToAmountInput,
  formatCents,
  formatWeightPercent,
  parseWeightInput,
  weightInputText,
} from './jar-ui-format'
import { availablePickerOptions } from './jar-ui-picker'
import type { JarUiAssetOption, JarUiDataState, JarUiPlan, JarUiReminder } from './jar-ui-types'
import {
  addAssetToMix,
  normalizeWeights,
  remainingWeightBps,
  totalWeightBps,
  validateJarDraft,
} from './jar-ui-validation'

type EditorProps = {
  mode?: JarPulseMode
  draft: JarUiPlan
  catalog: JarUiAssetOption[]
  catalogState?: JarUiDataState
  catalogMessage?: string
  reminder: JarUiReminder
  draftSource?: 'editor' | 'basket'
  initialStep?: 'mix' | 'schedule' | 'alerts'
  commitError?: boolean
  onChange(plan: JarUiPlan): void
  onCommit(plan: JarUiPlan): void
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
  draftSource,
  initialStep = 'mix',
  commitError,
  onChange,
  onCommit,
  onCancel,
  onRequestReminderPermission,
}: EditorProps) {
  const [step, setStep] = useState(initialStep)
  const [backward, setBackward] = useState(false)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [weeklyInput, setWeeklyInput] = useState(() =>
    draft.weeklyCents > 0 ? centsToAmountInput(draft.weeklyCents) : '',
  )
  const [weightInputs, setWeightInputs] = useState<Partial<Record<string, string>>>({})
  const { width, fontScale } = useWindowDimensions()
  const lightness = Number(useCSSVariable('--moneta-ring-lightness')) || 0.74
  const muted = useCSSVariable('--moneta-secondary') as string
  const stacked = width / fontScale < 330
  const assets = new Map(catalog.map((item) => [item.assetId, item]))
  const issues = validateJarDraft(draft, catalogState === 'ready' ? new Set(assets.keys()) : undefined)
  const mixIssues = issues.filter(({ field }) => field === 'targets' || field === 'total')
  const available = availablePickerOptions(catalog, draft.targets)
  const remaining = remainingWeightBps(draft.targets)
  const total = totalWeightBps(draft.targets)
  const slices = ringArcs(
    draft.targets
      .filter((target) => target.weightBps > 0 && target.weightBps <= 10000)
      .map((target) => ({ assetId: target.assetId, weight: target.weightBps })),
    Math.min(total, 10000) / 100,
    0,
    lightness,
  )

  const selectStep = useCallback((next: typeof step, backward = false) => {
    Keyboard.dismiss()
    setBackward(backward)
    setStep(next)
  }, [])

  const closePicker = useCallback(() => {
    Keyboard.dismiss()
    setPickerOpen(false)
  }, [])

  const back = useCallback(() => {
    if (pickerOpen) closePicker()
    else if (step === 'alerts' && initialStep !== 'alerts') selectStep('schedule', true)
    else if (step === 'schedule' && initialStep === 'mix') selectStep('mix', true)
    else onCancel()
  }, [closePicker, initialStep, onCancel, pickerOpen, selectStep, step])

  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        back()
        return true
      })
      return () => subscription.remove()
    }, [back]),
  )

  function removeAsset(assetId: string) {
    setWeightInputs((current) => {
      const next = { ...current }
      delete next[assetId]
      return next
    })
    onChange({ ...draft, targets: draft.targets.filter((target) => target.assetId !== assetId) })
  }

  function addAsset(assetId: string) {
    setWeightInputs({})
    const balanced = remaining === 0 || draft.targets.length === 0
    const targets = balanced ? addAssetToMix(draft.targets, assetId) : undefined
    onChange({
      ...draft,
      targets: targets ?? [...draft.targets, { assetId, weightBps: remaining > 0 ? Math.min(1000, remaining) : 1000 }],
    })
  }

  function setWeight(assetId: string, text: string) {
    setWeightInputs((current) => ({ ...current, [assetId]: text }))
    const weightBps = parseWeightInput(text) ?? 0
    onChange({
      ...draft,
      targets: draft.targets.map((target) => (target.assetId === assetId ? { ...target, weightBps } : target)),
    })
  }

  const canCommit = issues.length === 0 && catalogState === 'ready'
  const saveLabel =
    draft.weeklyCents > 0 ? 'Save ' + formatCents(draft.weeklyCents).replace(/\.00$/, '') + ' weekly plan' : 'Save plan'
  const footer =
    step === 'alerts' && initialStep !== 'alerts' ? undefined : (
      <>
        {step === 'mix' ? (
          <ShellUiAction
            disabled={mixIssues.length > 0 || catalogState !== 'ready'}
            label="Continue to schedule"
            onPress={() => selectStep('schedule')}
          />
        ) : (
          <ShellUiAction
            disabled={!canCommit}
            label={step === 'alerts' ? 'Save price alerts' : saveLabel}
            onPress={() => {
              Keyboard.dismiss()
              onCommit(draft)
            }}
          />
        )}
        <ShellUiAction primary={false} label="Cancel" onPress={onCancel} />
      </>
    )

  return (
    <SafeAreaView edges={['bottom']} style={{ flex: 1 }}>
      {/* Keep the mix mounted so returning from the picker preserves its scroll position. */}
      <View style={{ flex: 1, display: pickerOpen ? 'none' : 'flex' }}>
        <PreferenceFrame
          key={step}
          backward={backward}
          title={step === 'alerts' ? 'Price moves' : 'Weekly plan'}
          onBack={back}
          footer={footer}
        >
          {step !== 'alerts' ? (
            <Note>
              {step === 'mix' ? 'Step 1 of 2' : 'Step 2 of 2'}
              {mode === 'demo' ? ' (Demo)' : ''}
            </Note>
          ) : null}
          {step === 'mix' ? (
            <>
              <Text className="mb-2 mt-3 text-foreground" accessibilityRole="header" style={typography.screenTitle}>
                {draftSource === 'basket' ? 'Review this mix' : 'Choose companies'}
              </Text>
              <Text className="mb-3 text-moneta-secondary" style={typography.body}>
                Set a target for each company. Each week, your save goes to the one furthest below target.
              </Text>
              {draft.targets.map((target) => {
                const asset = assets.get(target.assetId)
                const name = asset?.name ?? target.assetId
                const invalid = target.weightBps <= 0 || target.weightBps > 10000
                return (
                  <View className="py-2" key={target.assetId}>
                    <View className={stacked ? 'gap-2' : 'min-h-12 flex-row items-center gap-2'}>
                      <View className={'flex-row items-center gap-3 ' + (stacked ? '' : 'flex-1')}>
                        <JarCompanyMark
                          assetId={target.assetId}
                          logoPath={asset?.logoPath}
                          symbol={asset?.symbol ?? name}
                        />
                        <View className="flex-1">
                          <Text className="text-foreground" style={typography.ticker}>
                            {name}
                          </Text>
                          <Note>
                            {asset ? asset.symbol : 'Not in the catalog'}
                            {asset && !asset.buyable ? ' (not tradable on Solana)' : ''}
                          </Note>
                        </View>
                      </View>
                      <View className="flex-row items-center gap-1">
                        <TextInput
                          accessibilityLabel={'Share for ' + name + ' in percent'}
                          className={
                            'min-h-12 rounded-[14px] bg-moneta-panel px-2 text-center text-foreground ' +
                            (invalid ? 'border border-moneta-down ' : '') +
                            (stacked ? 'flex-1' : 'w-16')
                          }
                          style={[typography.section, typography.amount]}
                          keyboardType="decimal-pad"
                          inputMode="decimal"
                          onChangeText={(text) => setWeight(target.assetId, text)}
                          value={
                            weightInputs[target.assetId] ??
                            (target.weightBps > 0 ? weightInputText(target.weightBps) : '')
                          }
                        />
                        <Note>%</Note>
                        <PreferenceTool close label={'Remove ' + name} onPress={() => removeAsset(target.assetId)} />
                      </View>
                    </View>
                    {asset?.leveraged ? <Note>Leveraged ETF. Gains and losses are multiplied.</Note> : null}
                  </View>
                )
              })}
              <View
                className="mb-1 mt-5 h-2.5 flex-row gap-1 overflow-hidden rounded-full bg-moneta-panel"
                accessible={false}
              >
                {slices.map((slice) => (
                  <View
                    key={slice.assetId}
                    style={{ backgroundColor: slice.color, flexShrink: 1, width: `${slice.length}%`, borderRadius: 6 }}
                  />
                ))}
              </View>
              <View className="min-h-10 flex-row flex-wrap items-center justify-between gap-2">
                <Note>Total</Note>
                <Text
                  className="text-foreground"
                  accessibilityLiveRegion="polite"
                  style={[typography.strong, typography.amount]}
                >
                  {remaining === 0 ? '100%' : formatWeightPercent(total) + ' of 100%'}
                </Text>
              </View>
              {total > 0 && remaining !== 0 ? (
                <ShellUiAction
                  primary={false}
                  label="Adjust weights to 100%"
                  onPress={() => {
                    setWeightInputs({})
                    onChange({ ...draft, targets: normalizeWeights(draft.targets) })
                  }}
                />
              ) : null}
              {available.length > 0 && catalogState === 'ready' ? (
                <>
                  <PreferenceHeading>Add a company</PreferenceHeading>
                  <PreferencePress
                    accessibilityLabel={jarAssetSearchLabel}
                    className="min-h-[50px] flex-row items-center gap-2 rounded-[22px] bg-moneta-panel px-4 py-2 active:bg-moneta-elevated"
                    onPress={() => {
                      Keyboard.dismiss()
                      setPickerOpen(true)
                    }}
                  >
                    <MaterialIcons name="search" size={21} color={muted} accessible={false} />
                    <View className="flex-1">
                      <Note>{jarAssetSearchLabel}</Note>
                    </View>
                  </PreferencePress>
                </>
              ) : null}
              <Attribution />
            </>
          ) : null}
          {step === 'schedule' ? (
            <>
              <Text className="mt-3 text-foreground" accessibilityRole="header" style={typography.screenTitle}>
                Set your schedule
              </Text>
              <JarSchedule
                draft={draft}
                reminder={reminder}
                onChange={onChange}
                input={weeklyInput}
                onInput={setWeeklyInput}
                onAlerts={mode ? () => selectStep('alerts') : undefined}
                onRequestReminderPermission={onRequestReminderPermission}
              />
            </>
          ) : null}
          {step === 'alerts' && mode ? (
            <PriceMovesSettings
              mode={mode}
              settings={draft.priceAlerts}
              targets={draft.targets.map(({ assetId }) => ({ assetId, name: assets.get(assetId)?.name ?? assetId }))}
              onChange={(priceAlerts) => onChange({ ...draft, priceAlerts })}
            />
          ) : null}
          {catalogState !== 'ready' ? (
            <Note>
              {catalogMessage ??
                (catalogState === 'loading'
                  ? 'Loading the catalog.'
                  : 'The catalog is unavailable, so the plan is on hold.')}
            </Note>
          ) : null}
          {(step === 'mix' ? mixIssues : issues).map((issue) => (
            <Note key={issue.field + issue.message}>{issue.message}</Note>
          ))}
          {commitError ? (
            <Text accessibilityRole="alert" className="text-moneta-down" style={typography.body}>
              This plan could not be saved. Check the settings or refresh the catalog.
            </Text>
          ) : null}
        </PreferenceFrame>
      </View>
      {pickerOpen && (
        <JarAssetPicker
          options={available}
          simulated={mode === 'demo'}
          onBack={closePicker}
          onSelect={(assetId) => {
            addAsset(assetId)
            closePicker()
          }}
        />
      )}
    </SafeAreaView>
  )
}
