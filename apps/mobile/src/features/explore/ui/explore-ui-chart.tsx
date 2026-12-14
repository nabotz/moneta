import { Text, View } from 'react-native'
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg'

import { chartGeometry } from '@/features/explore/util/chart'
import { useTheme } from '@/features/shell/data-access/use-theme'
import { typography } from '@/theme/typography'

const CHART_HEIGHT = 120

/**
 * The Balance study uses a quiet neutral grid and a soft area wash to keep the token trend legible without
 * implying a second status color.
 *
 * A series shorter than two points is not a trend, so it renders the honest unavailable line instead
 * of a single dot that looks like data.
 */
export function ExploreUiChart({ points, label }: { points: readonly { t: number; p: number }[]; label: string }) {
  const { foregroundColor } = useTheme()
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

  const plotted = geometry.points
  const path = plotted.map((point) => `${point.x.toFixed(2)},${point.y.toFixed(2)}`).join(' ')
  const line = `M${path.replaceAll(' ', ' L')}`
  const area = `${line} L${plotted[plotted.length - 1].x.toFixed(2)},${CHART_HEIGHT} L${plotted[0].x.toFixed(2)},${CHART_HEIGHT} Z`
  const last = plotted[plotted.length - 1]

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
        <Defs>
          <LinearGradient id="exploreChartWash" x1="0%" x2="0%" y1="0%" y2="100%">
            <Stop offset="0%" stopColor={foregroundColor} stopOpacity={0.16} />
            <Stop offset="100%" stopColor={foregroundColor} stopOpacity={0.01} />
          </LinearGradient>
        </Defs>
        {[8, 35, 62, 89, 116].map((y) => (
          <Path
            key={y}
            d={`M0 ${y}H320`}
            stroke={foregroundColor}
            strokeDasharray="3 5"
            strokeOpacity={0.16}
            strokeWidth={0.8}
          />
        ))}
        <Path d={area} fill="url(#exploreChartWash)" />
        <Path
          d={line}
          fill="none"
          stroke={foregroundColor}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
        />
        <Circle cx={last.x} cy={last.y} fill={foregroundColor} r={3} />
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
