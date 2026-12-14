import { memo, useState } from 'react'
import { Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native'
import Svg from 'react-native-svg'
import Animated from 'react-native-reanimated'
import { ShellUiLighting, ShellUiChartLine } from '@/features/shell/ui/shell-ui-lighting'
import { ShellUiIcon, ShellUiSection } from '@/features/shell/ui/shell-ui-icon-button'
import { usePressScale } from '@/features/shell/ui/shell-ui-action'
import { useCSSVariable } from 'uniwind'

import { useAssetDetail } from '@/features/api/data-access/use-moneta-api'
import { ExploreUiCompanyMark } from '@/features/explore/ui/explore-ui-company-mark'
import { chartWithQuote, sparklinePath } from '@/features/explore/util/chart'
import type { WeeklyMover } from '@/features/explore/util/explore-highlights'
import { formatMoney, formatSignedWeekChange } from '@/features/explore/util/format'
import { ShellUiMoney } from '@/features/shell/ui/shell-ui-money'
import { typography } from '@/theme/typography'

const SPARKLINE_HEIGHT = 67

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
  const tileWidth = Math.min(width - 60, Math.max(159, Math.round((width - 72) / 2), Math.round(154 * fontScale)))
  const tiles = movers.map((item, index) => (
    <MoverCard
      key={item.id}
      item={item}
      tileWidth={tileWidth}
      alternate={index === 1}
      cachedTone={cachedTone}
      onOpenAsset={onOpenAsset}
    />
  ))
  return (
    <View className="mt-0.5 gap-1">
      <ShellUiSection title="Weekly movers" />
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
    </View>
  )
})

const MoverCard = memo(function MoverCard({
  item,
  tileWidth,
  alternate,
  cachedTone,
  onOpenAsset,
}: {
  item: WeeklyMover
  tileWidth: number
  alternate: boolean
  cachedTone?: string
  onOpenAsset(assetId: string): void
}) {
  const { data, isError } = useAssetDetail(item.id, { range: '7d' })
  const [width, setWidth] = useState(0)
  const [neutral, teal] = useCSSVariable(['--moneta-chart', '--moneta-spark']) as string[]
  const stroke = alternate ? neutral : teal
  const motion = usePressScale(0.97)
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
      ? sparklinePath(chartWithQuote(detail.chart.points, quote), width, SPARKLINE_HEIGHT - 10)
      : null
  const cachedText = cachedTone ? { color: cachedTone } : undefined

  return (
    <Animated.View style={[{ width: tileWidth }, motion.style]}>
      <Pressable
        onPressIn={motion.pressIn}
        onPressOut={motion.pressOut}
        accessibilityRole="button"
        accessibilityLabel={`${item.name}, ${item.symbol}, ${move}, ${price}`}
        className="flex-1 overflow-hidden bg-moneta-panel active:opacity-80"
        onPress={() => onOpenAsset(item.id)}
        style={{ borderRadius: 21, minHeight: 170 }}
      >
        <ShellUiLighting variant="mover" />
        <View className="flex-1 gap-3 px-3 pt-3">
          <View className="flex-row items-center justify-between gap-2">
            <View className="flex-1">
              <Text style={[typography.compact, { fontWeight: '600' }]} className="text-foreground">
                {item.symbol}
              </Text>
              <Text style={typography.caption} numberOfLines={2} className="text-moneta-secondary">
                {item.name}
              </Text>
            </View>
            <ExploreUiCompanyMark
              logoPath={item.logoPath ?? detail?.logoPath}
              symbol={item.symbol}
              size={29}
              tile={36}
            />
          </View>
          <View>
            <ShellUiMoney value={price} style={[price.length > 8 ? typography.ticker : typography.quote, cachedText]} />
            <View className="mt-0.5 flex-row items-center gap-0.5">
              {change ? <ShellUiIcon name={change > 0 ? 'rising' : 'falling'} size={13} color={neutral} /> : null}
              <Text
                className={change > 0 ? 'text-moneta-up' : change < 0 ? 'text-moneta-down' : 'text-foreground'}
                style={[typography.label, typography.amount, cachedText]}
              >
                {signed}
              </Text>
            </View>
          </View>
        </View>
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}
          pointerEvents="none"
          style={{ height: SPARKLINE_HEIGHT, marginHorizontal: -4 }}
        >
          {path ? (
            <Svg accessible={false} height={SPARKLINE_HEIGHT} width={width}>
              <ShellUiChartLine mini path={path} color={stroke} height={SPARKLINE_HEIGHT} />
            </Svg>
          ) : null}
        </View>
      </Pressable>
    </Animated.View>
  )
})
