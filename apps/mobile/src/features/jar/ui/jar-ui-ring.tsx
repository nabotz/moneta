import { useIsFocused } from 'expo-router'
import { memo, useEffect, useRef, useState } from 'react'
import { Easing as NativeEasing, Pressable, Text, useWindowDimensions, View } from 'react-native'
import Animated, {
  cancelAnimation,
  Keyframe,
  useAnimatedProps,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated'
import Svg, { Circle, Defs, G, RadialGradient, Stop } from 'react-native-svg'
import { useCSSVariable } from 'uniwind'

import { ExploreUiCompanyMark } from '@/features/explore/ui/explore-ui-company-mark'
import { ShellUiShimmer } from '@/features/shell/ui/shell-ui-shimmer'
import { ShellUiMoney } from '@/features/shell/ui/shell-ui-money'
import { balanceEase, useSystemReduceMotion } from '@/features/shell/ui/shell-ui-motion'
import { typography } from '@/theme/typography'

import { RING_CIRCUMFERENCE, RING_RADIUS, ringHit, type RingArc } from '../util/jar-ring'
import { formatCents, formatSharePercent } from './jar-ui-format'
import type { JarUiListRow } from './jar-ui-model'

const SIZE = 260
const CENTRE = SIZE / 2
const countEase = NativeEasing.bezier(0.2, 0, 0, 1)
const focusEnter = new Keyframe({
  0: { opacity: 0.25, transform: [{ scale: 0.96 }] },
  100: { opacity: 1, transform: [{ scale: 1 }], easing: balanceEase },
}).duration(160)
const AnimatedCircle = Animated.createAnimatedComponent(Circle)

const AllocationArc = memo(function AllocationArc({
  arc,
  index,
  rounded,
  selectedId,
  preview,
  visible,
  reduced,
}: {
  arc: RingArc
  index: number
  rounded: boolean
  selectedId?: string
  preview: boolean
  visible: boolean
  reduced: boolean
}) {
  const focused = selectedId === arc.assetId
  const length = useSharedValue(reduced ? arc.length : 0)
  const offset = useSharedValue(arc.offset)
  const opacity = useSharedValue(preview ? 0.45 : 1)
  const stroke = useSharedValue(21)
  const drawn = useRef(false)
  useEffect(() => {
    if (!visible) return
    const initial = !drawn.current
    drawn.current = true
    const timing = { duration: initial ? 280 : 480, easing: balanceEase }
    offset.set(reduced || initial ? arc.offset : withTiming(arc.offset, timing))
    length.set(reduced ? arc.length : withTiming(arc.length, timing))
    return () => {
      cancelAnimation(length)
      cancelAnimation(offset)
    }
  }, [arc.length, arc.offset, length, offset, reduced, visible])
  useEffect(() => {
    const alpha = focused ? 1 : selectedId ? 0.26 : preview ? 0.45 : 1
    const weight = focused ? 24 : 21
    const timing = { duration: 160, easing: balanceEase }
    opacity.set(reduced ? alpha : withTiming(alpha, timing))
    stroke.set(reduced ? weight : withTiming(weight, timing))
  }, [focused, opacity, preview, reduced, selectedId, stroke])
  const animatedProps = useAnimatedProps(() => ({
    strokeDasharray: [Math.max(0.001, length.value), RING_CIRCUMFERENCE],
    strokeDashoffset: offset.value,
    strokeWidth: stroke.value,
    opacity: opacity.value,
  }))
  return (
    <AnimatedCircle
      cx={CENTRE}
      cy={CENTRE}
      r={RING_RADIUS}
      stroke={`url(#rim${index})`}
      strokeLinecap={rounded ? 'round' : 'butt'}
      animatedProps={animatedProps}
    />
  )
})

// The wallet-and-network keyed parent owns the last settled total. Quote refreshes and focus changes snap.
function useSettledAmount(cents: number | null, receipt: string | undefined, visible: boolean, animate: boolean) {
  const previous = useRef({ cents, receipt })
  const [frame, setFrame] = useState<{ value: number; receipt?: string; target: number }>()
  useEffect(() => {
    if (!visible || cents === null) return
    const old = previous.current
    previous.current = { cents, receipt }
    const from = old.cents
    if (!animate || !receipt || receipt === old.receipt || from === null || from === cents) return
    const start = performance.now()
    let id: number
    function tick(time: number) {
      if (from === null || cents === null) return
      const t = Math.min(1, Math.max(0, (time - start) / 480))
      if (t >= 1) {
        setFrame(undefined)
        return
      }
      setFrame({ value: Math.round(from + (cents - from) * countEase(t)), target: cents, receipt })
      id = requestAnimationFrame(tick)
    }
    id = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(id)
      setFrame(undefined)
    }
  }, [animate, cents, receipt, visible])
  return visible && animate && frame && frame.receipt === receipt && frame.target === cents ? frame.value : cents
}

