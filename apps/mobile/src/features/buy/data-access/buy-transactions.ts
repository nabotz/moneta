import { getAddMemoInstruction } from '@solana-program/memo'
import {
  address,
  appendTransactionMessageInstructions,
  assertIsTransactionWithinSizeLimit,
  compileTransaction,
  compressTransactionMessageUsingAddressLookupTables,
  createTransactionMessage,
  getAddressDecoder,
  getBase64EncodedWireTransaction,
  getBase64Decoder,
  getBase64Encoder,
  setTransactionMessageComputeUnitLimit,
  setTransactionMessageFeePayer,
  setTransactionMessageLifetimeUsingBlockhash,
  type Address,
  type Blockhash,
  type Instruction,
  type TokenBalance,
  type Transaction,
  type TransactionMessageBytesBase64,
} from '@solana/kit'

import type { SolanaClient } from '@/features/cluster/data-access/create-solana-client'
import { assertCanPayTransactionFee } from '@/features/wallet/util/assert-can-pay-transaction-fee'
import {
  BuyError,
  USDC_MINT,
  centsToUsdcUnits,
  formatCents,
  mintMultiplier,
  readMintAmounts,
  tokenQuantityUi,
  type CatalogBuy,
} from '../util/buy-values'
import { getJupiterBuild, outputProgramFor, type JupiterBuild } from './jupiter-build'

type Rpc = SolanaClient['rpc']
const MAINNET_GENESIS_HASH = '5eykt4UsFv8P8NJdTREpY1vzqKqZKvdpKuc147dw2N9d'
const MAX_COMPUTE_UNITS = 1_400_000
const LOOKUP_TABLE_PROGRAM = 'AddressLookupTab1e1111111111111111111111111'
const commitment = 'confirmed'
const base64 = getBase64Decoder()

function buyMemo(intentId: string, symbol: string, cents: number) {
  const ticker = symbol.replace(/[^a-z0-9.-]/gi, '').slice(0, 16)
  return `Moneta ${ticker} $${formatCents(cents)} ${intentId}`
}

export function buyMessageBase64(transaction: Transaction) {
  return base64.decode(transaction.messageBytes) as TransactionMessageBytesBase64
}

export async function assertMainnet(rpc: Rpc, signal?: AbortSignal) {
  if ((await rpc.getGenesisHash().send({ abortSignal: signal })) !== MAINNET_GENESIS_HASH) {
    throw new BuyError('The RPC URL points to a different Solana network. Check Settings > Cluster.')
  }
}

async function getMint(rpc: Rpc, { listing }: CatalogBuy, signal?: AbortSignal) {
  const { value } = await rpc
    .getAccountInfo(address(listing.mint), { encoding: 'base64', commitment })
    .send({ abortSignal: signal })
  if (!value) throw new BuyError('The selected token mint is unavailable. Refresh the catalog and try again.')
  return readMintAmounts(Uint8Array.from(getBase64Encoder().encode(value.data[0])), value.owner, listing)
}

async function assertLiveBlockhash(
  rpc: Rpc,
  lifetime: { blockhash: Blockhash; lastValidBlockHeight: bigint },
  signal?: AbortSignal,
) {
  // Jupiter and the selected RPC can observe the new blockhash at different times.
  for (let attempt = 0; attempt < 3; attempt++) {
    const [hash, height] = await Promise.all([
      rpc.isBlockhashValid(lifetime.blockhash, { commitment }).send({ abortSignal: signal }),
      rpc.getBlockHeight({ commitment }).send({ abortSignal: signal }),
    ])
    if (lifetime.lastValidBlockHeight < height + 4n || lifetime.lastValidBlockHeight > height + 175n) break
    if (hash.value) return hash.context.slot
    if (attempt < 2) await new Promise((resolve) => setTimeout(resolve, 600))
  }
  throw new BuyError('The transaction blockhash is out of date. Request a fresh review.', true)
}

