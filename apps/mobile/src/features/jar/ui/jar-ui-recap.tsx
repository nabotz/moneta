import { useState } from 'react'
import { Text, View } from 'react-native'

import { Attribution } from '@/features/api/ui/attribution'
import { ExploreUiCompanyMark } from '@/features/explore/ui/explore-ui-company-mark'
import { ShellUiSection } from '@/features/shell/ui/shell-ui-icon-button'
import { ShellUiSheet } from '@/features/shell/ui/shell-ui-sheet'
import { typography } from '@/theme/typography'

import { formatCents, formatPercentChange } from './jar-ui-format'
import type { JarUiRecap as JarUiRecapModel } from './jar-ui-types'

/**
 * "This week" is factual and sourced. When the source cannot cover every held
 * target, the aggregate change is withheld rather than understated.
 */
export function JarUiRecap({ recap, hidden = false }: { recap: JarUiRecapModel; hidden?: boolean }) {
  const [open, setOpen] = useState(false)
  return (
    <View className="gap-1">
      <ShellUiSection title="This week" action="Recap" onPress={() => setOpen(true)} />
      {recap.items.length === 0 ? (
        <Text className="text-moneta-secondary" style={typography.caption}>
          {recap.state === 'ready'
            ? 'No activity yet this week.'
            : recap.state === 'loading'
              ? 'Reading this week so far.'
              : 'Weekly recap unavailable.'}
        </Text>
      ) : null}
      {recap.items.map((item) => {
        const value = item.purchase
          ? hidden
            ? undefined
            : formatCents(item.purchase.amountCents)
          : item.change7d === null
            ? undefined
            : formatPercentChange(item.change7d)
        return (
          <View key={item.assetId} className="min-h-[53px] flex-row items-center gap-3 py-1">
            <ExploreUiCompanyMark symbol={item.symbol} logoPath={item.logoPath} size={28} tile={37} />
            <View className="flex-1">
              <Text className="text-foreground" style={typography.ticker}>
                {item.symbol}
              </Text>
              <Text className="text-moneta-secondary" style={typography.caption}>
                {item.purchase ? (item.purchase.skr ? 'Demo purchase in SKR' : 'Demo purchase') : item.name}
              </Text>
              {item.leveraged ? (
                <Text className="text-moneta-secondary" style={typography.caption}>
                  Leveraged ETF. Daily returns are multiplied and losses can be larger.
                </Text>
              ) : null}
            </View>
            {value ? (
              <Text
                className={
                  item.change7d === null
                    ? 'text-foreground'
                    : item.change7d >= 0
                      ? 'text-moneta-up'
                      : 'text-moneta-down'
                }
                style={[typography.ticker, typography.amount]}
              >
                {value}
              </Text>
            ) : null}
          </View>
        )
      })}
      <ShellUiSheet title="Weekly recap" visible={open} onClose={() => setOpen(false)}>
        <RecapDetails recap={recap} hidden={hidden} />
        <Attribution />
      </ShellUiSheet>
    </View>
  )
}
function RecapDetails({ recap, hidden }: { recap: JarUiRecapModel; hidden: boolean }) {
  if (recap.state === 'loading') {
    return (
      <View className="gap-2">
        <Text className="text-muted" style={typography.label}>
          This week
        </Text>
        <Text className="text-muted" style={typography.caption} accessibilityLiveRegion="polite">
          Reading this week so far.
        </Text>
      </View>
    )
  }

  if (recap.state === 'error' || recap.state === 'unavailable') {
    return (
      <View className="gap-2">
        <Text className="text-muted" style={typography.label}>
          This week
        </Text>
        <Text className="text-foreground" style={typography.body}>
          {recap.message ?? 'This week could not be read right now.'}
        </Text>
      </View>
    )
  }

  if (recap.items.length === 0)
    return (
      <Text className="text-moneta-secondary" style={typography.body}>
        No activity yet this week.
      </Text>
    )

  return (
    <View className="gap-4">
      <View className="flex-row items-baseline justify-between gap-3">
        <Text className="text-muted" style={typography.label}>
          This week
        </Text>
        {recap.weekChangePct !== null ? (
          <Text
            className={recap.weekChangePct >= 0 ? 'text-moneta-up' : 'text-moneta-down'}
            style={[typography.strong, typography.amount]}
          >
            {formatPercentChange(recap.weekChangePct)}
          </Text>
        ) : null}
      </View>
      {recap.items.map((item) => (
        <View className="gap-1" key={item.assetId}>
          <View className="flex-row items-baseline justify-between gap-3">
            <Text className="flex-1 text-foreground" style={typography.strong} numberOfLines={1}>
              {item.name}
            </Text>
            {item.change7d !== null ? (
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
              {item.purchase && hidden ? 'Simulated purchase' : item.note.text}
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
