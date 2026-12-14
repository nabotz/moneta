import { Text, View } from 'react-native'

import { ExploreUiCompanyMark } from '@/features/explore/ui/explore-ui-company-mark'
import { typography } from '@/theme/typography'

import { formatCents, formatPercentChange } from './jar-ui-format'
import type { JarUiRecap as JarUiRecapModel } from './jar-ui-types'

/**
 * "This week" is factual and sourced. When the source cannot cover every held
 * target, the aggregate change is withheld rather than understated.
 */
export function JarUiRecap({
  recap,
  showAggregate = true,
  showHeading = true,
}: {
  recap: JarUiRecapModel
  showAggregate?: boolean
  showHeading?: boolean
}) {
  if (recap.state === 'loading') {
    return (
      <View className="gap-2">
        {showHeading ? (
          <Text className="text-muted" style={typography.label}>
            This week
          </Text>
        ) : null}
        <Text className="text-muted" style={typography.caption} accessibilityLiveRegion="polite">
          Reading this week so far.
        </Text>
      </View>
    )
  }

  if (recap.state === 'error' || recap.state === 'unavailable') {
    return (
      <View className="gap-2">
        {showHeading ? (
          <Text className="text-muted" style={typography.label}>
            This week
          </Text>
        ) : null}
        <Text className="text-foreground" style={typography.body}>
          {recap.message ?? 'This week could not be read right now.'}
        </Text>
      </View>
    )
  }

  if (recap.items.length === 0) return null

  return (
    <View className="gap-4">
      {showHeading || (showAggregate && recap.weekChangePct !== null) ? (
        <View className="flex-row items-baseline justify-between gap-3">
          {showHeading ? (
            <Text className="text-muted" style={typography.label}>
              This week
            </Text>
          ) : null}
          {showAggregate && recap.weekChangePct !== null ? (
            <Text
              className={recap.weekChangePct >= 0 ? 'text-moneta-up' : 'text-moneta-down'}
              style={[typography.strong, typography.amount]}
            >
              {formatPercentChange(recap.weekChangePct)}
            </Text>
          ) : null}
        </View>
      ) : null}
      {recap.items.map((item) => (
        <View className="gap-1" key={item.assetId}>
          <View className="min-h-11 flex-row items-center gap-3">
            <ExploreUiCompanyMark logoPath={item.logoPath} symbol={item.symbol} size={32} />
            <View className="flex-1">
              <Text className="text-foreground" style={typography.ticker}>
                {item.purchase ? item.symbol : item.name}
              </Text>
              {item.purchase && (
                <Text className="text-moneta-secondary" style={typography.caption}>
                  {item.purchase.skr ? 'Demo purchase in SKR' : 'Demo purchase'}
                </Text>
              )}
            </View>
            {item.purchase ? (
              <Text className="text-right text-foreground" style={[typography.ticker, typography.amount]}>
                {formatCents(item.purchase.amountCents)}
              </Text>
            ) : item.change7d !== null ? (
              <Text
                className={item.change7d >= 0 ? 'text-moneta-up' : 'text-moneta-down'}
                style={[typography.body, typography.amount]}
              >
                {formatPercentChange(item.change7d)}
              </Text>
            ) : null}
          </View>
          {item.note ? (
            <Text className="text-foreground" style={typography.body}>
              {item.note.text}
            </Text>
          ) : null}
          {item.leveraged ? (
            <Text className="text-muted" style={typography.caption}>
              This is a leveraged ETF. Its gains and losses are multiplied, so it can fall faster than the index it
              tracks.
            </Text>
          ) : null}
          {item.note ? (
            <Text className="text-muted" style={typography.caption}>
              {item.note.source}
            </Text>
          ) : null}
        </View>
      ))}
      {recap.state === 'stale' ? (
        <Text className="text-muted" style={typography.caption}>
          {recap.message ?? 'These notes are from an earlier check.'}
        </Text>
      ) : null}
      <Text className="text-muted" style={typography.caption}>
        This is a record of what happened, not financial advice.
      </Text>
    </View>
  )
}
