import { Button } from 'heroui-native/button'
import { Pressable, Text, useWindowDimensions, View } from 'react-native'

import { ExploreUiCompanyMark } from '@/features/explore/ui/explore-ui-company-mark'
import { typography } from '@/theme/typography'

import type { RingArc } from '../util/jar-ring'
import { formatCents, formatSharePercent } from './jar-ui-format'
import type { JarUiListRow } from './jar-ui-model'
import type { JarUiDataState } from './jar-ui-types'

export function JarUiMixList({
  rows,
  heading,
  detail,
  state,
  message,
  onEdit,
  arcs,
  selectedId,
  onSelect,
}: {
  rows: JarUiListRow[]
  heading: string
  detail?: string
  state: JarUiDataState
  message?: string
  onEdit?: () => void
  arcs: readonly RingArc[]
  selectedId?: string
  onSelect(id?: string): void
}) {
  const { width, fontScale } = useWindowDimensions()
  const columns = width / fontScale >= 350 && rows.length > 1
  if (state === 'loading') {
    return (
      <Text className="text-moneta-secondary" style={typography.caption} accessibilityLiveRegion="polite">
        Reading your holdings
      </Text>
    )
  }
  if (!rows.length && state === 'ready') return null
  return (
    <View className="gap-2">
      <View className="flex-row flex-wrap items-center justify-between gap-x-3">
        <View className="shrink">
          <Text className="text-foreground" style={typography.section} accessibilityRole="header">
            {heading}
          </Text>
          {detail ? (
            <Text className="text-moneta-secondary" style={[typography.caption, typography.amount]}>
              {detail}
            </Text>
          ) : null}
        </View>
        {onEdit ? (
          <Button className="min-h-12 rounded-full" onPress={onEdit} size="sm" variant="ghost">
            Edit plan
          </Button>
        ) : null}
      </View>
      <View className="flex-row flex-wrap justify-between gap-y-1">
        {rows.map((row) => {
          const color = arcs.find((arc) => arc.assetId === row.assetId)?.color
          const selected = selectedId === row.assetId
          const share = row.shareBps === null ? undefined : formatSharePercent(row.shareBps)
          const value = row.valueCents === null ? undefined : formatCents(row.valueCents)
          return (
            <Pressable
              key={row.assetId}
              accessibilityRole={color ? 'button' : 'text'}
              accessibilityState={color ? { selected } : undefined}
              accessibilityLabel={[row.name, row.symbol, share, value].filter(Boolean).join(', ')}
              disabled={!color}
              onPress={() => onSelect(row.assetId)}
              style={{ width: columns ? '48%' : '100%' }}
              className={`min-h-14 flex-row items-center gap-2 rounded-2xl px-1 py-2 active:bg-moneta-elevated ${selected ? 'bg-moneta-panel' : ''}`}
            >
              <ExploreUiCompanyMark logoPath={row.logoPath} symbol={row.symbol} size={32} />
              <View className="flex-1 gap-0.5">
                <View className="flex-row flex-wrap items-center justify-between gap-x-1">
                  <Text className="shrink text-foreground" style={typography.strong}>
                    {row.symbol}
                  </Text>
                  {share ? (
                    <View className="flex-row items-center gap-1">
                      {color ? <View className="size-2 rounded-full" style={{ backgroundColor: color }} /> : null}
                      <Text className="text-foreground" style={[typography.label, typography.amount]}>
                        {share}
                      </Text>
                    </View>
                  ) : null}
                </View>
                <Text
                  className="text-moneta-secondary"
                  numberOfLines={columns ? 1 : undefined}
                  style={typography.caption}
                >
                  {row.name}
                </Text>
                {value ? (
                  <Text className="text-foreground" style={[typography.label, typography.amount]}>
                    {value}
                  </Text>
                ) : null}
              </View>
            </Pressable>
          )
        })}
      </View>
      {state === 'stale' || state === 'unavailable' || state === 'error' ? (
        <Text className="text-moneta-secondary" style={typography.caption}>
          {message ?? (state === 'stale' ? 'These values are from an earlier check.' : 'Holdings unavailable.')}
        </Text>
      ) : null}
    </View>
  )
}
