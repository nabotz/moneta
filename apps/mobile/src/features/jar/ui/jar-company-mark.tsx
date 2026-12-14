import { Image } from 'react-native'
import { ExploreUiCompanyMark } from '@/features/explore/ui/explore-ui-company-mark'

const sampleMarks: Record<string, number> = {
  // Same CoinGecko marks used in the approved v4 gallery.
  apple: require('./marks/AAPL.png'),
  nvidia: require('./marks/NVDA.png'),
  'micron-technology': require('./marks/MU.png'),
}

export function JarCompanyMark({ assetId, logoPath, symbol }: { assetId: string; logoPath?: string; symbol: string }) {
  const sample = sampleMarks[assetId]
  if (logoPath || !sample) return <ExploreUiCompanyMark size={40} symbol={symbol} logoPath={logoPath} />
  return (
    <Image
      accessible={false}
      className="size-10 rounded-full"
      resizeMethod="resize"
      resizeMode="contain"
      source={sample}
    />
  )
}
