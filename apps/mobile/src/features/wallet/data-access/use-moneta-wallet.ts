import type { Address } from '@solana/kit'
import { transact, useMobileWallet } from '@wallet-ui/react-native-kit'
import { useCallback, useLayoutEffect, useRef } from 'react'

import { createWalletSession, WalletSessionError } from './wallet-session'

export const walletSession = createWalletSession(transact)

export function useMonetaWallet() {
  const wallet = useMobileWallet()
  const { chain, identity, store } = wallet
  const latest = useRef<{ chain: typeof chain; store: typeof store } | null>(null)

  useLayoutEffect(() => {
    latest.current = { chain, store }
    return () => {
      latest.current = null
    }
  }, [chain, store])

  const assertCurrent = useCallback(() => {
    if (latest.current?.chain !== chain || latest.current.store !== store) {
      throw new WalletSessionError('changed')
    }
  }, [chain, store])

  const connect = useCallback(
    (fresh = false) => walletSession.connect({ chain, identity, store }, { assertCurrent, fresh }),
    [assertCurrent, chain, identity, store],
  )
  const disconnect = useCallback(
    (address: Address) => walletSession.disconnect({ chain, identity, store }, address),
    [chain, identity, store],
  )

  const getSdkTransactionSigner = wallet.getTransactionSigner
  const getTransactionSigner = useCallback<typeof getSdkTransactionSigner>(
    (address, minContextSlot) => {
      const signer = getSdkTransactionSigner(address, minContextSlot)
      return {
        ...signer,
        signAndSendTransactions: (transactions, config) =>
          walletSession.runExclusive(async () => {
            assertCurrent()
            if (store.$selectedAccount.get()?.address !== address) throw new WalletSessionError('changed')
            return await signer.signAndSendTransactions(transactions, config)
          }),
      }
    },
    [assertCurrent, getSdkTransactionSigner, store],
  )

  return { ...wallet, connect, disconnect, getTransactionSigner }
}
