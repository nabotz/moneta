import { useRouter } from 'expo-router'

import { useMonetaWallet } from '@/features/wallet/data-access/use-moneta-wallet'
import { WalletAction } from '@/features/wallet/ui/wallet-action'
import { WalletUiConnectButton } from '@/features/wallet/ui/wallet-ui-connect-button'
import { Welcome } from '@/features/wallet/ui/welcome'

export default function Introduction() {
  const router = useRouter()
  const { account, connect } = useMonetaWallet()
  return (
    <Welcome
      title="Own what you see"
      body="Scan a product to find the companies behind it. Save a little each week in your Jar."
      note="Explore without a wallet. Try a simulated buy in Demo when you’re ready."
      footer={
        <>
          <WalletAction label="Explore companies" onPress={() => router.dismissTo('/explore')} />
          {account ? (
            <WalletAction secondary label="View Jar" onPress={() => router.dismissTo('/jar')} />
          ) : (
            <WalletUiConnectButton connect={connect} size="sm" />
          )}
        </>
      }
    />
  )
}
