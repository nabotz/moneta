import MaterialIcons from '@expo/vector-icons/MaterialIcons'
import { Stack, useRouter } from 'expo-router'
import { Pressable, Text, View } from 'react-native'

import { BUY_CLUSTERS, type BuyMode } from '@/features/buy/util/buy-values'
import { useAppCluster } from '@/features/cluster/data-access/cluster-provider'
import { useTheme } from '@/features/shell/data-access/use-theme'
import { ShellUiPage } from '@/features/shell/ui/shell-ui-page'
import { typography } from '@/theme/typography'

const options: { mode: BuyMode; title: string; description: string }[] = [
  { mode: 'mainnet', title: 'Mainnet', description: 'Buy with real USDC on Solana.' },
  {
    mode: 'demo',
    title: 'Demo',
    description: 'Sign a wallet message and see a simulated holding. No funds are needed.',
  },
]

export default function NetworkSettingsRoute() {
  const { cluster, clusters, setCluster } = useAppCluster()
  const { tintColor } = useTheme()
  const router = useRouter()

  return (
    <ShellUiPage contentClassName="gap-0">
      <Stack.Screen options={{ title: 'Network' }} />
      {options.map(({ mode, title, description }) => {
        const id = BUY_CLUSTERS[mode]
        const enabled = clusters.some((item) => item.id === id && item.isEnabled)
        const selected = cluster.id === id
        return (
          <Pressable
            key={mode}
            accessibilityLabel={title}
            accessibilityHint={enabled ? description : 'Opens Cluster to configure an RPC URL.'}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            className="min-h-12 flex-row items-center gap-4 border-b border-border py-4 active:bg-default"
            onPress={() => {
              if (enabled) setCluster(id)
              else router.push('/settings/cluster')
            }}
          >
            <MaterialIcons
              accessible={false}
              name={selected ? 'radio-button-checked' : 'radio-button-unchecked'}
              size={22}
              color={tintColor}
            />
            <View className="flex-1 gap-1">
              <Text className="text-foreground" style={typography.strong}>
                {title}
              </Text>
              <Text className="text-muted" style={typography.body}>
                {enabled ? description : 'Set an RPC URL in Cluster to use this network.'}
              </Text>
            </View>
          </Pressable>
        )
      })}
    </ShellUiPage>
  )
}