function versionZero(
  taker: Address,
  lifetime: { blockhash: Blockhash; lastValidBlockHeight: bigint },
  instructions: Instruction[],
) {
  const message = setTransactionMessageLifetimeUsingBlockhash(
    lifetime,
    setTransactionMessageFeePayer(taker, createTransactionMessage({ version: 0 })),
  )
  return appendTransactionMessageInstructions(instructions, message)
}

export function compileSwap(taker: Address, swap: JupiterBuild, memo: string, computeLimit: number) {
  const message = versionZero(taker, swap.lifetime, [])
  const withCompute = setTransactionMessageComputeUnitLimit(computeLimit, message)
  const withInstructions = appendTransactionMessageInstructions(
    [...swap.instructions, getAddMemoInstruction({ memo })],
    withCompute,
  )
  const compressed = compressTransactionMessageUsingAddressLookupTables(withInstructions, swap.lookupTables)
  const compiled = compileTransaction(compressed)
  assertIsTransactionWithinSizeLimit(compiled)
  if (Object.keys(compiled.signatures).length !== 1 || !(taker in compiled.signatures)) {
    throw new BuyError('The swap requires an unexpected signer. Request a fresh quote.', true)
  }
  return compiled
}

async function verifyLookupTables(rpc: Rpc, { lookupTables }: JupiterBuild, signal?: AbortSignal) {
  const keys = Object.keys(lookupTables).map(address)
  if (!keys.length) return
  const { value } = await rpc
    .getMultipleAccounts(keys, { encoding: 'base64', commitment })
    .send({ abortSignal: signal })
  const decoder = getAddressDecoder()
  const valid = keys.every((key, index) => {
    const account = value[index]
    if (account?.owner !== LOOKUP_TABLE_PROGRAM) return false
    const data = getBase64Encoder().encode(account.data[0])
    // The active lookup table state has 56 metadata bytes followed by the indexed addresses.
    const addresses = lookupTables[key]
    if (
      data.length < 56 + addresses.length * 32 ||
      new DataView(data.buffer, data.byteOffset).getUint32(0, true) !== 1
    ) {
      return false
    }
    return addresses.every((expected, i) => expected === decoder.decode(data, 56 + i * 32))
  })
  if (!valid) throw new BuyError('The swap address table could not be verified. Request a fresh quote.', true)
}

function estimateFee(rpc: Rpc, transaction: Transaction, signal?: AbortSignal) {
  return rpc.getFeeForMessage(buyMessageBase64(transaction), { commitment }).send({ abortSignal: signal })
}

function simulate(rpc: Rpc, transaction: Transaction, minContextSlot: bigint, signal?: AbortSignal) {
  return rpc
    .simulateTransaction(getBase64EncodedWireTransaction(transaction), {
      commitment,
      encoding: 'base64',
      sigVerify: false,
      minContextSlot,
    })
    .send({ abortSignal: signal })
}

export function walletTokenChanges(pre: readonly TokenBalance[], post: readonly TokenBalance[], taker: string) {
  const changes = new Map<string, bigint>()
  for (const [balances, sign] of [
    [pre, -1n],
    [post, 1n],
  ] as const) {
    for (const token of balances) {
      if (token.owner !== taker) continue
      changes.set(token.mint, (changes.get(token.mint) ?? 0n) + sign * BigInt(token.uiTokenAmount.amount))
    }
  }
  return changes
}

function verifySimulation(
  simulation: Awaited<ReturnType<typeof simulate>>['value'],
  taker: Address,
  catalog: CatalogBuy,
  cents: number,
  minimum: bigint,
) {
  if (simulation.err) {
    throw new BuyError(
      'The swap could not be simulated. Check your USDC and SOL balances, then request a fresh quote.',
      true,
    )
  }
  // Older RPC nodes omit balance metadata. The exact-input instruction is validated separately.
  if (!simulation.preTokenBalances || !simulation.postTokenBalances) return
  const changes = walletTokenChanges(simulation.preTokenBalances, simulation.postTokenBalances, taker)
  const outputMint = catalog.listing.mint
  if (
    changes.get(USDC_MINT) !== -centsToUsdcUnits(cents) ||
    (changes.get(outputMint) ?? 0n) < minimum ||
    [...changes].some(([mint, change]) => mint !== outputMint && mint !== USDC_MINT && change !== 0n)
  ) {
    throw new BuyError('The simulation did not match the reviewed purchase. Request a fresh quote.', true)
  }
}

