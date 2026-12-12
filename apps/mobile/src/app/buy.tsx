import { Redirect, useLocalSearchParams } from 'expo-router'

import { BuyFeatureEntry, InvalidBuyEntry } from '@/features/buy/ui/buy-feature-entry'
import { modeForCluster, parseBuyRoute } from '@/features/buy/util/buy-values'
import { useAppCluster } from '@/features/cluster/data-access/cluster-provider'
import { parsePriceAlertBuy } from '@/features/jar-pulse/util/price-alert-buy'

export default function BuyRoute() {
  const params = useLocalSearchParams()
  const { cluster } = useAppCluster()
  const mode = modeForCluster(cluster.id)
  if (Array.isArray(params.source)) return <InvalidBuyEntry />
  if (params.source === 'widget') {
    return (
      <Redirect href={mode && params.mode === mode ? { pathname: '/jar', params: { reviewSave: mode } } : '/jar'} />
    )
  }
  if (params.source === 'price-alert') {
    const route = parsePriceAlertBuy(params, mode)
    return route ? <BuyFeatureEntry key={JSON.stringify(route)} route={route} /> : <Redirect href="/jar" />
  }
  const route = parseBuyRoute(params)
  return route ? <BuyFeatureEntry key={JSON.stringify(route)} route={route} /> : <InvalidBuyEntry />
}
