import { useState } from 'react'
import { Image, StyleSheet, Text, View } from 'react-native'

import { assetLogoUri } from '@/features/api/data-access/moneta-api'
import { typography } from '@/theme/typography'

export function ExploreUiCompanyMark({
  logoPath,
  symbol,
  size = 38,
  dimmed = false,
}: {
  logoPath?: string
  symbol: string
  size?: number
  dimmed?: boolean
}) {
  const uri = assetLogoUri(logoPath)
  const [failed, setFailed] = useState<string>()

  return (
    <View
      accessible={false}
      className="shrink-0 items-center justify-center overflow-hidden bg-default"
      style={{ width: size, height: size, borderRadius: size / 2, opacity: dimmed ? 0.6 : 1 }}
    >
      {uri && uri !== failed ? (
        <Image
          accessible={false}
          onError={() => setFailed(uri)}
          resizeMode="contain"
          source={{ uri }}
          style={StyleSheet.absoluteFill}
        />
      ) : (
        <Text className="text-foreground" maxFontSizeMultiplier={1.6} style={typography.label}>
          {symbol.slice(0, 2).toUpperCase()}
        </Text>
      )}
    </View>
  )
}