export function JarUiRing({
  cents,
  receipt,
  hidden,
  caption,
  arcs,
  rounded,
  selected,
  onSelect,
  preview,
  loading,
  accessibilityLabel,
  empty = false,
}: {
  cents: number | null
  receipt?: string
  hidden: boolean
  caption?: string
  arcs: readonly RingArc[]
  rounded: boolean
  selected?: JarUiListRow
  onSelect(id?: string): void
  preview: boolean
  loading: boolean
  accessibilityLabel: string
  empty?: boolean
}) {
  const [track, glow] = useCSSVariable(['--moneta-elevated', '--default']) as string[]
  const { fontScale, width } = useWindowDimensions()
  const reduced = useSystemReduceMotion()
  const visible = useIsFocused()
  const amount = useSettledAmount(cents, receipt, visible, !hidden && !loading && !reduced && !selected)
  const size = Math.min(SIZE, width - 40)
  const share = selected?.shareBps == null ? undefined : formatSharePercent(selected.shareBps)
  const value = hidden
    ? '••••••'
    : selected
      ? selected.valueCents === null
        ? share
        : formatCents(selected.valueCents)
      : amount === null
        ? undefined
        : formatCents(amount)
  const outside =
    fontScale > 1.25 || (value?.length ?? 0) * 24 * fontScale > size * 0.66 || (selected?.name.length ?? 0) > 20
  const label = selected ? undefined : preview && arcs.length ? 'Planned mix' : empty ? undefined : 'Jar balance'
  const sub = selected
    ? [selected.name, share].filter(Boolean).join(', ')
    : arcs.length
      ? `${arcs.length} ${preview ? (arcs.length === 1 ? 'target' : 'targets') : arcs.length === 1 ? 'company' : 'companies'}`
      : undefined
  const display = (
    <View className="items-center gap-1">
      {label ? (
        <Text className="text-center text-moneta-secondary" style={typography.label}>
          {label}
        </Text>
      ) : null}
      {loading ? (
        <ShellUiShimmer className="h-10 w-28 rounded-xl" />
      ) : value ? (
        <ShellUiMoney
          value={value}
          style={[
            outside ? typography.quote : typography.hero,
            { textAlign: 'center', letterSpacing: outside ? -0.7 : -1.9 },
          ]}
        />
      ) : (
        <Text className="text-foreground" style={typography.strong}>
          Unavailable
        </Text>
      )}
      {sub ? (
        <Text className="text-center text-moneta-secondary" style={typography.caption}>
          {sub}
        </Text>
      ) : null}
    </View>
  )
  return (
    <View className="items-center gap-2">
      {outside ? <View importantForAccessibility="no-hide-descendants">{display}</View> : null}
      <Pressable
        accessibilityRole={selected ? 'button' : 'image'}
        accessibilityLiveRegion="polite"
        accessibilityLabel={
          loading
            ? 'Loading your Jar total'
            : selected
              ? [sub, hidden ? 'Balance hidden' : value, caption, 'Show Jar total'].filter(Boolean).join(', ')
              : accessibilityLabel
        }
        accessibilityActions={selected ? [{ name: 'activate', label: 'Show Jar total' }] : undefined}
        onAccessibilityAction={({ nativeEvent }) => {
          if (nativeEvent.actionName === 'activate') onSelect()
        }}
        style={{ width: size, height: size }}
        onPress={({ nativeEvent: { locationX, locationY } }) => {
          const x = (locationX * SIZE) / size - CENTRE,
            y = (locationY * SIZE) / size - CENTRE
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
              <RadialGradient id="glow" cx="50%" cy="50%" r="50%">
                <Stop offset="0%" stopColor={glow} />
                <Stop offset="60%" stopColor={glow} stopOpacity={0.8} />
                <Stop offset="100%" stopColor={glow} stopOpacity={0} />
              </RadialGradient>
              {arcs.map(({ assetId, color }, index) => (
                <RadialGradient key={assetId} id={`rim${index}`} cx="50%" cy="50%" r="50%">
                  <Stop offset="87%" stopColor={color} stopOpacity={0.66} />
                  <Stop offset="94%" stopColor={color} stopOpacity={0.93} />
                  <Stop offset="100%" stopColor={color} />
                </RadialGradient>
              ))}
            </Defs>
            <Circle cx={CENTRE} cy={CENTRE} r={100} fill="url(#glow)" />
            <G fill="none" rotation={-90} origin="130, 130">
              {!arcs.length ? (
                <Circle
                  cx={CENTRE}
                  cy={CENTRE}
                  r={104}
                  stroke={track}
                  strokeWidth={16}
                  strokeDasharray={loading ? [141, 22] : undefined}
                  strokeLinecap="round"
                />
              ) : null}
              {arcs.map((arc, index) => (
                <AllocationArc
                  key={arc.assetId}
                  arc={arc}
                  index={index}
                  rounded={rounded}
                  selectedId={selected?.assetId}
                  preview={preview}
                  visible={visible}
                  reduced={reduced}
                />
              ))}
            </G>
          </Svg>
          <Animated.View
            key={selected?.assetId ?? 'total'}
            entering={reduced ? undefined : focusEnter}
            className="absolute items-center justify-center gap-1"
            style={{ width: size * 0.65 }}
          >
            {selected ? (
              <ExploreUiCompanyMark size={outside ? 58 : 32} symbol={selected.symbol} logoPath={selected.logoPath} />
            ) : null}
            {empty ? (
              <View className="mb-3 flex-row items-center">
                {['AAPL', 'NVDA', 'TSLA'].map((symbol, i) => (
                  <View
                    key={symbol}
                    className="-mx-1 rounded-full border-4 border-background"
                    style={{ zIndex: i === 1 ? 1 : 0, top: i === 1 ? -7 : 0 }}
                  >
                    <ExploreUiCompanyMark symbol={symbol} size={i === 1 ? 48 : 42} />
                  </View>
                ))}
              </View>
            ) : null}
            {!outside ? display : null}
          </Animated.View>
        </View>
      </Pressable>
    </View>
  )
}
