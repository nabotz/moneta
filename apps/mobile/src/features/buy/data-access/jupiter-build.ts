import {
  AccountRole,
  address,
  blockhash,
  getAddressEncoder,
  getBase58Decoder,
  getBase64Encoder,
  getProgramDerivedAddress,
  isAddress,
  type Address,
  type AddressesByLookupTableAddress,
  type Instruction,
} from '@solana/kit'

import { BuyError, MAX_U64, TOKEN_2022_PROGRAM, TOKEN_PROGRAM, USDC_MINT, centsToUsdcUnits } from '../util/buy-values'

export const JUPITER_BUILD_URL = 'https://api.jup.ag/swap/v2/build'
export const BUY_SLIPPAGE_BPS = 50
export const BUILD_MAX_AGE_MS = 30_000
export const HIGH_PRICE_IMPACT = 0.02
export const COMPUTE_BUDGET = address('ComputeBudget111111111111111111111111111111')
const JUPITER_PROGRAM = 'JUP6LkbZbjS1jKKwapdHNy74zcZ3tLUZoi5QNyVTaV4'
const ATA_PROGRAM = address('ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL')
const SYSTEM_PROGRAM = '11111111111111111111111111111111'

type BuildRequest = { taker: Address; outputMint: Address; outputProgram: string; cents: number }
type WireObject = Record<string, unknown>

function invalidBuild() {
  return new BuyError('Jupiter returned a swap that did not match this purchase. Request a fresh quote.', true)
}

function isObject(value: unknown): value is WireObject {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value))
}

function readQuantity(value: unknown) {
  if (typeof value !== 'string' || !/^[1-9][0-9]{0,19}$/.test(value)) throw invalidBuild()
  const amount = BigInt(value)
  if (amount > MAX_U64) throw invalidBuild()
  return amount
}

function readAddress(value: unknown) {
  if (typeof value !== 'string' || !isAddress(value)) throw invalidBuild()
  return value
}

function readInstruction(value: unknown, taker: Address) {
  if (!isObject(value) || !Array.isArray(value.accounts) || typeof value.data !== 'string') throw invalidBuild()
  if (!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(value.data)) throw invalidBuild()
  const accounts = value.accounts.map((account: unknown) => {
    if (!isObject(account) || typeof account.isSigner !== 'boolean' || typeof account.isWritable !== 'boolean') {
      throw invalidBuild()
    }
    const accountAddress = readAddress(account.pubkey)
    if (account.isSigner && accountAddress !== taker) throw invalidBuild()
    return {
      address: accountAddress,
      role: account.isSigner
        ? account.isWritable
          ? AccountRole.WRITABLE_SIGNER
          : AccountRole.READONLY_SIGNER
        : account.isWritable
          ? AccountRole.WRITABLE
          : AccountRole.READONLY,
    }
  })
  return { programAddress: readAddress(value.programId), accounts, data: getBase64Encoder().encode(value.data) }
}

type SwapInstruction = ReturnType<typeof readInstruction>

async function associatedAccount(owner: Address, mint: string, program: string) {
  const encoder = getAddressEncoder()
  const [ata] = await getProgramDerivedAddress({
    programAddress: ATA_PROGRAM,
    seeds: [encoder.encode(owner), encoder.encode(address(program)), encoder.encode(address(mint))],
  })
  return ata
}

