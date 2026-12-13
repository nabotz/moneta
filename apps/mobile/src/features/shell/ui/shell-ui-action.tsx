import { ActivityIndicator, Pressable, Text } from 'react-native'
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated'
import { useCSSVariable } from 'uniwind'

import { balanceEase } from './shell-ui-motion'
import { typography } from '@/theme/typography'

export function usePressScale(pressedScale: number) {
  const reduceMotion = useReducedMotion()
  const scale = useSharedValue(1)
  return {
    style: useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] })),
    pressIn: () => {
      if (!reduceMotion) scale.set(withTiming(pressedScale, { duration: 75, easing: balanceEase }))
    },
    pressOut: () => {
      scale.set(reduceMotion ? 1 : withTiming(1, { duration: 110, easing: balanceEase }))
    },
  }
}

export function ShellUiAction({
  label,
  compact = false,
  busy = false,
  disabled = false,
  primary = true,
  gold = false,
  onDarkSurface = false,
  onPress,
  testID,
}: {
  compact?: boolean
  label: string
  busy?: boolean
  disabled?: boolean
  primary?: boolean
  /** Gold marks the one action on a screen that moves the user toward owning something: buy, sign or save. */
  gold?: boolean
  onDarkSurface?: boolean
  onPress(): void
  testID?: string
}) {
  const [foreground, background, surface, pressedPrimary, action, pressedAction, onAction] = useCSSVariable([
    '--foreground',
    '--background',
    '--moneta-raised',
    '--moneta-primary-pressed',
    '--moneta-action',
    '--moneta-action-pressed',
    '--moneta-on-action',
  ]) as string[]
  const blocked = disabled || busy
  const useGold = primary && gold && !blocked
  const filled = useGold ? { rest: action, pressed: pressedAction } : { rest: foreground, pressed: pressedPrimary }
  const motion = usePressScale(0.98)
  const color = primary ? (useGold ? onAction : background) : onDarkSurface ? '#f4f4f5' : foreground

  return (
    <Animated.View style={motion.style}>
      <Pressable
        accessibilityLabel={label}
        accessibilityRole="button"
        accessibilityState={{ busy, disabled: blocked }}
        className="items-center justify-center rounded-full px-4 py-2"
        disabled={blocked}
        onPress={onPress}
        onPressIn={motion.pressIn}
        onPressOut={motion.pressOut}
        style={({ pressed }) => ({
          minHeight: compact ? 44 : primary ? 52 : 48,
          backgroundColor: primary
            ? pressed
              ? filled.pressed
              : filled.rest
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
          <Text
            style={[
              compact ? typography.compact : primary ? typography.button : typography.strong,
              { color, textAlign: 'center' },
            ]}
          >
            {label}
          </Text>
        )}
      </Pressable>
    </Animated.View>
  )
}
