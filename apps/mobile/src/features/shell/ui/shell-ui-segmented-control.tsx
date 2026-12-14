import { useCallback, useEffect, useRef, useState } from 'react'
import { Keyboard, Pressable, StyleSheet, Text, View } from 'react-native'
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated'
import { useCSSVariable } from 'uniwind'

import { typography } from '@/theme/typography'

import { balanceEase, useSystemReduceMotion } from './shell-ui-motion'
const TRACK_PADDING = 4

export function ShellUiSegmentedControl<T extends string>({
  active,
  onChange,
  options,
  pill = false,
  disabled = false,
}: {
  active: T
  onChange: (value: T) => void
  options: readonly { id: T; label: string; disabled?: boolean }[]
  pill?: boolean
  disabled?: boolean
}) {
  const [width, setWidth] = useState(0)
  const activeIndex = Math.max(
    0,
    options.findIndex((option) => option.id === active),
  )
  const [selection, setSelection] = useState({ activeIndex, index: activeIndex })
  const selectedIndex = selection.activeIndex === activeIndex ? selection.index : activeIndex
  if (selection.activeIndex !== activeIndex) {
    setSelection({ activeIndex, index: activeIndex })
  }

  const offset = useSharedValue(activeIndex)
  const indicatorTarget = useRef(activeIndex)
  const reduceMotion = useSystemReduceMotion()
  const indicatorBackground = useCSSVariable(pill ? '--foreground' : '--moneta-raised') as string
  const segmentWidth = options.length ? Math.max(0, width - 2 * TRACK_PADDING) / options.length : 0

  const moveIndicator = useCallback(
    (index: number) => {
      if (indicatorTarget.current === index && !reduceMotion) return
      indicatorTarget.current = index
      offset.set(reduceMotion ? index : withTiming(index, { duration: 180, easing: balanceEase }))
    },
    [offset, reduceMotion],
  )

  useEffect(() => {
    moveIndicator(activeIndex)
  }, [activeIndex, moveIndicator])

  const indicator = useAnimatedStyle(() => ({ transform: [{ translateX: offset.value * segmentWidth }] }))

  return (
    <View
      accessibilityRole="tablist"
      className={pill ? 'relative flex-row rounded-full bg-default p-1' : 'relative flex-row rounded-xl bg-default p-1'}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
    >
      <Animated.View
        accessible={false}
        pointerEvents="none"
        style={[
          styles.indicator,
          { width: segmentWidth, backgroundColor: indicatorBackground, borderRadius: pill ? 28 : 9 },
          indicator,
        ]}
      />
      {options.map((option, index) => {
        const selected = index === selectedIndex
        return (
          <Pressable
            key={option.id}
            accessibilityRole="tab"
            accessibilityState={{ selected, disabled: disabled || option.disabled }}
            disabled={disabled || option.disabled}
            accessibilityLabel={option.label}
            className={
              pill
                ? 'min-h-11 min-w-11 flex-1 items-center justify-center rounded-full px-1 py-1 active:opacity-80'
                : 'min-h-12 min-w-12 flex-1 items-center justify-center gap-1 px-2 py-1'
            }
            onPress={() => {
              if (!selected) {
                moveIndicator(index)
                setSelection({ activeIndex, index })
                onChange(option.id)
              }
              Keyboard.dismiss()
            }}
          >
            <Text
              className={
                selected
                  ? pill
                    ? 'text-center text-background'
                    : 'text-center text-foreground'
                  : 'text-center text-moneta-secondary'
              }
              style={pill ? typography.compact : typography.label}
            >
              {option.label}
            </Text>
            {!pill ? <View className={selected ? 'size-1 rounded-full bg-moneta-gold' : 'size-1'} /> : null}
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