function validateSwapInstruction(
  swap: SwapInstruction,
  request: BuildRequest,
  inputAta: Address,
  outputAta: Address,
  input: bigint,
  output: bigint,
) {
  const discriminator = Array.from(swap.data.slice(0, 8), (byte) => byte.toString(16).padStart(2, '0')).join('')
  const shared = discriminator === 'd19853937cfed8e9' // shared_accounts_route_v2
  if (swap.programAddress !== JUPITER_PROGRAM || (!shared && discriminator !== 'bb64facc31c4af14')) {
    throw invalidBuild()
  }
  // Jupiter v6 exact-input v2 ABI. The shared route adds a one-byte authority ID.
  const offset = shared ? 9 : 8
  const data = new DataView(swap.data.buffer, swap.data.byteOffset, swap.data.byteLength)
  if (
    data.byteLength < offset + 26 ||
    data.getBigUint64(offset, true) !== input ||
    data.getBigUint64(offset + 8, true) !== output ||
    data.getUint16(offset + 16, true) !== BUY_SLIPPAGE_BPS ||
    data.getUint16(offset + 18, true) !== 0
  )
    throw invalidBuild()

  const expected = shared
    ? ([
        [1, request.taker],
        [2, inputAta],
        [5, outputAta],
        [6, USDC_MINT],
        [7, request.outputMint],
        [8, TOKEN_PROGRAM],
        [9, request.outputProgram],
      ] as const)
    : ([
        [0, request.taker],
        [1, inputAta],
        [2, outputAta],
        [3, USDC_MINT],
        [4, request.outputMint],
        [5, TOKEN_PROGRAM],
        [6, request.outputProgram],
      ] as const)
  if (expected.some(([index, account]) => swap.accounts[index]?.address !== account)) throw invalidBuild()
  const authority = swap.accounts[shared ? 1 : 0]?.role
  if (authority !== AccountRole.READONLY_SIGNER && authority !== AccountRole.WRITABLE_SIGNER) throw invalidBuild()
  const destination = swap.accounts[7]?.address
  if (!shared && destination !== outputAta && destination !== JUPITER_PROGRAM) throw invalidBuild()
}

function validateSetup(setup: SwapInstruction[], request: BuildRequest, inputAta: Address, outputAta: Address) {
  for (const instruction of setup) {
    // A USDC-to-stock route can create the taker's associated token accounts. It needs no SOL wrapping.
    const accounts = instruction.accounts.map((account) => account.address)
    const isInput = accounts[3] === USDC_MINT
    const mint = isInput ? USDC_MINT : request.outputMint
    const program = isInput ? TOKEN_PROGRAM : request.outputProgram
    const ata = isInput ? inputAta : outputAta
    if (
      instruction.programAddress !== ATA_PROGRAM ||
      !(instruction.data.length === 0 || (instruction.data.length === 1 && instruction.data[0] === 1)) ||
      accounts.length !== 6 ||
      accounts[0] !== request.taker ||
      accounts[1] !== ata ||
      accounts[2] !== request.taker ||
      accounts[3] !== mint ||
      accounts[4] !== SYSTEM_PROGRAM ||
      accounts[5] !== program
    )
      throw invalidBuild()
  }
}

function readLifetime(value: unknown, now: number) {
  if (
    !isObject(value) ||
    !Array.isArray(value.blockhash) ||
    value.blockhash.length !== 32 ||
    !value.blockhash.every((byte) => Number.isInteger(byte) && byte >= 0 && byte <= 255) ||
    value.blockhash.every((byte) => byte === 0) ||
    typeof value.lastValidBlockHeight !== 'number' ||
    !Number.isSafeInteger(value.lastValidBlockHeight) ||
    value.lastValidBlockHeight <= 0
  )
    throw invalidBuild()
  const fetched = value.fetchedAt
  if (
    !isObject(fetched) ||
    typeof fetched.secs_since_epoch !== 'number' ||
    !Number.isSafeInteger(fetched.secs_since_epoch) ||
    typeof fetched.nanos_since_epoch !== 'number' ||
    !Number.isInteger(fetched.nanos_since_epoch) ||
    fetched.nanos_since_epoch < 0 ||
    fetched.nanos_since_epoch >= 1_000_000_000
  )
    throw invalidBuild()
  const fetchedAt = fetched.secs_since_epoch * 1000 + fetched.nanos_since_epoch / 1_000_000
  const expiresAt = Math.min(fetchedAt, now) + BUILD_MAX_AGE_MS
  if (expiresAt <= now || fetchedAt > now + BUILD_MAX_AGE_MS) {
    throw new BuyError('The Jupiter quote expired. Request a fresh quote.', true)
  }
  return {
    expiresAt,
    lifetime: {
      blockhash: blockhash(getBase58Decoder().decode(Uint8Array.from(value.blockhash))),
      lastValidBlockHeight: BigInt(value.lastValidBlockHeight),
    },
  }
}

function readLookupTables(value: unknown): AddressesByLookupTableAddress {
  if (value === null) return {}
  if (!isObject(value) || Object.keys(value).length > 32) throw invalidBuild()
  return Object.fromEntries(
    Object.entries(value).map(([key, entries]) => {
      if (!Array.isArray(entries) || entries.length > 256) throw invalidBuild()
      return [readAddress(key), entries.map(readAddress)]
    }),
  )
}

