import { Pressable, Text, useWindowDimensions, View } from 'react-native'
import { DiscoveryMark, useMarkOrigin } from '@/features/explore/ui/discovery-mark'
import { typography } from '@/theme/typography'
import type { ScanRowView } from './scan-ui-result-model'

export function ScanUiResultRow({
  onBuyDemo,
  onOpenAsset,
  row,
  logoPath,
}: {
  /** Omitted when the build has no Demo review path. */
  onBuyDemo?: (assetId: string) => void
  onOpenAsset: (assetId: string) => void
  row: ScanRowView
  logoPath?: string
}) {
  const canReview = Boolean(onBuyDemo) && row.canReviewDemo
  const accessibilityLabel = [row.name, row.symbol, row.priceLabel, row.changeLabel, row.relationLabel, row.why].join(
    ', ',
  )
  const accessibilityActions = [
    { name: 'activate', label: 'Open asset' },
    ...(canReview ? [{ name: 'review', label: 'Review demo buy' }] : []),
  ]

  const { width, fontScale } = useWindowDimensions()
  const stack = width / fontScale < 310
  const mark = useMarkOrigin(row.assetId)
  const change = row.changeAmount?.startsWith('less than')
    ? row.changeLabel
    : row.changeAmount
      ? (row.changeDirection === 'up' ? '+' : '−') + row.changeAmount
      : '0%'
  return (
    <Pressable
      accessibilityActions={accessibilityActions}
      accessibilityHint="Opens this asset"
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      onPressIn={mark.remember}
      className="flex-row items-center gap-3 border-b border-border py-3 active:bg-default"
      style={{ minHeight: 56 }}
      onAccessibilityAction={(event) => {
        if (event.nativeEvent.actionName === 'review' && canReview) onBuyDemo?.(row.assetId)
        else if (event.nativeEvent.actionName === 'activate') onOpenAsset(row.assetId)
      }}
      onPress={() => onOpenAsset(row.assetId)}
      testID={`scan-row-${row.assetId}`}
    >
      <View className="items-center justify-center rounded-xl bg-default" style={{ width: 37, height: 37 }}>
        <DiscoveryMark sourceRef={mark.ref} size={30} logoPath={logoPath} symbol={row.symbol} />
      </View>
      <View className={stack ? 'flex-1 gap-1' : 'flex-1 flex-row items-start gap-2'}>
        <View className={stack ? 'gap-0.5' : 'flex-1 gap-0.5'}>
          <Text className="text-foreground" style={typography.ticker}>
            {row.name}
          </Text>
          <Text className="text-moneta-secondary" style={typography.caption}>
            {row.why || row.relationLabel}
          </Text>
        </View>
        <View style={stack ? {} : { alignItems: 'flex-end', maxWidth: '40%' }}>
          <Text className="text-foreground" style={[typography.ticker, typography.amount]}>
            {row.priceLabel}
          </Text>
          {row.changeDirection !== 'unknown' && (
            <Text
              className={
                row.changeDirection === 'up'
                  ? 'text-moneta-up'
                  : row.changeDirection === 'down'
                    ? 'text-moneta-down'
                    : 'text-moneta-secondary'
              }
              style={[typography.label, typography.amount]}
            >
              {change}
            </Text>
          )}
        </View>
      </View>
    </Pressable>
  )
}
