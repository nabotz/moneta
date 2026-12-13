import type { BuyMode, MintAmounts } from '../util/buy-values'
import type { DemoSkrPayment } from '../util/demo-skr-payment'

export type BuyReceipt = Readonly<{
  intentId: string
  walletAddress: string
  mode: BuyMode
  assetId: string
  spentCents: number
  quantityUi: string
  signature: string
  confirmedAt: string
  jarOccurrenceId?: string
  proof?: Readonly<{ kind: 'wallet-message'; message: string }>
  skrPayment?: DemoSkrPayment
}>

export type BuyIntent = Omit<
  BuyReceipt,
  'mode' | 'quantityUi' | 'signature' | 'confirmedAt' | 'proof' | 'skrPayment'
> & {
  mode: 'mainnet'
  memo: string
  messageBase64: string
  blockhash: string
  lastValidBlockHeight: string
  earliestSlot: string
  signature?: string
  settlement: { kind: 'mainnet'; mint: string; mintAmounts: MintAmounts; minimum: string }
}

export type BuyLedger = Readonly<{
  pending?: BuyIntent
  receipts: readonly BuyReceipt[]
  unseenIntentId?: string
}>

export const EMPTY_LEDGER: BuyLedger = { receipts: [] }

export function restoreBuyLedger(saved: string | undefined, mode: BuyMode): BuyLedger {
  if (!saved) return EMPTY_LEDGER
  const ledger = JSON.parse(saved) as BuyLedger
  // Retain old Demo receipts and leave interrupted devnet memo attempts behind.
  return mode === 'demo' ? { ...ledger, pending: undefined } : ledger
}

function alreadyRecorded(
  ledger: BuyLedger,
  { intentId, jarOccurrenceId, signature }: Pick<BuyReceipt, 'intentId' | 'jarOccurrenceId'> & { signature?: string },
) {
  return ledger.receipts.some(
    (receipt) =>
      receipt.intentId === intentId ||
      receipt.signature === signature ||
      (jarOccurrenceId !== undefined && receipt.jarOccurrenceId === jarOccurrenceId),
  )
}

export function saveDemoReceipt(ledger: BuyLedger, receipt: BuyReceipt): BuyLedger {
  if (receipt.mode !== 'demo' || receipt.proof?.kind !== 'wallet-message' || alreadyRecorded(ledger, receipt)) {
    return ledger
  }
  return { receipts: [receipt, ...ledger.receipts], unseenIntentId: receipt.intentId }
}

export function startIntent(ledger: BuyLedger, intent: BuyIntent): BuyLedger {
  if (ledger.pending || alreadyRecorded(ledger, intent)) return ledger
  return { ...ledger, pending: intent }
}

export function recordSignature(ledger: BuyLedger, intentId: string, signature: string): BuyLedger {
  if (ledger.pending?.intentId !== intentId || ledger.pending.signature === signature) return ledger
  return { ...ledger, pending: { ...ledger.pending, signature } }
}

export function clearIntent(ledger: BuyLedger, intentId: string): BuyLedger {
  return ledger.pending?.intentId === intentId ? { ...ledger, pending: undefined } : ledger
}

export function settleIntent(
  ledger: BuyLedger,
  intentId: string,
  result: Pick<BuyReceipt, 'quantityUi' | 'signature' | 'confirmedAt'>,
): BuyLedger {
  const intent = ledger.pending
  if (intent?.intentId !== intentId) return ledger
  if (alreadyRecorded(ledger, { ...intent, signature: result.signature })) return clearIntent(ledger, intentId)
  const { walletAddress, mode, assetId, spentCents, jarOccurrenceId } = intent
  const receipt: BuyReceipt = { intentId, walletAddress, mode, assetId, spentCents, jarOccurrenceId, ...result }
  // The receipt and cleared pending state are committed in one storage write.
  return { receipts: [receipt, ...ledger.receipts], unseenIntentId: receipt.intentId }
}

export function isWalletCancellation(error: unknown) {
  if (typeof error !== 'object' || error === null) return false
  const code = 'code' in error ? error.code : undefined
  const message = 'message' in error ? error.message : undefined
  return (
    code === -3 ||
    code === 'ERROR_NOT_SIGNED' ||
    code === 'ERROR_ASSOCIATION_CANCELLED' ||
    (typeof message === 'string' && message.includes('Local association cancelled by user'))
  )
}
