import { useEffect } from 'react'
import { View, type ViewProps } from 'react-native'
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated'
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg'
import { useCSSVariable } from 'uniwind'
import { useSystemReduceMotion } from './shell-ui-motion'

export function ShellUiShimmer({ className, style, ...props }: ViewProps) {
  const reduced = useSystemReduceMotion()
  const highlight = useCSSVariable('--moneta-raised') as string
  const phase = useSharedValue(-1)
  const width = useSharedValue(0)
  useEffect(() => {
    if (reduced) return
    phase.set(-1)
    phase.set(withRepeat(withTiming(1, { duration: 1500, easing: Easing.linear }), -1))
    return () => cancelAnimation(phase)
  }, [phase, reduced])
  const shift = useAnimatedStyle(() => ({ transform: [{ translateX: phase.value * width.value }] }))
  return (
    <View
      {...props}
      className={`overflow-hidden bg-default ${className ?? ''}`}
      style={style}
      onLayout={({ nativeEvent }) => width.set(nativeEvent.layout.width)}
    >
      {reduced ? null : (
        <Animated.View pointerEvents="none" className="absolute inset-0" style={shift}>
          <Svg width="100%" height="100%" accessible={false}>
            <Defs>
              <LinearGradient id="shine" x1="0%" x2="100%" y1="0%" y2="35%">
                <Stop offset="0" stopColor={highlight} stopOpacity={0} />
                <Stop offset="0.5" stopColor={highlight} />
                <Stop offset="1" stopColor={highlight} stopOpacity={0} />
              </LinearGradient>
            </Defs>
            <Rect width="100%" height="100%" fill="url(#shine)" />
          </Svg>
        </Animated.View>
      )}
    </View>
  )
}
