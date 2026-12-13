import { Text, View } from 'react-native'

import { Attribution } from '@/features/api/ui/attribution'
import { ShellUiSegmentedControl } from '@/features/shell/ui/shell-ui-segmented-control'
import { typography } from '@/theme/typography'
import { formatSkrPrice } from '../util/buy-values'
import { formatSkrTime, type DemoSkrPayment } from '../util/demo-skr-payment'

const options = [
  { id: 'USDC', label: 'USDC' },
  { id: 'SKR', label: 'SKR' },
] as const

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
  return (
    <View className="gap-2">
      <Text className="text-foreground" style={typography.strong}>
        Pay with
      </Text>
      {skrPayment ? (
        <View
          importantForAccessibility={disabled ? 'no-hide-descendants' : 'auto'}
          pointerEvents={disabled ? 'none' : 'auto'}
        >
          <ShellUiSegmentedControl active={selected} onChange={select} options={options} />
        </View>
      ) : (
        <>
          <Text className="text-foreground" style={typography.body}>
            USDC
          </Text>
          <Text accessibilityLiveRegion="polite" className="text-muted" style={typography.caption}>
            {unavailableReason}
          </Text>
        </>
      )}
      {selected === 'SKR' && skrPayment ? (
        <View className="gap-1">
          <Text className="text-foreground" style={[typography.strong, typography.amount]}>
            {skrPayment.amount} SKR
          </Text>
          <Text className="text-muted" style={[typography.body, typography.amount]}>
            {formatSkrPrice(skrPayment.priceUsd)}
          </Text>
          <Text className="text-muted" style={typography.caption}>
            {formatSkrTime(skrPayment.updatedAt)}
          </Text>
          <Attribution />
        </View>
      ) : null}
    </View>
  )
}
