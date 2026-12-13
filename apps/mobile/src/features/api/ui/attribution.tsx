import { Linking, Pressable, Text } from 'react-native'

import { typography } from '@/theme/typography'

import { ATTRIBUTION_LABEL, ATTRIBUTION_URL } from '../util/attribution-copy'

export function Attribution() {
  return (
    <Pressable
      accessibilityHint="Opens the CoinGecko API website"
      accessibilityRole="link"
      className="min-h-11 items-center justify-center self-center"
      onPress={() => void Linking.openURL(ATTRIBUTION_URL).catch(() => undefined)}
    >
      <Text className="text-center text-moneta-secondary underline" style={typography.caption}>
        {ATTRIBUTION_LABEL}
      </Text>
    </Pressable>
  )
}
