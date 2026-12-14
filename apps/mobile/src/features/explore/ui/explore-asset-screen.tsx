import type { AssetDetail, CatalogItem, ChartRange, EtfProfile } from '@moneta/shared'
import { useRouter } from 'expo-router'
import { useMemo, useState } from 'react'
import { Pressable, RefreshControl, ScrollView, Text, useWindowDimensions, View } from 'react-native'
import Animated, { Easing, FadeInRight } from 'react-native-reanimated'
import { SafeAreaView } from 'react-native-safe-area-context'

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
import { chartChange } from '@/features/explore/util/chart'
import { priceSamples, priceSummary, type PriceSample } from '@/features/explore/util/chart-scrub'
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
import { ExploreUiChart, sampleTime } from '@/features/explore/ui/explore-ui-chart'
import { ExploreUiFact, ExploreUiNotice, ExploreUiWeightBar } from '@/features/explore/ui/explore-ui-atoms'
import { ShellUiListSkeleton } from '@/features/shell/ui/shell-ui-list-skeleton'
import { ShellUiAction } from '@/features/shell/ui/shell-ui-action'
import { ShellUiMoney } from '@/features/shell/ui/shell-ui-money'
import { ellipsify } from '@/features/wallet/util/ellipsify'
import { typography } from '@/theme/typography'
import { DiscoveryTool, PanelLight } from './discovery-controls'
import { DiscoveryMark } from './discovery-mark'
import { DiscoverySegments } from './discovery-segments'

const ranges = [
  { id: '7d', label: '1W' },
  { id: '30d', label: '1M' },
  { id: '1y', label: '1Y' },
] as const
const rangeCopy = { '7d': 'Past 7 days', '30d': 'Past 30 days', '1y': 'Past year' } as const
const summaryCopy = { '7d': '7-day', '30d': '30-day', '1y': 'One-year' } as const
const enter = FadeInRight.withInitialValues({ opacity: 0.22, transform: [{ translateX: 16 }] })
  .duration(220)
  .easing(Easing.bezier(0.2, 0, 0, 1))

