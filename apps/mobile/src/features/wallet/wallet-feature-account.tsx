import Ionicons from '@expo/vector-icons/Ionicons'
import type { Account } from '@wallet-ui/react-native-kit'
import { Chip } from 'heroui-native/chip'
import { useToast } from 'heroui-native/toast'
import { useRef, useState } from 'react'
import { Pressable, Text, View } from 'react-native'

import { useTheme } from '@/features/shell/data-access/use-theme'
import { useGetPrimarySkrDomain } from '@/features/wallet/data-access/use-get-primary-skr-domain'
import { useHasSeekerGenesisToken } from '@/features/wallet/data-access/use-has-seeker-genesis-token'
import { ellipsify } from '@/features/wallet/util/ellipsify'
import { typography } from '@/theme/typography'
import { WalletSessionError } from './data-access/wallet-session'
import { WALLET_DISCONNECT_TOAST_ID, WalletUiConnectButton } from './ui/wallet-ui-connect-button'

export function WalletFeatureAccount({
  account,
  connect,
  disconnect,
}: {
  account: Account
  connect: (fresh?: boolean) => Promise<unknown>
  disconnect: (address: Account['address']) => Promise<{ revokeUnconfirmed: boolean }>
}) {
  const label = account.label ?? 'Mobile wallet'
  const { tintColor } = useTheme()
  const { toast } = useToast()
  const [isDisconnecting, setIsDisconnecting] = useState(false)
  const disconnecting = useRef(false)
  const { data: skrDomain } = useGetPrimarySkrDomain(account.address)
  const { data: isSeekerVerified } = useHasSeekerGenesisToken(account.address)

  async function handleDisconnect() {
    if (disconnecting.current) return
    disconnecting.current = true
    setIsDisconnecting(true)
    try {
      toast.hide(WALLET_DISCONNECT_TOAST_ID)
      const { revokeUnconfirmed } = await disconnect(account.address)
      toast.show({
        description: revokeUnconfirmed
          ? 'Moneta disconnected from your wallet. Check your wallet settings to revoke access.'
          : undefined,
        id: WALLET_DISCONNECT_TOAST_ID,
        label: 'Wallet disconnected',
        placement: 'bottom',
        variant: revokeUnconfirmed ? 'warning' : 'success',
      })
    } catch (error) {
      toast.show({
        description: error instanceof WalletSessionError ? error.message : 'Tap Disconnect wallet to try again.',
        id: WALLET_DISCONNECT_TOAST_ID,
        label: 'Could not disconnect wallet',
        placement: 'bottom',
        variant: 'danger',
      })
    } finally {
      disconnecting.current = false
      setIsDisconnecting(false)
    }
  }

  return (
    <View className="gap-2">
      <View className="flex-row items-center gap-2">
        <Ionicons color={tintColor} name="wallet-outline" size={22} />
        <Text className="flex-1 text-foreground" style={typography.title}>
          {label}
        </Text>
        <Pressable
          accessibilityLabel={isDisconnecting ? 'Disconnecting wallet' : 'Disconnect wallet'}
          accessibilityRole="button"
          accessibilityState={{ busy: isDisconnecting }}
          className="h-12 w-12 items-center justify-center rounded-full"
          disabled={isDisconnecting}
          onPress={() => void handleDisconnect()}
        >
          <Ionicons color={tintColor} name="power" size={18} />
        </Pressable>
      </View>
      <Text className="text-muted" style={typography.body}>
        {skrDomain
          ? `${skrDomain} is the primary name for this wallet. The address is ${ellipsify(account.address)}.`
          : ellipsify(account.address)}
      </Text>
      {isSeekerVerified ? (
        <Chip className="self-start" color="success" size="sm" variant="soft">
          Seeker verified
        </Chip>
      ) : null}
      <WalletUiConnectButton connect={connect} reconnect>
        Reconnect wallet
      </WalletUiConnectButton>
    </View>
  )
}
