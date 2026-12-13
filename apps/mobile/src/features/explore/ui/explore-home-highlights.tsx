import { memo, useState } from 'react'
import { Pressable, Text, useWindowDimensions, View } from 'react-native'
import Svg, { Path } from 'react-native-svg'
import { useCSSVariable } from 'uniwind'

import { useAssetDetail } from '@/features/api/data-access/use-moneta-api'
import { ExploreUiCompanyMark } from '@/features/explore/ui/explore-ui-company-mark'
import { chartWithQuote, sparklinePath } from '@/features/explore/util/chart'
import type { WeeklyMover } from '@/features/explore/util/explore-highlights'
import { formatMoney, formatSignedWeekChange } from '@/features/explore/util/format'
import { typography } from '@/theme/typography'

const SPARKLINE_HEIGHT = 30

export const ExploreHomeHighlights = memo(function ExploreHomeHighlights({
  movers,
  cachedTone,
  onOpenAsset,
}: {
  movers: readonly WeeklyMover[]
  cachedTone?: string
  onOpenAsset(assetId: string): void
}) {
  const { fontScale } = useWindowDimensions()
  // A signed two-digit move is already about as wide as the inside of a compact card at this scale.
  const stacked = fontScale >= 1.2
  const cachedText = cachedTone ? { color: cachedTone } : undefined

  return (
    <View className="mt-7 gap-2.5" style={cachedTone ? { opacity: 0.6 } : undefined}>
      <View className="flex-row items-baseline justify-between gap-2">
        <Text accessibilityRole="header" className="shrink text-foreground" style={typography.strong}>
          Moving this week
        </Text>
        <Text accessibilityLabel="7 day change" className="text-muted" style={[typography.caption, cachedText]}>
          7D
        </Text>
      </View>
      <View className={stacked ? 'gap-2' : 'flex-row gap-2'}>
        {movers.map((item) => (
          <MoverCard key={item.id} item={item} stacked={stacked} cachedTone={cachedTone} onOpenAsset={onOpenAsset} />
        ))}
      </View>
    </View>
  )
})

function MoverCard({
  item,
  stacked,
  cachedTone,
  onOpenAsset,
}: {
  item: WeeklyMover
  stacked: boolean
  cachedTone?: string
  onOpenAsset(assetId: string): void
}) {
  const { data, isError } = useAssetDetail(item.id, { range: '7d' })
  const [width, setWidth] = useState(0)
  const [up, down, foreground] = useCSSVariable(['--moneta-up', '--moneta-down', '--foreground']) as string[]
  const { quote } = item
  const change = Number(quote.change7d.toFixed(1))
  const signed = formatSignedWeekChange(quote.change7d)
  const price = formatMoney(quote.price, quote.currency)
  const move = change
    ? `${change > 0 ? 'up' : 'down'} ${Math.abs(change).toFixed(1)}% over 7 days`
    : '0.0% change over 7 days'
  const detail = data?.data
  const path =
    !isError && detail?.chart.range === '7d'
      ? sparklinePath(chartWithQuote(detail.chart.points, quote), width, SPARKLINE_HEIGHT)
      : null
  const cachedText = cachedTone ? { color: cachedTone } : undefined

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${item.name}, ${item.symbol}, ${move}, ${price}`}
      className={`min-h-12 gap-1.5 bg-default p-2.5 active:bg-moneta-raised ${stacked ? '' : 'min-w-0 flex-1'}`}
      onPress={() => onOpenAsset(item.id)}
      style={{ borderRadius: 14 }}
    >
      <View className={stacked ? 'flex-row flex-wrap items-center justify-between gap-x-2 gap-y-1' : 'gap-1.5'}>
        <View className="min-w-0 flex-row items-center gap-1.5">
          <ExploreUiCompanyMark logoPath={item.logoPath ?? detail?.logoPath} symbol={item.symbol} size={20} />
          <Text className="shrink text-muted" style={[typography.label, cachedText]}>
            {item.symbol}
          </Text>
        </View>
        <Text
          className={change > 0 ? 'text-moneta-up' : change < 0 ? 'text-moneta-down' : 'text-foreground'}
          style={[typography.title, typography.amount, cachedText]}
        >
          {signed}
        </Text>
      </View>
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}
        pointerEvents="none"
        style={{ height: SPARKLINE_HEIGHT }}
      >
        {path ? (
          <Svg accessible={false} height={SPARKLINE_HEIGHT} width={width}>
            <Path
              d={path}
              fill="none"
              stroke={change > 0 ? up : change < 0 ? down : foreground}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
            />
          </Svg>
        ) : null}
      </View>
      <Text
        className={stacked ? 'text-right text-muted' : 'text-muted'}
        style={[typography.caption, typography.amount, cachedText]}
      >
        {price}
      </Text>
    </Pressable>
  )
}
