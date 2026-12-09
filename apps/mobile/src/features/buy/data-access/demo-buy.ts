import { getBase58Decoder, getPublicKeyFromAddress, signatureBytes, verifySignature, type Address } from '@solana/kit'

import { BuyError, demoQuantityUi, formatCents, type CatalogBuy } from '../util/buy-values'
import type { BuyReceipt } from './buy-ledger'

type DemoIntent = {
  intentId: string
  walletAddress: Address
  spentCents: number
  jarOccurrenceId?: string
}

export function prepareDemoBuy({ asset, quote }: CatalogBuy, intent: DemoIntent) {
  const { walletAddress, spentCents, intentId } = intent
  const assetId = asset.id
  const ticker = asset.symbol.replace(/[^a-z0-9.-]/gi, '').slice(0, 16)
  const quantityUi = demoQuantityUi(spentCents, quote.price)
  const message = [
    'Moneta Demo purchase authorization',
    'This adds a simulated holding. No funds will move.',
    '',
    `Wallet: ${walletAddress}`,
    `Asset: ${ticker ? `${ticker} (${assetId})` : assetId}`,
    `Amount: $${formatCents(spentCents)} USDC (simulated)`,
    `Intent: ${intentId}`,
  ].join('\n')
  return { ...intent, mode: 'demo', assetId, quantityUi, message } as const
}

export type PreparedDemoBuy = ReturnType<typeof prepareDemoBuy>

export async function signDemoBuy(
  { message, ...review }: PreparedDemoBuy,
  signMessages: (payload: Uint8Array) => Promise<Uint8Array[]>,
): Promise<BuyReceipt> {
  const expected = new TextEncoder().encode(message)
  const signed = await signMessages(expected.slice())
  try {
    const payload = signed[0]
    // MWA 2.0 appends one 64-byte signature to the original message for a single address.
    if (
      signed.length === 1 &&
      payload?.length === expected.length + 64 &&
      expected.every((byte, index) => byte === payload[index])
    ) {
      const bytes = signatureBytes(payload.slice(expected.length))
      const publicKey = await getPublicKeyFromAddress(review.walletAddress)
      if (await verifySignature(publicKey, bytes, expected)) {
        return {
          ...review,
          signature: getBase58Decoder().decode(bytes),
          confirmedAt: new Date().toISOString(),
          proof: { kind: 'wallet-message', message },
        }
      }
    }
  } catch {
    // Any failure to validate the response leaves the Demo ledger untouched.
  }
  throw new BuyError('The wallet message could not be verified. Review the purchase and sign again.', true)
}
