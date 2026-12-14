import type { BuyMode } from './buy-values'

export function receiptShareText(mode: BuyMode, assetName: string) {
  const name = assetName.replace(/\s+/g, ' ').trim()
  const purchase = mode === 'demo' ? 'Simulated Demo buy' : 'Real Mainnet buy'
  return `Moneta receipt\n${purchase} of ${name}.\nSeeker verified`
}
