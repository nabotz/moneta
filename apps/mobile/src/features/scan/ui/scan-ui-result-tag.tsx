import { Text, View } from 'react-native'
import Animated, { FadeIn } from 'react-native-reanimated'
import { typography } from '@/theme/typography'
import { TAG_TICKER_DURATION_MS, shouldAnimateTags } from './scan-ui-result-motion'

/** Scan matches have fixed display slots on the photo. The API supplies no object coordinates. */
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
  return (
    <Animated.View
      accessible
      accessibilityLabel={label}
      testID={`scan-tag-${index}`}
      entering={shouldAnimateTags(reduceMotion) ? FadeIn.duration(TAG_TICKER_DURATION_MS).delay(delay) : undefined}
      className="absolute flex-row items-center gap-1.5 bg-background"
      style={[
        style,
        { maxWidth: '32%', borderRadius: 9, paddingHorizontal: 10, paddingVertical: 5 },
        index === 2 && { left: undefined, right: '6%' },
      ]}
    >
      <View className="bg-moneta-action" style={{ width: 7, height: 7, borderRadius: 4 }} />
      <Text
        className="shrink text-foreground"
        style={[typography.tag, { fontWeight: '600' }]}
        numberOfLines={1}
        adjustsFontSizeToFit
        maxFontSizeMultiplier={1.3}
      >
        {ticker}
      </Text>
    </Animated.View>
  )
}
