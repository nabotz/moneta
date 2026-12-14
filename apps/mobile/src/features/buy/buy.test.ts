import { responses } from '@moneta/shared/fixtures'
import {
  address,
  generateKeyPair,
  getAddressEncoder,
  getAddressFromPublicKey,
  getBase58Decoder,
  getBase64Decoder,
  getProgramDerivedAddress,
  signBytes,
} from '@solana/kit'
import { describe, expect, it, vi } from 'vitest'

import {
  clearIntent,
  EMPTY_LEDGER,
  isWalletCancellation,
  recordSignature,
  restoreBuyLedger,
  saveDemoReceipt,
  settleIntent,
  startIntent,
  type BuyIntent,
} from './data-access/buy-ledger'
import { validateJupiterBuild } from './data-access/jupiter-build'
import { prepareDemoBuy, signDemoBuy } from './data-access/demo-buy'
import {
  centsToUsdcUnits,
  demoQuantityUi,
  dollarsToCents,
  formatQuantity,
  parseBuyRoute,
  readMintAmounts,
  requireCatalogBuy,
  TOKEN_2022_PROGRAM,
  TOKEN_PROGRAM,
  tokenQuantityUi,
  USDC_MINT,
} from './util/buy-values'
import {
  quoteDemoSkr,
  readSkrClock,
  requireFreshSkrQuote,
  skrPriceTiming,
  type DemoSkrQuote,
} from './util/demo-skr-payment'

const apple = responses.catalog.data.find(({ id }) => id === 'apple')!
const now = Date.parse('2026-12-08T18:00:00Z')
const taker = address('9xQeWvG816bUx9EPjHmaT23yvVM2ZWmRJ3xFMJ7em1kL')
const jupiter = 'JUP6LkbZbjS1jKKwapdHNy74zcZ3tLUZoi5QNyVTaV4'
const request = { taker, outputMint: address(apple.solana!.mint), cents: 100, outputProgram: TOKEN_2022_PROGRAM }

it('caps confirmation precision without describing a small nonzero holding as zero', () => {
  expect(formatQuantity('0.015107478921', 8)).toBe('0.01510747')
  expect(formatQuantity('1.230000000000', 8)).toBe('1.23')
  expect(formatQuantity('0.000000001234', 8)).toBe('<0.00000001')
  expect(formatQuantity('0.000000001234')).toBe('0.00000000123')
  expect(formatQuantity('0.000000000000', 8)).toBe('0')
})

async function build() {
  const encoder = getAddressEncoder()
  const ata = async (mint: string, program: string) =>
    (
      await getProgramDerivedAddress({
        programAddress: address('ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL'),
        seeds: [encoder.encode(taker), encoder.encode(address(program)), encoder.encode(address(mint))],
      })
    )[0]
  const data = Uint8Array.of(0xbb, 0x64, 0xfa, 0xcc, 0x31, 0xc4, 0xaf, 0x14, ...new Uint8Array(26))
  const view = new DataView(data.buffer)
  view.setBigUint64(8, 1_000_000n, true)
  view.setBigUint64(16, 300_000n, true)
  view.setUint16(24, 50, true)
  const accounts = [
    taker,
    await ata(USDC_MINT, TOKEN_PROGRAM),
    await ata(request.outputMint, TOKEN_2022_PROGRAM),
    USDC_MINT,
    request.outputMint,
    TOKEN_PROGRAM,
    TOKEN_2022_PROGRAM,
    jupiter,
    jupiter,
    jupiter,
  ].map((pubkey, index) => ({ pubkey, isSigner: index === 0, isWritable: index === 1 || index === 2 }))
  return {
    inputMint: USDC_MINT,
    outputMint: request.outputMint,
    inAmount: '1000000',
    outAmount: '300000',
    otherAmountThreshold: '298500',
    swapMode: 'ExactIn',
    slippageBps: 50,
    priceImpactPct: '0.02',
    routePlan: [{}],
    transactionVersion: 0,
    setupInstructions: [],
    otherInstructions: [],
    computeBudgetInstructions: [],
    cleanupInstruction: null,
    tipInstruction: null,
    addressesByLookupTableAddress: null,
    blockhashWithMetadata: {
      blockhash: new Array<number>(32).fill(1),
      lastValidBlockHeight: 25,
      fetchedAt: { secs_since_epoch: now / 1000, nanos_since_epoch: 0 },
    },
    swapInstruction: { programId: jupiter, accounts, data: getBase64Decoder().decode(data) },
  }
}

