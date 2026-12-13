import { useEffect, useState } from 'react'
import { Keyboard, Pressable, Text, View } from 'react-native'
import Animated, { Easing, useSharedValue, useAnimatedStyle, withTiming } from 'react-native-reanimated'
import { useUniwind } from 'uniwind'
import { typography } from '@/theme/typography'

export function DiscoverySegments<T extends string>({
  options,
  active,
  onChange,
  period = false,
}: {
  options: readonly { id: T; label: string }[]
  active: T
  onChange(value: T): void
  period?: boolean
}) {
  const index = options.findIndex((option) => option.id === active)
  const [width, setWidth] = useState(0)
  const { theme } = useUniwind()
  const inset = period ? 3 : 4
  const step = Math.max(0, width - inset * 2) / options.length
  const position = useSharedValue(index)
  useEffect(() => {
    position.set(withTiming(index, { duration: 180, easing: Easing.bezier(0.2, 0, 0, 1) }))
  }, [index, position])
  const slide = useAnimatedStyle(() => ({ transform: [{ translateX: position.value * step }] }))
  return (
    <View
      accessibilityRole="tablist"
      className={period ? 'flex-row rounded-full bg-default' : 'flex-row rounded-full bg-moneta-panel'}
      style={{ padding: inset }}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
    >
      <Animated.View
        pointerEvents="none"
        className="absolute rounded-full bg-foreground"
        style={[
          { left: inset, top: inset, bottom: inset, width: step },
          period && { backgroundColor: theme === 'dark' ? '#303236' : 'white' },
          slide,
        ]}
      />
      {options.map(({ id, label }) => (
        <Pressable
          key={id}
          accessibilityRole="tab"
          accessibilityState={{ selected: id === active }}
          className="min-h-11 flex-1 items-center justify-center px-1 py-1"
          onPress={() => {
            Keyboard.dismiss()
            onChange(id)
          }}
        >
          <Text
            className={id !== active ? 'text-moneta-secondary' : period ? 'text-foreground' : 'text-background'}
            style={[typography.label, { fontWeight: id === active ? '600' : '500', textAlign: 'center' }]}
          >
            {label}
          </Text>
        </Pressable>
      ))}
    </View>
  )
}
