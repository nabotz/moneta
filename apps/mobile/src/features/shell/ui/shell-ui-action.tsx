import { ImpactFeedbackStyle, impactAsync } from 'expo-haptics'
import { ActivityIndicator, Pressable, Text } from 'react-native'
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated'
import { useCSSVariable } from 'uniwind'

import { typography } from '@/theme/typography'

export function usePressScale(pressedScale: number) {
  const reduceMotion = useReducedMotion()
  const scale = useSharedValue(1)
  return {
    style: useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] })),
    pressIn: () => {
      if (!reduceMotion) scale.set(withTiming(pressedScale, { duration: 90 }))
    },
    pressOut: () => {
      scale.set(reduceMotion ? 1 : withTiming(1, { duration: 160 }))
    },
  }
}

export function ShellUiAction({
  label,
  busy = false,
  disabled = false,
  primary = true,
  onDarkSurface = false,
  onPress,
  testID,
}: {
  label: string
  busy?: boolean
  disabled?: boolean
  primary?: boolean
  onDarkSurface?: boolean
  onPress(): void
  testID?: string
}) {
  const [foreground, background, surface, pressedPrimary] = useCSSVariable([
    '--foreground',
    '--background',
    '--moneta-raised',
    '--moneta-primary-pressed',
  ]) as string[]
  const motion = usePressScale(primary ? 0.97 : 0.98)
  const color = primary ? background : onDarkSurface ? '#f4f4f5' : foreground
  const blocked = disabled || busy

  return (
    <Animated.View style={motion.style}>
      <Pressable
        accessibilityLabel={label}
        accessibilityRole="button"
        accessibilityState={{ busy, disabled: blocked }}
        className="items-center justify-center rounded-full px-4 py-2"
        disabled={blocked}
        onPress={() => {
          if (primary) void impactAsync(ImpactFeedbackStyle.Light).catch(() => undefined)
          onPress()
        }}
        onPressIn={motion.pressIn}
        onPressOut={motion.pressOut}
        style={({ pressed }) => ({
          minHeight: primary ? 52 : 48,
          backgroundColor: primary
            ? pressed
              ? pressedPrimary
              : foreground
            : pressed
              ? onDarkSurface
                ? '#1d1d20'
                : surface
              : 'transparent',
          opacity: disabled ? 0.4 : 1,
        })}
        testID={testID}
      >
        {busy ? (
          <ActivityIndicator color={color} />
        ) : (
          <Text style={[typography.strong, { color, textAlign: 'center' }]}>{label}</Text>
        )}
      </Pressable>
    </Animated.View>
  )
}
