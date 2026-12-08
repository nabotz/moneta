import type { CatalogItem } from '@moneta/shared'
import { Button } from 'heroui-native/button'
import { Text, View } from 'react-native'

import { isMockApi } from '@/features/api/data-access/moneta-api'
import { useCatalog } from '@/features/api/data-access/use-moneta-api'
import { Attribution } from '@/features/api/ui/attribution'
import { ShellUiPage } from '@/features/shell/ui/shell-ui-page'

export function ExploreFeatureEntry() {
  const catalog = useCatalog()

  return (
    <ShellUiPage contentContainerClassName="py-4">
      {isMockApi ? <Text className="text-sm text-neutral-600 dark:text-neutral-300">Sample market data</Text> : null}
      <Attribution />
      {catalog.isPending ? <Text className="text-neutral-700 dark:text-neutral-200">Loading catalog…</Text> : null}
      {catalog.isError ? (
        <View className="gap-2">
          <Text className="text-neutral-700 dark:text-neutral-200">{catalog.error.message}</Text>
          <Button variant="outline" onPress={() => void catalog.refetch()}>
            Retry
          </Button>
        </View>
      ) : null}
      {catalog.data?.data.length === 0 ? (
        <Text className="text-neutral-700 dark:text-neutral-200">No assets are available.</Text>
      ) : null}
      {catalog.data?.data.map((item) => (
        <CatalogRow key={item.id} item={item} />
      ))}
    </ShellUiPage>
  )
}

function formatChange(change7d: number) {
  if (change7d === 0) {
    return 'No change over the last 7 days'
  }

  const magnitude = Math.abs(change7d)
  const amount = magnitude < 0.01 ? 'less than 0.01%' : `${magnitude.toFixed(2)}%`

  return `${change7d > 0 ? 'Up' : 'Down'} ${amount} over the last 7 days`
}

function CatalogRow({ item }: { item: CatalogItem }) {
  const { quote } = item
  const price = quote
    ? new Intl.NumberFormat('en-US', { currency: quote.currency, style: 'currency' }).format(quote.price)
    : 'Price unavailable'
  const change = quote ? formatChange(quote.change7d) : '7-day change unavailable'

  return (
    <View className="gap-1 border-b border-neutral-200 pb-3 dark:border-neutral-800">
      <Text className="text-base font-semibold text-neutral-900 dark:text-white">
        {item.name} ({item.symbol})
      </Text>
      <Text className="text-neutral-700 dark:text-neutral-200">{price}</Text>
      <Text className="text-neutral-700 dark:text-neutral-200">{change}</Text>
      <Text className="text-neutral-600 dark:text-neutral-300">
        {(quote?.buyable ?? item.solana?.buyable) ? 'Buyable on Solana' : 'Not on Solana yet'}
      </Text>
      {item.leveraged ? (
        <Text className="text-neutral-700 dark:text-neutral-200">
          Leveraged ETF. Losses can be amplified. Long-term returns may diverge from the stated daily multiple.
        </Text>
      ) : null}
    </View>
  )
}
