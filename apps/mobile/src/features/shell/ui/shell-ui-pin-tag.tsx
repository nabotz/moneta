import { useEffect, useState } from 'react'
import { Animated, Easing, Text, View, type StyleProp, type ViewStyle } from 'react-native'

import { typography } from '@/theme/typography'

export function ShellUiPinTag({
  animate,
  delay = 0,
  duration = 220,
  label,
  style,
  testID,
  text,
}: {
  animate: boolean
  delay?: number
  duration?: number
  label?: string
  style?: StyleProp<ViewStyle>
  testID?: string
  text: string
}) {
  const [progress] = useState(() => new Animated.Value(animate ? 0 : 1))

  useEffect(() => {
    if (!animate) {
      progress.setValue(1)
      return
    }
    progress.setValue(0)
    const animation = Animated.timing(progress, {
      delay,
      duration,
      easing: Easing.out(Easing.quad),
      toValue: 1,
      useNativeDriver: true,
    })
    animation.start()
    return () => {
      animation.stop()
    }
  }, [animate, delay, duration, progress])

  return (
    <Animated.View
      accessible
      accessibilityLabel={label ?? text}
      accessibilityRole="text"
      style={[
        style,
        {
          opacity: progress,
          transform: [
            {
              scale: progress.interpolate({
                inputRange: [0, 0.72, 1],
                outputRange: [0.9, 1.035, 1],
              }),
            },
          ],
        },
      ]}
      testID={testID}
    >
      <View className="flex-row items-center gap-1.5 rounded-full bg-moneta-raised px-3 py-1.5">
        <View accessible={false} className="size-1.5 items-center justify-center rounded-full bg-moneta-gold">
          {animate ? (
            <Animated.View
              className="absolute size-3 rounded-full border border-moneta-gold"
              style={{
                opacity: progress.interpolate({ inputRange: [0, 1], outputRange: [0.8, 0] }),
                transform: [{ scale: progress.interpolate({ inputRange: [0, 1], outputRange: [0.65, 1.8] }) }],
              }}
            />
          ) : null}
        </View>
        <Text accessible={false} className="text-foreground" style={typography.tag}>
          {text}
        </Text>
      </View>
    </Animated.View>
  )
}
