import { Linking, Pressable, Text } from 'react-native'

import { typography } from '@/theme/typography'

import { ATTRIBUTION_LABEL, ATTRIBUTION_URL } from '../util/attribution-copy'

export function Attribution() {
  return (
    <Pressable
      accessibilityHint="Opens the CoinGecko API website"
      accessibilityRole="link"
      className="min-h-12 justify-center self-start"
      onPress={() => void Linking.openURL(ATTRIBUTION_URL).catch(() => undefined)}
    >
      <Text className="text-muted underline" style={typography.caption}>
        {ATTRIBUTION_LABEL}
      </Text>
    </Pressable>
  )
}
