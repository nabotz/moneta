import { useStore } from '@nanostores/react'
import { balanceHidden } from '@/features/shell/data-access/balance-privacy'
import { useCallback, useMemo, useState } from 'react'
import { Link } from 'expo-router'
import { Pressable, Text, View } from 'react-native'
import { useCSSVariable } from 'uniwind'

import { Attribution } from '@/features/api/ui/attribution'
import { ShellUiAction } from '@/features/shell/ui/shell-ui-action'
import { typography } from '@/theme/typography'

import { allocationRing } from '../util/jar-ring'
import { formatCents, formatSharePercent } from './jar-ui-format'
import { deriveJarRingMix, deriveJarRows } from './jar-ui-model'
import { JarUiMixList } from './jar-ui-mix'
import { JarUiNextSaveBlock } from './jar-ui-next-save'
import { JarUiRecap } from './jar-ui-recap'
import { JarUiRing } from './jar-ui-ring'
import type { JarPlanPanelProps } from './jar-ui-types'

/**
 * The Jar screen body. Presentational only: the route owns the plan
 * and the data queries, and passes them in. Every state below can be reached
 * with fixture props, so it renders without a wallet, a proxy or a plan.
 */
export function JarPlanPanel({
  mode,
  plan,
  catalog,
  holdings,
  recap,
  nextSave,
  reminder,
  isSimulated,
  latestSkrBuy,
  settledReceiptId,
  onEdit,
  onReviewBuy,
  onRetry,
  onRequestReminderPermission,
}: JarPlanPanelProps) {
  const [selectedId, setSelectedId] = useState<string>()
  const hidden = useStore(balanceHidden)
  const lightness = useCSSVariable('--moneta-ring-lightness')

  const rows = useMemo(() => deriveJarRows(plan.targets, catalog, holdings), [catalog, holdings, plan.targets])
  const hasPlan = plan.targets.length > 0
  const heldCount = holdings.items.length
  const { preview, slices } = useMemo(() => deriveJarRingMix(plan.targets, holdings), [holdings, plan.targets])
  const ringLightness = Number(lightness) || 0.74
  const { arcs, rounded } = useMemo(() => allocationRing(slices, ringLightness), [ringLightness, slices])
  const selected = useMemo(
    () => (arcs.some((arc) => arc.assetId === selectedId) ? rows.find((row) => row.assetId === selectedId) : undefined),
    [arcs, rows, selectedId],
  )
  const select = useCallback((id?: string) => {
    setSelectedId((current) => (id === current ? undefined : id))
  }, [])
  const simulated = isSimulated || holdings.items.some((item) => item.simulated)
  const total = holdings.totalCents !== null ? formatCents(holdings.totalCents) : '---'
  const shares = slices.length
    ? rows
        .flatMap(({ name, shareBps }) => (shareBps === null ? [] : [`${name} ${formatSharePercent(shareBps)}`]))
        .join(', ')
    : ''

  return (
    <View className="gap-4">
      <JarUiRing
        accessibilityLabel={`Jar total ${total}${simulated ? ', simulated' : ''}.${
          shares ? ` ${preview ? 'Planned mix' : 'Mix'}: ${shares}.` : ''
        }`}
        caption={simulated ? 'Simulated' : undefined}
        loading={holdings.state === 'loading'}
        preview={preview}
        arcs={arcs}
        rounded={rounded}
        selected={selected}
        onSelect={select}
        cents={holdings.totalCents}
        receipt={settledReceiptId}
        hidden={hidden}
        empty={!hasPlan && heldCount === 0 && holdings.state === 'ready'}
      />
      <JarUiMixList
        arcs={arcs}
        selectedId={selected?.assetId}
        onSelect={select}
        heading={hasPlan ? (preview ? 'Planned mix' : 'Your mix') : 'In your Jar'}
        message={holdings.message}
        onEdit={hasPlan ? onEdit : undefined}
        rows={rows}
        state={holdings.state}
        hidden={hidden}
      />
      {mode === 'demo' && latestSkrBuy ? (
        <View className="gap-1">
          <Text className="text-muted" style={typography.label}>
            Latest purchase of {latestSkrBuy.asset}
          </Text>
          <Text className="text-foreground" style={[typography.body, typography.amount]}>
            Simulated, paid with {latestSkrBuy.amount} SKR
          </Text>
        </View>
      ) : null}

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

      {hasPlan ? (
        <JarUiNextSaveBlock
          logoPath={
            nextSave.state === 'ready'
              ? catalog.find((asset) => asset.assetId === nextSave.assetId)?.logoPath
              : undefined
          }
          nextSave={nextSave}
          onRequestReminderPermission={onRequestReminderPermission}
          onRetry={onRetry}
          onReviewBuy={onReviewBuy}
          plan={plan}
          reminder={reminder}
        />
      ) : null}

      {hasPlan ? (
        <View>
          <View className="min-h-11 flex-row items-center justify-between gap-2">
            <Text className="text-foreground" style={typography.section}>
              This week
            </Text>
            <Link href="/jar/recap" asChild>
              <Pressable className="min-h-11 min-w-11 justify-center active:opacity-60" accessibilityRole="link">
                <Text className="text-moneta-secondary" style={typography.label}>
                  Recap
                </Text>
              </Pressable>
            </Link>
          </View>
          <JarUiRecap recap={recap} showHeading={false} />
        </View>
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
