import { Text, useWindowDimensions, View } from 'react-native'
import { DiscoveryTool, DiscoveryButton } from '@/features/explore/ui/discovery-controls'
import { typography } from '@/theme/typography'

export function ScanPhotoHeader({ title, retake }: { title: string; retake: () => void }) {
  const { fontScale, width } = useWindowDimensions()
  const stacked = width / fontScale < 310
  const heading = (
    <Text accessibilityRole="header" className="text-center text-foreground" style={typography.ticker}>
      {title}
    </Text>
  )
  return (
    <View className="mb-3">
      <View className="flex-row items-center justify-between" style={{ minHeight: 58, marginLeft: -4 }}>
        <View className="items-start" style={{ minWidth: 64 }}>
          <DiscoveryTool name="back" label="Back to camera" onPress={retake} />
        </View>
        {!stacked && heading}
        <View className="items-end" style={{ minWidth: 60 }}>
          <DiscoveryButton label="Retake" onPress={retake}>
            <Text className="text-foreground" style={typography.label}>
              Retake
            </Text>
          </DiscoveryButton>
        </View>
      </View>
      {stacked && heading}
    </View>
  )
}
