import { useEffect } from 'react'
import { useRouter } from 'expo-router'

import { markIntroductionSeen } from '@/features/wallet/data-access/introduction-state'
import { WalletAction } from '@/features/wallet/ui/wallet-action'
import { Welcome } from '@/features/wallet/ui/welcome'

export default function Introduction() {
  const router = useRouter()
  useEffect(() => markIntroductionSeen(), [])
  return (
    <Welcome
      title="Own what you see"
      body="Scan a product to find the companies behind it. Save a little each week in your Jar."
      note="Explore without a wallet. Try a simulated buy in Demo when you’re ready."
      onSkip={() => router.dismissTo('/explore')}
      footer={
        <>
          <WalletAction label="Explore companies" onPress={() => router.dismissTo('/explore')} />
          <WalletAction secondary label="Connect wallet" onPress={() => router.replace('/wallet')} />
        </>
      }
    />
  )
}
