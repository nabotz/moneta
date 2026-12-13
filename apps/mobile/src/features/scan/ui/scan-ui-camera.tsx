import MaterialIcons from '@expo/vector-icons/MaterialIcons'
import { CameraView } from 'expo-camera'
import type { RefObject, ReactNode } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated'
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg'
import { useCSSVariable } from 'uniwind'

import { ShellUiAction, usePressScale } from '@/features/shell/ui/shell-ui-action'
import { playActionHaptic } from '@/features/shell/util/action-haptics'
import { typography } from '@/theme/typography'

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
  const motion = usePressScale(0.9)
  const reduceMotion = useReducedMotion()
  const flash = useSharedValue(0)
  const flashStyle = useAnimatedStyle(() => ({ opacity: flash.value }))
  const shutterDisabled = busy || (open && !ready)
  const gold = useCSSVariable('--moneta-gold') as string
  const { fontScale, width } = useWindowDimensions()
  // Each side action gets half of the row left after the shutter, gaps and padding. Stack the actions when
  // that cannot hold "Gallery" or "sample" on one line, so large text never breaks a word.
  const stackActions = (width - 128) / 2 - 32 < 48 * fontScale

  const gallery = (
    <ShellUiAction disabled={busy} label="Gallery" onDarkSurface={open} onPress={onGallery} primary={false} />
  )
  const sample = (
    <ShellUiAction disabled={busy} label="Try a sample photo" onDarkSurface={open} onPress={onSample} primary={false} />
  )

  const shutter = (
    <Animated.View style={motion.style}>
      <Pressable
        accessibilityLabel={open ? 'Take photo' : 'Open camera'}
        accessibilityRole="button"
        accessibilityState={{ disabled: shutterDisabled }}
        disabled={shutterDisabled}
        onPress={() => {
          if (open) {
            playActionHaptic('shutter')
            if (!reduceMotion) {
              flash.set(withSequence(withTiming(0.82, { duration: 50 }), withTiming(0, { duration: 210 })))
            }
          }
          onShutter()
        }}
        onPressIn={motion.pressIn}
        onPressOut={motion.pressOut}
        style={[styles.shutter, { opacity: shutterDisabled ? 0.45 : 1 }]}
      >
        <View style={styles.shutterCenter}>
          {open ? null : <MaterialIcons color="#0a0a0b" name="photo-camera" size={26} />}
        </View>
      </Pressable>
    </Animated.View>
  )

  return (
    <View className="flex-1 bg-background">
      {open ? (
        <CameraView
          facing="back"
          mode="picture"
          onCameraReady={onReady}
          onMountError={onFailure}
          ref={camera}
          style={StyleSheet.absoluteFill}
        />
      ) : null}
      {open ? (
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          <Svg height="100%" width="100%">
            <Defs>
              <LinearGradient id="scan-scrim" x1="0" y1="0" x2="0" y2="100%">
                <Stop offset="0" stopColor="#0a0a0b" stopOpacity={0.3} />
                <Stop offset="0.42" stopColor="#0a0a0b" stopOpacity={0} />
                <Stop offset="1" stopColor="#0a0a0b" stopOpacity={0.92} />
              </LinearGradient>
            </Defs>
            <Rect width="100%" height="100%" fill="url(#scan-scrim)" />
          </Svg>
        </View>
      ) : null}

      <ScrollView contentContainerStyle={styles.controls} keyboardShouldPersistTaps="handled">
        <View className="flex-1 items-center justify-center gap-4 px-6" pointerEvents="none">
          <View accessible={false} style={[styles.guides, fontScale > 1.5 && styles.compactGuides]}>
            <View style={[styles.corner, styles.topLeft, { borderColor: gold }]} />
            <View style={[styles.corner, styles.topRight, { borderColor: gold }]} />
            <View style={[styles.corner, styles.bottomLeft, { borderColor: gold }]} />
            <View style={[styles.corner, styles.bottomRight, { borderColor: gold }]} />
          </View>
          <Text
            className={open ? 'text-center text-white' : 'text-center text-foreground'}
            style={[typography.strong, open && styles.previewHint]}
          >
            Point at something you use
          </Text>
        </View>

        <View className="gap-2 px-4 pb-4 pt-3" style={open ? { backgroundColor: 'rgba(10, 10, 11, 0.84)' } : undefined}>
          {notice ? (
            <Text
              accessibilityLiveRegion="polite"
              className={open ? 'text-white' : 'text-foreground'}
              style={typography.body}
            >
              {notice}
            </Text>
          ) : null}
          {onSettings ? <ShellUiAction label="Open Android settings" onPress={onSettings} primary={false} /> : null}
          {privacy}
          {stackActions ? (
            <>
              <View className="items-center">{shutter}</View>
              {gallery}
              {sample}
            </>
          ) : (
            <View className="flex-row items-center gap-3">
              <View className="flex-1">{gallery}</View>
              {shutter}
              <View className="flex-1">{sample}</View>
            </View>
          )}
        </View>
      </ScrollView>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: '#fff' }, flashStyle]} />
    </View>
  )
}

const styles = StyleSheet.create({
  previewHint: { backgroundColor: 'rgba(10,10,11,0.78)', borderRadius: 14, paddingHorizontal: 12, paddingVertical: 6 },
  controls: { flexGrow: 1 },
  guides: { width: '80%', maxWidth: 300, minHeight: 128, maxHeight: 256, flexGrow: 1 },
  compactGuides: { maxHeight: 160 },
  corner: { position: 'absolute', width: 28, height: 28 },
  topLeft: { top: 0, left: 0, borderTopWidth: 2, borderLeftWidth: 2, borderTopLeftRadius: 12 },
  topRight: { top: 0, right: 0, borderTopWidth: 2, borderRightWidth: 2, borderTopRightRadius: 12 },
  bottomLeft: { bottom: 0, left: 0, borderBottomWidth: 2, borderLeftWidth: 2, borderBottomLeftRadius: 12 },
  bottomRight: { bottom: 0, right: 0, borderBottomWidth: 2, borderRightWidth: 2, borderBottomRightRadius: 12 },
  shutter: {
    width: 72,
    height: 72,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 36,
    borderWidth: 1,
    borderColor: '#fff',
    backgroundColor: 'rgba(0,0,0,0.25)',
  },
  shutterCenter: {
    width: 56,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 28,
    backgroundColor: '#fff',
  },
})
