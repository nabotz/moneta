import { getBase58Decoder, signature } from '@solana/kit'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { randomUUID } from 'react-native-quick-crypto'

import { playActionHaptic } from '@/features/shell/util/action-haptics'
import { isMockApi } from '@/features/api/data-access/moneta-api'
import { catalogQueryOptions, useCatalog } from '@/features/api/data-access/use-moneta-api'
import { withMarketDeadline } from '@/features/api/util/market-deadline'
import { useAppCluster } from '@/features/cluster/data-access/cluster-provider'
import { useMonetaWallet, walletSession } from '@/features/wallet/data-access/use-moneta-wallet'
import { WalletSessionError } from '@/features/wallet/data-access/wallet-session'
import { assertSigningQuote, readBuyQuote } from '../util/buy-quote'
import { BUY_CLUSTERS, BuyError, centsToUsdcUnits, modeForCluster, type CatalogBuy } from '../util/buy-values'
import {
  clearIntent,
  isWalletCancellation,
  recordSignature,
  saveDemoReceipt,
  settleIntent,
  startIntent,
  type BuyIntent,
  type BuyLedger,
} from './buy-ledger'
import { buyLedgerFor, useBuyLedger } from './buy-receipts'
import { checkSettlement } from './buy-settlement'
import { buyMessageBase64, prepareMainnetBuy, validateSubmission, type PreparedMainnetBuy } from './buy-transactions'
import { prepareDemoBuy, signDemoBuy, type PreparedDemoBuy } from './demo-buy'
import { DEMO_SKR_PRICE_KEY, useDemoSkrPrice } from './use-demo-skr-price'
import {
  quoteDemoSkr,
  readSkrClock,
  requireFreshSkrQuote,
  SKR_PRICE_CHANGED_MESSAGE,
  skrPriceRemainingMs,
  type DemoSkrQuote,
  type TimedSkrPrice,
} from '../util/demo-skr-payment'

const catalogParams = { currency: 'usd' } as const
const catalogKey = catalogQueryOptions(catalogParams).queryKey
const cancellationNotice = 'You canceled the wallet request. Review the purchase to try again.'
const signingError = 'The wallet could not sign the Demo message. Try signing again.'
const activeDemoSigns = new Set<string>()

type Review = {
  intentId: string
  session: string
  cents: number
  catalog: CatalogBuy
  prepared: PreparedMainnetBuy | PreparedDemoBuy
}

function messageFor(error: unknown, fallback: string) {
  return error instanceof BuyError || error instanceof WalletSessionError ? error.message : fallback
}

function currentReceipt(ledger: BuyLedger, jarOccurrenceId?: string) {
  return ledger.receipts.find((item) =>
    jarOccurrenceId ? item.jarOccurrenceId === jarOccurrenceId : item.intentId === ledger.unseenIntentId,
  )
}

