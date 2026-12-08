import { useMobileWallet } from '@wallet-ui/react-native-kit'
import { Button } from 'heroui-native/button'
import { Text, View } from 'react-native'

import { isMockApi } from '@/features/api/data-access/moneta-api'
import { useWalletSummary } from '@/features/api/data-access/use-moneta-api'
import { Attribution } from '@/features/api/ui/attribution'
import { useAppCluster } from '@/features/cluster/data-access/cluster-provider'
import { ShellUiListSkeleton } from '@/features/shell/ui/shell-ui-list-skeleton'
import { ShellUiPage } from '@/features/shell/ui/shell-ui-page'
import { ToolsFeatureSignAndSendTransaction } from '@/features/tools/tools-feature-sign-and-send-transaction'
import { WalletUiConnectButton } from '@/features/wallet/ui/wallet-ui-connect-button'
import { WalletFeatureAccount } from '@/features/wallet/wallet-feature-account'
import { typography } from '@/theme/typography'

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
          {isMockApi ? (
            <Text className="text-muted" style={typography.caption}>
              Sample holdings
            </Text>
          ) : null}
          {holdings.isPending ? <ShellUiListSkeleton label="Loading holdings" showTotal /> : null}
          {holdings.isError ? (
            <View className="gap-2">
              <Text className="text-foreground" style={typography.body}>
                {holdings.error.message}
              </Text>
              <Button className="min-h-12 rounded-xl" variant="outline" onPress={() => void holdings.refetch()}>
                Retry
              </Button>
            </View>
          ) : null}
          {holdings.data ? (
            <View className="gap-3">
              <Text className="text-muted" style={typography.label}>
                Total value
              </Text>
              <Text className="text-foreground" style={[typography.hero, typography.amount]}>
                {usd.format(holdings.data.data.totalUsd)}
              </Text>
              {holdings.data.data.holdings.length === 0 ? (
                <Text className="text-muted" style={typography.body}>
                  No holdings yet.
                </Text>
              ) : null}
              <View>
                {holdings.data.data.holdings.map((holding) => (
                  <View
                    key={holding.mint}
                    className="flex-row flex-wrap justify-between gap-x-3 border-b border-border py-3"
                  >
                    <Text className="text-foreground" style={[typography.body, typography.amount]}>
                      {tokenAmount.format(holding.amount)} {holding.symbol}
                    </Text>
                    <Text className="text-foreground" style={[typography.strong, typography.amount]}>
                      {usd.format(holding.valueUsd)}
                    </Text>
                  </View>
                ))}
              </View>
              <Attribution />
            </View>
          ) : null}
          <WalletFeatureAccount account={account} disconnect={disconnect} />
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
          <Text className="text-foreground" style={typography.body}>
            Connect a wallet to view your holdings.
          </Text>
          <WalletUiConnectButton connect={connect} size="lg">
            Connect wallet
          </WalletUiConnectButton>
        </>
      )}
    </ShellUiPage>
  )
}
