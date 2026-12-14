import { Text, useWindowDimensions, View } from 'react-native'
import Animated, { FadeIn, LinearTransition } from 'react-native-reanimated'

import { ShellUiPanel } from '@/features/shell/ui/shell-ui-lighting'
import { balanceEase, useSystemReduceMotion } from '@/features/shell/ui/shell-ui-motion'
import { ShellUiSegmentedControl } from '@/features/shell/ui/shell-ui-segmented-control'
import { typography } from '@/theme/typography'
import { formatSkrPrice } from '../util/buy-values'
import { formatSkrTime, type DemoSkrPayment } from '../util/demo-skr-payment'

export function BuyDemoPayment({
  selected,
  skrPayment,
  unavailableReason,
  select,
  disabled,
}: {
  selected: 'USDC' | 'SKR'
  skrPayment?: DemoSkrPayment
  unavailableReason: string
  select: (currency: 'USDC' | 'SKR') => void
  disabled: boolean
}) {
  const { width, fontScale } = useWindowDimensions()
  const inline = width / fontScale >= 345
  const reduced = useSystemReduceMotion()
  const options = [
    { id: 'USDC', label: 'USDC' },
    { id: 'SKR', label: 'SKR', disabled: !skrPayment },
  ] as const
  return (
    <Animated.View layout={reduced ? undefined : LinearTransition.duration(200).easing(balanceEase)}>
      <ShellUiPanel className="gap-2 px-3.5 py-2.5">
        <View className={inline ? 'flex-row items-center justify-between gap-2' : 'gap-2'}>
          <Text className="text-moneta-secondary" style={typography.compact}>
            Pay with
          </Text>
          <View style={inline ? { width: '59%' } : undefined}>
            <ShellUiSegmentedControl pill active={selected} onChange={select} options={options} disabled={disabled} />
          </View>
        </View>
        {!skrPayment && unavailableReason ? (
          <Text className="text-moneta-secondary" accessibilityLiveRegion="polite" style={typography.caption}>
            {unavailableReason}
          </Text>
        ) : null}
        {selected === 'SKR' && skrPayment ? (
          <Animated.View entering={reduced ? undefined : FadeIn.duration(160)} className="gap-1 pb-1 pt-2">
            <Text className="text-foreground" style={[typography.strong, typography.amount]}>
              {skrPayment.amount} SKR
            </Text>
            <Text className="text-moneta-secondary" style={[typography.caption, typography.amount]}>
              {formatSkrPrice(skrPayment.priceUsd)}
            </Text>
            <Text className="text-moneta-secondary" style={typography.caption}>
              {formatSkrTime(skrPayment.updatedAt)}
            </Text>
          </Animated.View>
        ) : null}
      </ShellUiPanel>
    </Animated.View>
  )
}