export async function validateJupiterBuild(value: unknown, request: BuildRequest, now = Date.now()) {
  const { taker, outputMint, outputProgram, cents } = request
  if (
    !isObject(value) ||
    value.inputMint !== USDC_MINT ||
    value.outputMint !== outputMint ||
    value.swapMode !== 'ExactIn' ||
    value.transactionVersion !== 0 ||
    value.slippageBps !== BUY_SLIPPAGE_BPS ||
    (value.taker !== undefined && value.taker !== taker) ||
    (value.payer !== undefined && value.payer !== taker)
  )
    throw invalidBuild()
  const input = readQuantity(value.inAmount)
  const output = readQuantity(value.outAmount)
  const minimum = readQuantity(value.otherAmountThreshold)
  const minAtSlippage = (output * BigInt(10_000 - BUY_SLIPPAGE_BPS)) / 10_000n
  if (
    input !== centsToUsdcUnits(cents) ||
    minimum > output ||
    minimum < minAtSlippage ||
    minimum > minAtSlippage + 1n ||
    !Array.isArray(value.routePlan) ||
    !value.routePlan.length
  )
    throw invalidBuild()

  const priceImpact =
    typeof value.priceImpactPct === 'string' && value.priceImpactPct.trim() ? Number(value.priceImpactPct) : undefined
  if (priceImpact !== undefined && (!Number.isFinite(priceImpact) || priceImpact > 1)) throw invalidBuild()
  const { expiresAt, lifetime } = readLifetime(value.blockhashWithMetadata, now)
  const lookupTables = readLookupTables(value.addressesByLookupTableAddress)
  if (
    !Array.isArray(value.computeBudgetInstructions) ||
    !Array.isArray(value.setupInstructions) ||
    !Array.isArray(value.otherInstructions) ||
    value.otherInstructions.length ||
    value.cleanupInstruction != null ||
    value.tipInstruction != null
  )
    throw invalidBuild()

  const [inputAta, outputAta] = await Promise.all([
    associatedAccount(taker, USDC_MINT, TOKEN_PROGRAM),
    associatedAccount(taker, outputMint, outputProgram),
  ])
  const compute = value.computeBudgetInstructions.map((instruction: unknown) => readInstruction(instruction, taker))
  if (
    compute.length > 1 ||
    compute.some(
      ({ programAddress, accounts, data }) =>
        programAddress !== COMPUTE_BUDGET || accounts.length > 0 || data.length !== 9 || data[0] !== 3,
    )
  )
    throw invalidBuild()
  const setup = value.setupInstructions.map((instruction: unknown) => readInstruction(instruction, taker))
  validateSetup(setup, request, inputAta, outputAta)
  const swap = readInstruction(value.swapInstruction, taker)
  validateSwapInstruction(swap, request, inputAta, outputAta, input, output)

  const instructions: Instruction[] = [...compute, ...setup, swap]
  return { instructions, lookupTables, expiresAt, lifetime, inputAta, outputAta, output, minimum, priceImpact }
}

export type JupiterBuild = Awaited<ReturnType<typeof validateJupiterBuild>>

export async function getJupiterBuild(request: BuildRequest, signal?: AbortSignal) {
  const query = new URLSearchParams({
    inputMint: USDC_MINT,
    outputMint: request.outputMint,
    amount: centsToUsdcUnits(request.cents).toString(),
    taker: request.taker,
    slippageBps: String(BUY_SLIPPAGE_BPS),
    transactionVersion: '0',
  })
  const response = await fetch(`${JUPITER_BUILD_URL}?${query}`, {
    headers: { Accept: 'application/json', 'Cache-Control': 'no-cache' },
    signal,
  })
  if (response.status === 429) throw new BuyError('Jupiter is rate limited. Wait a moment and request a new quote.')
  if (response.status === 401 || response.status === 403) {
    throw new BuyError('Jupiter is unavailable without authentication. Try again later or switch to Demo.')
  }
  if (response.status === 400) throw new BuyError('Jupiter could not find a swap for this amount. Try another amount.')
  if (!response.ok) throw new BuyError('Jupiter is unavailable. Request a new quote to try again.')
  return validateJupiterBuild(await response.json(), request)
}

export function outputProgramFor(tokenProgram: 'spl-token' | 'token-2022') {
  return tokenProgram === 'token-2022' ? TOKEN_2022_PROGRAM : TOKEN_PROGRAM
}
