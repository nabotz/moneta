import { useStore } from '@nanostores/react'
import { atom } from 'nanostores'
import { createMMKV } from 'react-native-mmkv'

import type { BuyMode } from '../util/buy-values'
import { EMPTY_LEDGER, restoreBuyLedger, type BuyLedger } from './buy-ledger'

export type { BuyReceipt } from './buy-ledger'
export type { BuyMode } from '../util/buy-values'

const storage = createMMKV({ id: 'moneta-buys' })
const ledgers = new Map<string, ReturnType<typeof loadLedger>>()

function loadLedger(key: string, mode: BuyMode) {
  return atom(restoreBuyLedger(storage.getString(key), mode))
}

const emptyLedger = atom(EMPTY_LEDGER)

export function buyLedgerFor(walletAddress: string, mode: BuyMode) {
  const key = `v1:${mode}:${walletAddress}`
  let store = ledgers.get(key)
  if (!store) {
    store = loadLedger(key, mode)
    ledgers.set(key, store)
  }
  const current = store
  return {
    store: current,
    update(change: (ledger: BuyLedger) => BuyLedger) {
      const prior = current.get()
      const next = change(prior)
      if (next !== prior) {
        storage.set(key, JSON.stringify(next))
        current.set(next)
      }
      return next
    },
  }
}

export function useBuyLedger(walletAddress: string | undefined, mode: BuyMode | undefined) {
  return useStore(walletAddress && mode ? buyLedgerFor(walletAddress, mode).store : emptyLedger)
}

/** Confirmed receipts for the selected wallet and buy mode, newest first. */
export function useBuyReceipts(walletAddress: string | undefined, mode: BuyMode | undefined) {
  return useBuyLedger(walletAddress, mode).receipts
}
