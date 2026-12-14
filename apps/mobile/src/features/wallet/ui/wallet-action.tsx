import { Pressable, Text } from 'react-native'
import Animated, {
  Easing,
  FadeIn,
  FadeInRight,
  FadeInLeft,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated'
import { useCSSVariable } from 'uniwind'

import { typography } from '@/theme/typography'

export const ease = Easing.bezier(0.2, 0, 0, 1)
export const enterBody = FadeInRight.withInitialValues({ opacity: 0.22, transform: [{ translateX: 16 }] })
  .duration(220)
  .easing(ease)
export const enterBack = FadeInLeft.withInitialValues({ opacity: 0.22, transform: [{ translateX: -12 }] })
  .duration(180)
  .easing(ease)
export const enterFooter = FadeIn.withInitialValues({ opacity: 0.25 }).duration(155).easing(ease)

export function WalletAction({
  label,
  onPress,
  secondary = false,
  disabled = false,
}: {
  label: string
  onPress(): void
  secondary?: boolean
  disabled?: boolean
}) {
  const reduced = useReducedMotion()
  const scale = useSharedValue(1)
  const motion = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }))
  const [foreground, background, raised, pressedPrimary] = useCSSVariable([
    '--foreground',
    '--background',
    '--moneta-raised',
    '--moneta-primary-pressed',
  ]) as string[]
  return (
    <Animated.View style={motion}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={onPress}
        onPressIn={() => {
          if (!reduced) scale.set(withTiming(0.98, { duration: 75, easing: ease }))
        }}
        onPressOut={() => scale.set(reduced ? 1 : withTiming(1, { duration: 110, easing: ease }))}
        className="items-center justify-center rounded-full px-4 py-2"
        style={({ pressed }) => ({
          minHeight: secondary ? 44 : 52,
          backgroundColor: secondary ? (pressed ? raised : 'transparent') : pressed ? pressedPrimary : foreground,
          opacity: disabled ? 0.65 : 1,
        })}
      >
        <Text
          style={[
            secondary ? typography.strong : typography.ticker,
            { fontSize: secondary ? 14 : 16, color: secondary ? foreground : background, textAlign: 'center' },
          ]}
        >
          {label}
        </Text>
      </Pressable>
    </Animated.View>
  )
}
