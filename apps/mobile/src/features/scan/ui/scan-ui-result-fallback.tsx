import { Pressable, Text, View } from 'react-native'

import { typography } from '@/theme/typography'

/**
 * The "no matched company" state. The proxy sends a theme fallback (`reason` plus catalog asset ids)
 * when nothing in the photo maps to a catalog company, and the screen shows that reason as a
 * sentence with the fallback assets as plain rows.
 *
 * It never renders sample companies: a photo the proxy did not recognise must not look recognised.
 */
export function ScanUiResultFallback({
  onOpenAsset,
  reason,
  assetIds,
  names,
}: {
  onOpenAsset: (assetId: string) => void
  reason: string
  assetIds: string[]
  /** Catalog names when the query is available. */
  names?: Record<string, string>
}) {
  return (
    <View className="gap-3 py-3">
      <Text className="text-foreground" style={typography.strong}>
        No company matched this photo
      </Text>
      <Text className="text-muted" style={typography.body}>
        {reason}
      </Text>
      {assetIds.length ? (
        <View>
          <Text className="text-muted" style={typography.label}>
            Related assets
          </Text>
          {assetIds.map((assetId) => (
            <Pressable
              key={assetId}
              accessibilityHint="Opens this asset"
              accessibilityRole="button"
              className="min-h-11 flex-row items-center justify-between gap-3 border-b border-border py-3"
              onPress={() => onOpenAsset(assetId)}
              testID={`scan-fallback-${assetId}`}
            >
              <Text className="shrink text-foreground" style={typography.body}>
                {names?.[assetId] ?? assetId.replaceAll('-', ' ')}
              </Text>
            </Pressable>
          ))}
        </View>
      ) : (
        <Text className="text-muted" style={typography.body}>
          Try a photo with a product or a shop sign in it.
        </Text>
      )}
    </View>
  )
}
