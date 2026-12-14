import type { AssetDetail, CatalogItem, ChartRange, EtfProfile } from '@moneta/shared'
import { Stack, useRouter } from 'expo-router'
import { Button } from 'heroui-native/button'
import { useMemo, useState } from 'react'
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native'
import { useReducedMotion } from 'react-native-reanimated'

import { Attribution } from '@/features/api/ui/attribution'
import { isMockApi } from '@/features/api/data-access/moneta-api'
import {
  useExploreAsset,
  useExploreCatalog,
  useExploreEtf,
  useExploreRefresh,
  responseIsStale,
} from '@/features/explore/data-access/use-explore'
import { buyableState } from '@/features/explore/util/catalog-filter'
import { chartChange, chartWithQuote } from '@/features/explore/util/chart'
import {
  LEVERAGED_ETF_WARNING,
  fundFacts,
  isLeveraged,
  sortedHoldings,
  sortedSectors,
} from '@/features/explore/util/etf'
import {
  describeError,
  formatIsoDate,
  formatMoney,
  formatPercentChange,
  formatSourceAge,
} from '@/features/explore/util/format'
import { sourcedInsights } from '@/features/explore/util/insights'
import { ExploreUiChart } from '@/features/explore/ui/explore-ui-chart'
import { ExploreUiCompanyMark } from '@/features/explore/ui/explore-ui-company-mark'
import {
  ExploreUiChange,
  ExploreUiFact,
  ExploreUiNotice,
  ExploreUiWeightBar,
} from '@/features/explore/ui/explore-ui-atoms'
import { ShellUiPinTag } from '@/features/shell/ui/shell-ui-pin-tag'
import { ShellUiListSkeleton } from '@/features/shell/ui/shell-ui-list-skeleton'
import { ShellUiAction } from '@/features/shell/ui/shell-ui-action'
import { ShellUiSegmentedControl } from '@/features/shell/ui/shell-ui-segmented-control'
import { ellipsify } from '@/features/wallet/util/ellipsify'
import { typography } from '@/theme/typography'

const RANGES: readonly { id: ChartRange; label: string }[] = [
  { id: '7d', label: '1W' },
  { id: '30d', label: '1M' },
  { id: '1y', label: '1Y' },
]

/**
 * `/explore/[assetId]`. Reusable from Scan (T5) because it takes the catalog id as the only input and
 * reads everything else through the proxy hooks.
 */
