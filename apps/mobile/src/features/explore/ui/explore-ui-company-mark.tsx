import { useState } from 'react'
import { Image, StyleSheet, Text, View } from 'react-native'

import { assetLogoUri } from '@/features/api/data-access/moneta-api'
import { typography } from '@/theme/typography'

// Local copies of the approved Balance marks for offline and sample catalogs.
const marks: Record<string, number> = {
  AAPL: require('@/assets/marks/AAPL.png'),
  CRCL: require('@/assets/marks/CRCL.png'),
  CYPH: require('@/assets/marks/CYPH.png'),
  MU: require('@/assets/marks/MU.png'),
  NVDA: require('@/assets/marks/NVDA.png'),
  OPENAI: require('@/assets/marks/OPENAI.png'),
  RBLX: require('@/assets/marks/RBLX.png'),
  SPCX: require('@/assets/marks/SPCX.png'),
  TSLA: require('@/assets/marks/TSLA.png'),
}

export function ExploreUiCompanyMark({
  logoPath,
  symbol,
  size = 38,
  tile,
}: {
  logoPath?: string
  symbol: string
  size?: number
  tile?: number
}) {
  const uri = assetLogoUri(logoPath)
  const [failed, setFailed] = useState<string>()

  const source = uri && uri !== failed ? { uri } : Object.hasOwn(marks, symbol) ? marks[symbol] : undefined
  const mark = (
    <View
      accessible={false}
      className="shrink-0 items-center justify-center overflow-hidden bg-default"
      style={{ width: size, height: size, borderRadius: size / 2 }}
    >
      {source ? (
        <Image
          accessible={false}
          onError={() => setFailed(uri)}
          resizeMethod="resize"
          resizeMode="contain"
          source={source}
          style={[StyleSheet.absoluteFill, { width: size, height: size }]}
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
  return tile ? (
    <View
      className="shrink-0 items-center justify-center bg-moneta-logo"
      style={{ width: tile, height: tile, borderRadius: tile === 36 ? 12 : 10 }}
    >
      {mark}
    </View>
  ) : (
    mark
  )
}
