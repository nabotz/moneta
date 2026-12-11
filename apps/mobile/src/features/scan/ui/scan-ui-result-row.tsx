import { Pressable, Text, View } from 'react-native'

import { typography } from '@/theme/typography'
import type { ScanRowView } from './scan-ui-result-model'

/**
 * One company from the scan, as a plain list row: name and price on the first line, relation and
 * change on the second, then the one sentence that explains why the company is here.
 *
 * The whole row opens the asset. The accessibility action can open the separate Demo review.
 */
export function ScanUiResultRow({
  onBuyDemo,
  onOpenAsset,
  row,
}: {
  /** Omitted when the build has no Demo review path. */
  onBuyDemo?: (assetId: string) => void
  onOpenAsset: (assetId: string) => void
  row: ScanRowView
}) {
  const canReview = Boolean(onBuyDemo) && row.canReviewDemo
  const accessibilityLabel = [row.name, row.symbol, row.priceLabel, row.changeLabel, row.relationLabel, row.why].join(
    ', ',
  )
  const accessibilityActions = [
    { name: 'activate', label: 'Open asset' },
    ...(canReview ? [{ name: 'review', label: 'Review demo buy' }] : []),
  ]

  return (
    <View className="border-b border-border py-3">
      <Pressable
        accessibilityActions={accessibilityActions}
        accessibilityHint="Opens this asset"
        accessibilityLabel={accessibilityLabel}
        accessibilityRole="button"
        className="min-h-12 justify-center gap-1 rounded-[14px] active:bg-default"
        onAccessibilityAction={(event) => {
          if (event.nativeEvent.actionName === 'review' && canReview) onBuyDemo?.(row.assetId)
          else if (event.nativeEvent.actionName === 'activate') onOpenAsset(row.assetId)
        }}
        onPress={() => onOpenAsset(row.assetId)}
        testID={`scan-row-${row.assetId}`}
      >
        <View className="flex-row flex-wrap items-baseline justify-between gap-x-4">
          <Text className="shrink text-foreground" style={typography.strong}>
            {row.name}
          </Text>
          <Text className="text-foreground" style={[typography.strong, typography.amount]}>
            {row.priceLabel}
          </Text>
        </View>
        <View className="flex-row flex-wrap items-baseline justify-between gap-x-4">
          <Text className="text-muted" style={typography.label}>
            {row.symbol} {row.relationLabel}
          </Text>
          <ScanUiResultChange row={row} />
        </View>
        <Text className="text-muted" style={typography.body}>
          {row.why}
        </Text>
      </Pressable>
      <Text className="text-muted" style={typography.caption}>
        {row.priceCaption}
      </Text>
    </View>
  )
}

/** The change words stay ink; only the number carries the up or down color. */
function ScanUiResultChange({ row }: { row: ScanRowView }) {
  const { changeAmount, changeDirection, changeLabel, changeLead, changeTrail } = row

  if ((changeDirection === 'up' || changeDirection === 'down') && changeAmount) {
    return (
      <Text className="text-muted" style={typography.caption}>
        {`${changeLead ?? ''} `}
        <Text className={changeDirection === 'up' ? 'text-moneta-up' : 'text-moneta-down'} style={typography.amount}>
          {changeAmount}
        </Text>
        {changeTrail ? ` ${changeTrail}` : ''}
      </Text>
    )
  }

  return (
    <Text className="text-muted" style={typography.caption}>
      {changeLabel}
    </Text>
  )
}
