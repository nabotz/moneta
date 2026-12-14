import type { CatalogItem } from '@moneta/shared'
import { useRouter } from 'expo-router'
import { memo, type ComponentRef, useCallback, useMemo, useRef, useState } from 'react'
import { FlatList, Keyboard, Pressable, RefreshControl, Text, TextInput, useWindowDimensions, View } from 'react-native'
import Animated, { Easing, FadeInRight } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useCSSVariable } from 'uniwind'

import { isMockApi } from '@/features/api/data-access/moneta-api'
import { Attribution } from '@/features/api/ui/attribution'
import { ShellUiAction } from '@/features/shell/ui/shell-ui-action'
import { ShellUiListSkeleton } from '@/features/shell/ui/shell-ui-list-skeleton'
import { typography } from '@/theme/typography'

import { responseIsStale, useExploreCatalog } from '../data-access/use-explore'
import {
  createCatalogSearchIndex,
  EXPLORE_FILTERS,
  buyabilityLabel,
  buyableState,
  filterCatalog,
  type ExploreFilter,
} from '../util/catalog-filter'
import { useDebouncedSearch } from '../util/search-debounce'
import { describeError, formatMoney, formatSignedWeekChange } from '../util/format'
import { DiscoveryIcon, DiscoveryTool } from './discovery-controls'
import { DiscoveryMark, useMarkOrigin } from './discovery-mark'
import { DiscoverySegments } from './discovery-segments'

const searchKeyExtractor = (item: CatalogItem) => item.id

const push = FadeInRight.withInitialValues({ opacity: 0.22, transform: [{ translateX: 16 }] })
  .duration(220)
  .easing(Easing.bezier(0.2, 0, 0, 1))

export function ExploreSearch() {
  const router = useRouter()
  const input = useRef<ComponentRef<typeof TextInput>>(null)
  const { top } = useSafeAreaInsets()
  const secondary = useCSSVariable('--moneta-secondary') as string
  const { width, fontScale } = useWindowDimensions()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<ExploreFilter>('stocks')
  const { data, isPending, isError, error, isRefetching, refetch, fetchStatus } = useExploreCatalog()
  const items = data?.data
  const searchIndex = useMemo(() => createCatalogSearchIndex(items ?? []), [items])
  const searchQuery = useDebouncedSearch(query)
  const rows = useMemo(
    () => filterCatalog(items ?? [], { filter, query: searchQuery }, searchIndex),
    [filter, items, searchIndex, searchQuery],
  )
  const failure = isError ? describeError(error) : undefined
  const cached = responseIsStale(data?.meta) || isError || fetchStatus === 'paused'
  const clear = () => {
    setQuery('')
    input.current?.focus()
  }
  const suggestion = data?.data.find((item) => item.id === 'apple' && filter === 'stocks')
  const renderRow = useCallback(({ item }: { item: CatalogItem }) => <SearchRow item={item} />, [])
  return (
    <Animated.View entering={push} style={{ flex: 1, paddingTop: top }} className="bg-background px-5">
      <View className="mb-3 flex-row items-center" style={{ minHeight: 58, marginHorizontal: -4 }}>
        <DiscoveryTool
          name="back"
          label="Back"
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/explore'))}
        />
        <Text
          accessibilityRole="header"
          className="flex-1 text-center text-foreground"
          style={[typography.section, { fontSize: 18, marginRight: 44 }]}
        >
          Search
        </Text>
      </View>
      <View
        className="mb-3 flex-row items-center gap-2 bg-moneta-panel pl-4"
        style={{ minHeight: 50, borderRadius: 22 }}
      >
        <DiscoveryIcon name="search" size={21} />
        <TextInput
          ref={input}
          autoFocus
          autoCapitalize="none"
          autoCorrect={false}
          accessibilityLabel="Search by name or ticker"
          className="min-h-12 flex-1 text-foreground"
          placeholder={width / fontScale < 290 ? 'Search' : 'Search companies and funds'}
          placeholderTextColor={secondary}
          style={typography.body}
          value={query}
          onChangeText={setQuery}
          returnKeyType="search"
        />
        {query.length > 0 && (
          <Pressable
            className="size-11 items-center justify-center"
            accessibilityLabel="Clear search"
            accessibilityRole="button"
            onPress={clear}
          >
            <DiscoveryIcon name="close" />
          </Pressable>
        )}
      </View>
      <DiscoverySegments<ExploreFilter> active={filter} onChange={setFilter} options={EXPLORE_FILTERS} />
      <FlatList
        className="mt-2 flex-1"
        key={filter}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        data={rows}
        keyExtractor={searchKeyExtractor}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} />}
        ListHeaderComponent={
          <>
            {isPending && <ShellUiListSkeleton label="Loading catalog" />}
            {failure && (
              <Text accessibilityLiveRegion="polite" style={typography.body} className="text-foreground">
                {failure.message}
              </Text>
            )}
            {cached && data && (
              <Text style={typography.label} className="text-moneta-secondary">
                Showing the last saved prices.
              </Text>
            )}
            {failure?.canRetry && (
              <ShellUiAction primary={false} label="Retry catalog" onPress={() => void refetch()} />
            )}
          </>
        }
        renderItem={renderRow}
        ListEmptyComponent={
          data ? (
            <View className="items-center gap-3 py-8">
              <DiscoveryIcon name="search" size={36} />
              <Text className="text-center text-foreground" style={typography.title}>
                {searchQuery.trim() ? `No matches for “${searchQuery.trim()}”` : 'Nothing listed here yet'}
              </Text>
              <Text className="text-center text-moneta-secondary" style={typography.body}>
                Check the spelling or try a ticker.
              </Text>
              <ShellUiAction
                primary={false}
                label={suggestion ? `Search for ${suggestion.name}` : 'Clear search'}
                onPress={suggestion ? () => setQuery(suggestion.name) : clear}
              />
            </View>
          ) : undefined
        }
        ListFooterComponent={data && rows.length < 6 ? <SearchCredit /> : undefined}
      />
      {data && rows.length >= 6 && <SearchCredit />}
    </Animated.View>
  )
}
function SearchCredit() {
  return (
    <View className="items-center">
      <View>
        <Attribution />
      </View>
      {isMockApi && (
        <Text className="text-moneta-secondary" style={typography.caption}>
          Sample market data
        </Text>
      )}
    </View>
  )
}

