import { Text, useWindowDimensions, View } from 'react-native'
import Animated, { FadeIn } from 'react-native-reanimated'

import { ShellUiPanel } from '@/features/shell/ui/shell-ui-lighting'
import { useSystemReduceMotion } from '@/features/shell/ui/shell-ui-motion'
import { ShellUiSegmentedControl } from '@/features/shell/ui/shell-ui-segmented-control'
import { typography } from '@/theme/typography'
import { type DemoSkrPayment } from '../util/demo-skr-payment'
import { displaySkrAmount, displaySkrPrice, displaySkrTime } from '../util/skr-display'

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
    <View>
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
          <Animated.View
            entering={reduced ? undefined : FadeIn.duration(160)}
            className="flex-row flex-wrap items-baseline justify-between gap-x-3 gap-y-1 pb-1 pt-1"
            accessible
            accessibilityLabel={`You pay ${skrPayment.amount} SKR at ${displaySkrPrice(skrPayment.priceUsd)}`}
          >
            <Text className="text-foreground" style={[typography.strong, typography.amount]}>
              {displaySkrAmount(skrPayment.amount)}
            </Text>
            <Text className="text-moneta-secondary" style={[typography.caption, typography.amount]}>
              {[displaySkrPrice(skrPayment.priceUsd), displaySkrTime(skrPayment.updatedAt)].filter(Boolean).join(', ')}
            </Text>
          </Animated.View>
        ) : null}
      </ShellUiPanel>
    </View>
  )
}
