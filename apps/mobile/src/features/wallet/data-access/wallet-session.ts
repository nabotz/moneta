import { getAddressCodec, getBase64Encoder, type Address } from '@solana/kit'
import type {
  Account,
  KitMobileWallet,
  MobileWalletConfig,
  transact,
  WalletAuthorization,
} from '@wallet-ui/react-native-kit'

import { ellipsify } from '../util/ellipsify'

const messages = {
  busy: 'Finish the current wallet request, then try again.',
  canceled: 'The wallet request was canceled. Try again when ready.',
  declined: 'The wallet declined authorization. Try again and approve the connection in your wallet.',
  reconnect: 'The wallet could not renew this connection. Open Jar and choose Reconnect wallet.',
  stalled: 'Your wallet did not respond. Close it from Recents, then try again.',
  'no-wallet': 'Install a compatible Solana wallet, then try again.',
  unavailable: 'Check that your wallet is available, then try again.',
  storage: 'Moneta could not update the wallet connection on this device. Try again.',
  changed: 'The wallet connection or network changed. Try again.',
  'account-changed': 'The wallet authorized a different account. Review the purchase again.',
} as const

export class WalletSessionError extends Error {
  constructor(readonly kind: keyof typeof messages) {
    super(messages[kind])
  }
}

function authorizationError(error: unknown, usedCachedToken: boolean) {
  const details = typeof error === 'object' && error !== null ? error : {}
  const code = 'code' in details ? details.code : undefined
  const message = 'message' in details ? details.message : error
  if (
    code === 'ERROR_ASSOCIATION_CANCELLED' ||
    code === 'Session not established: Local association cancelled by user' ||
    code === -3 ||
    code === 'ERROR_NOT_SIGNED' ||
    (typeof message === 'string' &&
      (message.includes('Local association cancelled by user') || message.includes('CancellationException')))
  ) {
    return new WalletSessionError('canceled')
  }
  if (code === -1 || code === 'ERROR_AUTHORIZATION_FAILED') {
    return new WalletSessionError(usedCachedToken ? 'reconnect' : 'declined')
  }
  if (code === 'Timed out waiting for response') return new WalletSessionError('stalled')
  return new WalletSessionError(code === 'ERROR_WALLET_NOT_FOUND' ? 'no-wallet' : 'unavailable')
}

type WalletStore = MobileWalletConfig['store']
type AuthorizationResult = Awaited<ReturnType<KitMobileWallet['authorize']>>
type AuthorizationOptions = { fresh?: boolean; expectedAddress?: Address; assertCurrent?: () => void }

const addressCodec = getAddressCodec()
const base64Encoder = getBase64Encoder()

function toAuthorization(result: AuthorizationResult, previous?: Account): WalletAuthorization {
  const accounts = result.accounts.map((account): Account => {
    const address = addressCodec.decode(base64Encoder.encode(account.address))
    return {
      address,
      addressBase64: account.address,
      icon: account.icon,
      label: account.label ?? ellipsify(address, 8),
    }
  })
  const selectedAccount = accounts.find((account) => account.address === previous?.address) ?? accounts[0]
  if (!selectedAccount || !result.auth_token) throw new WalletSessionError('unavailable')
  return { accounts, authToken: result.auth_token, selectedAccount }
}

function snapshot(store: WalletStore) {
  const token = store.$authToken.get()
  const account = store.$selectedAccount.get()
  return {
    token,
    account,
    assertUnchanged() {
      if (token !== store.$authToken.get() || account?.address !== store.$selectedAccount.get()?.address) {
        throw new WalletSessionError('changed')
      }
    },
  }
}

async function persist(store: WalletStore, authorization: WalletAuthorization | null) {
  try {
    await store.persist(authorization)
  } catch {
    throw new WalletSessionError('storage')
  }
}

export function createWalletSession(transactWithWallet: typeof transact) {
  let busy = false

  async function runExclusive<T>(operation: () => Promise<T>): Promise<T> {
    if (busy) throw new WalletSessionError('busy')
    busy = true
    try {
      return await operation()
    } finally {
      busy = false
    }
  }

  async function authorize<T>(
    { chain, identity, store }: MobileWalletConfig,
    { fresh, expectedAddress, assertCurrent }: AuthorizationOptions,
    onAuthorized: (adapter: KitMobileWallet, account: Account) => T | Promise<T>,
  ): Promise<T> {
    return runExclusive<T>(async () => {
      // A tap can arrive before the SDK provider has restored its AsyncStorage cache.
      if (!store.$selectedAccount.get()) {
        try {
          await store.fetch()
        } catch {
          throw new WalletSessionError('storage')
        }
      }
      assertCurrent?.()
      const current = snapshot(store)
      const token = fresh ? undefined : current.token
      async function requestAuthorization(adapter: KitMobileWallet): Promise<T> {
        assertCurrent?.()
        current.assertUnchanged()
        const result = await adapter
          .authorize({ chain, identity, ...(token ? { auth_token: token } : {}) })
          .catch((error: unknown) => {
            throw authorizationError(error, Boolean(token))
          })

        assertCurrent?.()
        current.assertUnchanged()
        const next = toAuthorization(result, current.account)
        if (expectedAddress && next.selectedAccount.address !== expectedAddress) {
          throw new WalletSessionError('account-changed')
        }
        await persist(store, next)
        return await onAuthorized(adapter, next.selectedAccount)
      }

      let request: Promise<T> | undefined
      try {
        return await transactWithWallet((adapter) => {
          request = requestAuthorization(adapter)
          return request
        })
      } catch (error) {
        // Native transact awaits the callback before teardown. Keep the wallet's result if closing fails.
        if (request) return await request
        throw authorizationError(error, false)
      }
    })
  }

  function connect(config: MobileWalletConfig, options: AuthorizationOptions = {}) {
    return authorize(config, options, (_adapter, account) => account)
  }

  function disconnect({ store }: MobileWalletConfig, expectedAddress: Address) {
    return runExclusive(async () => {
      const current = snapshot(store)
      if (current.account?.address !== expectedAddress) throw new WalletSessionError('changed')
      const token = current.token
      let revoked = false
      if (token) {
        try {
          await transactWithWallet(async (adapter) => {
            current.assertUnchanged()
            await adapter.deauthorize({ auth_token: token })
            revoked = true
          })
        } catch {
          // An unavailable wallet or a dismissed association still permits local disconnect.
        }
      }
      current.assertUnchanged()
      await persist(store, null)
      return { revokeUnconfirmed: Boolean(token) && !revoked }
    })
  }

  return { authorize, connect, disconnect, runExclusive }
}
