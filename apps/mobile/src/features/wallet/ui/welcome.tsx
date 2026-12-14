import { Stack } from 'expo-router'
import { type PropsWithChildren, type ReactNode } from 'react'
import { Image, Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native'
import Animated, { useReducedMotion } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg'

import { useTheme } from '@/features/shell/data-access/use-theme'
import { typography } from '@/theme/typography'
import { enterBody, enterFooter } from './wallet-action'

export const companyMarks: Record<string, number> = {
  AAPL: require('./marks/AAPL.png'),
  NVDA: require('./marks/NVDA.png'),
  MU: require('./marks/MU.png'),
  TSLA: require('./marks/TSLA.png'),
  SPCX: require('./marks/SPCX.png'),
  CRCL: require('./marks/CRCL.png'),
}

function WelcomeOrbit({ compact }: { compact: boolean }) {
  const { width } = useWindowDimensions()
  const { isLight } = useTheme()
  const size = Math.min(width - 40, 336)
  const lines = isLight ? ['#deebeb', '#c1d9d9', '#a3c9ca'] : ['#151d1f', '#1e3639', '#214046']
  return (
    <View
      importantForAccessibility="no-hide-descendants"
      style={{ height: compact ? 260 : size, marginTop: compact ? 0 : 22, marginBottom: compact ? 4 : 35 }}
      className="items-center justify-center"
    >
      <View
        style={{ width: 336, height: 336, transform: [{ scale: (size / 336) * (compact ? 0.68 : 1) }] }}
        className="items-center justify-center"
      >
        <Svg width={338} height={338} style={{ position: 'absolute' }}>
          <Defs>
            <RadialGradient id="glow">
              <Stop offset="0%" stopColor="#146b6b" stopOpacity={0.55} />
              <Stop offset="100%" stopColor="#146b6b" stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Circle cx={169} cy={169} r={86} fill="url(#glow)" />
          {[168, 128, 80].map((radius, i) => (
            <Circle key={radius} cx={169} cy={169} r={radius} stroke={lines[i]} fill="none" />
          ))}
        </Svg>
        <View
          className="items-center justify-center"
          style={{ width: 82, height: 82, borderRadius: 41, backgroundColor: '#10282c' }}
        >
          <Image source={require('@/assets/images/splash-icon.png')} style={{ width: 62, height: 62 }} />
        </View>
        {Object.entries(companyMarks).map(([symbol, source], i) => {
          const angle = (i * Math.PI) / 3
          return (
            <View
              key={symbol}
              className="absolute items-center justify-center rounded-xl bg-moneta-panel"
              style={{ width: 44, height: 44, top: 146 - 128 * Math.cos(angle), left: 146 + 128 * Math.sin(angle) }}
            >
              <Image source={source} style={{ width: 28, height: 28, borderRadius: 14 }} />
            </View>
          )
        })}
      </View>
    </View>
  )
}

export function Welcome({
  title,
  body,
  note,
  compact = false,
  children,
  footer,
  onSkip,
}: PropsWithChildren<{
  title: string
  body: string
  note: string
  compact?: boolean
  children?: ReactNode
  footer: ReactNode
  onSkip?: () => void
}>) {
  const { top, bottom } = useSafeAreaInsets()
  const reduced = useReducedMotion()
  return (
    <View className="flex-1 bg-background" style={{ paddingTop: top, paddingBottom: bottom }}>
      <Stack.Screen options={{ headerShown: false, animation: 'none' }} />
      <Animated.View className="flex-1" entering={reduced ? undefined : enterBody}>
        <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 18, paddingBottom: 18 }}>
          <View className="min-h-11 flex-row items-center justify-between" style={{ gap: 7 }}>
            <View className="flex-row items-center" style={{ gap: 7 }}>
              <Image
                accessible={false}
                source={require('@/assets/images/icon.png')}
                style={{ width: 30, height: 30, borderRadius: 15 }}
              />
              <Text className="text-foreground" style={[typography.section, { fontSize: 18, letterSpacing: -0.6 }]}>
                moneta
              </Text>
            </View>
            {onSkip ? (
              <Pressable
                accessibilityRole="button"
                className="min-h-11 min-w-11 items-end justify-center"
                onPress={onSkip}
              >
                <Text className="text-moneta-secondary" style={typography.label}>
                  Skip
                </Text>
              </Pressable>
            ) : null}
          </View>
          <WelcomeOrbit compact={compact} />
          <Text
            accessibilityRole="header"
            className="text-center text-foreground"
            style={[typography.screenTitle, { fontSize: 27, letterSpacing: -0.85 }]}
          >
            {title}
          </Text>
          <Text
            className="self-center text-center text-moneta-secondary"
            style={[typography.body, { fontSize: 14, lineHeight: 21, maxWidth: 305, marginTop: 10, marginBottom: 16 }]}
          >
            {body}
          </Text>
          {children}
          <Text
            className="self-center text-center text-moneta-secondary"
            style={[typography.body, { fontSize: 13, lineHeight: 19, maxWidth: 305 }]}
          >
            {note}
          </Text>
        </ScrollView>
      </Animated.View>
      <Animated.View entering={reduced ? undefined : enterFooter} className="gap-1 px-5 pb-1 pt-2">
        {footer}
      </Animated.View>
    </View>
  )
}
