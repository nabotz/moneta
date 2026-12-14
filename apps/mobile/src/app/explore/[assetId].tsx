import { useLocalSearchParams } from 'expo-router'
import { Text, View } from 'react-native'

import { ExploreAssetScreen } from '@/features/explore/ui/explore-asset-screen'
import { typography } from '@/theme/typography'

/**
 * `/explore/[assetId]` inside the native Explore stack. The route id is a catalog id, so an empty or
 * malformed parameter is answered with a plain message instead of an empty screen.
 */
export default function ExploreAssetRoute() {
  const { assetId } = useLocalSearchParams<{ assetId?: string }>()
  const id = typeof assetId === 'string' ? assetId.trim() : ''

  if (!id) {
    return (
      <View className="flex-1 gap-2 bg-background px-4 py-4">
        <Text className="text-foreground" style={typography.title}>
          No asset was chosen
        </Text>
        <Text className="text-muted" style={typography.body}>
          Open an asset from the Explore list to see its price, chart and details.
        </Text>
      </View>
    )
  }

  return <ExploreAssetScreen assetId={id} />
}