const SearchRow = memo(function SearchRow({ item }: { item: CatalogItem }) {
  const router = useRouter()
  const { width, fontScale } = useWindowDimensions()
  const stacked = width / fontScale < 305
  const mark = useMarkOrigin(item.id)
  const { quote } = item
  const available = buyableState(item) === 'buyable'
  const change = quote && Number(quote.change7d.toFixed(1))
  return (
    <Pressable
      accessibilityRole="button"
      className="flex-row items-center gap-3 border-b border-border py-3 active:bg-moneta-panel"
      style={{ minHeight: 62 }}
      onPressIn={mark.remember}
      onPress={() => {
        Keyboard.dismiss()
        router.push({ pathname: '/explore/[assetId]', params: { assetId: item.id } })
      }}
    >
      <DiscoveryMark sourceRef={mark.ref} size={40} symbol={item.symbol} logoPath={item.logoPath} />
      <View className={stacked ? 'flex-1 gap-1' : 'flex-1 flex-row flex-wrap items-center justify-between gap-3'}>
        <View className={stacked ? 'gap-0.5' : 'min-w-24 flex-1 gap-0.5'}>
          <Text className="text-foreground" style={typography.ticker}>
            {item.name}
          </Text>
          <Text className="text-moneta-secondary" style={typography.caption}>
            {item.symbol}
          </Text>
          {!available && (
            <Text className="text-moneta-secondary" style={typography.caption}>
              {buyabilityLabel(item)}
            </Text>
          )}
          {item.leveraged && (
            <Text className="text-moneta-secondary" style={typography.caption}>
              Leveraged fund
            </Text>
          )}
        </View>
        <View className={stacked ? 'gap-0.5' : 'shrink items-end gap-0.5'}>
          <Text className="text-foreground" style={[typography.ticker, typography.amount]}>
            {quote && quote.price > 0 ? formatMoney(quote.price, quote.currency) : 'Price unavailable'}
          </Text>
          {quote && (
            <Text
              accessibilityLabel={formatSignedWeekChange(quote.change7d) + ' over 7 days'}
              style={[typography.label, typography.amount]}
              className={!change ? 'text-moneta-secondary' : change > 0 ? 'text-moneta-up' : 'text-moneta-down'}
            >
              {formatSignedWeekChange(quote.change7d)}
            </Text>
          )}
        </View>
      </View>
    </Pressable>
  )
})
