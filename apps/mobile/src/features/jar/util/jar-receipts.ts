import { isJarCents, type JarMode, type JarScope } from './jar-plan'
import type { DemoSkrPayment } from '../../buy/util/demo-skr-payment'

/** Structural copy of the T6 confirmed receipt contract. */
export type JarBuyReceipt = {
  intentId: string
  walletAddress: string
  mode: JarMode
  assetId: string
  spentCents: number
  quantityUi: string
  signature: string
  confirmedAt: string
  jarOccurrenceId?: string
  skrPayment?: DemoSkrPayment
}

export function isConfirmationTimestamp(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(value) && Number.isFinite(Date.parse(value))
}

export function confirmedJarReceipts(receipts: readonly JarBuyReceipt[], scope: JarScope): JarBuyReceipt[] {
  const intents = new Set<string>()
  const signatures = new Set<string>()
  return receipts.filter((receipt) => {
    const quantity = Number(receipt.quantityUi)
    if (
      receipt.walletAddress !== scope.walletAddress ||
      receipt.mode !== scope.mode ||
      !receipt.assetId ||
      !receipt.intentId ||
      !receipt.signature ||
      !isJarCents(receipt.spentCents) ||
      receipt.spentCents === 0 ||
      !/^\d+(?:\.\d+)?$/.test(receipt.quantityUi) ||
      !Number.isFinite(quantity) ||
      quantity <= 0 ||
      !isConfirmationTimestamp(receipt.confirmedAt) ||
      intents.has(receipt.intentId) ||
      signatures.has(receipt.signature)
    ) {
      return false
    }
    intents.add(receipt.intentId)
    signatures.add(receipt.signature)
    return true
  })
}
