import { Text, View } from 'react-native'

import { typography } from '@/theme/typography'

import { formatCents, formatQuantity, formatWeightPercent } from './jar-ui-format'
import type { JarUiHolding } from './jar-ui-types'

/**
 * Holdings are the money already in the Jar. The saved target mix is drawn
 * separately so a first purchase is never mistaken for a plan.
 */
export function JarUiHoldingsList({
  items,
  totalCents,
  state,
  message,
}: {
  items: JarUiHolding[]
  totalCents: number | null
  state: 'loading' | 'ready' | 'stale' | 'unavailable' | 'error'
  message?: string
}) {
  if (state === 'loading') {
    return (
      <Text className="text-muted" style={typography.caption} accessibilityLiveRegion="polite">
        Reading your holdings
      </Text>
    )
  }
  if (items.length === 0) return null

  return (
    <View>
      <View className="flex-row items-baseline justify-between gap-3 pb-1">
        <Text className="text-muted" style={typography.label}>
          In your Jar
        </Text>
        {totalCents !== null ? (
          <Text className="text-muted" style={[typography.label, typography.amount]}>
            {formatCents(totalCents)}
          </Text>
        ) : null}
      </View>
      {items.map((item) => (
        <View key={item.assetId} className="flex-row items-baseline justify-between gap-3 border-b border-border py-3">
          <View className="flex-1 gap-0.5">
            <Text className="text-foreground" style={typography.strong}>
              {item.name}
            </Text>
            <Text className="text-muted" style={typography.caption}>
              {item.simulated ? 'Simulated ' : ''}
              {item.quantityUi !== undefined ? `${formatQuantity(item.quantityUi)} ${item.symbol}` : item.symbol}
            </Text>
          </View>
          <Text className="text-foreground" style={[typography.strong, typography.amount]}>
            {formatCents(item.valueCents)}
          </Text>
        </View>
      ))}
      {state === 'stale' || state === 'unavailable' || state === 'error' ? (
        <Text className="pt-2 text-muted" style={typography.caption}>
          {message ?? 'These values are from an earlier check.'}
        </Text>
      ) : null}
    </View>
  )
}

export function JarUiMixBars({
  rows,
  showValue,
}: {
  rows: {
    assetId: string
    symbol: string
    name: string
    targetBps: number
    currentBps: number | null
    valueCents: number | null
  }[]
  showValue: boolean
}) {
  return (
    <View>
      {rows.map((row) => {
        const current = row.currentBps
        const label =
          current === null
            ? `Aiming for ${formatWeightPercent(row.targetBps)}`
            : `At ${formatWeightPercent(current)}, aiming for ${formatWeightPercent(row.targetBps)}`
        return (
          <View key={row.assetId} className="gap-2 border-b border-border py-3">
            <View className="flex-row items-baseline justify-between gap-3">
              <Text className="flex-1 text-foreground" style={typography.strong} numberOfLines={1}>
                {row.name}
              </Text>
              {showValue && row.valueCents !== null ? (
                <Text className="text-foreground" style={[typography.body, typography.amount]}>
                  {formatCents(row.valueCents)}
                </Text>
              ) : null}
            </View>
            <View className="h-1 justify-center bg-default">
              <View
                className="absolute h-1 bg-moneta-gold"
                style={{ left: 0, width: `${Math.min(100, (current ?? 0) / 100)}%` }}
              />
              <View
                className="absolute w-0.5 bg-foreground"
                style={{ left: `${Math.min(100, row.targetBps / 100)}%`, top: -3, height: 10 }}
              />
            </View>
            <Text className="text-muted" style={typography.caption}>
              {label}
            </Text>
          </View>
        )
      })}
    </View>
  )
}
