import { BottomTabBarHeightCallbackContext, type BottomTabBarProps } from 'expo-router/js-tabs'
import { useContext, useEffect } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated'
import Svg, { Circle, Path } from 'react-native-svg'
import { ScopedTheme } from 'uniwind'

import { ShellUiLighting } from './shell-ui-lighting'
import { useSystemReduceMotion } from './shell-ui-motion'

const DISC = 52
const RIM = 5
const STEP = 78
const GAP = STEP - DISC

export function ShellUiFloatingTabs({ state, descriptors, emitter, navigateToTab, insets }: BottomTabBarProps) {
  const reportHeight = useContext(BottomTabBarHeightCallbackContext)
  const reduceMotion = useSystemReduceMotion()
  const target = state.index * STEP
  const offset = useSharedValue(target)

  useEffect(() => {
    offset.set(
      reduceMotion ? target : withTiming(target, { duration: 280, easing: Easing.bezier(0.26, 0.05, 0.19, 1) }),
    )
  }, [offset, reduceMotion, target])

  const slide = useAnimatedStyle(() => ({ transform: [{ translateX: offset.value }] }))
  // Keep the dark glyphs stationary inside the moving clip, even during an interrupted slide.
  const counterSlide = useAnimatedStyle(() => ({ transform: [{ translateX: -offset.value }] }))
  const focusedOptions = descriptors[state.routes[state.index].key].options
  if (StyleSheet.flatten(focusedOptions.tabBarStyle)?.display === 'none') return null

  return (
    // In flow, so every scroll viewport and fixed action ends above the dock, including nested stacks.
    <View
      className="items-center bg-background"
      onLayout={({ nativeEvent }) => reportHeight?.(nativeEvent.layout.height)}
      style={{ paddingTop: 8, paddingBottom: insets.bottom + 8 }}
    >
      <ScopedTheme theme="dark">
        <View accessibilityRole="tablist" className="bg-moneta-dock" style={[styles.row, styles.dock]}>
          <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: 32, overflow: 'hidden' }]}>
            <ShellUiLighting variant="dock" />
          </View>
          {state.routes.map((route, index) => {
            const selected = index === state.index
            return (
              <Pressable
                key={route.key}
                accessibilityRole="tab"
                accessibilityLabel={descriptors[route.key].options.title}
                accessibilityState={{ selected }}
                hitSlop={{ left: GAP / 2, right: GAP / 2, top: RIM, bottom: RIM }}
                onPress={() => {
                  const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true })
                  if (!selected && !event.defaultPrevented) navigateToTab(route.key)
                }}
                onLongPress={() => emitter.emit({ type: 'tabLongPress', target: route.key })}
                style={({ pressed }) => [styles.tab, pressed && !reduceMotion && { transform: [{ scale: 0.94 }] }]}
              >
                <TabIcon name={route.name} />
              </Pressable>
            )
          })}
          <Animated.View
            importantForAccessibility="no-hide-descendants"
            pointerEvents="none"
            style={[styles.disc, slide]}
          >
            <ShellUiLighting variant="disc" />
            <Animated.View style={[styles.row, counterSlide]}>
              {state.routes.map((route) => (
                <View key={route.key} style={styles.tab}>
                  <TabIcon name={route.name} selected />
                </View>
              ))}
            </Animated.View>
          </Animated.View>
        </View>
      </ScopedTheme>
    </View>
  )
}

// The home, viewfinder and Jar arcs from the v4 floating navigation study.
function TabIcon({ name, selected }: { name: string; selected?: boolean }) {
  const color = selected ? '#18181b' : '#e2e2e6'
  const size = selected ? 26 : 24
  return (
    <Svg accessible={false} width={size} height={size} viewBox="0 0 24 24" fill={color}>
      {name === 'explore' ? (
        <Path
          fillRule="evenodd"
          d="M9.32 3.07a4.3 4.3 0 0 1 5.36 0l5.42 4.32a4.3 4.3 0 0 1 1.61 3.36v6.85a4.1 4.1 0 0 1-4.1 4.1H6.39a4.1 4.1 0 0 1-4.1-4.1v-6.85A4.3 4.3 0 0 1 3.9 7.39ZM9.6 16.18a1.05 1.05 0 0 0 0 2.1h4.8a1.05 1.05 0 0 0 0-2.1Z"
        />
      ) : name === 'scan' ? (
        <>
          <Path
            stroke={color}
            strokeWidth={2.4}
            strokeLinecap="round"
            fill="none"
            d="M3 8V6a3 3 0 0 1 3-3h2m8 0h2a3 3 0 0 1 3 3v2m0 8v2a3 3 0 0 1-3 3h-2m-8 0H6a3 3 0 0 1-3-3v-2"
          />
          <Circle cx={12} cy={12} r={4.45} />
        </>
      ) : (
        <Path
          stroke={color}
          strokeWidth={4.9}
          strokeLinecap="round"
          fill="none"
          d="M15.1 4.96A7.7 7.7 0 1 1 7.43 18.20M4.36 12.94A7.7 7.7 0 0 1 8.9 4.96"
        />
      )}
    </Svg>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: GAP, width: DISC + 2 * STEP },
  dock: {
    width: DISC + 2 * STEP + 2 * RIM,
    padding: RIM,
    borderRadius: 32,
    boxShadow: 'inset 0 3px 7px -3px rgba(255,255,255,0.16), 0 4px 12px rgba(0,0,0,0.28)',
  },
  tab: { width: DISC, height: DISC, alignItems: 'center', justifyContent: 'center' },
  disc: {
    position: 'absolute',
    left: RIM,
    top: RIM,
    width: DISC,
    height: DISC,
    borderRadius: DISC / 2,
    overflow: 'hidden',
    backgroundColor: '#f5f5f6',
    boxShadow: 'inset 0 -2px 4px rgba(0,0,0,0.06), 0 2px 6px rgba(0,0,0,0.32)',
  },
})
