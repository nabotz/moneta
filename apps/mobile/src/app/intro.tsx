import { useEffect } from 'react'
import { useRouter } from 'expo-router'

import { useMonetaWallet } from '@/features/wallet/data-access/use-moneta-wallet'
import { markIntroductionSeen } from '@/features/wallet/data-access/introduction-state'
import { WalletAction } from '@/features/wallet/ui/wallet-action'
import { Welcome } from '@/features/wallet/ui/welcome'

export default function Introduction() {
  const router = useRouter()
  const { account } = useMonetaWallet()
  useEffect(() => markIntroductionSeen(), [])
  return (
    <Welcome
      title="Own what you see"
      body="Scan a product to find the companies behind it. Save a little each week in your Jar."
      note="Explore without a wallet. Try a simulated buy in Demo when you’re ready."
      footer={
        <>
          <WalletAction
            label={account ? 'View Jar' : 'Connect wallet'}
            onPress={() => (account ? router.dismissTo('/jar') : router.replace('/wallet'))}
          />
          <WalletAction secondary label="Skip" onPress={() => router.dismissTo('/explore')} />
        </>
      }
    />
  )
}
