import type { Currency } from '@moneta/shared'
import { useMemo, useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { Gesture, GestureDetector } from 'react-native-gesture-handler'
import Animated, { useAnimatedProps, useSharedValue } from 'react-native-reanimated'
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop } from 'react-native-svg'
import { scheduleOnRN } from 'react-native-worklets'
import { useCSSVariable, useUniwind } from 'uniwind'

import { typography } from '@/theme/typography'
import { chartGeometry } from '../util/chart'
import { formatMoney } from '../util/format'
import { nearestSample, type PriceSample } from '../util/chart-scrub'

const HEIGHT = 183
const CursorLine = Animated.createAnimatedComponent(Line)
const CursorDot = Animated.createAnimatedComponent(Circle)
const axis = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })
const timestamp = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'UTC',
})

export function sampleTime(t: number) {
  return timestamp.format(t) + ' UTC'
}

export function ExploreUiChart({
  points,
  currency,
  label,
  extrema,
  onSample,
}: {
  points: readonly PriceSample[]
  currency: Currency
  label: string
  extrema?: { low: number; high: number }
  onSample(sample?: PriceSample): void
}) {
  const [width, setWidth] = useState(0)
  const [sample, setSample] = useState(-1)
  const index = useSharedValue(-1)
  const { theme } = useUniwind()
  const stroke = useCSSVariable('--moneta-chart') as string
  const grid = theme === 'dark' ? '#404145' : '#b5bac1'
  const geometry = useMemo(() => chartGeometry(points, width, HEIGHT), [points, width])
  const coordinates = geometry?.points ?? []
  const columns = coordinates.map(({ x }) => x)
  function report(next: number) {
    setSample(next)
    onSample(points[next])
  }

  function follow(x: number) {
    'worklet'
    const next = nearestSample(columns, x)
    if (next !== index.value) {
      index.value = next
      scheduleOnRN(report, next)
    }
  }
  function reset() {
    'worklet'
    if (index.value !== -1) {
      index.value = -1
      scheduleOnRN(report, -1)
    }
  }
  const drag = Gesture.Pan()
    .activeOffsetX([-4, 4])
    .failOffsetY([-12, 12])
    .maxPointers(1)
    .onBegin((e) => follow(e.x))
    .onUpdate((e) => follow(e.x))
    .onFinalize(reset)
  const line = useAnimatedProps(() => {
    const point = coordinates[index.value]
    return { x1: point?.x ?? 0, x2: point?.x ?? 0, opacity: point ? 1 : 0 }
  })
  const dot = useAnimatedProps(() => {
    const point = coordinates[index.value]
    return { cx: point?.x ?? 0, cy: point?.y ?? 0, opacity: point ? 1 : 0 }
  })
  const path = coordinates.map(({ x, y }, i) => `${i ? 'L' : 'M'}${x.toFixed(2)},${y.toFixed(2)}`).join(' ')
  const last = coordinates.at(-1)
  const focused = coordinates[sample]

  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {last ? (
        <>
          <GestureDetector gesture={drag}>
            <View
              collapsable={false}
              accessible
              accessibilityRole="adjustable"
              accessibilityLabel={`${label} token prices`}
              accessibilityHint="Slide horizontally to inspect a price. Double tap to return to the current quote."
              accessibilityValue={{
                text: points[sample]
                  ? `${formatMoney(points[sample].p, currency)}, ${sampleTime(points[sample].t)}`
                  : 'Current quote',
              }}
              accessibilityActions={[
                { name: 'increment' },
                { name: 'decrement' },
                { name: 'activate', label: 'Reset to current quote' },
              ]}
              onAccessibilityAction={({ nativeEvent: { actionName } }) => {
                const next =
                  actionName === 'activate'
                    ? -1
                    : Math.max(0, Math.min(points.length - 1, sample + (actionName === 'increment' ? 1 : -1)))
                index.set(next)
                report(next)
              }}
            >
              <Svg height={HEIGHT} width={width} accessible={false}>
                <Defs>
                  <LinearGradient id="priceWash" x1="0%" y1="0%" x2="0%" y2="100%">
                    <Stop offset="0%" stopColor={stroke} stopOpacity={0.19} />
                    <Stop offset="93%" stopColor={stroke} stopOpacity={0} />
                  </LinearGradient>
                </Defs>
                {[8, 49, 90, 131, 173].map((y) => (
                  <Line key={y} x1={0} x2={width} y1={y} y2={y} stroke={grid} strokeWidth={0.7} strokeDasharray="4 6" />
                ))}
                <Path d={`${path} L${last.x},${HEIGHT} L${coordinates[0].x},${HEIGHT} Z`} fill="url(#priceWash)" />
                <Path
                  d={path}
                  stroke={stroke}
                  strokeWidth={1.65}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                />
                <Circle cx={last.x} cy={last.y} r={4} fill={stroke} />
                <CursorLine animatedProps={line} y1={0} y2={HEIGHT} stroke={stroke} strokeDasharray="3 4" />
                <CursorDot animatedProps={dot} r={5} fill={stroke} />
              </Svg>
              {focused && (
                <View
                  pointerEvents="none"
                  style={[
                    styles.tip,
                    { left: Math.max(0, Math.min(width - 104, focused.x - 45)), top: Math.max(0, focused.y - 33) },
                  ]}
                >
                  <Text className="text-white" style={[typography.caption, typography.amount]}>
                    {formatMoney(points[sample].p, currency)}
                  </Text>
                </View>
              )}
            </View>
          </GestureDetector>
          <View className="flex-row justify-between gap-2">
            <Text className="text-moneta-secondary" style={typography.caption}>
              {extrema ? 'Low ' + formatMoney(extrema.low, currency) : axis.format(points[0].t)}
            </Text>
            <Text className="text-moneta-secondary" style={typography.caption}>
              {extrema ? 'High ' + formatMoney(extrema.high, currency) : axis.format(points[points.length - 1].t)}
            </Text>
          </View>
        </>
      ) : (
        <View style={styles.empty} className="justify-center">
          <Text className="text-moneta-secondary" style={typography.caption}>
            No price history for this range yet.
          </Text>
        </View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  tip: {
    position: 'absolute',
    backgroundColor: '#333639',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 15,
  },
  empty: { minHeight: 44 },
})
