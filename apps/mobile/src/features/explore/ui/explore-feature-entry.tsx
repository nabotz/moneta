import type { CatalogItem } from '@moneta/shared'
import { useRouter } from 'expo-router'
import { SearchField } from 'heroui-native/search-field'
import { useEffect, useMemo, useRef, useState } from 'react'
import { FlatList, Pressable, RefreshControl, Text, View } from 'react-native'

import { isMockApi } from '@/features/api/data-access/moneta-api'
import { Attribution } from '@/features/api/ui/attribution'
import { responseIsStale, useExploreCatalog, useExploreRefresh } from '@/features/explore/data-access/use-explore'
import { ExploreUiChange, ExploreUiNotice } from '@/features/explore/ui/explore-ui-atoms'
import {
  buyabilityLabel,
  buyableState,
  EXPLORE_FILTERS,
  filterCatalog,
  type ExploreFilter,
} from '@/features/explore/util/catalog-filter'
import { describeError, formatMoney } from '@/features/explore/util/format'
import { ShellUiListSkeleton } from '@/features/shell/ui/shell-ui-list-skeleton'
import { ShellUiSegmentedControl } from '@/features/shell/ui/shell-ui-segmented-control'
import { typography } from '@/theme/typography'

export function ExploreFeatureEntry() {
  const router = useRouter()
  const [filter, setFilter] = useState<ExploreFilter>('stocks')
  const [query, setQuery] = useState('')
  const { data, error, isError, isPending, isRefetching, refetch } = useExploreCatalog()
  const refresh = useExploreRefresh()
  const listRef = useRef<FlatList<CatalogItem>>(null)

  const rows = useMemo(() => filterCatalog(data?.data ?? [], { filter, query }), [data, filter, query])
  const isFiltered = query.trim().length > 0

  useEffect(() => {
    listRef.current?.scrollToOffset({ animated: false, offset: 0 })
  }, [filter])

  return (
    <View className="flex-1 bg-background">
      <View className="gap-3 px-4 pt-3">
        <SearchField onChange={setQuery} value={query}>
          <SearchField.Group>
            <SearchField.SearchIcon />
            <SearchField.Input accessibilityLabel="Search by name or ticker" placeholder="Search name or ticker" />
            <SearchField.ClearButton />
          </SearchField.Group>
        </SearchField>
        <ShellUiSegmentedControl active={filter} onChange={setFilter} options={EXPLORE_FILTERS} />
      </View>

      {isPending ? (
        <View className="px-4 py-4">
          <ShellUiListSkeleton label="Loading catalog" />
        </View>
      ) : null}

      {isError ? (
        <View className="px-4">
          <ExploreUiNotice title="Explore cannot load the catalog">{describeError(error).message}</ExploreUiNotice>
          <Pressable accessibilityRole="button" className="min-h-11 justify-center" onPress={() => void refetch()}>
            <Text className="text-foreground underline" style={typography.strong}>
              Try again
            </Text>
          </Pressable>
        </View>
      ) : null}

      {data ? (
        <FlatList
          ref={listRef}
          ListEmptyComponent={
            isFiltered ? (
              <View className="py-2">
                <ExploreUiNotice title="No match">No asset matches “{query.trim()}” in this list.</ExploreUiNotice>
              </View>
            ) : (
              <View className="py-2">
                <ExploreUiNotice title="Nothing listed here yet">
                  This filter has no assets yet. Pull down to refresh.
                </ExploreUiNotice>
              </View>
            )
          }
          ListFooterComponent={<View className="h-8" />}
          ListHeaderComponent={
            <View className="gap-1 pb-2">
              {/* Attribution has to be visible in the first view, not after the whole virtualized list. */}
              <Attribution />
              {isMockApi ? (
                <Text className="text-muted" style={typography.caption}>
                  Sample market data
                </Text>
              ) : null}
              {responseIsStale(data.meta) ? (
                <Text className="text-muted" style={typography.caption}>
                  Showing the last saved prices. The market source did not answer just now.
                </Text>
              ) : null}
            </View>
          }
          contentContainerClassName="px-4 pb-8"
          data={rows}
          className="flex-1"
          initialNumToRender={12}
          keyExtractor={(item) => item.id}
          keyboardShouldPersistTaps="handled"
          maxToRenderPerBatch={12}
          refreshControl={
            <RefreshControl
              accessibilityLabel="Refresh the catalog"
              onRefresh={() => void refresh()}
              refreshing={isRefetching}
            />
          }
          renderItem={({ item }) => (
            <ExploreRow
              item={item}
              onPress={() => router.push({ pathname: '/explore/[assetId]', params: { assetId: item.id } })}
            />
          )}
          windowSize={7}
        />
      ) : null}
    </View>
  )
}

function ExploreRow({ item, onPress }: { item: CatalogItem; onPress: () => void }) {
  const { quote } = item
  const state = buyableState(item)
  const price = quote ? formatMoney(quote.price, quote.currency) : 'Price unavailable'
  const kind = item.type === 'etf' ? 'ETF' : item.type === 'commodity' ? 'Gold' : 'Stock'

  return (
    <Pressable
      accessibilityLabel={`${item.name}, ${item.symbol}, ${price}, ${buyabilityLabel(item)}`}
      accessibilityRole="button"
      className="min-h-11 border-b border-border py-3"
      onPress={onPress}
    >
      <View className="gap-1">
        <View className="flex-row flex-wrap items-baseline justify-between gap-x-4">
          <Text className="flex-shrink text-foreground" style={typography.strong}>
            {item.name}
          </Text>
          <Text className="text-foreground" style={[typography.strong, typography.amount]}>
            {price}
          </Text>
        </View>
        <View className="flex-row flex-wrap items-baseline justify-between gap-x-4">
          <Text className="text-muted" style={typography.caption}>
            {item.symbol} {kind}
          </Text>
          {quote ? <ExploreUiChange caption="over the last 7 days" change={quote.change7d} /> : null}
        </View>
        <Text className="text-muted" style={typography.caption}>
          {buyabilityLabel(item)}
        </Text>
        {state === 'no-price' ? (
          <Text className="text-muted" style={typography.caption}>
            No price is available, so a buy action would be misleading.
          </Text>
        ) : null}
        {item.leveraged ? (
          <View className="flex-row gap-1">
            <Text className="text-foreground" style={typography.caption}>
              Leveraged fund.
            </Text>
            <Text className="flex-shrink text-muted" style={typography.caption}>
              The daily reset can make longer returns differ from the stated multiple.
            </Text>
          </View>
        ) : null}
      </View>
    </Pressable>
  )
}
