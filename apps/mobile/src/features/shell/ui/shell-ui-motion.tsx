import { useFocusEffect } from 'expo-router'
import { useCallback, useEffect, useRef, useState, type PropsWithChildren } from 'react'
import { AccessibilityInfo } from 'react-native'
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated'

import { observeSystemReduceMotion } from './shell-ui-reduce-motion'

export const balanceEase = Easing.bezier(0.2, 0, 0, 1)

export function useSystemReduceMotion() {
  const [reduced, setReduced] = useState(useReducedMotion())
  useEffect(() => {
    return observeSystemReduceMotion(AccessibilityInfo, setReduced)
  }, [])
  return reduced
}

// Root stack only. Nested tab switches use the tab navigator's own progress.
export function ShellUiScreen({ children }: PropsWithChildren) {
  const reduced = useSystemReduceMotion()
  const visited = useRef(false)
  const progress = useSharedValue(reduced ? 1 : 0)
  const start = useSharedValue(16)
  useFocusEffect(
    useCallback(() => {
      const back = visited.current
      visited.current = true
      start.set(back ? -12 : 16)
      progress.set(reduced ? 1 : 0)
      if (!reduced) progress.set(withTiming(1, { duration: back ? 180 : 220, easing: balanceEase }))
      return () => cancelAnimation(progress)
    }, [progress, start, reduced]),
  )
  const style = useAnimatedStyle(() => ({
    opacity: 0.22 + progress.value * 0.78,
    transform: [{ translateX: start.value * (1 - progress.value) }],
  }))
  return <Animated.View style={[{ flex: 1 }, style]}>{children}</Animated.View>
}
