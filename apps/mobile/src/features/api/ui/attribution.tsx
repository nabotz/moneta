import { ATTRIBUTION } from '@moneta/shared'
import { Text } from 'react-native'

import { typography } from '@/theme/typography'

export function Attribution() {
  return (
    <Text className="text-muted" style={typography.caption}>
      {ATTRIBUTION}
    </Text>
  )
}
