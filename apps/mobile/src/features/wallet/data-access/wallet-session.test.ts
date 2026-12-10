import { address, getAddressEncoder, getBase64Decoder } from '@solana/kit'
import type { Account, KitMobileWallet, MobileWalletConfig, WalletAuthorization } from '@wallet-ui/react-native-kit'
import { atom, computed } from 'nanostores'
import { describe, expect, it, vi } from 'vitest'

import { createWalletSession } from './wallet-session'

const identity = { name: 'Moneta test', uri: 'https://example.com' }

function account(value: string): Account {
  const publicAddress = address(value)
  return {
    address: publicAddress,
    addressBase64: getBase64Decoder().decode(getAddressEncoder().encode(publicAddress)),
  }
}

const taker = account('9xQeWvG816bUx9EPjHmaT23yvVM2ZWmRJ3xFMJ7em1kL')
const other = account('11111111111111111111111111111111')
const cached = { accounts: [other, taker], authToken: 'cached-fixture', selectedAccount: taker }
const renewed = {
  accounts: [other, taker].map((item) => ({ address: item.addressBase64 })),
  auth_token: 'renewed-fixture',
  wallet_uri_base: 'https://example.com',
}

function fixture(initial: WalletAuthorization | null = null, chain: MobileWalletConfig['chain'] = 'solana:devnet') {
  let persisted = initial
  const readCache = vi.fn(async () => persisted)
  const writeCache = vi.fn(async (value: WalletAuthorization | null) => {
    persisted = value
  })
  function createStore() {
    const current = atom<WalletAuthorization | null>(null)
    return {
      $accounts: computed(current, (value) => value?.accounts ?? null),
      $authToken: computed(current, (value) => value?.authToken),
      $selectedAccount: computed(current, (value) => value?.selectedAccount),
      fetch: vi.fn(async () => {
        const value = await readCache()
        current.set(value)
        return value
      }),
      persist: vi.fn(async (value: WalletAuthorization | null) => {
        await writeCache(value)
        current.set(value)
      }),
    } satisfies MobileWalletConfig['store']
  }
  const store = createStore()
  const config = { chain, identity, store }
  const authorize = vi.fn<KitMobileWallet['authorize']>().mockResolvedValue(renewed)
  const deauthorize = vi.fn<KitMobileWallet['deauthorize']>().mockResolvedValue({})
  const signMessages = vi.fn<KitMobileWallet['signMessages']>().mockResolvedValue([])
  const signAndSendTransactions = vi.fn<KitMobileWallet['signAndSendTransactions']>().mockResolvedValue([])
  const adapter: KitMobileWallet = {
    authorize,
    deauthorize,
    signMessages,
    signAndSendTransactions,
    cloneAuthorization: vi.fn(),
    getCapabilities: vi.fn(),
    reauthorize: vi.fn(),
    signTransactions: vi.fn(),
  }
  const startAssociation = vi.fn(async () => {})
  const endAssociation = vi.fn(async () => {})
  function createSession() {
    return createWalletSession(async (callback) => {
      await startAssociation()
      try {
        return await callback(adapter)
      } finally {
        await endAssociation()
      }
    })
  }
  return {
    session: createSession(),
    createSession,
    config,
    createStore,
    readCache,
    writeCache,
    authorize,
    deauthorize,
    signMessages,
    signAndSendTransactions,
    startAssociation,
    endAssociation,
  }
}

