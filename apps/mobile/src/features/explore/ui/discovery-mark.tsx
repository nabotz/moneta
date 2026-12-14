import { useEffect, useRef, type ComponentRef, type RefObject } from 'react'
import { Image, Text, View } from 'react-native'
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated'

import { isMockApi } from '@/features/api/data-access/moneta-api'
import { typography } from '@/theme/typography'
import { ExploreUiCompanyMark } from './explore-ui-company-mark'
import { attemptMarkArrival, rememberMarkOrigin, type MarkOrigin } from './discovery-mark-arrival'

// The saved catalog has no proxy URL. Use the matching Balance artwork for those records only.
const sampleMarks: Record<string, number> = {
  AAPL: require('./marks/AAPL.png'),
  NVDA: require('./marks/NVDA.png'),
  MU: require('./marks/MU.png'),
}

let origin: MarkOrigin | undefined

export function useMarkOrigin(id: string) {
  const ref = useRef<ComponentRef<typeof View>>(null)
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  function remember() {
    const currentId = id
    try {
      const node = ref.current
      if (!node || !mounted.current) return
      node.measureInWindow((x, y, size) => {
        try {
          if (!mounted.current) return
          origin = rememberMarkOrigin({ id: currentId, x, y, size, time: Date.now() })
        } catch {
          origin = undefined
        }
      })
    } catch {
      origin = undefined
    }
  }
  return { ref, remember }
}

export function DiscoveryMark({
  symbol,
  logoPath,
  size,
  sourceRef,
  arrivalId,
}: {
  symbol: string
  logoPath?: string
  size: number
  sourceRef?: RefObject<ComponentRef<typeof View> | null>
  arrivalId?: string
}) {
  const target = useRef<ComponentRef<typeof View>>(null)
  const mounted = useRef(true)
  const arrival = useRef({ started: false })
  const reduce = useReducedMotion()
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])
  const progress = useSharedValue(1)
  const offset = useSharedValue({ x: 0, y: 0, scale: 1 })
  const motion = useAnimatedStyle(() => ({
    transform: [
      { translateX: offset.value.x * (1 - progress.value) },
      { translateY: offset.value.y * (1 - progress.value) },
      { scale: 1 + (offset.value.scale - 1) * (1 - progress.value) },
    ],
  }))
  function arrive() {
    attemptMarkArrival({
      state: arrival.current,
      arrivalId,
      readOrigin: () => origin,
      consumeOrigin: () => {
        origin = undefined
      },
      isMounted: () => mounted.current && Boolean(target.current),
      reduceMotion: Boolean(reduce),
      measure: (callback) => {
        const node = target.current
        if (node) node.measureInWindow(callback)
      },
      now: Date.now(),
      animate: (value) => {
        offset.set(value)
        progress.set(0)
        progress.set(withTiming(1, { duration: 250, easing: Easing.bezier(0.2, 0, 0, 1) }))
      },
    })
  }
  const image = isMockApi ? sampleMarks[symbol] : undefined
  return (
    <Animated.View
      ref={sourceRef ?? target}
      collapsable={false}
      onLayout={arrivalId ? arrive : undefined}
      style={[{ width: size, height: size }, motion]}
    >
      {image ? (
        <Image accessible={false} source={image} style={{ width: size, height: size, borderRadius: size / 2 }} />
      ) : logoPath ? (
        <ExploreUiCompanyMark symbol={symbol} size={size} logoPath={logoPath} />
      ) : (
        <View className="flex-1 items-center justify-center rounded-full bg-moneta-panel">
          <Text
            className="text-foreground"
            numberOfLines={1}
            allowFontScaling={false}
            adjustsFontSizeToFit
            style={[typography.tag, { fontWeight: '600', fontSize: Math.min(11, size * 0.32) }]}
          >
            {symbol}
          </Text>
        </View>
      )}
    </Animated.View>
  )
}
