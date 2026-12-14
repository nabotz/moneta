import { useFocusEffect, useRouter } from 'expo-router'
import { Button, type ButtonRootProps } from 'heroui-native/button'
import { useToast } from 'heroui-native/toast'
import { useCallback, useId, useRef, useState, type PropsWithChildren } from 'react'

import { WalletSessionError } from '../data-access/wallet-session'

import { WalletAction } from './wallet-action'

export const WALLET_DISCONNECT_TOAST_ID = 'wallet-disconnect'

type Connect = (fresh?: boolean) => Promise<unknown>

export function WalletUiConnectButton({
  children = 'Connect wallet',
  connect,
  reconnect = false,
  handoff = false,
  size,
}: PropsWithChildren<{ connect: Connect; handoff?: boolean; reconnect?: boolean; size?: ButtonRootProps['size'] }>) {
  const router = useRouter()
  const { toast } = useToast()
  const id = useId()
  const [isConnecting, setIsConnecting] = useState(false)
  const connecting = useRef(false)
  const focused = useRef<{ connect: Connect } | null>(null)

  useFocusEffect(
    useCallback(() => {
      focused.current = { connect }
      return () => {
        focused.current = null
        toast.hide(id)
      }
    }, [connect, id, toast]),
  )

  async function handleConnect(fresh: boolean) {
    const focus = focused.current
    if (!focus || connecting.current) return

    connecting.current = true
    setIsConnecting(true)
    toast.hide([id, WALLET_DISCONNECT_TOAST_ID])
    try {
      await focus.connect(fresh)
    } catch (error) {
      if (focused.current !== focus) return
      const problem = error instanceof WalletSessionError ? error : new WalletSessionError('unavailable')
      const canceled = problem.kind === 'canceled' || problem.kind === 'declined'
      const needsReconnect = problem.kind === 'reconnect'
      toast.show({
        actionLabel: needsReconnect ? 'Reconnect wallet' : 'Try again',
        description: needsReconnect
          ? 'The wallet could not renew this connection. Reconnect and approve access in your wallet.'
          : problem.message,
        duration: 'persistent',
        id,
        label: problem.kind === 'canceled' ? 'Wallet connection canceled' : 'Could not connect wallet',
        onActionPress: () => {
          if (focused.current === focus) void handleConnect(fresh || needsReconnect)
        },
        placement: 'bottom',
        variant: canceled ? 'warning' : 'danger',
      })
    } finally {
      connecting.current = false
      setIsConnecting(false)
    }
  }

  if (!handoff && !reconnect)
    return (
      <>
        <WalletAction label="Connect wallet" onPress={() => router.push('/wallet')} />
        {size === 'lg' ? (
          <WalletAction secondary label="How Moneta works" onPress={() => router.push('/intro')} />
        ) : null}
      </>
    )
  if (handoff)
    return (
      <WalletAction
        label={isConnecting ? 'Waiting for wallet' : 'Connect wallet'}
        disabled={isConnecting}
        onPress={() => void handleConnect(false)}
      />
    )
  return (
    <Button
      className="min-h-12"
      isDisabled={isConnecting}
      onPress={() => void handleConnect(reconnect)}
      size={size}
      variant={reconnect ? 'outline' : 'primary'}
    >
      {isConnecting ? 'Waiting for wallet' : children}
    </Button>
  )
}
