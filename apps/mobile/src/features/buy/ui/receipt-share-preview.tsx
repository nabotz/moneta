import { useEffect, useRef } from 'react'
import { Modal, Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native'
import { GestureDetector, GestureHandlerRootView, usePanGesture } from 'react-native-gesture-handler'
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { scheduleOnRN } from 'react-native-worklets'

import { ease, WalletAction } from '@/features/wallet/ui/wallet-action'
import { typography } from '@/theme/typography'
import { ReceiptTool } from './receipt-tool'

export function ReceiptSharePreview({
  message,
  onClose,
  onShare,
}: {
  message: string
  onClose(): void
  onShare(): void
}) {
  const { height } = useWindowDimensions()
  const { top, bottom } = useSafeAreaInsets()
  const reduced = useReducedMotion()
  const translate = useSharedValue(reduced ? 0 : height)
  const opacity = useSharedValue(reduced ? 0.72 : 0)
  const closing = useRef(false)
  const shareAfterDismiss = useRef(false)

  useEffect(() => {
    translate.set(reduced ? 0 : withTiming(0, { duration: 240, easing: ease }))
    opacity.set(reduced ? 0.72 : withTiming(0.72, { duration: 200, easing: ease }))
    return () => {
      cancelAnimation(translate)
      cancelAnimation(opacity)
    }
  }, [opacity, reduced, translate])

  function finish() {
    if (shareAfterDismiss.current) onShare()
    onClose()
  }

  function dismiss(share = false) {
    if (closing.current) return
    closing.current = true
    shareAfterDismiss.current = share
    if (reduced) {
      finish()
      return
    }
    opacity.set(withTiming(0, { duration: 180, easing: ease }))
    translate.set(
      withTiming(height, { duration: 180, easing: ease }, (finished) => {
        if (finished) scheduleOnRN(finish)
      }),
    )
  }

  const drag = usePanGesture({
    activeOffsetY: 5,
    onUpdate: ({ translationY }) => {
      'worklet'
      if (!reduced) translate.set(Math.max(0, translationY))
    },
    onDeactivate: ({ translationY, canceled }) => {
      'worklet'
      if (!canceled && translationY > 44) scheduleOnRN(dismiss)
      else if (!reduced) translate.set(withTiming(0, { duration: 150, easing: ease }))
    },
  })
  const sheetStyle = useAnimatedStyle(() => ({ transform: [{ translateY: translate.value }] }))
  const scrimStyle = useAnimatedStyle(() => ({ opacity: opacity.value }))

  return (
    <Modal
      transparent
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={() => dismiss()}
    >
      <GestureHandlerRootView style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Animated.View className="absolute inset-0" style={[{ backgroundColor: '#050506' }, scrimStyle]}>
          <Pressable accessible={false} className="flex-1" onPress={() => dismiss()} />
        </Animated.View>
        <Animated.View
          accessibilityViewIsModal
          className="rounded-t-[30px] bg-moneta-elevated px-5"
          style={[{ maxHeight: height - top, paddingBottom: Math.max(bottom, 24) + 16 }, sheetStyle]}
        >
          <GestureDetector gesture={drag}>
            <View accessible={false} className="h-7 items-center justify-start pt-3">
              <View className="h-1 w-9 rounded-full bg-moneta-secondary" />
            </View>
          </GestureDetector>
          <View className="flex-row items-center justify-between gap-2">
            <Text
              accessibilityRole="header"
              className="flex-1 text-foreground"
              style={[typography.section, { fontSize: 18 }]}
            >
              Share receipt
            </Text>
            <ReceiptTool label="Close" onPress={() => dismiss()} />
          </View>
          <ScrollView bounces={false} contentContainerClassName="pb-4 pt-5">
            <Text
              className="text-foreground"
              style={[typography.title, { fontSize: 21, lineHeight: 31, fontWeight: '500' }]}
            >
              {message}
            </Text>
            <Text className="mt-6 text-moneta-secondary" style={typography.body}>
              Only this text will be shared.
            </Text>
          </ScrollView>
          <WalletAction label="Open Android share sheet" onPress={() => dismiss(true)} />
        </Animated.View>
      </GestureHandlerRootView>
    </Modal>
  )
}
