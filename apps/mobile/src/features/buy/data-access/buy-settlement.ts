import {
  address,
  blockhash,
  getBase64Encoder,
  getSignatureFromTransaction,
  getTransactionDecoder,
  signature,
  type Signature,
} from '@solana/kit'

import type { SolanaClient } from '@/features/cluster/data-access/create-solana-client'
import { BuyError, USDC_MINT, centsToUsdcUnits, tokenQuantityUi } from '../util/buy-values'
import type { BuyIntent, BuyReceipt } from './buy-ledger'
import { assertMainnet, buyMessageBase64, walletTokenChanges } from './buy-transactions'

type Rpc = SolanaClient['rpc']
const commitment = 'finalized'

async function findMemoSignature(rpc: Rpc, intent: BuyIntent, minContextSlot: bigint, signal?: AbortSignal) {
  const earliest = BigInt(intent.earliestSlot)
  let before: Signature | undefined
  const limit = 100
  for (;;) {
    const page = await rpc
      .getSignaturesForAddress(address(intent.walletAddress), {
        commitment,
        before,
        limit,
        minContextSlot,
      })
      .send({ abortSignal: signal })
    const match = page.find(
      ({ slot, memo }) => slot >= earliest && (memo === intent.memo || memo?.endsWith(`] ${intent.memo}`)),
    )
    if (match) return match.signature
    const last = page.at(-1)
    if (!last || last.slot < earliest || page.length < limit) return
    before = last.signature
  }
}

type Settlement =
  | { status: 'waiting'; signature?: string }
  | { status: 'failed' | 'expired' }
  | { status: 'confirmed'; receipt: Pick<BuyReceipt, 'quantityUi' | 'confirmedAt' | 'signature'> }

export async function checkSettlement(rpc: Rpc, intent: BuyIntent, signal?: AbortSignal): Promise<Settlement> {
  await assertMainnet(rpc, signal)
  const tip = await rpc.getEpochInfo({ commitment }).send({ abortSignal: signal })
  const currentSignature = intent.signature
    ? signature(intent.signature)
    : await findMemoSignature(rpc, intent, tip.absoluteSlot, signal)

  if (currentSignature) {
    const finalized = await rpc
      .getTransaction(currentSignature, {
        encoding: 'base64',
        maxSupportedTransactionVersion: 0,
        commitment,
      })
      .send({ abortSignal: signal })
    if (finalized?.meta) {
      const transaction = getTransactionDecoder().decode(getBase64Encoder().encode(finalized.transaction[0]))
      if (
        buyMessageBase64(transaction) !== intent.messageBase64 ||
        getSignatureFromTransaction(transaction) !== currentSignature
      ) {
        throw new BuyError(
          'The wallet transaction could not be matched to this purchase. Check its status before trying again.',
        )
      }
      if (finalized.meta.err) return { status: 'failed' }
      if (finalized.blockTime === null) {
        throw new BuyError('The finalized transaction time is unavailable. Check confirmation again.')
      }
      const confirmedAt = new Date(Number(finalized.blockTime) * 1000).toISOString()
      const settlement = intent.settlement
      const { preTokenBalances, postTokenBalances } = finalized.meta
      if (!preTokenBalances || !postTokenBalances) {
        throw new BuyError(
          'The swap finalized. Its token balances are unavailable from this RPC. Check confirmation again.',
        )
      }
      const changes = walletTokenChanges(preTokenBalances, postTokenBalances, intent.walletAddress)
      const quantity = changes.get(settlement.mint) ?? 0n
      if (changes.get(USDC_MINT) !== -centsToUsdcUnits(intent.spentCents) || quantity < BigInt(settlement.minimum)) {
        throw new BuyError('The finalized swap did not match this review. Check the transaction in Solana Explorer.')
      }
      const quantityUi = tokenQuantityUi(quantity, settlement.mintAmounts, Number(finalized.blockTime))
      return { status: 'confirmed', receipt: { quantityUi, signature: currentSignature, confirmedAt } }
    }
  }

  if (tip.blockHeight > BigInt(intent.lastValidBlockHeight)) {
    const [hash, status] = await Promise.all([
      rpc
        .isBlockhashValid(blockhash(intent.blockhash), {
          commitment,
          minContextSlot: tip.absoluteSlot,
        })
        .send({ abortSignal: signal }),
      currentSignature
        ? rpc.getSignatureStatuses([currentSignature], { searchTransactionHistory: true }).send({ abortSignal: signal })
        : null,
    ])
    if (!hash.value && !status?.value[0] && (!status || status.context.slot >= tip.absoluteSlot)) {
      return { status: 'expired' }
    }
  }
  return { status: 'waiting', signature: currentSignature }
}
