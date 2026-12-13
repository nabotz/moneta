import { useEffect, useMemo, useState, type PropsWithChildren } from 'react'
import {
  Animated,
  useAnimatedValue,
  Easing,
  Modal,
  PanResponder,
  Pressable,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { typography } from '@/theme/typography'
import { ShellUiIconButton } from './shell-ui-icon-button'
import { useSystemReduceMotion } from './shell-ui-motion'

const ease = Easing.bezier(0.2, 0, 0, 1)

export function ShellUiSheet({
  visible,
  title,
  onClose,
  children,
}: PropsWithChildren<{ visible: boolean; title: string; onClose(): void }>) {
  const reduced = useSystemReduceMotion()
  const { bottom, top } = useSafeAreaInsets()
  const { height } = useWindowDimensions()
  const [mounted, setMounted] = useState(visible)
  const [size, setSize] = useState(0)
  const veil = useAnimatedValue(0)
  const progress = useAnimatedValue(0)
  const drag = useAnimatedValue(0)
  if (visible && !mounted) setMounted(true)
  useEffect(() => {
    if (!size || !mounted) return
    const config = { toValue: visible ? 1 : 0, easing: ease, useNativeDriver: true }
    const animation = Animated.parallel([
      Animated.timing(veil, { ...config, duration: reduced ? 0 : visible ? 200 : 180 }),
      Animated.timing(progress, { ...config, duration: reduced ? 0 : visible ? 240 : 180 }),
    ])
    animation.start(({ finished }) => {
      if (finished && !visible) {
        setMounted(false)
        setSize(0)
        drag.setValue(0)
      }
    })
    return () => animation.stop()
  }, [mounted, visible, veil, progress, drag, reduced, size])
  const pan = useMemo(() => {
    const restore = () =>
      Animated.timing(drag, { toValue: 0, duration: reduced ? 0 : 150, easing: ease, useNativeDriver: true }).start()
    return PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => g.dy > 3,
      onPanResponderMove: (_, g) => {
        if (!reduced) drag.setValue(Math.max(0, g.dy))
      },
      onPanResponderRelease: (_, g) => (g.dy > 44 ? onClose() : restore()),
      onPanResponderTerminate: restore,
    })
  }, [drag, onClose, reduced])
  if (!mounted) return null
  const translateY = Animated.add(progress.interpolate({ inputRange: [0, 1], outputRange: [size || height, 0] }), drag)
  return (
    <Modal transparent statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
      <View className="flex-1 justify-end" style={{ paddingTop: top + 12 }}>
        <Animated.View style={{ position: 'absolute', inset: 0, backgroundColor: '#050506b8', opacity: veil }}>
          <Pressable accessible={false} className="flex-1" onPress={onClose} />
        </Animated.View>
        <Animated.View
          accessibilityViewIsModal
          className="shrink bg-moneta-panel px-5"
          onLayout={(event) => setSize(event.nativeEvent.layout.height)}
          style={{
            transform: [{ translateY }],
            borderTopLeftRadius: 28,
            borderTopRightRadius: 28,
            paddingBottom: bottom + 12,
          }}
        >
          <View className="items-center py-3" {...pan.panHandlers}>
            <View className="h-1 w-10 rounded-full bg-muted" />
          </View>
          <View className="mb-2 flex-row items-center gap-2">
            <Text className="flex-1 text-foreground" accessibilityRole="header" style={typography.bar}>
              {title}
            </Text>
            <ShellUiIconButton name="close" label="Close" onPress={onClose} />
          </View>
          <ScrollView keyboardShouldPersistTaps="handled">{children}</ScrollView>
        </Animated.View>
      </View>
    </Modal>
  )
}
