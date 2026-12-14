import { useEffect, useState } from 'react'
import { Keyboard, Pressable, Text, View, useWindowDimensions } from 'react-native'
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated'
import { typography } from '@/theme/typography'
import { ease } from './preferences'

export function PreferenceSegments<T extends string>({
  value,
  options,
  onChange,
  days = false,
}: {
  value: T
  options: readonly { id: T; label: string }[]
  onChange(value: T): void
  days?: boolean
}) {
  const [width, setWidth] = useState(0)
  const { fontScale } = useWindowDimensions()
  const reduced = useReducedMotion()
  const index = options.findIndex((o) => o.id === value)
  const position = useSharedValue(index)
  useEffect(() => {
    position.set(reduced ? index : withTiming(index, { duration: 180, easing: ease }))
  }, [index, position, reduced])
  const wrapDays = days && width > 0 && width < 308
  const stack = !days && width > 0 && width / fontScale < 174
  const pad = days ? 0 : 4
  const cell = (width - 2 * pad) / options.length
  const indicator = useAnimatedStyle(() => ({ transform: [{ translateX: position.value * cell }] }))
  return (
    <View
      accessibilityRole="radiogroup"
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      className={days ? '' : 'rounded-full bg-moneta-panel'}
      style={{
        padding: pad,
        flexDirection: stack ? 'column' : 'row',
        flexWrap: wrapDays ? 'wrap' : 'nowrap',
        gap: wrapDays ? 6 : 0,
        borderRadius: stack ? 22 : 32,
      }}
    >
      {days && !wrapDays
        ? options.map(({ id }, i) => (
            <View
              key={id}
              className="absolute bottom-0 top-0 rounded-full bg-moneta-panel"
              style={{ left: i * cell + 3, width: Math.max(0, cell - 6) }}
            />
          ))
        : null}
      {!stack && !wrapDays && width > 0 && index >= 0 ? (
        <Animated.View
          pointerEvents="none"
          className="absolute rounded-full bg-foreground"
          style={[{ top: pad, bottom: pad, left: days ? 3 : pad, width: cell - (days ? 6 : 0) }, indicator]}
        />
      ) : null}
      {options.map(({ id, label }) => (
        <Pressable
          key={id}
          accessibilityRole="radio"
          accessibilityLabel={label}
          accessibilityState={{ checked: value === id }}
          style={wrapDays ? { width: Math.max(44, (width - 18) / 4) } : undefined}
          onPress={() => {
            Keyboard.dismiss()
            onChange(id)
          }}
          className={
            'min-h-11 items-center justify-center rounded-full py-1 active:opacity-60 ' +
            (stack || wrapDays ? (id === value ? 'bg-foreground' : 'bg-moneta-panel') : 'flex-1')
          }
        >
          <Text
            style={[typography.strong, { fontSize: 14 }]}
            className={value === id ? 'text-background' : 'text-moneta-secondary'}
          >
            {days && !wrapDays ? label[0] : label}
          </Text>
        </Pressable>
      ))}
    </View>
  )
}
export function PreferenceToggle({ value }: { value: boolean }) {
  const reduced = useReducedMotion()
  const x = useSharedValue(value ? 18 : 0)
  useEffect(() => {
    const next = value ? 18 : 0
    x.set(reduced ? next : withTiming(next, { duration: 180, easing: ease }))
  }, [x, value, reduced])
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }))
  return (
    <View className={`h-7 w-[46px] justify-center rounded-full px-1 ${value ? 'bg-foreground' : 'bg-moneta-dock'}`}>
      <Animated.View
        className={`size-5 rounded-full ${value ? 'bg-background' : 'bg-moneta-secondary'}`}
        style={style}
      />
    </View>
  )
}
