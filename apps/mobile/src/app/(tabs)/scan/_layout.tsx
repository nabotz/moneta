import { Text, View } from 'react-native'

import { ShellUiTabStack } from '@/features/shell/ui/shell-ui-tab-stack'
import { typography } from '@/theme/typography'

export default function ScanLayout() {
  return (
    <ShellUiTabStack
      title="Scan"
      headerTitle={() => (
        <View className="flex-row items-center gap-2">
          <View className="size-2 rounded-full bg-moneta-gold" />
          <Text className="text-foreground" style={typography.title}>
            moneta
          </Text>
        </View>
      )}
    />
  )
}
