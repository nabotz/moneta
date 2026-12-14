import { useState } from 'react'
import { StyleSheet, View, type LayoutChangeEvent, type ViewProps } from 'react-native'
import Svg, { Defs, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg'
import { useUniwind } from 'uniwind'

/** Place inside a clipped, rounded surface. Keep the light behind both content and touch feedback. */
export function ShellUiLighting({ variant = 'panel' }: { variant?: 'panel' | 'mover' | 'dock' | 'disc' }) {
  const { theme } = useUniwind()
  const light = theme === 'light'
  const stops = {
    dock: ['#414146', '#2b2b30', '#212125'],
    disc: ['#ffffff', '#f5f5f6', '#e5e5e9'],
    mover: light ? ['#f7f8fa', '#ededef', '#e6e7ea'] : ['#303135', '#1e1f22', '#161719'],
    panel: light ? ['#f7f7f8', '#ebebee'] : ['#252629', '#191a1c'],
  }[variant]
  const mover = variant === 'mover'
  const gradient = stops.map((color, i) => (
    <Stop
      key={color}
      offset={i === 0 ? 0 : i === 1 ? (mover ? 0.62 : variant === 'panel' ? 0.84 : 0.48) : 1}
      stopColor={color}
    />
  ))
  // Size the SVG in pixels from layout: percentage sizes keep the first measured height when the surface grows.
  const [size, setSize] = useState({ width: 0, height: 0 })
  const onLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout
    if (width !== size.width || height !== size.height) setSize({ width, height })
  }
  return (
    <View
      pointerEvents="none"
      accessible={false}
      onLayout={onLayout}
      style={[StyleSheet.absoluteFill, { backgroundColor: stops[stops.length - 1] }]}
    >
      <Svg height={size.height || '100%'} width={size.width || '100%'} accessible={false}>
        <Defs>
          {mover ? (
            <RadialGradient id="light" cx="12%" cy="0%" rx="130%" ry="90%">
              {gradient}
            </RadialGradient>
          ) : (
            <LinearGradient
              id="light"
              x1="0%"
              x2={variant === 'dock' ? '0%' : variant === 'disc' ? '35%' : '100%'}
              y1="0%"
              y2="100%"
            >
              {gradient}
            </LinearGradient>
          )}
        </Defs>
        <Rect width="100%" height="100%" fill="url(#light)" />
      </Svg>
    </View>
  )
}

export function ShellUiPanel({ children, style, ...props }: ViewProps) {
  return (
    <View {...props} style={[{ borderRadius: 22, overflow: 'hidden' }, style]}>
      <ShellUiLighting />
      {children}
    </View>
  )
}

export function ShellUiChartLine({
  path,
  color,
  height,
  mini = false,
}: {
  path: string
  color: string
  height: number
  mini?: boolean
}) {
  return (
    <>
      <Defs>
        <LinearGradient id="wash" x1="0%" x2="0%" y1="0%" y2="100%">
          <Stop offset="0%" stopColor={color} stopOpacity={mini ? 0.34 : 0.17} />
          <Stop offset={mini ? '96%' : '91%'} stopColor={color} stopOpacity={0} />
        </LinearGradient>
      </Defs>
      <Path d={`${path} V${height} H3 Z`} fill="url(#wash)" />
      <Path
        d={path}
        fill="none"
        stroke={color}
        strokeWidth={mini ? 1.52 : 1.65}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  )
}
