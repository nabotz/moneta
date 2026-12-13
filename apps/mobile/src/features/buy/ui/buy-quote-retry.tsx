import { Text, View } from 'react-native'

import { typography } from '@/theme/typography'
import { BuyButton } from './buy-ui'

export function BuyQuoteRetry({ message, disabled, onRetry }: { message: string; disabled: boolean; onRetry(): void }) {
  return (
    <View className="gap-2">
      <Text accessibilityLiveRegion="polite" className="text-foreground" style={typography.body}>
        {message}
      </Text>
      <BuyButton secondary onPress={onRetry} disabled={disabled}>
        Retry
      </BuyButton>
    </View>
  )
}
