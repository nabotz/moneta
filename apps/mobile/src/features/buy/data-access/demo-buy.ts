import { getBase58Decoder, getPublicKeyFromAddress, signatureBytes, verifySignature, type Address } from '@solana/kit'

import { BuyError, demoQuantityUi, formatCents, formatSkrPrice, type CatalogBuy } from '../util/buy-values'
import { requireFreshSkrQuote, type DemoSkrQuote } from '../util/demo-skr-payment'
import type { BuyReceipt } from './buy-ledger'

const ED25519_SIGNATURE_LENGTH = 64

type DemoIntent = {
  intentId: string
  walletAddress: Address
  spentCents: number
  jarOccurrenceId?: string
}

export function prepareDemoBuy({ asset, quote }: CatalogBuy, intent: DemoIntent, skrQuote?: DemoSkrQuote) {
  const { walletAddress, spentCents, intentId } = intent
  const assetId = asset.id
  const ticker = asset.symbol.replace(/[^a-z0-9.-]/gi, '').slice(0, 16)
  const quantityUi = demoQuantityUi(spentCents, quote.price)
  const skrPayment = skrQuote?.payment
  const message = [
    'Moneta Demo purchase authorization',
    'This adds a simulated holding. No funds will move.',
    '',
    `Wallet: ${walletAddress}`,
    `Asset: ${ticker ? `${ticker} (${assetId})` : assetId}`,
    ...(skrPayment
      ? [
          `Amount: ${skrPayment.amount} SKR (simulated)`,
          `USD equivalent: $${formatCents(spentCents)}`,
          `CoinGecko price: ${formatSkrPrice(skrPayment.priceUsd)}`,
          `Price time: ${skrPayment.updatedAt}`,
        ]
      : [`Amount: $${formatCents(spentCents)} USDC (simulated)`]),
    `Intent: ${intentId}`,
  ].join('\n')
  return { ...intent, mode: 'demo', assetId, quantityUi, message, skrQuote } as const
}

export type PreparedDemoBuy = ReturnType<typeof prepareDemoBuy>

export async function signDemoBuy(
  { message, skrQuote, ...review }: PreparedDemoBuy,
  signMessages: (payload: Uint8Array) => Promise<Uint8Array[]>,
): Promise<BuyReceipt> {
  if (skrQuote) requireFreshSkrQuote(skrQuote)
  const expected = new TextEncoder().encode(message)
  const signed = await signMessages(expected.slice())
  if (skrQuote) requireFreshSkrQuote(skrQuote)
  try {
    const payload = signed[0]
    const isDetached = payload?.length === ED25519_SIGNATURE_LENGTH
    // MWA appends a signature to the message. The MWA SDK sign-in fallback also accepts detached signatures.
    if (
      signed.length === 1 &&
      payload instanceof Uint8Array &&
      (isDetached ||
        (payload.length === expected.length + ED25519_SIGNATURE_LENGTH &&
          expected.every((byte, index) => byte === payload[index])))
    ) {
      const bytes = signatureBytes(payload.slice(isDetached ? 0 : expected.length))
      const publicKey = await getPublicKeyFromAddress(review.walletAddress)
      if (await verifySignature(publicKey, bytes, expected)) {
        return {
          ...review,
          ...(skrQuote ? { skrPayment: skrQuote.payment } : {}),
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
