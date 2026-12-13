import { expectTypeOf, it } from 'vitest'

import type { useMonetaWallet } from './use-moneta-wallet'

it('does not expose the raw SDK transaction signer', () => {
  expectTypeOf<ReturnType<typeof useMonetaWallet>>().not.toHaveProperty('getTransactionSigner')
})