describe('exact-input review', () => {
  it('converts cents to native USDC base units without floating point', () => {
    expect(centsToUsdcUnits(1)).toBe(10_000n)
    expect(centsToUsdcUnits(123_456_789_012)).toBe(1_234_567_890_120_000n)
    expect(() => centsToUsdcUnits(0.01)).toThrow()
    expect(() => centsToUsdcUnits(Number.MAX_SAFE_INTEGER)).toThrow()
    expect(dollarsToCents('12.05')).toBe(1205)
    expect(dollarsToCents('1e2')).toBeUndefined()
    expect(parseBuyRoute({ assetId: 'apple', amountCents: ['100', '200'] })).toBeUndefined()
    expect(parseBuyRoute({ assetId: 'apple', amountCents: '100', jarOccurrenceId: 'demo:2026-12-08' })?.cents).toBe(100)
  })

  it('refuses stale or missing market data while allowing labeled sample review', () => {
    expect(() => requireCatalogBuy(apple, { sample: false, now })).toThrow(/stale/)
    expect(() => requireCatalogBuy(apple, { sample: true, stale: true })).toThrow(/stale/)
    expect(() => requireCatalogBuy({ ...apple, quote: null }, { sample: false, now })).toThrow(/unavailable/)
    expect(requireCatalogBuy(apple, { sample: true, now }).sample).toBe(true)
  })

  it('validates raw instructions and treats price impact as a fraction', async () => {
    const candidate = await build()
    const verified = await validateJupiterBuild(candidate, request, now)
    expect(verified.minimum).toBe(298_500n)
    expect(verified.priceImpact).toBe(0.02)
    await expect(validateJupiterBuild(candidate, request, now + 31_000)).rejects.toThrow(/expired/)
    for (const changed of [
      { inAmount: '1000001' },
      { outAmount: '300001' },
      { outputMint: USDC_MINT },
      { payer: request.outputMint },
      { otherAmountThreshold: '298499' },
      { slippageBps: 100 },
      {
        swapInstruction: {
          ...candidate.swapInstruction,
          accounts: [
            ...candidate.swapInstruction.accounts,
            { pubkey: request.outputMint, isSigner: true, isWritable: false },
          ],
        },
      },
    ]) {
      await expect(validateJupiterBuild({ ...candidate, ...changed }, request, now)).rejects.toThrow(/did not match/)
    }
  })

  it('reads mint decimals and applies the active scaled amount', () => {
    const data = new Uint8Array(226)
    data[44] = 8
    data[45] = 1
    data[165] = 1
    const view = new DataView(data.buffer)
    view.setUint16(166, 25, true)
    view.setUint16(168, 56, true)
    view.setFloat64(202, 1.25, true)
    view.setBigInt64(210, 100n, true)
    view.setFloat64(218, 1.5, true)
    const mint = readMintAmounts(data, TOKEN_2022_PROGRAM, apple.solana!)
    expect(tokenQuantityUi(100_000_000n, mint, 99)).toBe('1.25')
    expect(tokenQuantityUi(100_000_000n, mint, 100)).toBe('1.5')
    expect(tokenQuantityUi(3n, mint, 100)).toBe('0.00000004')
    expect(tokenQuantityUi(123_456_789_000_000_001n, { decimals: 8 }, 100)).toBe('1234567890.00000001')
    expect(demoQuantityUi(500, 250)).toBe('0.02')
    expect(() => readMintAmounts(data, TOKEN_PROGRAM, apple.solana!)).toThrow()
  })
})

