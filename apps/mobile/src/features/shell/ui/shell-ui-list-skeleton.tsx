import { ShellUiShimmer } from './shell-ui-shimmer'
import { View } from 'react-native'

export function ShellUiListSkeleton({ label, showTotal = false }: { label: string; showTotal?: boolean }) {
  return (
    <View accessible accessibilityLabel={label} accessibilityLiveRegion="polite" accessibilityRole="progressbar">
      {showTotal ? (
        <View className="gap-2 pb-4">
          <ShellUiShimmer className="h-4 w-24 rounded-sm" />
          <ShellUiShimmer className="h-12 w-40 rounded-sm" />
        </View>
      ) : null}
      {[0, 1, 2].map((row) => (
        <View key={row} className="flex-row justify-between gap-4 border-b border-border py-4">
          <ShellUiShimmer className="h-4 w-32 rounded-sm" />
          <ShellUiShimmer className="h-4 w-16 rounded-sm" />
        </View>
      ))}
    </View>
  )
}