export function ExploreAssetScreen({ assetId }: { assetId: string }) {
  const router = useRouter()
  const { width, fontScale } = useWindowDimensions()
  const compact = width / fontScale < 315
  const [range, setRange] = useState<ChartRange>('7d')
  const [sample, setSample] = useState<{ history: readonly PriceSample[]; point?: PriceSample }>()
  const catalog = useExploreCatalog()
  const { detail, entry, isUnknownAsset } = useExploreAsset(assetId, range, catalog.index)
  const refresh = useExploreRefresh(assetId)
  const asset = detail.data?.data
  const header = entry ?? asset
  const isEtf = header?.type === 'etf'
  const etf = useExploreEtf(assetId, isEtf, asset?.etf)
  const profile = etf.profile
  const leverage = isLeveraged(header, profile)
  const holdings = useMemo(() => (profile ? sortedHoldings(profile, catalog.index) : []), [profile, catalog.index])
  const sectors = useMemo(() => (profile ? sortedSectors(profile) : []), [profile])
  const facts = useMemo(() => (profile ? fundFacts(profile) : undefined), [profile])
  const insights = useMemo(() => sourcedInsights(asset?.whyItMoved), [asset?.whyItMoved])
  const chart = asset?.chart
  const history = useMemo(() => priceSamples(chart?.range === range ? chart.points : []), [chart, range])
  const summary = priceSummary(history)
  const focused = sample?.history === history ? sample.point : undefined

  const catalogQuote = entry?.quote ?? null
  const detailQuote = asset?.quote ?? null
  const quote =
    asset && (!detailQuote || !catalogQuote || Date.parse(detailQuote.updatedAt) >= Date.parse(catalogQuote.updatedAt))
      ? detailQuote
      : catalogQuote
  const currentPrice = quote && quote.price > 0 ? quote.price : undefined
  const currency = quote?.currency ?? 'usd'
  const price = focused?.p ?? currentPrice
  const change = range === '7d' ? quote?.change7d : chartChange(history)
  const stale =
    responseIsStale(detail.data?.meta) ||
    (!asset && responseIsStale(catalog.data?.meta)) ||
    detail.fetchStatus === 'paused'
  const canBuy = !!header && !stale && buyableState({ ...header, quote }) === 'buyable'
  const title = header?.name ?? assetId
  const symbol = header?.symbol ?? assetId
  const detailError = detail.isError && !(isMockApi && header) ? describeError(detail.error) : undefined
  const back = () => (router.canGoBack() ? router.back() : router.replace('/explore'))
  const controls = (
    <View
      className="flex-row items-center justify-between"
      style={{ height: 58, marginHorizontal: -4, marginBottom: 6 }}
    >
      <DiscoveryTool name="back" label="Back" onPress={back} />
      {canBuy && (
        <DiscoveryTool
          name="plus"
          label="Add to Jar"
          onPress={() => router.navigate({ pathname: '/jar', params: { addAsset: assetId } })}
        />
      )}
    </View>
  )

  if (!header || isUnknownAsset) {
    return (
      <SafeAreaView className="flex-1 bg-background px-5">
        {controls}
        {catalog.isPending || detail.isPending ? (
          <ShellUiListSkeleton label="Loading asset" showTotal />
        ) : (
          <ExploreUiNotice title={isUnknownAsset ? 'Asset unavailable' : 'The catalog did not load'}>
            {isUnknownAsset
              ? 'Open an asset from Explore to see its market details.'
              : describeError(catalog.error ?? detail.error).message}
          </ExploreUiNotice>
        )}
        {catalog.isError && <ShellUiAction label="Try again" primary={false} onPress={() => void refresh()} />}
      </SafeAreaView>
    )
  }
  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top', 'bottom']}>
      <Animated.View entering={enter} className="flex-1">
        <ScrollView
          contentContainerClassName="px-5 pb-4"
          refreshControl={
            <RefreshControl refreshing={detail.isRefetching || catalog.isRefetching} onRefresh={() => void refresh()} />
          }
        >
          {controls}
          <View className="mb-3 gap-0.5">
            <Text accessibilityRole="header" className="text-foreground" style={typography.ticker}>
              {symbol}
            </Text>
            <Text className="text-moneta-secondary" style={typography.caption}>
              {title}
            </Text>
          </View>
          <View className="mb-3.5 flex-row items-center justify-between gap-2">
            <View className="flex-1">
              {price === undefined ? (
                <Text className="text-foreground" style={typography.title}>
                  Price unavailable
                </Text>
              ) : (
                <ShellUiMoney
                  style={[
                    typography.hero,
                    { fontSize: compact ? 27 : 35, lineHeight: compact ? 34 : 41, fontWeight: '700' },
                  ]}
                  value={formatMoney(price, currency)}
                />
              )}
              <View className="mt-1 flex-row flex-wrap items-baseline gap-x-1.5">
                {focused ? (
                  <Text style={typography.label} className="text-moneta-secondary">
                    {sampleTime(focused.t)}
                  </Text>
                ) : change === undefined ? null : (
                  <>
                    <Text
                      style={[typography.label, typography.amount, { fontSize: 14 }]}
                      className={
                        change > 0 ? 'text-moneta-up' : change < 0 ? 'text-moneta-down' : 'text-moneta-secondary'
                      }
                    >
                      {change < 0 ? '−' : change > 0 ? '+' : ''}
                      {formatPercentChange(change)}
                    </Text>
                    <Text style={typography.label} className="text-moneta-secondary">
                      {rangeCopy[range]}
                    </Text>
                  </>
                )}
              </View>
            </View>
            <View
              className="items-center justify-center bg-moneta-panel"
              style={{ width: 52, height: 52, borderRadius: 13 }}
            >
              <DiscoveryMark
                arrivalId={assetId}
                logoPath={asset?.logoPath ?? header.logoPath}
                size={38}
                symbol={symbol}
              />
            </View>
          </View>
          {(!isEtf || asset || detail.isPending) && (
            <View className="mb-3 gap-4">
              <DiscoverySegments<ChartRange>
                active={range}
                options={ranges}
                onChange={(value) => {
                  setSample(undefined)
                  setRange(value)
                }}
                period
              />
              {detail.isPending ? (
                <ShellUiListSkeleton label="Loading price history" />
              ) : (
                <ExploreUiChart
                  key={`${range}:${detail.dataUpdatedAt}`}
                  currency={currency}
                  label={symbol}
                  points={history}
                  onSample={(point) => setSample({ history, point })}
                />
              )}
              {summary && (
                <>
                  <Text accessibilityRole="header" className="text-foreground" style={typography.section}>
                    {summaryCopy[range]} token prices
                  </Text>
                  <View className="overflow-hidden bg-moneta-panel px-3.5 py-1.5" style={{ borderRadius: 22 }}>
                    <PanelLight />
                    <View className={compact ? 'gap-y-1' : 'flex-row flex-wrap gap-x-4'}>
                      {(
                        [
                          ['First', summary.first],
                          ['High', summary.high],
                          ['Last', summary.last],
                          ['Low', summary.low],
                        ] as const
                      ).map(([label, value]) => (
                        <View
                          key={label}
                          className="min-h-[34px] flex-row flex-wrap items-center justify-between gap-x-2"
                          style={{ width: compact ? '100%' : '47%' }}
                        >
                          <Text className="text-moneta-secondary" style={typography.label}>
                            {label}
                          </Text>
                          <Text className="text-foreground" style={[typography.strong, typography.amount]}>
                            {formatMoney(value, currency)}
                          </Text>
                        </View>
                      ))}
                    </View>
                  </View>
                </>
              )}
            </View>
          )}
          <Text className="mb-2 text-moneta-secondary" style={typography.label}>
            {header.type === 'stock'
              ? 'Token price on Solana. The exchange share price can differ.'
              : 'Token price on Solana.'}
          </Text>
          {stale && (
            <Text className="mb-2 text-moneta-secondary" style={typography.body}>
              Showing the last saved prices.
            </Text>
          )}
          {detailError && (
            <>
              <Text className="text-moneta-secondary" style={typography.body}>
                {detailError.message}
              </Text>
              {detailError.canRetry && (
                <ShellUiAction primary={false} label="Try again" onPress={() => void detail.refetch()} />
              )}
            </>
          )}
          {insights.length > 0 && (
            <View className="gap-2 py-3">
              <Text accessibilityRole="header" className="text-foreground" style={typography.section}>
                Why it moved
              </Text>
              {insights.map((insight) => (
                <View key={insight.title + insight.postedAt} className="gap-1">
                  <Text className="text-moneta-secondary" style={typography.body}>
                    {insight.summary || insight.title}
                  </Text>
                  <Text className="text-moneta-secondary" style={typography.caption}>
                    {formatSourceAge(insight.postedAt)}
                  </Text>
                </View>
              ))}
            </View>
          )}
          {isEtf && (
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
          )}
          <TokenFacts detail={asset} />
          {!canBuy && (
            <Text className="mt-2 text-moneta-secondary" style={typography.caption}>
              Buying opens only when the Solana listing has a live price and enough liquidity.
            </Text>
          )}
          <Text className="mt-3 text-moneta-secondary" style={typography.caption}>
            Not financial advice.
          </Text>
        </ScrollView>
        <View className="bg-background px-5 pb-1.5">
          <View className="flex-row flex-wrap items-center justify-center gap-x-2">
            <Attribution />
            {isMockApi && (
              <Text className="text-moneta-secondary" style={typography.caption}>
                Sample market data
              </Text>
            )}
          </View>
          <ShellUiAction
            disabled={!canBuy}
            gold={canBuy}
            label={canBuy ? `Buy $5 of ${title}` : 'Buying unavailable'}
            onPress={() => router.push({ pathname: '/buy', params: { assetId, amountCents: '500' } })}
          />
        </View>
      </Animated.View>
    </SafeAreaView>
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
