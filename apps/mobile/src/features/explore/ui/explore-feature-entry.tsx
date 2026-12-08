import type { CatalogItem } from '@moneta/shared'
import { Button } from 'heroui-native/button'
import { Text, View } from 'react-native'

import { isMockApi } from '@/features/api/data-access/moneta-api'
import { useCatalog } from '@/features/api/data-access/use-moneta-api'
import { Attribution } from '@/features/api/ui/attribution'
import { ShellUiListSkeleton } from '@/features/shell/ui/shell-ui-list-skeleton'
import { ShellUiPage } from '@/features/shell/ui/shell-ui-page'
import { typography } from '@/theme/typography'

export function ExploreFeatureEntry() {
  const catalog = useCatalog()

  return (
    <ShellUiPage contentContainerClassName="py-4">
      <View className="gap-1">
        {isMockApi ? (
          <Text className="text-muted" style={typography.caption}>
            Sample market data
          </Text>
        ) : null}
        <Attribution />
      </View>
      {catalog.isPending ? <ShellUiListSkeleton label="Loading catalog" /> : null}
      {catalog.isError ? (
        <View className="gap-2">
          <Text className="text-foreground" style={typography.body}>
            {catalog.error.message}
          </Text>
          <Button className="min-h-12 rounded-xl" variant="outline" onPress={() => void catalog.refetch()}>
            Retry
          </Button>
        </View>
      ) : null}
      {catalog.data?.data.length === 0 ? (
        <Text className="text-muted" style={typography.body}>
          No assets are available.
        </Text>
      ) : null}
      <View>
        {catalog.data?.data.map((item) => (
          <CatalogRow key={item.id} item={item} />
        ))}
      </View>
    </ShellUiPage>
  )
}

function CatalogChange({ change }: { change?: number }) {
  if (change === undefined || change === 0) {
    return (
      <Text className="text-muted" style={typography.caption}>
        {change === 0 ? 'No change over the last 7 days' : '7-day change unavailable'}
      </Text>
    )
  }

  const gain = change > 0
  const magnitude = Math.abs(change)
  const amount = magnitude < 0.01 ? '0.01%' : `${magnitude.toFixed(2)}%`

  return (
    <Text className="text-muted" style={typography.caption}>
      {gain ? 'Up ' : 'Down '}
      {magnitude < 0.01 ? 'less than ' : null}
      <Text className={gain ? 'text-moneta-up' : 'text-moneta-down'} style={typography.amount}>
        {amount}
      </Text>
      {' over the last 7 days'}
    </Text>
  )
}

function CatalogRow({ item }: { item: CatalogItem }) {
  const { quote } = item
  const price = quote
    ? new Intl.NumberFormat('en-US', { currency: quote.currency, style: 'currency' }).format(quote.price)
    : 'Price unavailable'
  return (
    <View className="gap-1 border-b border-border py-3">
      <View className="flex-row flex-wrap justify-between gap-x-4">
        <Text className="flex-shrink text-foreground" style={typography.strong}>
          {item.name}
        </Text>
        <Text className="text-foreground" style={[typography.strong, typography.amount]}>
          {price}
        </Text>
      </View>
      <View className="flex-row flex-wrap items-baseline justify-between gap-x-4">
        <Text className="text-muted" style={typography.caption}>
          {item.symbol}
        </Text>
        <CatalogChange change={quote?.change7d} />
      </View>
      <Text className="text-muted" style={typography.caption}>
        {(quote?.buyable ?? item.solana?.buyable) ? 'Buyable on Solana' : 'Not on Solana yet'}
      </Text>
      {item.leveraged ? (
        <Text className="text-foreground" style={typography.body}>
          Leveraged ETF. Losses can be amplified. Long-term returns may diverge from the stated daily multiple.
        </Text>
      ) : null}
    </View>
  )
}
