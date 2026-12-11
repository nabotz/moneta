import { memo } from 'react'
import { Pressable, Text, useWindowDimensions, View } from 'react-native'

import type { WeeklyMover } from '@/features/explore/util/explore-highlights'
import { formatMoney, formatSignedWeekChange } from '@/features/explore/util/format'
import { typography } from '@/theme/typography'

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
        {movers.map((item) => {
          const change = Number(item.quote.change7d.toFixed(1))
          const signed = formatSignedWeekChange(item.quote.change7d)
          const price = formatMoney(item.quote.price, item.quote.currency)
          const move = change
            ? `${change > 0 ? 'up' : 'down'} ${Math.abs(change).toFixed(1)}% over 7 days`
            : '0.0% change over 7 days'

          return (
            <Pressable
              key={item.id}
              accessibilityRole="button"
              accessibilityLabel={`${item.name}, ${item.symbol}, ${move}, ${price}`}
              className={`min-h-12 bg-default p-2.5 active:bg-moneta-raised ${
                stacked ? 'flex-row flex-wrap items-baseline justify-between gap-x-2 gap-y-1' : 'min-w-0 flex-1 gap-1.5'
              }`}
              onPress={() => onOpenAsset(item.id)}
              style={{ borderRadius: 14 }}
            >
              <Text className="text-muted" style={[typography.label, cachedText]}>
                {item.symbol}
              </Text>
              <Text
                className={change > 0 ? 'text-moneta-up' : change < 0 ? 'text-moneta-down' : 'text-foreground'}
                style={[typography.title, typography.amount, cachedText]}
              >
                {signed}
              </Text>
              <Text className="text-muted" style={[typography.caption, typography.amount, cachedText]}>
                {price}
              </Text>
            </Pressable>
          )
        })}
      </View>
    </View>
  )
})
