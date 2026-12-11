import MaterialIcons from '@expo/vector-icons/MaterialIcons'
import type { CatalogItem } from '@moneta/shared'
import { useRouter } from 'expo-router'
import { memo, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { FlatList, type ListRenderItem, Pressable, RefreshControl, Text, TextInput, View } from 'react-native'

import { isMockApi } from '@/features/api/data-access/moneta-api'
import { Attribution } from '@/features/api/ui/attribution'
import { NETWORK_MESSAGE } from '@/features/api/util/present-error'
import { responseIsStale, useExploreCatalog, useExploreRefresh } from '@/features/explore/data-access/use-explore'
import { ExploreUiNotice } from '@/features/explore/ui/explore-ui-atoms'
import { ExploreUiCompanyMark } from '@/features/explore/ui/explore-ui-company-mark'
import {
  buyabilityLabelForState,
  buyableState,
  EXPLORE_FILTERS,
  filterCatalog,
  type ExploreFilter,
} from '@/features/explore/util/catalog-filter'
import { describeError, formatMoney } from '@/features/explore/util/format'
import { useTheme } from '@/features/shell/data-access/use-theme'
import { ShellUiListSkeleton } from '@/features/shell/ui/shell-ui-list-skeleton'
import { ShellUiSegmentedControl } from '@/features/shell/ui/shell-ui-segmented-control'
import { typography } from '@/theme/typography'

export function ExploreFeatureEntry() {
  const router = useRouter()
  const { foregroundColor, mutedColor } = useTheme()
  const [filter, setFilter] = useState<ExploreFilter>('stocks')
  const listFilter = useDeferredValue(filter)
  const [query, setQuery] = useState('')
  const { data, dataUpdatedAt, error, isError, isPending, isRefetching, refetch } = useExploreCatalog()
  const refresh = useExploreRefresh()
  const listRef = useRef<FlatList<CatalogItem>>(null)

  const rows = useMemo(() => filterCatalog(data?.data ?? [], { filter: listFilter, query }), [data, listFilter, query])
  const isFiltered = query.trim().length > 0
  const failure = isError ? describeError(error) : undefined
  const offline = failure?.message === NETWORK_MESSAGE
  const cachedTone = offline ? foregroundColor : undefined
  const openAsset = useCallback(
    (assetId: string) => router.push({ pathname: '/explore/[assetId]', params: { assetId } }),
    [router],
  )
  const renderItem = useCallback<ListRenderItem<CatalogItem>>(
    ({ item }) => <ExploreRow cachedTone={cachedTone} item={item} onOpen={openAsset} />,
    [cachedTone, openAsset],
  )
  const cachedTime =
    dataUpdatedAt > 0
      ? new Date(dataUpdatedAt).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
      : undefined

  useEffect(() => {
    listRef.current?.scrollToOffset({ animated: false, offset: 0 })
  }, [listFilter])

  return (
    <View className="flex-1 bg-background">
      <View className="gap-3 px-4 pt-3">
        <View className="min-h-12 flex-row items-center gap-2 bg-default" style={{ borderRadius: 14, paddingLeft: 12 }}>
          <MaterialIcons accessible={false} color={mutedColor} name="search" size={20} />
          <TextInput
            accessibilityLabel="Search by name or ticker"
            autoCapitalize="none"
            autoCorrect={false}
            className="min-h-12 flex-1 text-foreground"
            onChangeText={setQuery}
            placeholder="Search companies"
            placeholderTextColor={mutedColor}
            returnKeyType="search"
            style={typography.body}
            value={query}
          />
          {query.length ? (
            <Pressable
              accessibilityLabel="Clear search"
              accessibilityRole="button"
              className="size-12 items-center justify-center"
              onPress={() => setQuery('')}
            >
              <MaterialIcons color={mutedColor} name="close" size={20} />
            </Pressable>
          ) : null}
        </View>
        <ShellUiSegmentedControl active={filter} onChange={setFilter} options={EXPLORE_FILTERS} />
      </View>

      {isPending ? (
        <View className="px-4 py-4">
          <ShellUiListSkeleton label="Loading catalog" />
        </View>
      ) : null}

      {failure ? (
        <View
          className="mx-4 flex-row flex-wrap items-center gap-3 rounded-xl bg-default px-3 py-2"
          style={{ marginTop: 12 }}
          accessibilityLiveRegion="polite"
        >
          <View className="min-w-40 flex-1 gap-1">
            <Text className="text-foreground" style={typography.strong}>
              {offline ? 'You’re offline' : 'Explore cannot load the catalog'}
            </Text>
            <Text className="text-muted" style={typography.caption}>
              {offline && cachedTime ? `Prices loaded at ${cachedTime}` : failure.message}
            </Text>
          </View>
          {failure.canRetry ? (
            <Pressable
              accessibilityLabel="Retry catalog"
              accessibilityRole="button"
              className="min-h-12 items-center justify-center rounded-full bg-moneta-raised px-4"
              onPress={() => void refetch()}
            >
              <Text className="text-foreground" style={typography.label}>
                Retry
              </Text>
            </Pressable>
          ) : null}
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
            <View className="gap-2 pb-3 pt-3">
              <Attribution />
              {isMockApi ? (
                <Text className="text-muted" style={typography.caption}>
                  Sample market data
                </Text>
              ) : null}
              {responseIsStale(data.meta) && !offline ? (
                <Text className="text-muted" style={typography.caption}>
                  Showing the last saved prices. The market source did not answer just now.
                </Text>
              ) : null}
              {rows.length ? (
                <View className="flex-row items-center justify-between border-b border-border pb-2">
                  <Text className="text-muted" style={typography.label}>
                    Companies
                  </Text>
                  <Text accessibilityLabel="7 day change" className="text-muted" style={typography.label}>
                    7D
                  </Text>
                </View>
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
          renderItem={renderItem}
          windowSize={7}
        />
      ) : null}
    </View>
  )
}

const ExploreRow = memo(function ExploreRow({
  item,
  onOpen,
  cachedTone,
}: {
  item: CatalogItem
  onOpen: (assetId: string) => void
  cachedTone?: string
}) {
  const { quote } = item
  const state = buyableState(item)
  const availability = buyabilityLabelForState(state)
  const price = quote && quote.price > 0 ? formatMoney(quote.price, quote.currency) : 'Price unavailable'
  const change = Number((quote?.change7d ?? 0).toFixed(1))
  const changeLabel = !quote ? undefined : `${change > 0 ? '+' : change < 0 ? '−' : ''}${Math.abs(change).toFixed(1)}%`

  const cachedText = cachedTone ? { color: cachedTone } : undefined

  return (
    <Pressable
      accessibilityLabel={[
        item.name,
        item.symbol,
        price,
        changeLabel,
        availability,
        item.leveraged ? 'Leveraged fund' : undefined,
      ]
        .filter(Boolean)
        .join(', ')}
      accessibilityRole="button"
      className="min-h-12 flex-row items-center gap-3 p-2 active:bg-default"
      style={{ borderRadius: 14, opacity: cachedTone ? 0.6 : 1 }}
      onPress={() => onOpen(item.id)}
    >
      <ExploreUiCompanyMark logoPath={item.logoPath} symbol={item.symbol} />
      <View className="flex-1 border-b border-border pb-2">
        <View className="flex-row flex-wrap items-baseline justify-between gap-x-3">
          <View className="min-w-24 flex-1 gap-0.5">
            <Text className="text-foreground" style={[typography.strong, cachedText]}>
              {item.name}
            </Text>
            <Text className="text-muted" style={[typography.caption, cachedText]}>
              {item.symbol}
            </Text>
          </View>
          <View className="shrink gap-0.5" style={{ alignItems: 'flex-end' }}>
            <Text className="text-right text-foreground" style={[typography.strong, typography.amount, cachedText]}>
              {price}
            </Text>
            {changeLabel ? (
              <Text
                className={change > 0 ? 'text-moneta-up' : change < 0 ? 'text-moneta-down' : 'text-muted'}
                style={[typography.caption, typography.amount, cachedText]}
              >
                {changeLabel}
              </Text>
            ) : null}
          </View>
        </View>
        {state !== 'buyable' ? (
          <Text className="pt-1 text-muted" style={[typography.caption, cachedText]}>
            {availability}
          </Text>
        ) : null}
        {item.leveraged ? (
          <Text className="pt-1 text-muted" style={[typography.caption, cachedText]}>
            Leveraged fund
          </Text>
        ) : null}
      </View>
    </Pressable>
  )
})
