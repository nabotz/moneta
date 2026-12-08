import { useMobileWallet } from '@wallet-ui/react-native-kit'
import { Button } from 'heroui-native/button'
import { Text, View } from 'react-native'

import { isMockApi } from '@/features/api/data-access/moneta-api'
import { useWalletSummary } from '@/features/api/data-access/use-moneta-api'
import { Attribution } from '@/features/api/ui/attribution'
import { useAppCluster } from '@/features/cluster/data-access/cluster-provider'
import { ShellUiPage } from '@/features/shell/ui/shell-ui-page'
import { ToolsFeatureSignAndSendTransaction } from '@/features/tools/tools-feature-sign-and-send-transaction'
import { WalletUiConnectButton } from '@/features/wallet/ui/wallet-ui-connect-button'
import { WalletFeatureAccount } from '@/features/wallet/wallet-feature-account'

const usd = new Intl.NumberFormat('en-US', { currency: 'USD', style: 'currency' })
const tokenAmount = new Intl.NumberFormat('en-US', { maximumFractionDigits: 12 })

export function JarFeatureEntry() {
  const wallet = useMobileWallet()
  const { client, cluster } = useAppCluster()
  const { account, connect, disconnect, getTransactionSigner } = wallet
  const holdings = useWalletSummary(account?.address ?? '')

  return (
    <ShellUiPage contentContainerClassName="py-4">
      {account ? (
        <>
          <WalletFeatureAccount account={account} disconnect={disconnect} />
          {isMockApi ? <Text className="text-sm text-neutral-600 dark:text-neutral-300">Sample holdings</Text> : null}
          {holdings.isPending ? (
            <Text className="text-neutral-700 dark:text-neutral-200">Loading holdings…</Text>
          ) : null}
          {holdings.isError ? (
            <View className="gap-2">
              <Text className="text-neutral-700 dark:text-neutral-200">{holdings.error.message}</Text>
              <Button variant="outline" onPress={() => void holdings.refetch()}>
                Retry
              </Button>
            </View>
          ) : null}
          {holdings.data ? (
            <View className="gap-3">
              <Text className="text-xl font-semibold text-neutral-900 dark:text-white">
                Total value {usd.format(holdings.data.data.totalUsd)}
              </Text>
              {holdings.data.data.holdings.length === 0 ? (
                <Text className="text-neutral-700 dark:text-neutral-200">No holdings yet.</Text>
              ) : null}
              {holdings.data.data.holdings.map((holding) => (
                <View key={holding.mint} className="flex-row justify-between gap-2">
                  <Text className="text-neutral-900 dark:text-white">
                    {tokenAmount.format(holding.amount)} {holding.symbol}
                  </Text>
                  <Text className="text-neutral-900 dark:text-white">{usd.format(holding.valueUsd)}</Text>
                </View>
              ))}
              <Attribution />
            </View>
          ) : null}
          {cluster.id === 'solana:devnet' ? (
            <ToolsFeatureSignAndSendTransaction
              key={account.address}
              account={account}
              client={client}
              defaultText="Moneta T1 test"
              getTransactionSigner={getTransactionSigner}
            />
          ) : null}
        </>
      ) : (
        <>
          <Text className="text-neutral-700 dark:text-neutral-200">Connect a wallet to view your holdings.</Text>
          <WalletUiConnectButton connect={connect} size="lg" />
        </>
      )}
    </ShellUiPage>
  )
}
