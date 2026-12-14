import { CameraView } from 'expo-camera'
import { useIsFocused, useRouter } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import type { RefObject, ReactNode } from 'react'
import { Image, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated'
import { SafeAreaView } from 'react-native-safe-area-context'
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg'

import { DiscoveryButton, DiscoveryIcon, DiscoveryTool } from '@/features/explore/ui/discovery-controls'
import { ShellUiAction } from '@/features/shell/ui/shell-ui-action'
import { playActionHaptic } from '@/features/shell/util/action-haptics'
import { typography } from '@/theme/typography'

import { sampleImage } from '../data-access/scan-photo'
import { useReduceMotion } from './scan-ui-result-use-reduce-motion'

export function ScanUiCamera({
  camera,
  open,
  ready,
  busy,
  notice,
  privacy,
  onReady,
  onFailure,
  onShutter,
  onGallery,
  onSample,
  onSettings,
}: {
  camera: RefObject<CameraView | null>
  open: boolean
  ready: boolean
  busy: boolean
  notice?: string
  privacy: ReactNode
  onReady(): void
  onFailure(): void
  onShutter(): void
  onGallery(): void
  onSample(): void
  onSettings?: () => void
}) {
  const router = useRouter()
  const { reduceMotion } = useReduceMotion()
  const flash = useSharedValue(0)
  const flashStyle = useAnimatedStyle(() => ({ opacity: flash.value }))
  const { width, fontScale } = useWindowDimensions()
  const compact = width / fontScale < 300
  const focused = useIsFocused()
  const denied = onSettings !== undefined
  const shutter = (
    <DiscoveryButton
      label={open ? 'Take photo' : 'Open camera'}
      disabled={busy || (open && !ready)}
      onPress={() => {
        if (open) {
          playActionHaptic('shutter')
          if (!reduceMotion)
            flash.set(withSequence(withTiming(0.55, { duration: 35 }), withTiming(0, { duration: 120 })))
        }
        onShutter()
      }}
    >
      <View style={styles.shutter}>
        <View style={styles.shutterCore} />
      </View>
    </DiscoveryButton>
  )
  return (
    <SafeAreaView edges={['top']} style={styles.screen}>
      {focused && <StatusBar style="light" />}
      <View style={styles.viewfinder}>
        {open ? (
          <CameraView
            facing="back"
            mode="picture"
            onCameraReady={onReady}
            onMountError={onFailure}
            ref={camera}
            style={StyleSheet.absoluteFill}
          />
        ) : (
          !denied && (
            <Image
              accessible={false}
              source={sampleImage}
              resizeMode="cover"
              style={[StyleSheet.absoluteFill, { width: '100%', height: '100%' }]}
            />
          )
        )}
        {!denied && (
          <View pointerEvents="none" style={StyleSheet.absoluteFill}>
            <Svg height="100%" width="100%">
              <Defs>
                <LinearGradient id="camera" x1="0%" y1="0%" x2="0%" y2="100%">
                  <Stop offset="0%" stopColor="#08080a" stopOpacity={0.85} />
                  <Stop offset="20%" stopColor="#08080a" stopOpacity={0} />
                  <Stop offset="39%" stopColor="#08080a" stopOpacity={0} />
                  <Stop offset="71%" stopColor="#08080a" stopOpacity={0.9} />
                  <Stop offset="100%" stopColor="#08080a" stopOpacity={0.99} />
                </LinearGradient>
              </Defs>
              <Rect width="100%" height="100%" fill="url(#camera)" />
            </Svg>
          </View>
        )}
        <ScrollView contentContainerStyle={styles.controls}>
          <View className="flex-row items-center gap-2" style={{ minHeight: 65 }}>
            <View style={styles.brandMark}>
              <Image accessible={false} source={require('@/assets/images/icon.png')} style={styles.brandImage} />
            </View>
            <Text
              style={[
                typography.title,
                { letterSpacing: -0.65, fontSize: 21, lineHeight: 28, color: 'white', flex: 1 },
              ]}
            >
              moneta
            </Text>
            <View style={styles.settingsButton}>
              <DiscoveryTool name="settings" label="Settings" onPress={() => router.push('/settings')} />
            </View>
          </View>
          {denied ? (
            <View className="flex-1 items-center justify-center gap-4 py-5">
              <DiscoveryIcon name="scan" size={52} light />
              <Text className="text-center text-white" style={typography.title}>
                Camera access is off
              </Text>
              <Text className="text-center text-white" accessibilityLiveRegion="polite" style={typography.body}>
                Allow camera access in Android Settings, or choose an existing photo.
              </Text>
              <ShellUiAction label="Open Android settings" onPress={onSettings} onDarkSurface primary={false} />
            </View>
          ) : (
            <>
              <View style={[styles.guides, compact && { marginVertical: 16 }]} pointerEvents="none">
                {[0, 1, 2, 3].map((i) => (
                  <View
                    key={i}
                    style={[
                      styles.corner,
                      i % 2 ? { right: 0 } : { left: 0 },
                      i > 1 ? { bottom: 0, opacity: 0.42 } : { top: 0 },
                      { transform: [{ rotate: (i === 2 ? 3 : i === 3 ? 2 : i) * 90 + 'deg' }] },
                    ]}
                  />
                ))}
              </View>
              <View style={compact ? styles.backdrop : undefined}>
                <Text className="text-center text-white" style={[typography.section, styles.hint]}>
                  Point at something you use
                </Text>
                {privacy}
                {!open && (
                  <Text className="text-center text-white" style={typography.caption}>
                    Sample preview by Pang Kakit, CC BY-SA 4.0
                  </Text>
                )}
                {notice && (
                  <Text className="text-white" accessibilityLiveRegion="polite" style={typography.body}>
                    {notice}
                  </Text>
                )}
              </View>
            </>
          )}
          <View style={compact ? styles.backdrop : undefined}>
            {compact && !denied && shutter}
            <View className="flex-row items-center justify-around gap-3" style={{ marginTop: compact ? 16 : 0 }}>
              <View className="flex-1">
                <DiscoveryButton label="Gallery" disabled={busy} onPress={onGallery}>
                  <DiscoveryIcon name="image" size={22} light />
                  <Text style={styles.label}>Gallery</Text>
                </DiscoveryButton>
              </View>
              {!compact && !denied && shutter}
              <View className="flex-1">
                <DiscoveryButton label="Try a sample photo" disabled={busy} onPress={onSample}>
                  <Text style={styles.label}>Try sample{'\n'}photo</Text>
                </DiscoveryButton>
              </View>
            </View>
          </View>
        </ScrollView>
        <Animated.View
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, { backgroundColor: 'white' }, flashStyle]}
        />
      </View>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#08080a' },
  viewfinder: { flex: 1, backgroundColor: '#08080a' },
  controls: { flexGrow: 1, paddingHorizontal: 20, paddingBottom: 18 },
  guides: { flexGrow: 1, minHeight: 124, marginHorizontal: 30, marginTop: 54, marginBottom: 36 },
  corner: {
    position: 'absolute',
    width: 29,
    height: 29,
    borderColor: 'white',
    borderTopWidth: 3,
    borderLeftWidth: 3,
    borderTopLeftRadius: 12,
  },
  hint: { textShadowColor: '#000', textShadowRadius: 5, textShadowOffset: { width: 0, height: 1 } },
  label: { ...typography.label, textAlign: 'center', color: 'white' },
  backdrop: { backgroundColor: 'rgba(8,8,10,.84)', marginHorizontal: -20, paddingHorizontal: 20, paddingVertical: 6 },
  brandMark: { width: 32, height: 32, borderRadius: 11, overflow: 'hidden' },
  brandImage: { width: 32, height: 32 },
  settingsButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#252629',
  },
  shutterCore: { width: 64, height: 64, borderRadius: 32, backgroundColor: 'white' },
  shutter: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 3,
    borderColor: 'white',
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
})
