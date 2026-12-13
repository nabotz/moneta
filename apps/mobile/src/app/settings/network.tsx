import { useRouter } from 'expo-router'
import { BUY_CLUSTERS } from '@/features/buy/util/buy-values'
import { useAppCluster } from '@/features/cluster/data-access/cluster-provider'
import { PreferenceRow, SettingsPage } from '@/features/settings/preferences'

export default function NetworkSettingsRoute() {
  const { cluster, clusters, setCluster } = useAppCluster()
  const router = useRouter()
  return (
    <SettingsPage title="Network">
      {(['demo', 'mainnet'] as const).map((mode) => {
        const id = BUY_CLUSTERS[mode]
        const enabled = clusters.some((item) => item.id === id && item.isEnabled)
        const description =
          mode === 'demo'
            ? 'Simulate a buy with a signed wallet message. No funds are needed.'
            : 'Use real USDC and SOL on Solana.'
        return (
          <PreferenceRow
            key={mode}
            title={mode === 'demo' ? 'Demo' : 'Mainnet'}
            detail={enabled ? description : description + ' Set an RPC URL in Cluster first.'}
            checked={cluster.id === id}
            onPress={() => {
              if (enabled) setCluster(id)
              else router.push('/settings/cluster')
            }}
          />
        )
      })}
    </SettingsPage>
  )
}
