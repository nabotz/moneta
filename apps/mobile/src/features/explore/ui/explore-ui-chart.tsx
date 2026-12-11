import { Text, View } from 'react-native'
import Svg, { Circle, Polyline } from 'react-native-svg'
import { useCSSVariable } from 'uniwind'

import { chartGeometry } from '@/features/explore/util/chart'
import { useTheme } from '@/features/shell/data-access/use-theme'
import { typography } from '@/theme/typography'

const CHART_HEIGHT = 120

/**
 * Frameless price line with a gold end dot, per the v2 asset screen. The gold dot marks "where the
 * price is now" and is the only color in the chart; the line itself is ink.
 *
 * A series shorter than two points is not a trend, so it renders the honest unavailable line instead
 * of a single dot that looks like data.
 */
export function ExploreUiChart({ points, label }: { points: readonly { t: number; p: number }[]; label: string }) {
  const { foregroundColor } = useTheme()
  const pinGold = useCSSVariable('--moneta-gold') as string
  const geometry = chartGeometry(points, 320, CHART_HEIGHT)

  if (!geometry) {
    return (
      <View className="gap-2">
        <View className="h-[120px] justify-center border-b border-border" />
        <Text className="text-muted" style={typography.caption}>
          No price history for this range yet.
        </Text>
      </View>
    )
  }

  const path = geometry.points.map((point) => `${point.x.toFixed(2)},${point.y.toFixed(2)}`).join(' ')
  const last = geometry.points[geometry.points.length - 1]

  return (
    <View className="gap-2">
      <Svg
        accessibilityLabel={`${label}. Price range ${geometry.label}.`}
        accessibilityRole="image"
        height={CHART_HEIGHT}
        preserveAspectRatio="none"
        viewBox={`0 0 320 ${CHART_HEIGHT}`}
        width="100%"
      >
        <Polyline
          fill="none"
          points={path}
          stroke={foregroundColor}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
        />
        <Circle cx={last.x} cy={last.y} fill={pinGold} r={3} />
      </Svg>
      <View className="flex-row justify-between">
        <Text className="text-muted" style={typography.caption}>
          {label}
        </Text>
        <Text className="text-muted" style={[typography.caption, typography.amount]}>
          {geometry.label}
        </Text>
      </View>
    </View>
  )
}
