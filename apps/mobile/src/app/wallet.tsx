import { useEffect } from 'react'
import { useRouter, useNavigation } from 'expo-router'
import { Pressable, Text, View } from 'react-native'

import { modeForCluster } from '@/features/buy/util/buy-values'
import { useAppCluster } from '@/features/cluster/data-access/cluster-provider'
import { useMonetaWallet } from '@/features/wallet/data-access/use-moneta-wallet'
import { WalletAction } from '@/features/wallet/ui/wallet-action'
import { WalletUiConnectButton } from '@/features/wallet/ui/wallet-ui-connect-button'
import { Welcome } from '@/features/wallet/ui/welcome'
import { typography } from '@/theme/typography'

export default function ConnectWallet() {
  const router = useRouter()
  const { cluster } = useAppCluster()
  const mode = modeForCluster(cluster.id)
  const { connect, account } = useMonetaWallet()
  const navigation = useNavigation()
  useEffect(() => {
    if (account && navigation.isFocused()) {
      if (router.canGoBack()) router.back()
      else router.replace('/jar')
    }
  }, [account, navigation, router])
  const demo = mode === 'demo'
  const change = () => router.push('/settings/network')
  const leave = () => (router.canGoBack() ? router.back() : router.replace('/explore'))
  return (
    <Welcome
      compact
      title="Connect a wallet"
      body="Use your Solana wallet to approve each purchase. Connecting alone moves no funds."
      note={
        !mode
          ? 'Choose Mainnet or Demo in Settings to continue.'
          : demo
            ? 'In Demo, you sign a message to add a simulated holding on this phone.'
            : 'Mainnet uses real USDC and SOL. The swap may also create a token account with a SOL deposit.'
      }
      footer={
        <>
          {!mode ? (
            <WalletAction label="Choose network" onPress={change} />
          ) : account ? (
            <WalletAction label="View Jar" onPress={() => router.dismissTo('/jar')} />
          ) : (
            <WalletUiConnectButton connect={connect} handoff />
          )}
          <WalletAction secondary label="Keep browsing" onPress={leave} />
        </>
      }
    >
      <View className="min-h-11 flex-row flex-wrap items-center justify-between gap-x-2">
        <Text className="text-foreground" style={typography.section}>
          Current network
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Change network"
          className="min-h-11 min-w-11 justify-center active:opacity-60"
          onPress={change}
        >
          <Text className="text-moneta-secondary" style={typography.label}>
            Change
          </Text>
        </Pressable>
      </View>
      <View className="mb-1.5 min-h-11 flex-row flex-wrap items-center justify-between gap-x-2">
        <Text className="text-moneta-secondary" style={[typography.body, { fontSize: 14 }]}>
          {!mode ? 'Other' : demo ? 'Demo' : 'Mainnet'}
        </Text>
        <Text className="text-foreground" style={[typography.ticker, { fontSize: 14 }]}>
          {!mode ? 'Unavailable' : demo ? 'No funds needed' : 'Real funds'}
        </Text>
      </View>
    </Welcome>
  )
}
