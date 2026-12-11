import MaterialIcons from '@expo/vector-icons/MaterialIcons'
import type { CatalogItem } from '@moneta/shared'
import { memo } from 'react'
import { Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native'
import { useCSSVariable } from 'uniwind'

import { ExploreUiCompanyMark } from '@/features/explore/ui/explore-ui-company-mark'
import type { WeeklyMover } from '@/features/explore/util/explore-highlights'
import { formatMoney, formatSignedWeekChange } from '@/features/explore/util/format'
import { typography } from '@/theme/typography'

export const ExploreHomeHighlights = memo(function ExploreHomeHighlights({
  movers,
  brands,
  cachedTone,
  onOpenAsset,
  onScan,
}: {
  movers: readonly WeeklyMover[]
  brands: readonly CatalogItem[]
  cachedTone?: string
  onOpenAsset(assetId: string): void
  onScan(): void
}) {
  const [gold, muted] = useCSSVariable(['--moneta-gold', '--muted']) as [string, string]
  const { fontScale } = useWindowDimensions()
  const cardWidth = 112 + 56 * Math.max(0, fontScale - 1)
  const cachedText = cachedTone ? { color: cachedTone } : undefined

  return (
    <View className="gap-5" style={cachedTone ? { opacity: 0.6 } : undefined}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Scan something you use. Find the company behind it."
        className="min-h-16 flex-row items-center gap-3 bg-default p-3 active:bg-moneta-raised"
        onPress={onScan}
        style={{ borderRadius: 14 }}
      >
        <View className="size-9 shrink-0 items-center justify-center rounded-lg bg-moneta-raised">
          <MaterialIcons accessible={false} color={gold} name="crop-free" size={22} />
        </View>
        <View className="flex-1 gap-0.5">
          <Text className="text-foreground" style={[typography.strong, cachedText]}>
            Scan something you use
          </Text>
          <Text className="text-muted" style={[typography.caption, cachedText]}>
            Find the company behind it
          </Text>
        </View>
        <MaterialIcons accessible={false} color={cachedTone ?? muted} name="chevron-right" size={20} />
      </Pressable>

      {movers.length > 0 ? (
        <View className="gap-2">
          <View className="flex-row items-baseline justify-between gap-2">
            <Text accessibilityRole="header" className="shrink text-foreground" style={typography.strong}>
              Moving this week
            </Text>
            <Text accessibilityLabel="7 day change" className="text-muted" style={[typography.caption, cachedText]}>
              7D
            </Text>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2">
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
                  className="gap-1.5 bg-default p-2.5 active:bg-moneta-raised"
                  onPress={() => onOpenAsset(item.id)}
                  style={{ borderRadius: 14, width: cardWidth }}
                >
                  <View className="flex-row items-center gap-1.5">
                    <ExploreUiCompanyMark logoPath={item.logoPath} raised size={22} symbol={item.symbol} />
                    <Text className="shrink text-foreground" style={[typography.label, cachedText]}>
                      {item.symbol}
                    </Text>
                  </View>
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
          </ScrollView>
        </View>
      ) : null}

      {brands.length > 0 ? (
        <View className="gap-2">
          <Text accessibilityRole="header" className="text-foreground" style={typography.strong}>
            Brands you see every day
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2">
            {brands.map((item) => (
              <Pressable
                key={item.id}
                accessibilityRole="button"
                accessibilityLabel={`${item.name}, ${item.symbol}`}
                className="min-w-12 items-center gap-1 rounded-xl px-1 py-1 active:bg-default"
                onPress={() => onOpenAsset(item.id)}
              >
                <ExploreUiCompanyMark logoPath={item.logoPath} size={44} symbol={item.symbol} />
                <Text className="text-muted" style={[typography.caption, cachedText]}>
                  {item.symbol}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      ) : null}
    </View>
  )
})
