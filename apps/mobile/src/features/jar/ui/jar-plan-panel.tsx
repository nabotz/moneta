import { Button } from 'heroui-native/button'
import { Text, View } from 'react-native'

import { Attribution } from '@/features/api/ui/attribution'
import { ShellUiAction } from '@/features/shell/ui/shell-ui-action'
import { typography } from '@/theme/typography'

import { JarPlanEditor } from './jar-plan-editor'
import { formatCents, formatPercentChange } from './jar-ui-format'
import { deriveMixRows } from './jar-ui-model'
import { JarUiHoldingsList, JarUiMixBars } from './jar-ui-mix'
import { JarUiNextSaveBlock } from './jar-ui-next-save'
import { JarUiRecap } from './jar-ui-recap'
import type { JarPlanPanelProps } from './jar-ui-types'

/**
 * The Jar screen body. Presentational only: the route owns the plan, the draft
 * and the data queries, and passes them in. Every state below can be reached
 * with fixture props, so it renders without a wallet, a proxy or a plan.
 */
export function JarPlanPanel({
  mode,
  plan,
  draft,
  draftSource,
  catalog,
  catalogState,
  catalogMessage,
  holdings,
  mixHoldings = holdings,
  recap,
  nextSave,
  reminder,
  isSimulated,
  onEdit,
  onDraftChange,
  onCommit,
  onCancelEdit,
  onReviewBuy,
  onRetry,
  onRequestReminderPermission,
}: JarPlanPanelProps) {
  if (draft) {
    return (
      <JarPlanEditor
        mode={mode}
        catalog={catalog}
        catalogMessage={catalogMessage}
        catalogState={catalogState}
        draft={draft}
        draftSource={draftSource}
        onCancel={onCancelEdit}
        onChange={onDraftChange}
        onCommit={onCommit}
        onRequestReminderPermission={onRequestReminderPermission}
        reminder={reminder}
      />
    )
  }

  const mixRows = deriveMixRows(plan.targets, catalog, mixHoldings)
  const hasPlan = plan.targets.length > 0
  const heldCount = holdings.items.length
  const weekChange = recap.state === 'ready' ? recap.weekChangePct : null

  return (
    <View className="gap-6">
      <View className="gap-1">
        <Text className="text-muted" style={typography.label}>
          Jar total
        </Text>
        {holdings.state === 'loading' ? (
          <View className="h-12 w-40 rounded-sm bg-default" accessible accessibilityLabel="Loading your Jar total" />
        ) : (
          <Text className="text-foreground" maxFontSizeMultiplier={1.6} style={[typography.hero, typography.amount]}>
            {holdings.totalCents !== null ? formatCents(holdings.totalCents) : '---'}
          </Text>
        )}
        {weekChange !== null ? (
          <Text className="text-muted" style={[typography.label, typography.amount]}>
            <Text className={weekChange < 0 ? 'text-moneta-down' : weekChange > 0 ? 'text-moneta-up' : 'text-muted'}>
              {formatPercentChange(weekChange)}
            </Text>
            {' over the last 7 days'}
          </Text>
        ) : null}
        {isSimulated || holdings.items.some((item) => item.simulated) ? (
          <Text className="text-muted" style={typography.caption}>
            Simulated holdings from Demo purchases.
          </Text>
        ) : null}
      </View>

      {!hasPlan && heldCount === 0 ? (
        <View className="gap-4">
          <Text className="text-foreground" style={typography.title}>
            Start saving every week
          </Text>
          <Text className="text-muted" style={typography.body}>
            Choose the companies you want to own and how much to set aside each week. You approve every save.
          </Text>
          <ShellUiAction label="Set up my Jar" onPress={onEdit} />
        </View>
      ) : null}

      {!hasPlan && heldCount > 0 ? (
        <View className="gap-4">
          <Text className="text-foreground" style={typography.title}>
            Your first purchase is in
          </Text>
          <Text className="text-muted" style={typography.body}>
            Keep going with a weekly plan and a target mix. Buying again later follows the same mix.
          </Text>
          <ShellUiAction label="Add a weekly plan" onPress={onEdit} />
        </View>
      ) : null}

      <JarUiHoldingsList
        items={holdings.items}
        message={holdings.message}
        state={holdings.state}
        totalCents={holdings.totalCents}
      />

      {hasPlan ? (
        <>
          <JarUiNextSaveBlock
            nextSave={nextSave}
            onRequestReminderPermission={onRequestReminderPermission}
            onRetry={onRetry}
            onReviewBuy={onReviewBuy}
            plan={plan}
            reminder={reminder}
          />

          <View className="gap-3">
            <View className="flex-row items-baseline justify-between gap-3">
              <Text className="text-muted" style={typography.label}>
                Your mix
              </Text>
              <Text className="text-muted" style={[typography.label, typography.amount]}>
                {`${formatCents(plan.weeklyCents)} a week`}
              </Text>
            </View>
            <JarUiMixBars rows={mixRows} showValue={heldCount > 0} />
            <View className="flex-row flex-wrap items-center justify-between gap-3">
              <Text className="text-muted flex-1" style={typography.caption}>
                The bar shows where each holding sits today. The thin mark is your target.
              </Text>
              <View>
                <Button className="min-h-11 rounded-xl" onPress={onEdit} size="sm" variant="ghost">
                  Edit plan
                </Button>
              </View>
            </View>
          </View>

          <JarUiRecap recap={recap} showAggregate={weekChange === null} />
        </>
      ) : null}

      {heldCount === 0 && hasPlan ? (
        <Text className="text-muted" style={typography.caption}>
          Your shares appear here after the first save is confirmed.
        </Text>
      ) : null}

      <Attribution />
    </View>
  )
}
