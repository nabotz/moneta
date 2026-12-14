import type { ReactNode } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated'
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg'
import { useUniwind } from 'uniwind'

// Paths and lighting from the Balance study.
const paths = {
  back: 'M20 12H4m7-7-7 7 7 7',
  plus: 'M5 12h14M12 5v14',
  settings:
    'M10 2h4l.6 2.6 2 .9 2.4-1.1 2.2 3.7-2 1.8v4.2l2 1.8-2.2 3.7-2.4-1.1-2 .9L14 22h-4l-.6-2.6-2-.9L5 19.6l-2.2-3.7 2-1.8V9.9l-2-1.8L5 4.4l2.4 1.1 2-.9L10 2ZM15.4 12a3.4 3.4 0 1 1-6.8 0 3.4 3.4 0 1 1 6.8 0',
  image: 'M3 5q0-2 2-2h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2zM4 18l5-6 3 3 3-4 5 7M10 8a1 1 0 1 1-2 0 1 1 0 1 1 2 0',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',
  close: 'M6 6l12 12M6 18 18 6',
  warning: 'M12 3 1.5 21h21ZM12 9v5m0 3v.3',
  scan: 'M3 8V5q0-2 2-2h3m8 0h3q2 0 2 2v3M3 16v3q0 2 2 2h3m8 0h3q2 0 2-2v-3M7 12h10',
}

export function DiscoveryIcon({
  name,
  size = 19,
  light = false,
}: {
  name: keyof typeof paths
  size?: number
  light?: boolean
}) {
  const { theme } = useUniwind()
  return (
    <Svg accessible={false} width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d={paths[name]}
        stroke={light || theme === 'dark' ? '#f4f4f5' : '#0a0a0b'}
        strokeWidth={1.85}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  )
}

export function PanelLight({ dark = false }: { dark?: boolean }) {
  const { theme } = useUniwind()
  const ink = dark || theme === 'dark'
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id="light" x1="0%" y1="0%" x2="100%" y2="70%">
            <Stop offset="0%" stopColor={ink ? '#252629' : '#fafafb'} />
            <Stop offset="84%" stopColor={ink ? '#191a1c' : '#ececef'} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#light)" />
      </Svg>
    </View>
  )
}

export function DiscoveryButton({
  children,
  label,
  onPress,
  disabled = false,
}: {
  children: ReactNode
  label: string
  onPress(): void
  disabled?: boolean
}) {
  const press = useSharedValue(0)
  const motion = useAnimatedStyle(() => ({
    transform: [{ scale: 1 - press.value * 0.02 }],
    opacity: 1 - press.value * 0.22,
  }))
  function setPressed(down: boolean) {
    press.set(withTiming(down ? 1 : 0, { duration: down ? 75 : 110, easing: Easing.bezier(0.2, 0, 0, 1) }))
  }
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      disabled={disabled}
      accessibilityState={{ disabled }}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      onPress={onPress}
      className="min-h-11 min-w-11 items-center justify-center"
    >
      <Animated.View style={[motion, disabled && { opacity: 0.45 }]} className="items-center justify-center gap-1">
        {children}
      </Animated.View>
    </Pressable>
  )
}

export function DiscoveryTool({
  name,
  label,
  onPress,
}: {
  name: 'back' | 'settings' | 'plus' | 'search'
  label: string
  onPress(): void
}) {
  const dark = name === 'settings'
  return (
    <DiscoveryButton label={label} onPress={onPress}>
      <View className="size-9 items-center justify-center overflow-hidden rounded-full">
        <PanelLight dark={dark} />
        <DiscoveryIcon name={name} light={dark} />
      </View>
    </DiscoveryButton>
  )
}