describe('buy intent and receipt', () => {
  const intent: BuyIntent = {
    intentId: 'one',
    walletAddress: taker,
    mode: 'mainnet',
    assetId: apple.id,
    spentCents: 100,
    jarOccurrenceId: '2026-12-08',
    memo: 'Moneta AAPL $1.00 one',
    messageBase64: 'AA==',
    earliestSlot: '100',
    blockhash: taker,
    lastValidBlockHeight: '200',
    settlement: { kind: 'mainnet', mint: apple.solana!.mint, mintAmounts: { decimals: 8 }, minimum: '300000' },
  }
  const result = { signature: 'signed', quantityUi: '0.003', confirmedAt: new Date(now).toISOString() }

  it('only releases an explicitly canceled attempt', () => {
    const pending = startIntent(EMPTY_LEDGER, intent)
    expect(isWalletCancellation({ code: -3 })).toBe(true)
    expect(isWalletCancellation({ code: 'ERROR_ASSOCIATION_CANCELLED' })).toBe(true)
    expect(isWalletCancellation(new Error('Wallet disconnected'))).toBe(false)
    expect(clearIntent(pending, 'another')).toBe(pending)
    const canceled = clearIntent(pending, intent.intentId)
    expect(canceled.receipts).toHaveLength(0)
    expect(startIntent(canceled, { ...intent, intentId: 'retry' }).pending?.intentId).toBe('retry')
  })

  it('guards repeated taps and records one receipt across a restart', () => {
    const pending = startIntent(EMPTY_LEDGER, intent)
    expect(startIntent(pending, { ...intent, intentId: 'double-tap' })).toBe(pending)
    const restored = JSON.parse(JSON.stringify(recordSignature(pending, intent.intentId, result.signature)))
    const settled = settleIntent(restored, intent.intentId, result)
    expect(settled.pending).toBeUndefined()
    expect(settled.receipts).toEqual([
      {
        intentId: 'one',
        walletAddress: taker,
        mode: 'mainnet',
        assetId: apple.id,
        spentCents: 100,
        jarOccurrenceId: intent.jarOccurrenceId,
        ...result,
      },
    ])
    expect(settleIntent(settled, intent.intentId, result)).toBe(settled)
    expect(startIntent(settled, { ...intent, intentId: 'repeat-jar' })).toBe(settled)
    const direct = startIntent(settled, { ...intent, intentId: 'different-attempt', jarOccurrenceId: undefined })
    expect(settleIntent(direct, 'different-attempt', result).receipts).toBe(settled.receipts)
  })

  it('keeps historical Demo receipts and resumes only Mainnet transaction reconciliation', () => {
    const legacyReceipt = {
      ...settleIntent(startIntent(EMPTY_LEDGER, intent), intent.intentId, result).receipts[0],
      mode: 'demo',
    }
    const legacyDemo = JSON.stringify({
      pending: { ...intent, intentId: 'legacy-pending', mode: 'demo' },
      receipts: [legacyReceipt],
      unseenIntentId: legacyReceipt.intentId,
    })
    const restoredDemo = restoreBuyLedger(legacyDemo, 'demo')
    expect(restoredDemo.pending).toBeUndefined()
    expect(restoredDemo.receipts).toEqual([legacyReceipt])
    expect(restoredDemo.unseenIntentId).toBe(legacyReceipt.intentId)
    expect(restoredDemo.receipts[0].proof).toBeUndefined()
    const mainnet = startIntent(EMPTY_LEDGER, intent)
    expect(restoreBuyLedger(JSON.stringify(mainnet), 'mainnet')).toEqual(mainnet)
  })
})

