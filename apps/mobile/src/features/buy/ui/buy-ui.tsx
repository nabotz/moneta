import MaterialIcons from '@expo/vector-icons/MaterialIcons'
import type { PropsWithChildren } from 'react'
import { Pressable, Text, View } from 'react-native'
import Animated from 'react-native-reanimated'
import { usePressScale } from '@/features/shell/ui/shell-ui-action'
import { useCSSVariable } from 'uniwind'

import { typography } from '@/theme/typography'

export function BuyButton({
  children,
  onPress,
  disabled,
  secondary,
  gold,
}: PropsWithChildren<{
  onPress: () => void
  disabled?: boolean
  secondary?: boolean
  /** Gold marks the step that buys or signs. */
  gold?: boolean
}>) {
  const motion = usePressScale(0.98)
  const useGold = gold && !disabled
  const primaryColors = useGold ? 'bg-moneta-action active:bg-moneta-action-pressed' : 'bg-foreground active:opacity-80'

  return (
    <Animated.View style={motion.style}>
      <Pressable
        onPressIn={motion.pressIn}
        onPressOut={motion.pressOut}
        accessibilityRole="button"
        accessibilityState={{ disabled: Boolean(disabled) }}
        className={
          secondary
            ? 'min-h-12 items-center justify-center px-3 py-2 active:bg-default'
            : `min-h-[52px] items-center justify-center rounded-full px-4 py-3 ${primaryColors}`
        }
        disabled={disabled}
        onPress={onPress}
        style={disabled ? { opacity: 0.5 } : undefined}
      >
        <Text
          className={secondary ? 'text-foreground' : useGold ? 'text-moneta-on-action' : 'text-background'}
          style={secondary ? typography.strong : [typography.button, { textAlign: 'center' }]}
        >
          {children}
        </Text>
      </Pressable>
    </Animated.View>
  )
}

export function BuyRow({
  label,
  value,
  amount = true,
  divider = false,
}: {
  label: string
  value: string
  amount?: boolean
  divider?: boolean
}) {
  return (
    <View
      className={`flex-row flex-wrap justify-between gap-x-4 gap-y-1${divider ? ' border-b border-border py-3' : ''}`}
    >
      <Text className="text-muted" style={typography.body}>
        {label}
      </Text>
      <Text selectable className="shrink text-foreground" style={[typography.strong, amount && typography.amount]}>
        {value}
      </Text>
    </View>
  )
}

export function BuyWarning({ children }: PropsWithChildren) {
  const gold = useCSSVariable('--moneta-gold') as string
  return (
    <View className="flex-row items-start gap-2">
      <MaterialIcons accessible={false} color={gold} name="warning-amber" size={20} />
      <Text className="flex-1 text-foreground" style={typography.body}>
        {children}
      </Text>
    </View>
  )
}

export function formatQuantity(quantity: string) {
  const [whole, fraction] = quantity.split('.')
  if (!fraction) return whole
  const firstNonZero = fraction.search(/[1-9]/)
  const places = whole === '0' ? Math.max(8, firstNonZero + 3) : 8
  const shown = fraction.slice(0, places).replace(/0+$/, '')
  return shown ? `${whole}.${shown}` : whole
}

export function formatUsd(price: number) {
  return Number.isFinite(price)
    ? '$' +
        price.toLocaleString('en-US', {
          minimumFractionDigits: 2,
          maximumFractionDigits: price < 0.01 ? 8 : 2,
        })
    : 'Unavailable'
}

export function buyExplorerLink(signature: string, demo: boolean) {
  return `https://explorer.solana.com/tx/${signature}${demo ? '?cluster=devnet' : ''}`
}
