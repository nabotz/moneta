import { useEffect, useState } from 'react'
import { Animated, Easing, Text, View } from 'react-native'

import { typography } from '@/theme/typography'
import { TAG_TICKER_DURATION_MS, shouldAnimateTags } from './scan-ui-result-motion'

/**
 * A gold pin and ticker in a fixed slot on the photo.
 *
 * The tag is anchored to a fixed slot in the photo layout, never to a detected point: contract v1
 * returns no coordinates for the objects the model saw. The visible text is the ticker alone, which
 * is what the design specifies for the photo tag; the screen reader gets the company name too.
 *
 * The animated value lives in state rather than a ref so it is created once without reading a ref
 * during render, which the React Compiler lint rules (and React 19) forbid.
 */
export function ScanUiResultTag({
  delay,
  index,
  label,
  reduceMotion,
  style,
  ticker,
}: {
  delay: number
  index: number
  /** Spoken form of the tag: `AAPL, Apple`. */
  label: string
  reduceMotion: boolean
  style: { left: `${number}%`; top: `${number}%` }
  /** The three or four letters shown on the tag. */
  ticker: string
}) {
  const animate = shouldAnimateTags(reduceMotion)
  const [progress] = useState(() => new Animated.Value(animate ? 0 : 1))

  useEffect(() => {
    if (!animate) {
      progress.setValue(1)
      return
    }
    progress.setValue(0)
    const animation = Animated.timing(progress, {
      delay,
      duration: TAG_TICKER_DURATION_MS,
      easing: Easing.out(Easing.quad),
      toValue: 1,
      useNativeDriver: true,
    })
    animation.start()
    return () => {
      animation.stop()
    }
  }, [animate, delay, progress])

  return (
    <Animated.View
      accessible
      accessibilityLabel={label}
      accessibilityRole="text"
      className="absolute"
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
      testID={`scan-tag-${index}`}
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
          {ticker}
        </Text>
      </View>
    </Animated.View>
  )
}
