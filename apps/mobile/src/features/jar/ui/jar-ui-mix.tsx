import { memo, useMemo } from 'react'
import { Pressable, Text, useWindowDimensions, View } from 'react-native'
import Animated from 'react-native-reanimated'
import { ExploreUiCompanyMark } from '@/features/explore/ui/explore-ui-company-mark'
import { usePressScale } from '@/features/shell/ui/shell-ui-action'
import { ShellUiSection } from '@/features/shell/ui/shell-ui-icon-button'
import { typography } from '@/theme/typography'
import type { RingArc } from '../util/jar-ring'
import { formatCents, formatSharePercent } from './jar-ui-format'
import type { JarUiListRow } from './jar-ui-model'
import type { JarUiDataState } from './jar-ui-types'

export function JarUiMixList({
  rows,
  heading,
  state,
  message,
  onEdit,
  arcs,
  selectedId,
  onSelect,
  hidden,
}: {
  rows: JarUiListRow[]
  heading: string
  state: JarUiDataState
  message?: string
  onEdit?: () => void
  arcs: readonly RingArc[]
  selectedId?: string
  onSelect(id?: string): void
  hidden: boolean
}) {
  const { width, fontScale } = useWindowDimensions()
  const columns = width / fontScale >= 350 && rows.length > 1
  const arcColors = useMemo(() => new Map(arcs.map((arc) => [arc.assetId, arc.color])), [arcs])
  if (state === 'loading')
    return (
      <Text className="text-moneta-secondary" style={typography.caption} accessibilityLiveRegion="polite">
        Reading your holdings
      </Text>
    )
  if (!rows.length && state === 'ready') return null
  return (
    <View className="gap-1">
      <ShellUiSection title={heading} action="Edit plan" onPress={onEdit} />
      <View className="flex-row flex-wrap justify-between gap-y-1">
        {rows.map((row) => (
          <MixRow
            key={row.assetId}
            row={row}
            columns={columns}
            color={arcColors.get(row.assetId)}
            selected={row.assetId === selectedId}
            dimmed={Boolean(selectedId) && row.assetId !== selectedId}
            onSelect={onSelect}
            hidden={hidden}
          />
        ))}
      </View>
      {state === 'stale' || state === 'unavailable' || state === 'error' ? (
        <Text className="text-moneta-secondary" style={typography.caption}>
          {message ?? (state === 'stale' ? 'These values are from an earlier check.' : 'Holdings unavailable.')}
        </Text>
      ) : null}
    </View>
  )
}

const MixRow = memo(function MixRow({
  row,
  columns,
  color,
  selected,
  dimmed,
  onSelect,
  hidden,
}: {
  row: JarUiListRow
  columns: boolean
  color?: string
  selected: boolean
  dimmed: boolean
  onSelect(id: string): void
  hidden: boolean
}) {
  const press = usePressScale(0.92)
  const share = row.shareBps === null ? undefined : formatSharePercent(row.shareBps)
  const value = hidden || row.valueCents === null ? undefined : formatCents(row.valueCents)
  return (
    <Pressable
      accessibilityRole={color ? 'button' : 'text'}
      accessibilityState={color ? { selected } : undefined}
      accessibilityLabel={[row.name, row.symbol, share, value].filter(Boolean).join(', ')}
      disabled={!color}
      onPressIn={press.pressIn}
      onPressOut={press.pressOut}
      onPress={() => onSelect(row.assetId)}
      className="min-h-14 flex-row items-center gap-2 rounded-2xl px-1 py-1 active:bg-moneta-panel"
      style={{ width: columns ? '48%' : '100%' }}
    >
      <Animated.View style={[{ opacity: dimmed ? 0.62 : 1 }, press.style]}>
        <ExploreUiCompanyMark logoPath={row.logoPath} symbol={row.symbol} size={32} />
      </Animated.View>
      <View className="flex-1">
        <Text className="text-foreground" style={typography.ticker}>
          {row.name}
        </Text>
        <View className="flex-row items-center gap-1">
          {color ? (
            <View
              style={{ height: selected ? 9 : 7, width: selected ? 9 : 7, borderRadius: 5, backgroundColor: color }}
            />
          ) : null}
          <Text className="shrink text-moneta-secondary" style={typography.caption}>
            {row.symbol}
          </Text>
        </View>
      </View>
      {share ? (
        <Text
          className="text-foreground"
          style={[typography.ticker, typography.amount, selected && { fontWeight: '700' }]}
        >
          {share}
        </Text>
      ) : null}
    </Pressable>
  )
})