describe('Moneta wallet authorization', () => {
  it('ends a declined fresh request after one authorize and opens a new association on retry', async () => {
    const f = fixture()
    f.authorize.mockRejectedValueOnce({ code: -1 })

    await expect(f.session.connect(f.config)).rejects.toMatchObject({ kind: 'declined' })
    expect(f.authorize).toHaveBeenCalledExactlyOnceWith({ chain: f.config.chain, identity })
    expect(f.startAssociation).toHaveBeenCalledTimes(1)
    expect(f.endAssociation).toHaveBeenCalledTimes(1)
    expect(f.writeCache).not.toHaveBeenCalled()

    await expect(f.session.connect(f.config)).resolves.toMatchObject({ address: other.address })
    expect(f.startAssociation).toHaveBeenCalledTimes(2)
    expect(f.authorize).toHaveBeenCalledTimes(2)
    expect(f.endAssociation).toHaveBeenCalledTimes(2)
    expect(f.writeCache).toHaveBeenCalledTimes(1)
  })

  it.each(['solana:devnet', 'solana:mainnet'] as const)(
    'blocks signing after a rejected cached token on %s and recovers with a separate fresh connection',
    async (chain) => {
      const f = fixture(cached, chain)
      const sign = vi.fn(async (adapter: KitMobileWallet) => {
        if (chain === 'solana:devnet') return adapter.signMessages({ addresses: [taker.addressBase64], payloads: [] })
        return adapter.signAndSendTransactions({ transactions: [] })
      })
      await f.config.store.fetch()
      f.authorize.mockRejectedValueOnce({ code: -1 })

      await expect(f.session.authorize(f.config, { expectedAddress: taker.address }, sign)).rejects.toMatchObject({
        kind: 'reconnect',
      })
      expect(f.authorize).toHaveBeenCalledExactlyOnceWith({ chain, identity, auth_token: cached.authToken })
      expect(f.endAssociation).toHaveBeenCalledTimes(1)
      expect(sign).not.toHaveBeenCalled()
      expect(f.writeCache).not.toHaveBeenCalled()
      expect(f.config.store.$selectedAccount.get()).toBe(taker)

      await expect(f.session.connect(f.config, { fresh: true })).resolves.toMatchObject({ address: taker.address })
      expect(f.authorize).toHaveBeenNthCalledWith(2, { chain, identity })
      expect(f.startAssociation).toHaveBeenCalledTimes(2)
      expect(sign).not.toHaveBeenCalled()

      await f.session.authorize(f.config, { expectedAddress: taker.address }, sign)
      expect(f.authorize).toHaveBeenNthCalledWith(3, { chain, identity, auth_token: renewed.auth_token })
      expect(chain === 'solana:devnet' ? f.signMessages : f.signAndSendTransactions).toHaveBeenCalledTimes(1)
    },
  )

  it.each([
    ['dismissal', { code: 'ERROR_ASSOCIATION_CANCELLED' }, 'canceled'],
    ['native dismissal', new Error('Session not established: Local association cancelled by user'), 'canceled'],
    ['transport failure', { code: 'ERROR_SESSION_TIMEOUT', message: 'Untrusted wallet detail' }, 'unavailable'],
  ])('preserves the cached session through %s', async (_label, error, kind) => {
    const f = fixture(cached)
    await f.config.store.fetch()
    f.startAssociation.mockRejectedValueOnce(error)
    await expect(f.session.connect(f.config)).rejects.toMatchObject({ kind })
    expect(f.authorize).not.toHaveBeenCalled()
    expect(f.writeCache).not.toHaveBeenCalled()
    expect(f.config.store.$authToken.get()).toBe(cached.authToken)
  })

  it('keeps the cached token when a reauthorization request hits a transport error', async () => {
    const f = fixture(cached)
    await f.config.store.fetch()
    f.authorize.mockRejectedValueOnce({ code: 'ERROR_SESSION_CLOSED' })

    await expect(f.session.connect(f.config)).rejects.toMatchObject({ kind: 'unavailable' })
    expect(f.writeCache).not.toHaveBeenCalled()
    await f.session.connect(f.config)
    expect(f.authorize).toHaveBeenNthCalledWith(2, { chain: f.config.chain, identity, auth_token: cached.authToken })
  })

  it('gives recovery steps for a native authorization timeout and allows a fresh association', async () => {
    const f = fixture(cached)
    const sign = vi.fn(async () => 'signature-fixture')
    f.authorize.mockRejectedValueOnce({
      code: 'Timed out waiting for response',
      message: 'java.util.concurrent.TimeoutException: Timed out for response with id=1',
    })

    await expect(f.session.authorize(f.config, { expectedAddress: taker.address }, sign)).rejects.toMatchObject({
      kind: 'stalled',
      message: 'Your wallet did not respond. Close it from Recents, then try again.',
    })
    expect(f.endAssociation).toHaveBeenCalledTimes(1)
    expect(f.writeCache).not.toHaveBeenCalled()
    expect(f.config.store.$authToken.get()).toBe(cached.authToken)
    expect(sign).not.toHaveBeenCalled()

    await expect(f.session.authorize(f.config, { expectedAddress: taker.address }, sign)).resolves.toBe(
      'signature-fixture',
    )
    expect(f.startAssociation).toHaveBeenCalledTimes(2)
    expect(f.endAssociation).toHaveBeenCalledTimes(2)
    expect(sign).toHaveBeenCalledTimes(1)
  })

  it('keeps the wallet response if the SDK fails to close an association', async () => {
    const f = fixture(cached)
    await f.config.store.fetch()
    f.endAssociation.mockRejectedValue(new Error('Failed to end session'))
    f.authorize.mockRejectedValueOnce({ code: -1 })
    const sign = vi.fn(async () => 'signature-fixture')

    await expect(f.session.authorize(f.config, { expectedAddress: taker.address }, sign)).rejects.toMatchObject({
      kind: 'reconnect',
    })
    expect(sign).not.toHaveBeenCalled()
    await expect(f.session.authorize(f.config, { expectedAddress: taker.address }, sign)).resolves.toBe(
      'signature-fixture',
    )
    expect(sign).toHaveBeenCalledTimes(1)
    expect(f.startAssociation).toHaveBeenCalledTimes(2)
    expect(f.authorize).toHaveBeenCalledTimes(2)
  })

  it('preserves the current connection when fresh authorization is declined or a purchase returns another account', async () => {
    const f = fixture(cached)
    const sign = vi.fn()
    await f.config.store.fetch()
    f.authorize
      .mockRejectedValueOnce({ code: -1 })
      .mockResolvedValueOnce({ ...renewed, accounts: [renewed.accounts[0]] })

    await expect(f.session.connect(f.config, { fresh: true })).rejects.toMatchObject({ kind: 'declined' })
    await expect(f.session.authorize(f.config, { expectedAddress: taker.address }, sign)).rejects.toMatchObject({
      kind: 'account-changed',
    })
    expect(f.config.store.$selectedAccount.get()).toBe(taker)
    expect(f.writeCache).not.toHaveBeenCalled()
    expect(sign).not.toHaveBeenCalled()
  })

  it('drops duplicate taps while authorization is open or the SDK store is still writing', async () => {
    const f = fixture()
    const write = Promise.withResolvers<void>()
    f.writeCache.mockReturnValueOnce(write.promise)
    const first = f.session.connect(f.config)

    await expect(f.session.connect(f.config)).rejects.toMatchObject({ kind: 'busy' })
    await vi.waitFor(() => expect(f.writeCache).toHaveBeenCalledTimes(1))
    await expect(f.session.disconnect(f.config, other.address)).rejects.toMatchObject({ kind: 'busy' })
    expect(f.startAssociation).toHaveBeenCalledTimes(1)
    expect(f.endAssociation).not.toHaveBeenCalled()

    write.resolve()
    await first
    expect(f.endAssociation).toHaveBeenCalledTimes(1)
    expect(f.authorize).toHaveBeenCalledTimes(1)
  })

  it('does not persist a late wallet response after the purchase context changes', async () => {
    const f = fixture(cached)
    await f.config.store.fetch()
    const response = Promise.withResolvers<typeof renewed>()
    f.authorize.mockReturnValueOnce(response.promise)
    const assertCurrent = vi.fn()
    const sign = vi.fn()
    const attempt = f.session.authorize(f.config, { expectedAddress: taker.address, assertCurrent }, sign)
    await vi.waitFor(() => expect(f.authorize).toHaveBeenCalledTimes(1))

    const failure = new Error('Purchase context changed')
    assertCurrent.mockImplementation(() => {
      throw failure
    })
    response.resolve(renewed)
    await expect(attempt).rejects.toBe(failure)
    expect(f.writeCache).not.toHaveBeenCalled()
    expect(sign).not.toHaveBeenCalled()
  })

  it('uses the provider cache when a first tap races restoration and restores the renewed token in a new process', async () => {
    const f = fixture(cached)
    const read = Promise.withResolvers<WalletAuthorization>()
    f.readCache.mockReturnValueOnce(read.promise).mockReturnValueOnce(read.promise)
    const providerRestore = f.config.store.fetch()
    const firstTap = f.session.connect(f.config)
    expect(f.startAssociation).not.toHaveBeenCalled()

    read.resolve(cached)
    await providerRestore
    await expect(firstTap).resolves.toMatchObject({ address: taker.address })
    expect(f.authorize).toHaveBeenCalledExactlyOnceWith({
      chain: f.config.chain,
      identity,
      auth_token: cached.authToken,
    })

    const store = f.createStore()
    await store.fetch()
    const restored = { ...f.config, store }
    await f.createSession().connect(restored)
    expect(f.authorize).toHaveBeenNthCalledWith(2, { chain: f.config.chain, identity, auth_token: renewed.auth_token })
  })
})