export async function prepareMainnetBuy(
  rpc: Rpc,
  { taker, catalog, cents, intentId }: { taker: Address; catalog: CatalogBuy; cents: number; intentId: string },
  signal?: AbortSignal,
) {
  await assertMainnet(rpc, signal)
  const memo = buyMemo(intentId, catalog.asset.symbol, cents)

  const [mintAmounts, swap] = await Promise.all([
    getMint(rpc, catalog, signal),
    getJupiterBuild(
      {
        taker,
        outputMint: address(catalog.listing.mint),
        cents,
        outputProgram: outputProgramFor(catalog.listing.tokenProgram),
      },
      signal,
    ),
  ])
  const [minContextSlot] = await Promise.all([
    assertLiveBlockhash(rpc, swap.lifetime, signal),
    verifyLookupTables(rpc, swap, signal),
  ])
  const draft = compileSwap(taker, swap, memo, MAX_COMPUTE_UNITS)
  const result = await simulate(rpc, draft, minContextSlot, signal).catch(() => null)
  const used = result?.value.unitsConsumed
  const transaction =
    result?.value.err === null && used && used > 0n
      ? compileSwap(taker, swap, memo, Math.min(MAX_COMPUTE_UNITS, Math.ceil(Number(used) * 1.1)))
      : draft
  const fee = await estimateFee(rpc, transaction, signal).catch(() => null)
  if (Date.now() >= swap.expiresAt) throw new BuyError('The Jupiter quote expired. Request a new quote.', true)
  const quotedAt = Date.now() / 1000
  return {
    mode: 'mainnet',
    memo,
    fee: fee?.value ?? null,
    transaction,
    mintAmounts,
    swap,
    quotedAt,
    quantityUi: tokenQuantityUi(swap.output, mintAmounts, quotedAt),
    minimumUi: tokenQuantityUi(swap.minimum, mintAmounts, quotedAt),
  } as const
}

export type PreparedMainnetBuy = Awaited<ReturnType<typeof prepareMainnetBuy>>

export async function validateSubmission(
  rpc: Rpc,
  review: PreparedMainnetBuy,
  catalog: CatalogBuy,
  taker: Address,
  cents: number,
) {
  await assertMainnet(rpc)
  if (catalog.sample) throw new BuyError('Mainnet signing requires a live CoinGecko catalog.')
  if (Date.now() >= review.swap.expiresAt) throw new BuyError('The Jupiter quote expired. Request a new quote.', true)
  const { transaction, swap } = review
  const [mint, minContextSlot] = await Promise.all([getMint(rpc, catalog), assertLiveBlockhash(rpc, swap.lifetime)])
  if (
    JSON.stringify(mint) !== JSON.stringify(review.mintAmounts) ||
    mintMultiplier(mint, Date.now() / 1000) !== mintMultiplier(mint, review.quotedAt)
  )
    throw new BuyError('The token display amount changed. Request a fresh quote.', true)
  await checkFee(rpc, transaction, taker, review.fee)
  const result = await simulate(rpc, transaction, minContextSlot)
  verifySimulation(result.value, taker, catalog, cents, swap.minimum)
  return { transaction, lifetime: swap.lifetime, minContextSlot: result.context.slot }
}

async function checkFee(rpc: Rpc, transaction: Transaction, taker: Address, reviewedFee: bigint | null) {
  const [{ value: balance }, { value: fee }] = await Promise.all([
    rpc.getBalance(taker, { commitment }).send(),
    estimateFee(rpc, transaction),
  ])
  try {
    assertCanPayTransactionFee({ balance, fee })
  } catch {
    if (fee === null) throw new BuyError('The network could not estimate the fee. Request a fresh review.', true)
    throw new BuyError('Add SOL to your wallet to pay the transaction fee.')
  }
  if (fee !== reviewedFee) throw new BuyError('The network fee changed. Request a fresh review.', true)
}
