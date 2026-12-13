import { Text, type TextProps } from 'react-native'

import { typography } from '@/theme/typography'

/** Style the existing formatted amount without parsing, rounding or changing its spoken value. */
export function ShellUiMoney({ value, style, ...props }: Omit<TextProps, 'children'> & { value: string }) {
  const point = value.lastIndexOf('.')
  const split = point > 0 && /^\d+$/.test(value.slice(point + 1)) ? point : value.length
  return (
    <Text accessibilityLabel={value} className="text-foreground" {...props} style={[typography.amount, style]}>
      {value.slice(0, split)}
      {split < value.length ? (
        <Text className="text-moneta-decimal" style={{ fontWeight: '500' }}>
          {value.slice(split)}
        </Text>
      ) : null}
    </Text>
  )
}