describe('Moneta wallet disconnect', () => {
  it('tries the stored token first and blocks other prompts until local disconnect is persisted', async () => {
    const f = fixture(cached)
    await f.config.store.fetch()
    const revoke = Promise.withResolvers<Readonly<Record<string, never>>>()
    f.deauthorize.mockReturnValueOnce(revoke.promise)
    const attempt = f.session.disconnect(f.config, taker.address)

    await expect(f.session.disconnect(f.config, taker.address)).rejects.toMatchObject({ kind: 'busy' })
    await expect(f.session.connect(f.config, { fresh: true })).rejects.toMatchObject({ kind: 'busy' })
    expect(f.deauthorize).toHaveBeenCalledExactlyOnceWith({ auth_token: cached.authToken })
    expect(f.authorize).not.toHaveBeenCalled()
    expect(f.writeCache).not.toHaveBeenCalled()
    expect(f.config.store.$authToken.get()).toBe(cached.authToken)

    revoke.resolve({})
    await expect(attempt).resolves.toEqual({ revokeUnconfirmed: false })
    expect(f.writeCache).toHaveBeenCalledExactlyOnceWith(null)
    expect(f.config.store.$selectedAccount.get()).toBeUndefined()
  })

  it.each(['association', 'deauthorize'] as const)('clears the persisted session after a failed %s', async (step) => {
    const f = fixture(cached)
    await f.config.store.fetch()
    const failure = { code: 'ERROR_SESSION_CLOSED' }
    if (step === 'association') f.startAssociation.mockRejectedValueOnce(failure)
    else f.deauthorize.mockRejectedValueOnce(failure)

    await expect(f.session.disconnect(f.config, taker.address)).resolves.toEqual({ revokeUnconfirmed: true })
    expect(f.writeCache).toHaveBeenCalledExactlyOnceWith(null)
    const store = f.createStore()
    expect(await store.fetch()).toBeNull()
    await f.createSession().connect({ ...f.config, store })
    expect(f.authorize).toHaveBeenCalledExactlyOnceWith({ chain: f.config.chain, identity })
  })

  it('does not clear a newer store session after revoking an older token', async () => {
    const f = fixture(cached)
    await f.config.store.fetch()
    const revoke = Promise.withResolvers<Readonly<Record<string, never>>>()
    f.deauthorize.mockReturnValueOnce(revoke.promise)
    const attempt = f.session.disconnect(f.config, taker.address)
    await vi.waitFor(() => expect(f.deauthorize).toHaveBeenCalledTimes(1))

    const newer = { ...cached, authToken: renewed.auth_token }
    await f.config.store.persist(newer)
    revoke.resolve({})
    await expect(attempt).rejects.toMatchObject({ kind: 'changed' })
    expect(f.writeCache).toHaveBeenCalledExactlyOnceWith(newer)
    expect(f.config.store.$authToken.get()).toBe(renewed.auth_token)
  })
})