export function ExploreAssetScreen({ assetId }: { assetId: string }) {
  const router = useRouter()
  const reduceMotion = useReducedMotion()
  const [range, setRange] = useState<ChartRange>('7d')
  const catalog = useExploreCatalog()
  const { detail, entry, isUnknownAsset } = useExploreAsset(assetId, range, catalog.index)
  const refresh = useExploreRefresh(assetId)

  const isEtf = (entry?.type ?? detail.data?.data.type) === 'etf'
  const embeddedProfile = detail.data?.data.etf
  const etf = useExploreEtf(assetId, isEtf, embeddedProfile)
  const profile = etf.profile
  const data = detail.data?.meta
  const leverage = isLeveraged(entry, profile)

  const holdings = useMemo(() => (profile ? sortedHoldings(profile, catalog.index) : []), [catalog.index, profile])
  const sectors = useMemo(() => (profile ? sortedSectors(profile) : []), [profile])
  const facts = useMemo(() => (profile ? fundFacts(profile) : undefined), [profile])
  const insights = useMemo(() => sourcedInsights(detail.data?.data.whyItMoved), [detail.data])

  if (catalog.isPending) {
    return (
      <View className="flex-1 bg-background px-4 pt-4">
        <ShellUiListSkeleton label="Loading asset" showTotal />
      </View>
    )
  }

  if (catalog.isError && !catalog.data && !detail.data) {
    return (
      <ScrollView className="flex-1 bg-background" contentContainerClassName="gap-4 px-4 py-4">
        <ExploreUiNotice title="The catalog did not load">{describeError(catalog.error).message}</ExploreUiNotice>
        <Button className="min-h-12 rounded-xl" variant="outline" onPress={() => void catalog.refetch()}>
          Try again
        </Button>
      </ScrollView>
    )
  }

  if (isUnknownAsset) {
    return (
      <ScrollView className="flex-1 bg-background" contentContainerClassName="gap-4 px-4 py-4">
        <ExploreUiNotice title="No asset with that id">
          The link points to “{assetId}”, which is not in the Moneta catalog.
        </ExploreUiNotice>
        <Button className="min-h-12 rounded-xl" variant="outline" onPress={() => router.back()}>
          Back to Explore
        </Button>
      </ScrollView>
    )
  }

  const header = entry ?? detail.data?.data
  const quote = detail.data ? detail.data.data.quote : (header?.quote ?? null)
  const title = detail.data?.data.name ?? header?.name ?? assetId
  const symbol = detail.data?.data.symbol ?? header?.symbol ?? assetId
  const state = header ? buyableState({ ...header, quote }) : 'no-listing'
  const canBuy = state === 'buyable'
  const chart = detail.data?.data.chart
  const chartPoints = chart ? chartWithQuote(chart.points, quote) : []
  const rangeChange = chart && (!quote || chart.range !== '7d') ? chartChange(chartPoints) : undefined

  return (
    <View className="flex-1 bg-background">
      <Stack.Screen options={{ title: symbol }} />
      <ScrollView
        contentContainerClassName="gap-6 px-4 pb-10 pt-3"
        refreshControl={
          <RefreshControl
            accessibilityLabel="Refresh this asset"
            onRefresh={() => void refresh()}
            refreshing={detail.isRefetching || catalog.isRefetching}
          />
        }
      >
        <View className="gap-2">
          <View className="flex-row items-center gap-3">
            <ExploreUiCompanyMark logoPath={detail.data?.data.logoPath ?? header?.logoPath} size={48} symbol={symbol} />
            <View className="flex-1 items-start gap-1">
              <Text className="text-foreground" style={typography.screenTitle}>
                {title}
              </Text>
              <ShellUiPinTag animate={!reduceMotion} text={symbol} />
            </View>
          </View>
          {quote ? (
            <>
              <Text
                className="text-foreground"
                maxFontSizeMultiplier={1.6}
                style={[typography.hero, typography.amount]}
              >
                {formatMoney(quote.price, quote.currency)}
              </Text>
              <ExploreUiChange caption="over the last 7 days" change={quote.change7d} />
              <Text className="text-muted" style={typography.caption}>
                Token market price on Solana. It can differ from the share price on a stock exchange.
              </Text>
            </>
          ) : (
            <ExploreUiNotice title="No price right now">
              Moneta has no current token price for this asset, so it shows no buy action.
            </ExploreUiNotice>
          )}
          {isMockApi ? (
            <Text className="text-muted" style={typography.caption}>
              Sample market data
            </Text>
          ) : null}
          {responseIsStale(data) ? (
            <Text className="text-muted" style={typography.caption}>
              Showing the last saved prices. The market source did not answer just now.
            </Text>
          ) : null}
        </View>

        <View className="gap-3">
          <ShellUiSegmentedControl active={range} onChange={setRange} options={RANGES} pill />
          {detail.isPending ? <ShellUiListSkeleton label="Loading chart" /> : null}
          {detail.isError ? (
            <View className="gap-2">
              <Text className="text-foreground" style={typography.body}>
                {describeError(detail.error).message}
              </Text>
              <Pressable
                accessibilityRole="button"
                className="min-h-11 justify-center"
                onPress={() => void detail.refetch()}
              >
                <Text className="text-foreground underline" style={typography.strong}>
                  Try again
                </Text>
              </Pressable>
            </View>
          ) : null}
          {detail.data ? (
            <>
              <ExploreUiChart
                label={RANGES.find((option) => option.id === detail.data.data.chart.range)?.label ?? 'Chart'}
                points={chartPoints}
              />
              {rangeChange === undefined ? null : (
                <ExploreUiChange caption={`over the last ${detail.data.data.chart.range}`} change={rangeChange} />
              )}
            </>
          ) : null}
        </View>

        {insights.length ? (
          <View className="gap-3 border-t border-border pt-4">
            <Text className="text-foreground" style={typography.title}>
              Why it moved
            </Text>
            {insights.map((insight) => (
              <View key={`${insight.title}-${insight.postedAt}`} className="gap-1">
                <Text className="text-foreground" style={typography.strong}>
                  {insight.title}
                </Text>
                {insight.summary ? (
                  <Text className="text-muted" style={typography.body}>
                    {insight.summary}
                  </Text>
                ) : null}
                <Text className="text-muted" style={typography.caption}>
                  {formatSourceAge(insight.postedAt)}
                </Text>
              </View>
            ))}
          </View>
        ) : null}

        {isEtf ? (
          <EtfSection
            entry={header}
            error={etf.isError ? describeError(etf.error) : undefined}
            facts={facts}
            holdings={holdings}
            isMissing={etf.isProfileMissing}
            isPending={etf.isPending && !profile}
            isStale={responseIsStale(etf.data?.meta)}
            leverage={leverage}
            onRetry={() => void etf.refetch()}
            profile={profile}
            sectors={sectors}
          />
        ) : null}

        <TokenFacts detail={detail.data?.data} />

        <Attribution />
      </ScrollView>

      <View className="gap-1 border-t border-border bg-background px-4 py-3">
        <ShellUiAction
          disabled={!canBuy}
          gold={canBuy}
          label={canBuy ? `Buy $5 of ${title}` : 'Buying is not open for this asset'}
          onPress={() => router.push({ pathname: '/buy', params: { assetId, amountCents: '500' } })}
        />
        {canBuy ? (
          <ShellUiAction
            label="Add to Jar"
            onPress={() => router.navigate({ pathname: '/jar', params: { addAsset: assetId } })}
            primary={false}
          />
        ) : null}
        {!canBuy ? (
          <Text className="pt-2 text-muted" style={typography.caption}>
            Buying opens only when the Solana listing has a live price and enough liquidity.
          </Text>
        ) : null}
      </View>
    </View>
  )
}

