import { useLocalSearchParams } from 'expo-router'

import { BuyFeatureEntry, InvalidBuyEntry } from '@/features/buy/ui/buy-feature-entry'
import { parseBuyRoute } from '@/features/buy/util/buy-values'

export default function BuyRoute() {
  const route = parseBuyRoute(useLocalSearchParams())
  return route ? <BuyFeatureEntry key={JSON.stringify(route)} route={route} /> : <InvalidBuyEntry />
}
