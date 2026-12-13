import { Text, View } from 'react-native'
import Svg, { Circle, G } from 'react-native-svg'
import { useCSSVariable } from 'uniwind'

import { typography } from '@/theme/typography'

import { ringArcs, type RingSlice } from '../util/jar-ring'

const SIZE = 184
const STROKE = 11
const RADIUS = 80
const CIRCUMFERENCE = 2 * Math.PI * RADIUS
const GAP = 3

/**
 * The Jar total inside a ring of its companies. Each arc takes the company's logo hue. Before the first save
 * the ring previews the plan at low opacity.
 */
export function JarUiRing({
  total,
  caption,
  slices,
  preview = false,
  loading = false,
  accessibilityLabel,
}: {
  total: string
  caption?: string
  slices: readonly RingSlice[]
  preview?: boolean
  loading?: boolean
  accessibilityLabel: string
}) {
  const [track, lightnessToken] = useCSSVariable(['--border', '--moneta-ring-lightness']) as [string, string | number]
  const lightness = Number.parseFloat(String(lightnessToken)) || 0.74
  const arcs = loading ? [] : ringArcs(slices, CIRCUMFERENCE, GAP, lightness)

  return (
    <View
      accessible
      accessibilityLabel={loading ? 'Loading your Jar total' : accessibilityLabel}
      accessibilityRole="image"
      className="items-center"
    >
      <View style={{ width: SIZE, height: SIZE }}>
        <Svg height={SIZE} width={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`}>
          <G fill="none" rotation={-90} origin={`${SIZE / 2}, ${SIZE / 2}`} strokeWidth={STROKE}>
            {arcs.length === 0 ? <Circle cx={SIZE / 2} cy={SIZE / 2} r={RADIUS} stroke={track} /> : null}
            {arcs.map((arc) => (
              <Circle
                key={arc.assetId}
                cx={SIZE / 2}
                cy={SIZE / 2}
                r={RADIUS}
                stroke={arc.color}
                strokeDasharray={`${arc.length} ${CIRCUMFERENCE}`}
                strokeDashoffset={arc.offset}
                strokeOpacity={preview ? 0.35 : 1}
              />
            ))}
          </G>
        </Svg>
        <View className="absolute inset-0 items-center justify-center px-7">
          {loading ? (
            <View className="h-10 w-28 rounded-sm bg-default" />
          ) : (
            <Text
              adjustsFontSizeToFit
              className="text-foreground"
              maxFontSizeMultiplier={1.3}
              minimumFontScale={0.5}
              numberOfLines={1}
              style={[typography.hero, typography.amount]}
            >
              {total}
            </Text>
          )}
          {caption && !loading ? (
            <Text className="text-muted" maxFontSizeMultiplier={1.4} style={typography.caption}>
              {caption}
            </Text>
          ) : null}
        </View>
      </View>
    </View>
  )
}