function EtfSection({
  entry,
  error,
  facts,
  holdings,
  isMissing,
  isPending,
  isStale,
  leverage,
  onRetry,
  profile,
  sectors,
}: {
  entry?: CatalogItem
  error?: { message: string; canRetry: boolean }
  facts?: ReturnType<typeof fundFacts>
  holdings: ReturnType<typeof sortedHoldings>
  isMissing: boolean
  isPending: boolean
  isStale: boolean
  leverage: boolean
  onRetry: () => void
  profile?: EtfProfile
  sectors: ReturnType<typeof sortedSectors>
}) {
  return (
    <View className="gap-3 border-t border-border pt-4">
      <Text className="text-foreground" style={typography.title}>
        Fund overview
      </Text>

      {leverage ? (
        <ExploreUiNotice title="Leveraged fund" tone="warning">
          {LEVERAGED_ETF_WARNING}
        </ExploreUiNotice>
      ) : null}

      {isPending ? <ShellUiListSkeleton label="Loading fund details" /> : null}

      {isMissing || error ? (
        <View className="gap-2">
          <Text className="text-foreground" style={typography.body}>
            Moneta has no fund profile for {entry?.symbol ?? 'this fund'} yet, so holdings, sectors and fees are not
            shown. The price above is still the live token price.
          </Text>
          {error ? (
            <Text className="text-muted" style={typography.caption}>
              {error.message}
            </Text>
          ) : null}
          {error?.canRetry === false ? null : (
            <Pressable accessibilityRole="button" className="min-h-11 justify-center" onPress={onRetry}>
              <Text className="text-foreground underline" style={typography.strong}>
                Try again
              </Text>
            </Pressable>
          )}
        </View>
      ) : null}

      {profile ? (
        <>
          {isStale ? (
            <Text className="text-muted" style={typography.caption}>
              Showing the last saved fund data.
            </Text>
          ) : null}
          <View className="gap-2">
            <ExploreUiFact label="Expense ratio" tabular value={facts?.expenseRatio ?? 'Not available'} />
            {facts?.dividendYield ? <ExploreUiFact label="Dividend yield" tabular value={facts.dividendYield} /> : null}
            {facts?.netAssets ? <ExploreUiFact label="Net assets" tabular value={facts.netAssets} /> : null}
            <ExploreUiFact label="Fund data date" tabular value={formatIsoDate(profile.updatedAt)} />
            {facts?.topHoldingsShare ? (
              <ExploreUiFact label="Share in listed holdings" tabular value={facts.topHoldingsShare} />
            ) : null}
          </View>

          {sectors.length ? (
            <View className="gap-3 pt-2">
              <Text className="text-foreground" style={typography.strong}>
                Sector allocation
              </Text>
              {sectors.map((sector) => (
                <View key={sector.sector} className="gap-1">
                  <View className="flex-row flex-wrap items-baseline justify-between gap-x-3">
                    <Text className="flex-shrink text-foreground" style={typography.body}>
                      {sector.sector}
                    </Text>
                    <Text className="text-muted" style={[typography.body, typography.amount]}>
                      {sector.weightLabel}
                    </Text>
                  </View>
                  <ExploreUiWeightBar fraction={sector.weight} label={`${sector.sector}, ${sector.weightLabel}`} />
                </View>
              ))}
            </View>
          ) : null}

          <View className="gap-3 pt-2">
            <Text className="text-foreground" style={typography.strong}>
              Largest holdings
            </Text>
            {holdings.slice(0, 10).map((holding) => (
              <View key={`${holding.symbol}-${holding.name}`} className="gap-1">
                <View className="flex-row flex-wrap items-baseline justify-between gap-x-3">
                  <Text className="flex-shrink text-foreground" style={typography.body}>
                    {holding.name}
                  </Text>
                  <Text className="text-muted" style={[typography.body, typography.amount]}>
                    {holding.weightLabel}
                  </Text>
                </View>
                <ExploreUiWeightBar fraction={holding.weight} label={`${holding.symbol}, ${holding.weightLabel}`} />
                <Text className="text-muted" style={typography.caption}>
                  {holding.symbol} {holding.statusLabel}
                </Text>
              </View>
            ))}
          </View>
        </>
      ) : null}
    </View>
  )
}