describe('fee-free Demo authorization', () => {
  const expiredSkrClocks = [
    ['ordinary expiry', 60_000, 60_000],
    ['Android suspension with a frozen monotonic clock', 0, 600_000],
    ['a wall clock rollback', 1, -1],
    ['monotonic expiry with a slow wall clock', 60_000, 50_000],
  ] as const

  async function demo(skrQuote?: DemoSkrQuote) {
    const { privateKey, publicKey } = await generateKeyPair()
    const walletAddress = await getAddressFromPublicKey(publicKey)
    const catalog = requireCatalogBuy(apple, { sample: true })
    const review = prepareDemoBuy(
      catalog,
      { intentId: 'demo-one', walletAddress, spentCents: 500, jarOccurrenceId: 'week-one' },
      skrQuote,
    )
    const detachedSignature = (payload: Uint8Array, key = privateKey) => signBytes(key, payload)
    const signedPayload = async (payload: Uint8Array, key = privateKey) => {
      const signed = new Uint8Array(payload.length + 64)
      signed.set(payload)
      signed.set(await detachedSignature(payload, key), payload.length)
      return signed
    }
    return { review, signedPayload, detachedSignature }
  }

  it('signs and restores the exact SKR amount, price and source time while retaining the Jar USD cost', async () => {
    const price = { priceUsd: 0.00831234, updatedAt: '2026-12-13T03:00:00.000Z' }
    const skrQuote = quoteDemoSkr(500, { price, timing: { startedAt: readSkrClock(), validForMs: 60_000 } })!
    const { review, signedPayload } = await demo(skrQuote)
    const receipt = await signDemoBuy(review, async (payload) => {
      const message = new TextDecoder().decode(payload)
      expect(message).toContain('This adds a simulated holding. No funds will move.')
      expect(message).toContain(
        'Amount: 601.515337 SKR (simulated)\nUSD equivalent: $5.00\nCoinGecko price: $0.00831234 per SKR\n' +
          'Price time: 2026-12-13T03:00:00.000Z',
      )
      return [await signedPayload(payload)]
    })
    const restored = restoreBuyLedger(JSON.stringify(saveDemoReceipt(EMPTY_LEDGER, receipt)), 'demo')
    expect(restored.receipts[0]).toMatchObject({ spentCents: 500, skrPayment: { ...price, amount: '601.515337' } })
    expect(restored.receipts[0]).not.toHaveProperty('skrQuote')
    expect(restored.receipts[0].proof?.message).toBe(review.message)
    expect(saveDemoReceipt(restored, receipt)).toBe(restored)
  })

  it.each(expiredSkrClocks)('keeps the wallet closed after %s', async (_scenario, monotonicElapsed, wallElapsed) => {
    const price = { priceUsd: 0.00831234, updatedAt: '2026-12-13T03:00:00.000Z' }
    const startedAt = readSkrClock()
    const { review } = await demo(quoteDemoSkr(500, { price, timing: { startedAt, validForMs: 60_000 } }))
    const sign = vi.fn()
    const monotonic = vi.spyOn(performance, 'now').mockReturnValue(startedAt.monotonicMs + monotonicElapsed)
    const wall = vi.spyOn(Date, 'now').mockReturnValue(startedAt.wallMs + wallElapsed)
    try {
      await expect(signDemoBuy(review, sign)).rejects.toThrow('The SKR price changed.')
      expect(sign).not.toHaveBeenCalled()
    } finally {
      wall.mockRestore()
      monotonic.mockRestore()
    }
  })

  it.each(expiredSkrClocks)(
    'leaves the Demo ledger untouched when signing spans %s',
    async (_scenario, monotonicElapsed, wallElapsed) => {
      const price = { priceUsd: 0.00831234, updatedAt: '2026-12-13T03:00:00.000Z' }
      const startedAt = readSkrClock()
      const quote = quoteDemoSkr(500, { price, timing: { startedAt, validForMs: 60_000 } })
      const { review, signedPayload } = await demo(quote)
      const monotonic = vi.spyOn(performance, 'now').mockReturnValue(startedAt.monotonicMs)
      const wall = vi.spyOn(Date, 'now').mockReturnValue(startedAt.wallMs)
      const sign = vi.fn(async (payload: Uint8Array) => {
        const signed = await signedPayload(payload)
        monotonic.mockReturnValue(startedAt.monotonicMs + monotonicElapsed)
        wall.mockReturnValue(startedAt.wallMs + wallElapsed)
        return [signed]
      })
      let ledger = EMPTY_LEDGER
      const attempt = async () => {
        ledger = saveDemoReceipt(ledger, await signDemoBuy(review, sign))
      }
      try {
        await expect(attempt()).rejects.toMatchObject({
          message: 'The SKR price changed. Review the purchase again.',
          needsReview: true,
        })
        expect(sign).toHaveBeenCalledOnce()
        expect(ledger).toBe(EMPTY_LEDGER)
      } finally {
        wall.mockRestore()
        monotonic.mockRestore()
      }
    },
  )

  it('signs one readable off-chain message and records one compatible receipt across restart', async () => {
    const { review, signedPayload } = await demo()
    const receipt = await signDemoBuy(review, async (payload) => {
      expect(new TextDecoder().decode(payload)).toBe(
        [
          'Moneta Demo purchase authorization',
          'This adds a simulated holding. No funds will move.',
          '',
          `Wallet: ${review.walletAddress}`,
          'Asset: AAPL (apple)',
          'Amount: $5.00 USDC (simulated)',
          'Intent: demo-one',
        ].join('\n'),
      )
      return [await signedPayload(payload)]
    })
    expect(receipt).toMatchObject({
      mode: 'demo',
      walletAddress: review.walletAddress,
      intentId: review.intentId,
      assetId: 'apple',
      spentCents: 500,
      quantityUi: review.quantityUi,
      jarOccurrenceId: 'week-one',
      proof: { kind: 'wallet-message', message: review.message },
    })
    const restored = restoreBuyLedger(JSON.stringify(saveDemoReceipt(EMPTY_LEDGER, receipt)), 'demo')
    expect(restored.receipts).toEqual([receipt])
    expect(restored.unseenIntentId).toBe(receipt.intentId)
    expect(saveDemoReceipt(restored, receipt)).toBe(restored)
    expect(saveDemoReceipt(restored, { ...receipt, signature: 'another-proof' })).toBe(restored)
    expect(saveDemoReceipt(restored, { ...receipt, intentId: 'second', jarOccurrenceId: undefined })).toBe(restored)
    expect(saveDemoReceipt(restored, { ...receipt, intentId: 'second', signature: 'another-proof' })).toBe(restored)
    expect(saveDemoReceipt(EMPTY_LEDGER, { ...receipt, mode: 'mainnet' })).toBe(EMPTY_LEDGER)
  })

  it('accepts a single detached signature and saves the same wallet-message proof', async () => {
    const { review, detachedSignature } = await demo()
    const signature = await detachedSignature(new TextEncoder().encode(review.message))
    const receipt = await signDemoBuy(review, async () => [signature])
    expect(receipt).toMatchObject({
      walletAddress: review.walletAddress,
      signature: getBase58Decoder().decode(signature),
      proof: { kind: 'wallet-message', message: review.message },
    })
    expect(saveDemoReceipt(EMPTY_LEDGER, receipt).receipts).toEqual([receipt])
  })

  it('leaves the Demo ledger unchanged on cancellation and permits retry with a fresh intent', async () => {
    const { review, signedPayload } = await demo()
    const canceled = { code: -3 }
    let ledger = EMPTY_LEDGER
    const attempt = async (sign: Parameters<typeof signDemoBuy>[1]) => {
      ledger = saveDemoReceipt(ledger, await signDemoBuy(review, sign))
    }
    await expect(attempt(async () => Promise.reject(canceled))).rejects.toBe(canceled)
    expect(ledger).toBe(EMPTY_LEDGER)
    expect(isWalletCancellation(canceled)).toBe(true)
    const retry = await signDemoBuy(
      { ...review, intentId: 'retry', message: review.message.replace('demo-one', 'retry') },
      async (payload) => [await signedPayload(payload)],
    )
    expect(saveDemoReceipt(ledger, retry).receipts).toEqual([retry])
  })

  it('rejects other wallets, changed bytes, malformed responses and invalid signatures before crediting', async () => {
    const { review, signedPayload } = await demo()
    const { privateKey: otherWallet } = await generateKeyPair()
    let ledger = EMPTY_LEDGER
    const attempt = async (sign: Parameters<typeof signDemoBuy>[1]) => {
      ledger = saveDemoReceipt(ledger, await signDemoBuy(review, sign))
    }
    await expect(attempt(async (payload) => [await signedPayload(payload, otherWallet)])).rejects.toThrow(
      /could not be verified/,
    )
    await expect(
      attempt(async (payload) => {
        payload[0] ^= 1
        return [await signedPayload(payload)]
      }),
    ).rejects.toThrow(/could not be verified/)
    await expect(
      attempt(async (payload) => {
        const signed = await signedPayload(payload)
        signed[0] ^= 1
        return [signed]
      }),
    ).rejects.toThrow(/could not be verified/)
    await expect(
      attempt(async (payload) => {
        const signed = await signedPayload(payload)
        signed[signed.length - 1] ^= 1
        return [signed]
      }),
    ).rejects.toThrow(/could not be verified/)
    await expect(attempt(async (payload) => [payload])).rejects.toThrow(/could not be verified/)
    await expect(
      attempt(async (payload) => [await signedPayload(payload), await signedPayload(payload)]),
    ).rejects.toThrow(/could not be verified/)
    expect(ledger).toBe(EMPTY_LEDGER)
  })

  it('rejects invalid detached signatures and leaves existing receipts unchanged', async () => {
    const { review, signedPayload, detachedSignature } = await demo()
    const previous = { ...review, intentId: 'previous', message: review.message.replace('demo-one', 'previous') }
    const receipt = await signDemoBuy(previous, async (payload) => [await signedPayload(payload)])
    const original = saveDemoReceipt(EMPTY_LEDGER, receipt)
    let ledger = original
    const attempt = async (sign: Parameters<typeof signDemoBuy>[1]) => {
      ledger = saveDemoReceipt(ledger, await signDemoBuy(review, sign))
    }
    const { privateKey: otherWallet } = await generateKeyPair()
    const message = new TextEncoder().encode(review.message)
    const signature = await detachedSignature(message)

    await expect(
      attempt(async (payload) => {
        payload[0] ^= 1
        return [await detachedSignature(payload)]
      }),
    ).rejects.toThrow(/could not be verified/)

    const invalidResponses = [
      [],
      [await detachedSignature(message, otherWallet)],
      [signature.slice(0, -1)],
      [signature, signature],
      [Uint8Array.of(...signature, ...signature)],
    ]
    for (const response of invalidResponses) {
      await expect(attempt(async () => response)).rejects.toThrow(/could not be verified/)
    }
    expect(ledger).toBe(original)
    expect(ledger.receipts).toEqual([receipt])
  })
})

