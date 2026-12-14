import type { CatalogItem, EtfProfile } from '@moneta/shared'
import { Text, useWindowDimensions, View } from 'react-native'
import { typography } from '@/theme/typography'
import { ShellUiAction } from '@/features/shell/ui/shell-ui-action'
import { ShellUiListSkeleton } from '@/features/shell/ui/shell-ui-list-skeleton'
import { fundFacts, LEVERAGED_ETF_WARNING, sortedHoldings, sortedSectors } from '../util/etf'
import { formatIsoDate } from '../util/format'
import { DiscoveryIcon } from './discovery-controls'
import { DiscoveryMark } from './discovery-mark'
import { ExploreUiFact } from './explore-ui-atoms'

export function EtfSection({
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
  catalog,
}: {
  entry: CatalogItem
  error?: { message: string; canRetry: boolean }
  facts?: ReturnType<typeof fundFacts>
  holdings: ReturnType<typeof sortedHoldings>
  isMissing: boolean
  isPending: boolean
  isStale: boolean
  leverage: boolean
  onRetry(): void
  profile?: EtfProfile
  sectors: ReturnType<typeof sortedSectors>
  catalog: Map<string, CatalogItem>
}) {
  const { width, fontScale } = useWindowDimensions()
  const compact = width / fontScale < 315
  const largest = holdings.slice(0, 10)
  // Ten percent is the floor for the holdings scale in Balance. Larger weights extend its domain.
  const scale = Math.max(0.1, Math.ceil((largest[0]?.weight ?? 0) * 10) / 10)
  return (
    <View className="gap-3 py-2.5">
      {leverage && (
        <View className="gap-2">
          <View className="flex-row items-center justify-between gap-2">
            <Text accessibilityRole="header" className="shrink text-foreground" style={typography.section}>
              Leveraged fund
            </Text>
            <DiscoveryIcon name="warning" size={19} />
          </View>
          <Text className="text-moneta-secondary" style={typography.body}>
            {LEVERAGED_ETF_WARNING}
          </Text>
        </View>
      )}
      {isPending && <ShellUiListSkeleton label="Loading fund details" />}
      {isMissing && (
        <View className="gap-1">
          <Text className="text-moneta-secondary" style={typography.body}>
            Fund holdings, sectors and fees are unavailable for {entry.symbol}.
          </Text>
          {error && (
            <Text className="text-moneta-secondary" style={typography.caption}>
              {error.message}
            </Text>
          )}
          {error?.canRetry !== false && <ShellUiAction label="Try again" primary={false} onPress={onRetry} />}
        </View>
      )}
      {profile && facts && (
        <>
          <Text accessibilityRole="header" className="text-foreground" style={typography.section}>
            Fund overview
          </Text>
          {isStale && (
            <Text className="text-moneta-secondary" style={typography.caption}>
              Showing the last saved fund data.
            </Text>
          )}
          <View className="gap-1">
            <ExploreUiFact label="Expense ratio" value={facts.expenseRatio} tabular />
            {facts.dividendYield && <ExploreUiFact label="Dividend yield" value={facts.dividendYield} tabular />}
            {facts.netAssets && profile.netAssetsUsd !== undefined && (
              <ExploreUiFact
                label="Net assets"
                value={
                  compact
                    ? facts.netAssets
                    : new Intl.NumberFormat('en-US', {
                        style: 'currency',
                        currency: 'USD',
                        notation: 'compact',
                        maximumFractionDigits: 2,
                      }).format(profile.netAssetsUsd)
                }
                tabular
              />
            )}
          </View>
          {largest.length > 0 && (
            <>
              <View className="min-h-8 flex-row flex-wrap items-baseline justify-between gap-x-3">
                <Text accessibilityRole="header" className="text-foreground" style={typography.section}>
                  Largest holdings
                </Text>
                <Text className="text-moneta-secondary" style={typography.caption}>
                  {formatIsoDate(profile.updatedAt)}
                </Text>
              </View>
              {largest.map((holding) => (
                <View
                  key={holding.symbol + holding.name}
                  className="min-h-11 flex-row items-center gap-2.5 border-b border-border py-2"
                  accessible
                  accessibilityLabel={`${holding.name}, ${holding.weightLabel}, ${holding.statusLabel}`}
                >
                  <DiscoveryMark
                    size={34}
                    symbol={holding.symbol}
                    logoPath={catalog.get(holding.assetId ?? '')?.logoPath}
                  />
                  <View className={compact ? 'flex-1 gap-1' : 'flex-1 flex-row items-center gap-2.5'}>
                    <View className="flex-1 gap-1">
                      <Text className="text-foreground" style={typography.label}>
                        {holding.name}
                      </Text>
                      <FundBar fraction={holding.weight / scale} />
                    </View>
                    <Text className="text-foreground" style={[typography.label, typography.amount]}>
                      {holding.weightLabel}
                    </Text>
                  </View>
                </View>
              ))}
              <Text className="text-moneta-secondary" style={typography.caption}>
                Bar scale runs from 0 to {Math.round(scale * 100)}% of the fund.
              </Text>
            </>
          )}
          {sectors.length > 0 && (
            <View className="gap-3 pt-2">
              <Text accessibilityRole="header" className="text-foreground" style={typography.section}>
                Sector allocation
              </Text>
              {sectors.map((sector) => (
                <View key={sector.sector} className="gap-1">
                  <ExploreUiFact label={sector.sector} value={sector.weightLabel} tabular />
                  <FundBar fraction={sector.weight} />
                </View>
              ))}
            </View>
          )}
          <ExploreUiFact label="Fund data date" value={formatIsoDate(profile.updatedAt)} tabular />
          <ExploreUiFact label="Share in listed holdings" value={facts.topHoldingsShare} tabular />
        </>
      )}
    </View>
  )
}
function FundBar({ fraction }: { fraction: number }) {
  return (
    <View accessible={false} className="overflow-hidden rounded-full bg-moneta-raised" style={{ height: 4 }}>
      <View
        className="h-full rounded-full bg-foreground"
        style={{ width: `${Math.max(0, Math.min(1, fraction)) * 100}%` }}
      />
    </View>
  )
}
