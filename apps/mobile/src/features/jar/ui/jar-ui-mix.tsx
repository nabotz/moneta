import { Button } from 'heroui-native/button'
import { Text, View } from 'react-native'

import { ExploreUiCompanyMark } from '@/features/explore/ui/explore-ui-company-mark'
import { typography } from '@/theme/typography'

import { formatCents, formatSharePercent } from './jar-ui-format'
import type { JarUiListRow } from './jar-ui-model'
import type { JarUiDataState } from './jar-ui-types'

/**
 * The companies in the Jar, each with its logo, share and value. The logos double as the ring's legend.
 */
export function JarUiMixList({
  rows,
  heading,
  detail,
  state,
  message,
  onEdit,
}: {
  rows: JarUiListRow[]
  heading: string
  detail?: string
  state: JarUiDataState
  message?: string
  onEdit?: () => void
}) {
  if (state === 'loading') {
    return (
      <Text className="text-muted" style={typography.caption} accessibilityLiveRegion="polite">
        Reading your holdings
      </Text>
    )
  }
  if (rows.length === 0) return null

  return (
    <View>
      <View className="flex-row items-baseline justify-between gap-3 pb-1">
        <Text className="text-muted" style={typography.label}>
          {heading}
        </Text>
        {detail ? (
          <Text className="text-muted" style={[typography.label, typography.amount]}>
            {detail}
          </Text>
        ) : null}
      </View>
      {rows.map((row) => (
        <View key={row.assetId} className="flex-row items-center gap-3 border-t border-border py-3">
          <ExploreUiCompanyMark logoPath={row.logoPath} symbol={row.symbol} size={30} />
          <View className="flex-1 gap-0.5">
            <Text className="text-foreground" numberOfLines={1} style={typography.strong}>
              {row.name}
            </Text>
            {row.shareBps !== null ? (
              <Text className="text-muted" style={[typography.caption, typography.amount]}>
                {formatSharePercent(row.shareBps)}
              </Text>
            ) : null}
          </View>
          {row.valueCents !== null ? (
            <Text className="text-foreground" style={[typography.strong, typography.amount]}>
              {formatCents(row.valueCents)}
            </Text>
          ) : null}
        </View>
      ))}
      {state === 'stale' || state === 'unavailable' || state === 'error' ? (
        <Text className="pt-2 text-muted" style={typography.caption}>
          {message ?? 'These values are from an earlier check.'}
        </Text>
      ) : null}
      {onEdit ? (
        <View className="flex-row justify-end pt-2">
          <Button className="min-h-11 rounded-xl" onPress={onEdit} size="sm" variant="ghost">
            Edit plan
          </Button>
        </View>
      ) : null}
    </View>
  )
}
