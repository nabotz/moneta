import { useStore } from '@nanostores/react'
import { balanceHidden } from '@/features/shell/data-access/balance-privacy'
import { useState } from 'react'
import { Text, View } from 'react-native'
import { useCSSVariable } from 'uniwind'

import { Attribution } from '@/features/api/ui/attribution'
import { ShellUiAction } from '@/features/shell/ui/shell-ui-action'
import { typography } from '@/theme/typography'

import { allocationRing } from '../util/jar-ring'
import { JarPlanEditor } from './jar-plan-editor'
import { formatCents, formatSharePercent } from './jar-ui-format'
import { deriveJarRingMix, deriveJarRows } from './jar-ui-model'
import { JarUiMixList } from './jar-ui-mix'
import { JarUiNextSaveBlock } from './jar-ui-next-save'
import { JarUiRecap } from './jar-ui-recap'
import { JarUiRing } from './jar-ui-ring'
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
  recap,
  nextSave,
  reminder,
  isSimulated,
  latestSkrBuy,
  settledReceiptId,
  onEdit,
  onDraftChange,
  onCommit,
  onCancelEdit,
  onReviewBuy,
  onRetry,
  onRequestReminderPermission,
}: JarPlanPanelProps) {
  const [selectedId, setSelectedId] = useState<string>()
  const hidden = useStore(balanceHidden)
  const lightness = useCSSVariable('--moneta-ring-lightness')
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

  const rows = deriveJarRows(plan.targets, catalog, holdings)
  const hasPlan = plan.targets.length > 0
  const heldCount = holdings.items.length
  const { preview, slices } = deriveJarRingMix(plan.targets, holdings)
  const { arcs, rounded } = allocationRing(slices, Number(lightness) || 0.74)
  const selected = arcs.some((arc) => arc.assetId === selectedId)
    ? rows.find((row) => row.assetId === selectedId)
    : undefined
  function select(id?: string) {
    setSelectedId(id === selected?.assetId ? undefined : id)
  }
  const simulated = isSimulated || holdings.items.some((item) => item.simulated)
  const total = hidden
    ? 'Balance hidden'
    : holdings.totalCents !== null
      ? formatCents(holdings.totalCents)
      : 'unavailable'
  const empty = !hasPlan && heldCount === 0 && holdings.state === 'ready'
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
        empty={empty}
      />
      <JarUiMixList
        arcs={arcs}
        selectedId={selected?.assetId}
        onSelect={select}
        hidden={hidden}
        heading={hasPlan ? (preview ? 'Planned mix' : 'Your mix') : 'In your Jar'}
        message={holdings.message}
        onEdit={hasPlan ? onEdit : undefined}
        rows={rows}
        state={holdings.state}
      />
      {mode === 'demo' && holdings.items.length > 0 ? (
        <Text className="text-moneta-secondary text-center" style={typography.caption}>
          Simulated holdings
        </Text>
      ) : null}
      {mode === 'demo' && latestSkrBuy && !hasPlan && !hidden ? (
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
        <View className="gap-4 mt-6">
          <Text className="text-foreground text-center" style={typography.title}>
            Start a weekly Jar
          </Text>
          <Text className="text-muted" style={typography.body}>
            Choose companies and a weekly amount. You approve each save in your wallet.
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
          hidden={hidden}
          logoPath={
            nextSave.state === 'ready' || nextSave.state === 'in-review' || nextSave.state === 'confirmed'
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

      {hasPlan ? <JarUiRecap recap={recap} hidden={hidden} /> : null}

      {heldCount === 0 && hasPlan ? (
        <Text className="text-muted" style={typography.caption}>
          Your shares appear here after the first save is confirmed.
        </Text>
      ) : null}

      <Attribution />
    </View>
  )
}
