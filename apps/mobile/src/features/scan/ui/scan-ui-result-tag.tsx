import { useEffect, useState } from 'react'
import { Animated, Easing, Platform, Text, View } from 'react-native'

import { typography } from '@/theme/typography'
import { TAG_TICKER_DURATION_MS, TAG_TICKER_TRAVEL_PX, shouldAnimateTags } from './scan-ui-result-motion'

/**
 * One company tag over the photo: a gold pin and the ticker on ink, per the v2 tag component.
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
      useNativeDriver: Platform.OS !== 'web',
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
      className="absolute flex-row items-center gap-1.5 rounded-md bg-foreground px-2 py-1"
      style={[
        style,
        {
          opacity: progress,
          transform: [
            {
              translateY: progress.interpolate({
                inputRange: [0, 1],
                outputRange: [TAG_TICKER_TRAVEL_PX, 0],
              }),
            },
          ],
        },
      ]}
      testID={`scan-tag-${index}`}
    >
      <View accessible={false} className="size-1.5 rounded-full bg-moneta-gold" />
      <Text accessible={false} className="text-background" style={typography.tag}>
        {ticker}
      </Text>
    </Animated.View>
  )
}
