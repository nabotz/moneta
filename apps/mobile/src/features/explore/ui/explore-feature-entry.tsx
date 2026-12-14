import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Animated, { useAnimatedScrollHandler, useSharedValue } from 'react-native-reanimated'
import { ShellUiBar, ShellUiIcon, ShellUiIconButton, ShellUiSection } from '@/features/shell/ui/shell-ui-icon-button'
import { ShellUiSheet } from '@/features/shell/ui/shell-ui-sheet'
import { usePressScale } from '@/features/shell/ui/shell-ui-action'
import type { CatalogItem } from '@moneta/shared'
import { useRouter, useFocusEffect } from 'expo-router'
import { memo, useCallback, useContext, useDeferredValue, useMemo, useState, useRef } from 'react'
import {
  type FlatList,
  BackHandler,
  Keyboard,
  type ListRenderItem,
  Pressable,
  RefreshControl,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native'

import { isMockApi } from '@/features/api/data-access/moneta-api'
import { Attribution } from '@/features/api/ui/attribution'
import { NETWORK_MESSAGE } from '@/features/api/util/present-error'
import { responseIsStale, useExploreCatalog, useExploreRefresh } from '@/features/explore/data-access/use-explore'
import { ExploreAccount, ExploreJarSummary } from '@/features/explore/ui/explore-jar-summary'
import { JarSummaryContext } from '@/features/jar-pulse/ui/jar-pulse-controller'
import { exploreNeedsAttribution } from '@/features/explore/util/explore-attribution'
import { ExploreHomeHighlights } from '@/features/explore/ui/explore-home-highlights'
import { ExploreUiNotice } from '@/features/explore/ui/explore-ui-atoms'
import { ExploreUiCompanyMark } from '@/features/explore/ui/explore-ui-company-mark'
import {
  buyabilityLabelForState,
  buyableState,
  createCatalogSearchIndex,
  EXPLORE_FILTERS,
  filterCatalog,
  type ExploreFilter,
} from '@/features/explore/util/catalog-filter'
import { exploreHighlights } from '@/features/explore/util/explore-highlights'
import { useDebouncedSearch } from '@/features/explore/util/search-debounce'
import { describeError, formatMoney, formatSignedWeekChange } from '@/features/explore/util/format'
import { useTheme } from '@/features/shell/data-access/use-theme'
import { ShellUiListSkeleton } from '@/features/shell/ui/shell-ui-list-skeleton'

import { typography } from '@/theme/typography'

const keyExtractor = (item: CatalogItem) => item.id

export function ExploreFeatureEntry() {
  const router = useRouter()
  const { foregroundColor, mutedColor } = useTheme()
  const jarSummary = useContext(JarSummaryContext)
  const [filter, setFilter] = useState<ExploreFilter>('stocks')
  const { top } = useSafeAreaInsets()
  const { fontScale, width } = useWindowDimensions()
  const [searching, setSearching] = useState(false)
  const [choosing, setChoosing] = useState(false)
  const list = useRef<FlatList<CatalogItem>>(null)
  const scroll = useSharedValue(0)
  const collapse = useAnimatedScrollHandler((event) => {
    scroll.value = Math.min(1, Math.max(0, event.contentOffset.y / 56))
  })
  const listFilter = useDeferredValue(filter)
  const [query, setQuery] = useState('')
  const closeSearch = useCallback(() => {
    Keyboard.dismiss()
    setQuery('')
    setSearching(false)
    list.current?.scrollToOffset({ offset: 0, animated: false })
    return true
  }, [])
  useFocusEffect(
    useCallback(() => {
      if (!searching) return
      const sub = BackHandler.addEventListener('hardwareBackPress', closeSearch)
      return () => sub.remove()
    }, [searching, closeSearch]),
  )
  const { data, dataUpdatedAt, error, isError, isPending, isRefetching, refetch } = useExploreCatalog()
  const refresh = useExploreRefresh()
  const items = data?.data
  const searchIndex = useMemo(() => createCatalogSearchIndex(items ?? []), [items])
  const searchQuery = useDebouncedSearch(query)
  const movers = useMemo(() => exploreHighlights(items ?? []), [items])
  const rows = useMemo(
    () => filterCatalog(items ?? [], { filter: listFilter, query: searchQuery }, searchIndex),
    [items, listFilter, searchIndex, searchQuery],
  )
  const isFiltered = searchQuery.trim().length > 0
  const showMovers = !searching && movers.length > 0
  const failure = isError ? describeError(error) : undefined
  const offline = failure?.message === NETWORK_MESSAGE
  const cachedTone = offline ? foregroundColor : undefined
  const cachedTime =
    dataUpdatedAt > 0
      ? new Date(dataUpdatedAt).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
      : undefined
  const openAsset = useCallback(
    (assetId: string) => router.push({ pathname: '/explore/[assetId]', params: { assetId } }),
    [router],
  )
  const renderItem = useCallback<ListRenderItem<CatalogItem>>(
    ({ item }) => <ExploreRow cachedTone={cachedTone} item={item} onOpen={openAsset} />,
    [cachedTone, openAsset],
  )

  const header = (
    <View>
      {!searching ? <ExploreJarSummary /> : null}
      {failure ? (
        <View
          className="mt-3 flex-row flex-wrap items-center gap-3 rounded-xl bg-default px-3 py-2"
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

      {showMovers ? <ExploreHomeHighlights movers={movers} cachedTone={cachedTone} onOpenAsset={openAsset} /> : null}

      <View className="mt-2">
        <ShellUiSection
          title={listFilter === 'stocks' ? 'Companies' : listFilter === 'etfs' ? 'Funds' : 'Commodities'}
          action={EXPLORE_FILTERS.find((f) => f.id === filter)?.label}
          onPress={() => {
            Keyboard.dismiss()
            setChoosing(true)
          }}
          dropdown
        />
      </View>
      {isPending ? (
        <View className="mt-3">
          <ShellUiListSkeleton label="Loading catalog" />
        </View>
      ) : null}
      {data ? (
        <View>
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
        </View>
      ) : null}
    </View>
  )

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: top }}>
      {searching ? (
        <View>
          <ShellUiBar title="Search" onBack={closeSearch} />
          <View className="mx-5 min-h-12 flex-row items-center gap-2 rounded-full bg-moneta-panel pl-4">
            <ShellUiIcon name="search" color={mutedColor} />
            <TextInput
              autoFocus
              accessibilityLabel="Search by name or ticker"
              autoCapitalize="none"
              autoCorrect={false}
              className="min-h-12 flex-1 text-foreground"
              onChangeText={(v) => {
                list.current?.scrollToOffset({ offset: 0, animated: false })
                setQuery(v)
              }}
              placeholder={width / fontScale < 300 ? 'Search' : 'Search companies'}
              placeholderTextColor={mutedColor}
              returnKeyType="search"
              style={typography.body}
              value={query}
            />
            {query.length ? (
              <ShellUiIconButton name="close" variant="plain" label="Clear search" onPress={() => setQuery('')} />
            ) : null}
          </View>
        </View>
      ) : (
        <ExploreAccount
          scroll={scroll}
          onSearch={() => {
            list.current?.scrollToOffset({ offset: 0, animated: false })
            router.push('/explore/search')
          }}
        />
      )}
      <Animated.FlatList
        ref={list}
        onScroll={collapse}
        scrollEventThrottle={16}
        ListHeaderComponent={header}
        ListEmptyComponent={
          data ? (
            <View className="py-2">
              {isFiltered ? (
                <ExploreUiNotice title="No match">No asset matches “{query.trim()}” in this list.</ExploreUiNotice>
              ) : (
                <ExploreUiNotice title="Nothing listed here yet">
                  This filter has no assets yet. Pull down to refresh.
                </ExploreUiNotice>
              )}
            </View>
          ) : undefined
        }
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 4 }}
        data={rows}
        style={{ flex: 1 }}
        initialNumToRender={12}
        keyExtractor={keyExtractor}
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
      {exploreNeedsAttribution({
        hasCatalogData: Boolean(data),
        hasJarValuation: Boolean(jarSummary) && !searching,
      }) ? (
        <Attribution />
      ) : null}
      <ShellUiSheet title="Choose a market" visible={choosing} onClose={() => setChoosing(false)}>
        {EXPLORE_FILTERS.map((option) => (
          <Pressable
            key={option.id}
            accessibilityRole="radio"
            accessibilityState={{ checked: option.id === filter }}
            onPress={() => {
              setFilter(option.id)
              setChoosing(false)
            }}
            className="min-h-14 flex-row items-center justify-between rounded-xl active:bg-moneta-elevated"
          >
            <Text style={typography.ticker} className="text-foreground">
              {option.label}
            </Text>
            {option.id === filter ? <ShellUiIcon name="check" size={22} /> : null}
          </Pressable>
        ))}
      </ShellUiSheet>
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
  const { width, fontScale } = useWindowDimensions()
  const motion = usePressScale(0.92)
  const stack = width / fontScale < 300
  const { quote } = item
  const state = buyableState(item)
  const availability = buyabilityLabelForState(state)
  const price = quote && quote.price > 0 ? formatMoney(quote.price, quote.currency) : 'Price unavailable'
  const change = Number((quote?.change7d ?? 0).toFixed(1))
  const changeLabel = quote ? formatSignedWeekChange(quote.change7d) : undefined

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
      className="min-h-14 flex-row items-center gap-3 py-1.5 active:bg-moneta-panel"
      style={{ borderRadius: 14 }}
      onPressIn={motion.pressIn}
      onPressOut={motion.pressOut}
      onPress={() => onOpen(item.id)}
    >
      <Animated.View style={motion.style}>
        <ExploreUiCompanyMark logoPath={item.logoPath} symbol={item.symbol} size={29} tile={37} />
      </Animated.View>
      <View className="flex-1">
        <View className={stack ? 'gap-1' : 'flex-row flex-wrap items-baseline justify-between gap-x-3'}>
          <View className={stack ? 'gap-0.5' : 'min-w-24 flex-1 gap-0.5'}>
            <Text className="text-foreground" style={[typography.ticker, cachedText]}>
              {item.symbol}
            </Text>
            <Text className="text-moneta-secondary" style={[typography.caption, cachedText]}>
              {item.name}
            </Text>
          </View>
          <View className="shrink gap-0.5" style={{ alignItems: stack ? 'flex-start' : 'flex-end' }}>
            <Text className="text-foreground" style={[typography.ticker, typography.amount, cachedText]}>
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