function TokenFacts({ detail }: { detail?: AssetDetail }) {
  const entry = detail
  if (!entry) return null
  return (
    <View className="gap-2 border-t border-border pt-4">
      <Text className="text-foreground" style={typography.title}>
        About this token
      </Text>
      {entry.solana ? (
        <>
          <ExploreUiFact label="Issuer" value={entry.solana.issuer} />
          <ExploreUiFact
            label="Token program"
            value={entry.solana.tokenProgram === 'token-2022' ? 'Token-2022' : 'SPL Token'}
          />
          <ExploreUiFact label="Decimals" tabular value={String(entry.solana.decimals)} />
          <ExploreUiFact label="Mint" value={ellipsify(entry.solana.mint, 8)} />
          <ExploreUiFact label="DEX liquidity" tabular value={formatMoney(entry.solana.liquidityUsd, 'usd', 0)} />
        </>
      ) : (
        <Text className="text-muted" style={typography.body}>
          No Solana listing is available for this asset yet.
        </Text>
      )}
      {entry.holdersOnchain !== undefined ? (
        <ExploreUiFact
          label="Holders on Solana"
          tabular
          value={new Intl.NumberFormat('en-US').format(entry.holdersOnchain)}
        />
      ) : null}
      <ExploreUiFact
        label="Issuer can freeze or pause"
        value={entry.risk.freezable || entry.risk.pausable ? 'Yes' : 'No'}
      />
      <Text className="text-muted" style={typography.body}>
        {entry.risk.note}
      </Text>
      {entry.sector ? <ExploreUiFact label="Sector" value={entry.sector} /> : null}
      {entry.quote ? (
        <ExploreUiFact label="24-hour change" tabular value={formatPercentChange(entry.quote.change24h)} />
      ) : null}
      {entry.quote ? (
        <ExploreUiFact label="Quote updated" tabular value={formatIsoDate(entry.quote.updatedAt)} />
      ) : null}
    </View>
  )
}
