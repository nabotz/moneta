import { Pressable, Text, useWindowDimensions, View } from 'react-native'
import Svg, { Circle, Defs, G, RadialGradient, Stop } from 'react-native-svg'
import { useCSSVariable } from 'uniwind'

import { ExploreUiCompanyMark } from '@/features/explore/ui/explore-ui-company-mark'
import { ShellUiMoney } from '@/features/shell/ui/shell-ui-money'
import { typography } from '@/theme/typography'

import { RING_CIRCUMFERENCE, RING_RADIUS, ringHit, type RingArc } from '../util/jar-ring'
import { formatCents, formatSharePercent } from './jar-ui-format'
import type { JarUiListRow } from './jar-ui-model'

const SIZE = 260
const CENTRE = SIZE / 2

export function JarUiRing({
  total,
  caption,
  arcs,
  rounded,
  selected,
  onSelect,
  preview,
  loading,
  accessibilityLabel,
}: {
  total: string
  caption?: string
  arcs: readonly RingArc[]
  rounded: boolean
  selected?: JarUiListRow
  onSelect(id?: string): void
  preview: boolean
  loading: boolean
  accessibilityLabel: string
}) {
  const track = useCSSVariable('--moneta-elevated') as string
  const { fontScale, width } = useWindowDimensions()
  const size = Math.min(SIZE, width - 40)
  const share = selected?.shareBps == null ? undefined : formatSharePercent(selected.shareBps)
  const value = selected ? (selected.valueCents === null ? share : formatCents(selected.valueCents)) : total
  const outside = fontScale > 1.25 || (value?.length ?? 0) * 24 * fontScale > size * 0.66
  const label = selected ? selected.symbol : preview && arcs.length ? 'Planned mix' : 'Jar balance'
  const sub = selected && selected.valueCents !== null ? [share, caption].filter(Boolean).join(', ') : caption
  const amount = loading ? (
    <View className="h-10 w-28 rounded-xl bg-moneta-panel" />
  ) : (
    <View className="items-center gap-1">
      <Text className="text-center text-moneta-secondary" style={typography.label}>
        {label}
      </Text>
      {value ? (
        <ShellUiMoney value={value} style={[outside ? typography.quote : typography.hero, { textAlign: 'center' }]} />
      ) : null}
      {sub ? (
        <Text className="text-center text-moneta-secondary" style={typography.caption}>
          {sub}
        </Text>
      ) : null}
    </View>
  )
  return (
    <View className="items-center gap-2">
      {outside ? amount : null}
      <Pressable
        accessibilityRole={selected ? 'button' : 'image'}
        accessibilityLabel={
          loading
            ? 'Loading your Jar total'
            : selected
              ? [selected.name, value, sub, 'Show Jar total'].filter(Boolean).join(', ')
              : accessibilityLabel
        }
        style={{ width: size, height: size }}
        onPress={({ nativeEvent: { locationX, locationY } }) => {
          const x = (locationX * SIZE) / size - CENTRE
          const y = (locationY * SIZE) / size - CENTRE
          if (Math.hypot(x, y) < RING_RADIUS - 23 || !Number.isFinite(x + y)) onSelect()
          else {
            const hit = ringHit(arcs, x, y)
            if (hit) onSelect(hit)
          }
        }}
      >
        <View pointerEvents="none" className="absolute inset-0 items-center justify-center">
          <Svg height={size} width={size} viewBox="0 0 260 260">
            <Defs>
              {arcs.map(({ assetId, color }, index) => (
                <RadialGradient key={assetId} id={`rim${index}`} cx="50%" cy="50%" r="50%">
                  <Stop offset="87%" stopColor={color} stopOpacity={0.66} />
                  <Stop offset="94%" stopColor={color} stopOpacity={0.93} />
                  <Stop offset="100%" stopColor={color} />
                </RadialGradient>
              ))}
            </Defs>
            <G fill="none" rotation={-90} origin="130, 130">
              {!arcs.length ? <Circle cx={CENTRE} cy={CENTRE} r={RING_RADIUS} stroke={track} strokeWidth={18} /> : null}
              {arcs.map((arc, index) => {
                const focused = selected?.assetId === arc.assetId
                return (
                  <Circle
                    key={arc.assetId}
                    cx={CENTRE}
                    cy={CENTRE}
                    r={RING_RADIUS}
                    stroke={`url(#rim${index})`}
                    strokeWidth={focused ? 25 : 21}
                    strokeLinecap={rounded ? 'round' : 'butt'}
                    strokeDasharray={arcs.length === 1 ? undefined : [arc.length, RING_CIRCUMFERENCE]}
                    strokeDashoffset={arc.offset}
                    opacity={focused ? 1 : selected ? 0.26 : preview ? 0.45 : 1}
                  />
                )
              })}
            </G>
          </Svg>
          <View className="absolute items-center justify-center gap-1" style={{ width: size * 0.65 }}>
            {selected ? (
              <ExploreUiCompanyMark size={outside ? 58 : 32} symbol={selected.symbol} logoPath={selected.logoPath} />
            ) : null}
            {!outside ? amount : null}
          </View>
        </View>
      </Pressable>
    </View>
  )
}
