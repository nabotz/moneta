import { SettingsPage } from '@/features/settings/preferences'
import { useMonetaWallet } from '@/features/wallet/data-access/use-moneta-wallet'
import { WalletFeatureAccount } from '@/features/wallet/wallet-feature-account'
import { WalletUiConnectButton } from '@/features/wallet/ui/wallet-ui-connect-button'

export default function WalletSettings() {
  const { account, connect, disconnect } = useMonetaWallet()
  return (
    <SettingsPage title="Wallet">
      {account ? (
        <WalletFeatureAccount account={account} connect={connect} disconnect={disconnect} />
      ) : (
        <WalletUiConnectButton connect={connect} size="lg">
          Connect wallet
        </WalletUiConnectButton>
      )}
    </SettingsPage>
  )
}