export function useBuyFlow(assetId: string, cents: number | undefined, jarOccurrenceId?: string) {
  const { client, cluster } = useAppCluster()
  const wallet = useMonetaWallet()
  const taker = wallet.account?.address
  const mode = modeForCluster(cluster.id)
  const session = JSON.stringify([cluster.id, cluster.url, wallet.chain, taker])
  const ledger = useBuyLedger(taker, mode)
  const queryClient = useQueryClient()
  const catalog = useCatalog(catalogParams)
  const catalogIndex = useMemo(
    () => new Map(catalog.data?.data.map((entry) => [entry.id, entry])),
    [catalog.data],
  )
  const asset = catalogIndex.get(assetId)
  const quote = useMemo(
    () =>
      readBuyQuote(
        {
          status: catalog.status,
          fetchStatus: catalog.fetchStatus,
          data: catalog.data,
          error: catalog.error,
        },
        assetId,
        isMockApi,
      ),
    [assetId, catalog.data, catalog.error, catalog.fetchStatus, catalog.status],
  )
  const [failedSwap, setFailedSwap] = useState<{ session: string; assetId: string; cents: number; message: string }>()
  const swapError =
    failedSwap?.session === session && failedSwap.assetId === assetId && failedSwap.cents === cents
      ? failedSwap.message
      : undefined
  const [review, setReview] = useState<Review>()
  const [busy, setBusy] = useState<'review' | 'submit'>()
  const [notice, setNotice] = useState<string>()
  const [paymentChoice, setPaymentChoice] = useState<'USDC' | 'SKR'>('USDC')
  const busyLock = useRef(false)
  const latest = useRef<{ session: string; assetId: string; cents: number | undefined } | null>(null)
  useLayoutEffect(() => {
    latest.current = { session, assetId, cents }
    return () => {
      latest.current = null
    }
  }, [session, assetId, cents])
  const receipt = currentReceipt(ledger, jarOccurrenceId)
  const activeReview =
    review?.session === session && review.cents === cents && review.catalog.asset.id === assetId ? review : undefined
  const reviewedSkr = activeReview?.prepared.mode === 'demo' ? activeReview.prepared.skrQuote : undefined
  const skr = useDemoSkrPrice(mode === 'demo' && !receipt, reviewedSkr?.timing)
  const availableSkr = skr.price && cents ? quoteDemoSkr(cents, skr.price) : undefined
  const hasSkrPrice = Boolean(skr.price)
  const canQuoteSkr = Boolean(availableSkr)
  const expiredReview = Boolean(reviewedSkr && (skr.reviewExpired || !skr.price))
  const prepared = quote.error || (expiredReview && busy !== 'submit') ? undefined : activeReview
  const visibleSkr = !expiredReview && reviewedSkr ? reviewedSkr : availableSkr
  const expiresAt = prepared?.prepared.mode === 'mainnet' ? prepared.prepared.swap.expiresAt : undefined

  if (paymentChoice === 'SKR' && !busy) {
    if (mode !== 'demo' || !hasSkrPrice || (cents && !canQuoteSkr)) {
      setPaymentChoice('USDC')
      setReview(undefined)
    } else if (expiredReview) {
      setReview(undefined)
      setNotice(SKR_PRICE_CHANGED_MESSAGE)
    }
  }

  useEffect(() => {
    if (expiresAt === undefined) return
    const timer = setTimeout(
      () => {
        setReview(undefined)
        setNotice('The Jupiter quote expired. Request a new quote.')
      },
      Math.max(0, expiresAt - Date.now()),
    )
    return () => clearTimeout(timer)
  }, [expiresAt])

  const pending = mode === 'mainnet' ? ledger.pending : undefined
  const settlement = useQuery({
    queryKey: ['buy', 'settlement', pending?.intentId, pending?.signature, session],
    enabled: Boolean(pending) && busy !== 'submit',
    retry: false,
    refetchInterval: 4500,
    queryFn: async ({ signal }) => {
      if (!pending) return null
      const result = await checkSettlement(client.rpc, pending, signal)
      const store = buyLedgerFor(pending.walletAddress, pending.mode)
      if (result.status === 'waiting') {
        if (result.signature) {
          const submittedSignature = result.signature
          store.update((current) => recordSignature(current, pending.intentId, submittedSignature))
        }
      } else if (result.status === 'confirmed') {
        store.update((current) => settleIntent(current, pending.intentId, result.receipt))
        void queryClient.invalidateQueries({ queryKey: ['moneta', 'wallet', pending.walletAddress] })
      } else {
        store.update((current) => clearIntent(current, pending.intentId))
        setReview(undefined)
        setNotice(
          result.status === 'expired'
            ? 'The transaction expired before it was finalized. Review a new purchase to try again.'
            : 'The transaction failed on Solana. Review a new purchase to try again.',
        )
      }
      return result.status
    },
  })

  const receiptAsset = receipt ? catalogIndex.get(receipt.assetId) : undefined

  function selectDemoPayment(choice: 'USDC' | 'SKR') {
    if (mode !== 'demo' || busyLock.current || (choice === 'SKR' && !availableSkr)) return
    setPaymentChoice(choice)
    setReview(undefined)
    setNotice(undefined)
  }

  function assertCurrentSkrPrice(quote: DemoSkrQuote | undefined) {
    const latestPrice = queryClient.getQueryState<TimedSkrPrice | null>(DEMO_SKR_PRICE_KEY)
    const now = readSkrClock()
    if (
      !latestPrice?.data ||
      latestPrice.status !== 'success' ||
      !(skrPriceRemainingMs(latestPrice.data.timing, now) > 0)
    ) {
      throw new BuyError('A current SKR price is unavailable. Review the purchase again.', true)
    }
    return requireFreshSkrQuote(quote, now)
  }

  function assertCurrent(expected: { session: string; cents: number }) {
    if (
      latest.current?.session !== expected.session ||
      latest.current.assetId !== assetId ||
      latest.current.cents !== expected.cents ||
      wallet.store.$selectedAccount.get()?.address !== taker
    ) {
      throw new BuyError('Your wallet, network or amount changed. Review the purchase again.', true)
    }
  }

  function retryQuote() {
    if (busyLock.current || catalog.isFetching) return
    setReview(undefined)
    setNotice(undefined)
    if (swapError && quote.buy) {
      void run('review')
    } else {
      setFailedSwap(undefined)
      void catalog.refetch()
    }
  }

  async function run(action: 'review' | 'submit') {
    if (!quote.buy || (action === 'submit' && !prepared)) return
    if (busyLock.current || !cents || !mode || !taker || wallet.chain !== BUY_CLUSTERS[mode]) return
    const store = buyLedgerFor(taker, mode)
    const current = store.store.get()
    if (current.pending || currentReceipt(current, jarOccurrenceId)) return
    const demoSigning = action === 'submit' && mode === 'demo'
    if (demoSigning && activeDemoSigns.has(taker)) return
    if (demoSigning) activeDemoSigns.add(taker)
    busyLock.current = true
    setBusy(action)
    setNotice(undefined)
    setFailedSwap(undefined)
    let intent: BuyIntent | undefined
    let requestedWalletSend = false
    try {
      centsToUsdcUnits(cents)
      assertCurrent({ session, cents })
      const refreshed = await catalog.refetch()
      const fresh = readBuyQuote(refreshed, assetId, isMockApi).buy
      if (!fresh) {
        setReview(undefined)
        return
      }
      assertCurrent({ session, cents })
      if (action === 'review') {
        setReview(undefined)
        const intentId = randomUUID()
        const skrQuote = mode === 'demo' && paymentChoice === 'SKR' ? assertCurrentSkrPrice(availableSkr) : undefined
        const result =
          mode === 'demo'
            ? prepareDemoBuy(fresh, { intentId, walletAddress: taker, spentCents: cents, jarOccurrenceId }, skrQuote)
            : await withMarketDeadline((signal) =>
                prepareMainnetBuy(client.rpc, { taker, catalog: fresh, cents, intentId }, signal),
              ).catch((error) => {
                setFailedSwap({ session, assetId, cents, message: messageFor(error, 'Could not load the swap quote.') })
              })
        if (!result) return
        assertCurrent({ session, cents })
        setReview({ intentId, session, cents, catalog: fresh, prepared: result })
        return
      }
      if (!prepared || prepared.prepared.mode !== mode) {
        throw new BuyError('The catalog changed. Review the updated purchase before signing.', true)
      }
      const { intentId, prepared: transactionReview } = prepared
      const assertReady = () => {
        assertCurrent({ session, cents })
        assertSigningQuote(prepared.catalog, queryClient.getQueryState(catalogKey), mode)
      }
      assertReady()
      const authorization = { expectedAddress: taker, assertCurrent: assertReady }
      if (transactionReview.mode === 'demo') {
        if (transactionReview.skrQuote) assertCurrentSkrPrice(transactionReview.skrQuote)
        const demoReceipt = await signDemoBuy(transactionReview, (payload) =>
          walletSession.authorize(wallet, authorization, (adapter, authorized) => {
            assertReady()
            if (transactionReview.skrQuote) assertCurrentSkrPrice(transactionReview.skrQuote)
            return adapter.signMessages({ addresses: [authorized.addressBase64], payloads: [payload] })
          }),
        )
        assertCurrent({ session, cents })
        if (transactionReview.skrQuote) requireFreshSkrQuote(transactionReview.skrQuote)
        store.update((current) => saveDemoReceipt(current, demoReceipt))
        playActionHaptic('confirm')
        setReview(undefined)
        return
      }
      const { transaction, lifetime, minContextSlot } = await validateSubmission(
        client.rpc,
        transactionReview,
        fresh,
        taker,
        cents,
      )
      assertReady()
      intent = {
        intentId,
        walletAddress: taker,
        mode: 'mainnet',
        assetId,
        spentCents: cents,
        jarOccurrenceId,
        memo: transactionReview.memo,
        messageBase64: buyMessageBase64(transaction),
        blockhash: lifetime.blockhash,
        lastValidBlockHeight: lifetime.lastValidBlockHeight.toString(),
        earliestSlot: minContextSlot.toString(),
        settlement: {
          kind: 'mainnet',
          mint: fresh.listing.mint,
          mintAmounts: transactionReview.mintAmounts,
          minimum: transactionReview.swap.minimum.toString(),
        },
      }
      if (store.update((current) => startIntent(current, intent!)).pending !== intent) return
      const submittedSignature = await walletSession.authorize(wallet, authorization, async (adapter) => {
        assertReady()
        if (Date.now() >= transactionReview.swap.expiresAt) {
          throw new BuyError('The Jupiter quote expired in the wallet. Request a new quote.', true)
        }
        requestedWalletSend = true
        const [bytes] = await adapter.signAndSendTransactions({
          transactions: [transaction],
          minContextSlot: Number(minContextSlot),
          commitment: 'confirmed',
        })
        return signature(getBase58Decoder().decode(bytes))
      })
      store.update((current) => recordSignature(current, intentId, submittedSignature))
      playActionHaptic('confirm')
      setReview(undefined)
    } catch (error) {
      const walletError = error instanceof WalletSessionError ? error.kind : undefined
      const canceled = isWalletCancellation(error) || walletError === 'canceled'
      if (intent && (!requestedWalletSend || canceled)) {
        const id = intent.intentId
        store.update((current) => clearIntent(current, id))
      }
      if (
        (error instanceof BuyError && error.needsReview) ||
        walletError === 'reconnect' ||
        walletError === 'account-changed'
      ) {
        setReview(undefined)
      }
      setNotice(
        canceled
          ? cancellationNotice
          : requestedWalletSend
            ? 'The wallet did not return a signature. Checking Solana for the transaction.'
            : messageFor(
                error,
                demoSigning ? signingError : 'The network request failed. Check your connection and try again.',
              ),
      )
      if (canceled) setReview(undefined)
    } finally {
      if (demoSigning) activeDemoSigns.delete(taker)
      busyLock.current = false
      setBusy(undefined)
    }
  }

  function markReceiptSeen() {
    if (!taker || !mode || !receipt) return
    buyLedgerFor(taker, mode).update((current) =>
      current.unseenIntentId === receipt.intentId ? { ...current, unseenIntentId: undefined } : current,
    )
  }

  return {
    mode,
    wallet,
    taker,
    catalog,
    quoteError: quote.error ?? swapError,
    quoteReady: Boolean(quote.buy) && !swapError,
    retryQuote,
    asset,
    prepared,
    receipt,
    receiptAsset,
    pending,
    busy,
    notice,
    declined: notice === cancellationNotice,
    dismissDecline: () => setNotice(undefined),
    signingFailed: notice === signingError,
    demoPayment: {
      selected: visibleSkr ? paymentChoice : 'USDC',
      skrPayment: visibleSkr?.payment,
      unavailableReason: !skr.price
        ? skr.reason
        : cents
          ? 'This amount is too small to quote in SKR.'
          : 'Enter an amount to see the SKR equivalent.',
      select: selectDemoPayment,
    },
    settlementError: settlement.error
      ? messageFor(settlement.error, 'Confirmation is unavailable from this RPC. Try checking again.')
      : undefined,
    recheck: settlement.refetch,
    run,
    markReceiptSeen,
  }
}
