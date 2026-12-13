import { memo, useState } from 'react'
import { Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native'
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg'
import { useCSSVariable } from 'uniwind'

import { useAssetDetail } from '@/features/api/data-access/use-moneta-api'
import { ExploreUiCompanyMark } from '@/features/explore/ui/explore-ui-company-mark'
import { chartWithQuote, sparklinePath } from '@/features/explore/util/chart'
import type { WeeklyMover } from '@/features/explore/util/explore-highlights'
import { formatMoney, formatSignedWeekChange } from '@/features/explore/util/format'
import { ShellUiMoney } from '@/features/shell/ui/shell-ui-money'
import { typography } from '@/theme/typography'

const SPARKLINE_HEIGHT = 50

export const ExploreHomeHighlights = memo(function ExploreHomeHighlights({
  movers,
  cachedTone,
  onOpenAsset,
}: {
  movers: readonly WeeklyMover[]
  cachedTone?: string
  onOpenAsset(assetId: string): void
}) {
  const { fontScale, width } = useWindowDimensions()
  const stacked = fontScale >= 1.25 || width < 350
  const tileWidth = Math.min(220, Math.round((width - 72) / 2))
  const tiles = movers.map((item) => (
    <MoverCard
      key={item.id}
      item={item}
      tileWidth={stacked ? undefined : tileWidth}
      cachedTone={cachedTone}
      onOpenAsset={onOpenAsset}
    />
  ))
  const cachedText = cachedTone ? { color: cachedTone } : undefined

  return (
    <View className="mt-5 gap-3">
      <View className="flex-row flex-wrap items-baseline justify-between gap-2">
        <Text accessibilityRole="header" className="shrink text-foreground" style={typography.section}>
          Weekly movers
        </Text>
        <Text
          accessibilityLabel="7 day change"
          className="text-moneta-secondary"
          style={[typography.caption, cachedText]}
        >
          7D
        </Text>
      </View>
      {stacked ? (
        <View className="gap-3">{tiles}</View>
      ) : (
        <ScrollView
          horizontal
          className="-mx-5"
          contentContainerClassName="gap-3 px-5"
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          snapToInterval={tileWidth + 12}
          decelerationRate="fast"
        >
          {tiles}
        </ScrollView>
      )}
    </View>
  )
})

function MoverCard({
  item,
  tileWidth,
  cachedTone,
  onOpenAsset,
}: {
  item: WeeklyMover
  tileWidth?: number
  cachedTone?: string
  onOpenAsset(assetId: string): void
}) {
  const { data, isError } = useAssetDetail(item.id, { range: '7d' })
  const [width, setWidth] = useState(0)
  const stroke = useCSSVariable('--moneta-chart') as string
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
      className="min-h-12 overflow-hidden bg-moneta-panel active:bg-moneta-elevated"
      onPress={() => onOpenAsset(item.id)}
      style={{ borderRadius: 21, width: tileWidth }}
    >
      <View className="flex-1 gap-2 px-3 pt-3">
        <View className="flex-row items-center justify-between gap-2">
          <View className="flex-1">
            <Text style={typography.strong} className="text-foreground">
              {item.symbol}
            </Text>
            <Text
              style={typography.caption}
              numberOfLines={tileWidth ? 1 : undefined}
              className="text-moneta-secondary"
            >
              {item.name}
            </Text>
          </View>
          <ExploreUiCompanyMark logoPath={item.logoPath ?? detail?.logoPath} symbol={item.symbol} size={34} />
        </View>
        <View>
          <ShellUiMoney
            value={price}
            style={[tileWidth && price.length > 8 ? typography.ticker : typography.quote, cachedText]}
          />
          <Text
            className={change > 0 ? 'text-moneta-up' : change < 0 ? 'text-moneta-down' : 'text-foreground'}
            style={[typography.label, typography.amount, cachedText]}
          >
            {signed}
          </Text>
        </View>
      </View>
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}
        pointerEvents="none"
        style={{ height: path ? SPARKLINE_HEIGHT : 12 }}
      >
        {path ? (
          <Svg accessible={false} height={SPARKLINE_HEIGHT} width={width}>
            <Defs>
              <LinearGradient id="wash" x1="0%" x2="0%" y1="0%" y2="100%">
                <Stop offset="0%" stopColor={stroke} stopOpacity={0.26} />
                <Stop offset="100%" stopColor={stroke} stopOpacity={0} />
              </LinearGradient>
            </Defs>
            <Path d={`${path} V${SPARKLINE_HEIGHT} H3 Z`} fill="url(#wash)" />
            <Path d={path} fill="none" stroke={stroke} strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.6} />
          </Svg>
        ) : null}
      </View>
    </Pressable>
  )
}
