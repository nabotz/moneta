import { selectionAsync } from 'expo-haptics'
import { useEffect, useState } from 'react'
import { Keyboard, Pressable, StyleSheet, Text, View } from 'react-native'
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated'
import { useCSSVariable } from 'uniwind'

import { typography } from '@/theme/typography'

const TRACK_PADDING = 4

export function ShellUiSegmentedControl<T extends string>({
  active,
  onChange,
  options,
}: {
  active: T
  onChange: (value: T) => void
  options: readonly { id: T; label: string }[]
}) {
  const [width, setWidth] = useState(0)
  const index = Math.max(
    0,
    options.findIndex((option) => option.id === active),
  )
  const offset = useSharedValue(index)
  const reduceMotion = useReducedMotion()
  const indicatorBackground = useCSSVariable('--moneta-raised') as string
  const segmentWidth = options.length ? Math.max(0, width - 2 * TRACK_PADDING) / options.length : 0

  useEffect(() => {
    offset.value = reduceMotion ? index : withTiming(index, { duration: 240, easing: Easing.bezier(0.2, 0.8, 0.2, 1) })
  }, [index, offset, reduceMotion])

  const indicator = useAnimatedStyle(() => ({ transform: [{ translateX: offset.value * segmentWidth }] }))

  return (
    <View
      accessibilityRole="tablist"
      className="relative flex-row rounded-xl bg-default p-1"
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
    >
      <Animated.View
        accessible={false}
        pointerEvents="none"
        style={[styles.indicator, { width: segmentWidth, backgroundColor: indicatorBackground }, indicator]}
      />
      {options.map((option) => {
        const selected = option.id === active
        return (
          <Pressable
            key={option.id}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={option.label}
            className="min-h-12 min-w-12 flex-1 items-center justify-center gap-1 px-2 py-1"
            onPress={() => {
              if (!selected) {
                onChange(option.id)
                void selectionAsync().catch(() => undefined)
              }
              Keyboard.dismiss()
            }}
          >
            <Text
              className={selected ? 'text-center text-foreground' : 'text-center text-muted'}
              style={typography.label}
            >
              {option.label}
            </Text>
            <View className={selected ? 'size-1 rounded-full bg-moneta-gold' : 'size-1'} />
          </Pressable>
        )
      })}
    </View>
  )
}

const styles = StyleSheet.create({
  indicator: {
    position: 'absolute',
    left: TRACK_PADDING,
    top: TRACK_PADDING,
    bottom: TRACK_PADDING,
    borderRadius: 9,
  },
})