describe('Demo SKR source freshness', () => {
  const updatedAt = '2026-12-13T03:00:00.000Z'
  const serverDate = 'Sun, 13 Dec 2026 03:00:07 GMT'

  it.each([-10, 10])('uses server time and elapsed time with the phone clock %i minutes off', (minutes) => {
    const clock = vi.spyOn(Date, 'now').mockReturnValue(Date.parse(serverDate) + minutes * 60_000)
    try {
      const startedAt = { monotonicMs: 500, wallMs: Date.now() }
      const timing = skrPriceTiming(updatedAt, serverDate, startedAt)!
      expect(timing.validForMs).toBe(112_001)
      const quote = quoteDemoSkr(500, { price: { updatedAt, priceUsd: 0.008 }, timing })
      const clockAfter = (elapsed: number) => ({
        monotonicMs: startedAt.monotonicMs + elapsed,
        wallMs: startedAt.wallMs + elapsed,
      })
      expect(requireFreshSkrQuote(quote, clockAfter(112_000))).toBe(quote)
      expect(() => requireFreshSkrQuote(quote, clockAfter(112_001))).toThrow('The SKR price changed.')
    } finally {
      clock.mockRestore()
    }
  })

  it('withholds a quote without trustworthy server and source times', () => {
    const startedAt = { monotonicMs: 0, wallMs: 0 }
    expect(skrPriceTiming(updatedAt, null, startedAt)).toBeUndefined()
    expect(skrPriceTiming(updatedAt, 'invalid date', startedAt)).toBeUndefined()
    expect(skrPriceTiming(updatedAt, 'Sun, 13 Dec 2026 02:59:59 GMT', startedAt)).toBeUndefined()
    expect(skrPriceTiming(updatedAt, 'Sun, 13 Dec 2026 03:02:01 GMT', startedAt)).toBeUndefined()
  })

  it('rounds once to SKR mint precision and omits a quantity below half a base unit', () => {
    const expiry = {
      timing: { startedAt: { monotonicMs: 0, wallMs: 0 }, validForMs: 1 },
      price: { updatedAt, priceUsd: 20_000 },
    }
    expect(quoteDemoSkr(1, expiry)?.payment.amount).toBe('0.000001')
    expect(quoteDemoSkr(1, { ...expiry, price: { updatedAt, priceUsd: 20_001 } })).toBeUndefined()
  })
})
