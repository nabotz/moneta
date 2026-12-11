import { useState } from 'react'
import { Image, StyleSheet, Text, View } from 'react-native'

import { assetLogoUri } from '@/features/api/data-access/moneta-api'
import { typography } from '@/theme/typography'

export function ExploreUiCompanyMark({
  logoPath,
  symbol,
  size = 38,
  raised = false,
}: {
  logoPath?: string
  symbol: string
  size?: number
  raised?: boolean
}) {
  const uri = assetLogoUri(logoPath)
  const [failed, setFailed] = useState<string>()

  return (
    <View
      accessible={false}
      className={`shrink-0 items-center justify-center overflow-hidden ${raised ? 'bg-moneta-raised' : 'bg-default'}`}
      style={{ width: size, height: size, borderRadius: size / 2 }}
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
        <Text
          adjustsFontSizeToFit
          allowFontScaling={false}
          className="text-foreground"
          minimumFontScale={0.65}
          numberOfLines={1}
          style={typography.label}
        >
          {symbol.slice(0, 3).toUpperCase()}
        </Text>
      )}
    </View>
  )
}
