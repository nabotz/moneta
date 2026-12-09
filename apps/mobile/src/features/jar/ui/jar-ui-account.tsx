import type { Address } from '@solana/kit'
import { Text, View } from 'react-native'

import { useGetPrimarySkrDomain } from '@/features/wallet/data-access/use-get-primary-skr-domain'
import { useHasSeekerGenesisToken } from '@/features/wallet/data-access/use-has-seeker-genesis-token'
import { ellipsify } from '@/features/wallet/util/ellipsify'
import { typography } from '@/theme/typography'

/**
 * The connected identity above the Jar total. The .skr name is preferred and the
 * address is the fallback, so a wallet without a name still reads clearly.
 */
export function JarUiAccountHeading({ address }: { address: Address }) {
  const { data: skrDomain } = useGetPrimarySkrDomain(address)
  const { data: isSeekerVerified } = useHasSeekerGenesisToken(address)

  return (
    <View className="flex-row items-baseline justify-between gap-3">
      <Text className="flex-1 text-foreground" style={typography.strong} numberOfLines={1}>
        {skrDomain ?? ellipsify(address)}
      </Text>
      {isSeekerVerified ? (
        <Text className="text-muted" style={typography.caption}>
          Seeker verified
        </Text>
      ) : null}
    </View>
  )
}
