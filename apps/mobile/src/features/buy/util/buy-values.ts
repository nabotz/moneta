import type { CatalogItem, SolanaListing } from '@moneta/shared'

export type BuyMode = 'mainnet' | 'demo'

export function formatQuantity(quantity: string, maxFractionDigits?: number) {
  const [whole, fraction] = quantity.split('.')
  if (!fraction) return whole
  const firstNonZero = whole === '0' ? fraction.search(/[1-9]/) : -1
  const places = maxFractionDigits ?? Math.max(8, firstNonZero + 3)
  if (maxFractionDigits !== undefined && firstNonZero >= places) return `<0.${'0'.repeat(places - 1)}1`
  const shown = fraction.slice(0, places).replace(/0+$/, '')
  return shown ? `${whole}.${shown}` : whole
}

export const BUY_CLUSTERS = { mainnet: 'solana:mainnet', demo: 'solana:devnet' } as const
export const USDC_MINT = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v'
export const TOKEN_PROGRAM = 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA'
export const TOKEN_2022_PROGRAM = 'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb'
export const MAX_U64 = (1n << 64n) - 1n
export const CATALOG_QUOTE_MAX_AGE_MS = 5 * 60_000

export class BuyError extends Error {
  constructor(
    message: string,
    readonly needsReview = false,
  ) {
    super(message)
  }
}

export function modeForCluster(id: string): BuyMode | undefined {
  if (id === BUY_CLUSTERS.demo) return 'demo'
  if (id === BUY_CLUSTERS.mainnet) return 'mainnet'
}

export function parseCents(value: string) {
  const cents = Number(value)
  return /^\d+$/.test(value) && Number.isSafeInteger(cents) && cents > 0 && BigInt(cents) * 10_000n <= MAX_U64
    ? cents
    : undefined
}

export function centsToUsdcUnits(cents: number) {
  if (!Number.isSafeInteger(cents) || cents <= 0) {
    throw new BuyError('Enter an amount of at least $0.01.')
  }
  const units = BigInt(cents) * 10_000n
  if (units > MAX_U64) throw new BuyError('Enter a smaller amount.')
  return units
}

export function dollarsToCents(text: string) {
  if (!/^\d+(\.\d{0,2})?$/.test(text)) return
  const [whole, fraction = ''] = text.split('.')
  return parseCents(whole + fraction.padEnd(2, '0'))
}

export function formatCents(cents: number) {
  const units = BigInt(cents)
  return `${units / 100n}.${(units % 100n).toString().padStart(2, '0')}`
}

export function parseBuyRoute(params: Record<string, string | string[] | undefined>) {
  const { assetId, amountCents, jarOccurrenceId } = params
  if (typeof assetId !== 'string' || !/^[a-z0-9][a-z0-9_-]{0,127}$/i.test(assetId)) return
  const cents = amountCents === undefined ? 500 : typeof amountCents === 'string' ? parseCents(amountCents) : undefined
  if (!cents) return
  if (
    jarOccurrenceId !== undefined &&
    (typeof jarOccurrenceId !== 'string' ||
      !/^[a-z0-9][a-z0-9_:.-]{0,255}$/i.test(jarOccurrenceId) ||
      amountCents === undefined)
  )
    return
  return { assetId, cents, jarOccurrenceId }
}

export function requireCatalogBuy(
  asset: CatalogItem | undefined,
  { stale, sample, now = Date.now() }: { stale?: boolean; sample: boolean; now?: number },
) {
  if (!asset?.solana?.buyable) {
    throw new BuyError('This asset is unavailable to buy on Solana. Choose another asset.')
  }
  const quote = asset.quote
  if (!quote?.buyable || quote.currency !== 'usd' || !Number.isFinite(quote.price) || quote.price <= 0) {
    throw new BuyError('The token price is unavailable.', true)
  }
  const age = now - Date.parse(quote.updatedAt)
  if (stale || (!sample && (!Number.isFinite(age) || age > CATALOG_QUOTE_MAX_AGE_MS || age < -60_000))) {
    throw new BuyError('The token price is stale. Retry for a current quote.', true)
  }
  return { asset, listing: asset.solana, quote, sample }
}

export type CatalogBuy = ReturnType<typeof requireCatalogBuy>

export function catalogBuyChanged(previous: CatalogBuy, current: CatalogBuy, mode: BuyMode) {
  const { asset, listing, quote } = previous
  return (
    asset.id !== current.asset.id ||
    asset.leveraged !== current.asset.leveraged ||
    listing.mint !== current.listing.mint ||
    listing.tokenProgram !== current.listing.tokenProgram ||
    listing.decimals !== current.listing.decimals ||
    (mode === 'demo' ? quote.price !== current.quote.price : Math.abs(current.quote.price / quote.price - 1) >= 0.005)
  )
}

export type MintAmounts = {
  decimals: number
  scaled?: { current: number; next: number; effectiveAt: string }
}

// SPL mint header is 82 bytes. Token-2022 places its mint account type at byte 165, before TLV extensions.
export function readMintAmounts(data: Uint8Array, owner: string, listing: SolanaListing): MintAmounts {
  const token2022 = listing.tokenProgram === 'token-2022'
  const expectedOwner = token2022 ? TOKEN_2022_PROGRAM : TOKEN_PROGRAM
  const badMint = () => new BuyError('The selected token mint could not be verified. Refresh the catalog.', true)
  if (owner !== expectedOwner || data.length < 82 || data[45] !== 1 || data[44] !== listing.decimals) throw badMint()
  const decimals = data[44]
  if (data.length === 82) return { decimals }
  if (!token2022 || data[165] !== 1) throw badMint()
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength)
  for (let offset = 166; offset + 4 <= data.length;) {
    const type = view.getUint16(offset, true)
    const length = view.getUint16(offset + 2, true)
    offset += 4
    if (type === 0) break
    if (offset + length > data.length) throw badMint()
    if (type === 25) {
      if (length !== 56) throw badMint()
      const current = view.getFloat64(offset + 32, true)
      const effectiveAt = view.getBigInt64(offset + 40, true).toString()
      const next = view.getFloat64(offset + 48, true)
      if (!Number.isFinite(current) || !Number.isFinite(next) || current <= 0 || next <= 0) throw badMint()
      return { decimals, scaled: { current, next, effectiveAt } }
    }
    offset += length
  }
  return { decimals }
}

export function mintMultiplier(mint: MintAmounts, unixSeconds: number) {
  const scaled = mint.scaled
  if (!scaled) return 1
  return BigInt(Math.floor(unixSeconds)) >= BigInt(scaled.effectiveAt) ? scaled.next : scaled.current
}

// Expand the shortest decimal representation of the multiplier, including exponent notation.
function decimalFactor(value: number) {
  const [mantissa, exponent = '0'] = value.toString().split('e')
  const [whole, fraction = ''] = mantissa.split('.')
  const scale = fraction.length - Number(exponent)
  const integer = BigInt(whole + fraction)
  return scale < 0 ? { integer: integer * 10n ** BigInt(-scale), scale: 0 } : { integer, scale }
}

function formatDecimal(integer: bigint, scale: number) {
  if (!scale) return integer.toString()
  const digits = integer.toString().padStart(scale + 1, '0')
  const fraction = digits.slice(-scale).replace(/0+$/, '')
  return fraction ? `${digits.slice(0, -scale)}.${fraction}` : digits.slice(0, -scale)
}

export function tokenQuantityUi(raw: bigint, mint: MintAmounts, unixSeconds: number) {
  if (!mint.scaled) return formatDecimal(raw, mint.decimals)
  // The Token-2022 program multiplies in f64 and truncates before displaying mint decimals.
  const scaled = Math.trunc(Number(raw) * mintMultiplier(mint, unixSeconds))
  if (!Number.isFinite(scaled)) throw new BuyError('The scaled token amount could not be displayed.')
  return formatDecimal(BigInt(scaled), mint.decimals)
}

export function demoQuantityUi(cents: number, price: number) {
  const { integer, scale } = decimalFactor(price)
  const places = 12
  const quantity = (BigInt(cents) * 10n ** BigInt(places + scale - 2)) / integer
  if (!quantity) throw new BuyError('Increase the amount to create a simulated holding.')
  return formatDecimal(quantity, places)
}

export function demoSkrAmount(cents: number, priceUsd: number) {
  const { integer, scale } = decimalFactor(priceUsd)
  const numerator = BigInt(cents) * 10n ** BigInt(4 + scale)
  const rounded = (2n * numerator + integer) / (2n * integer)
  return rounded > 0n ? formatDecimal(rounded, 6) : undefined
}

export function formatSkrPrice(priceUsd: number) {
  const { integer, scale } = decimalFactor(priceUsd)
  return `$${formatDecimal(integer, scale)} per SKR`
}
