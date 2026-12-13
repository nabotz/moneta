import MaterialIcons from '@expo/vector-icons/MaterialIcons'
import { Stack, useRouter } from 'expo-router'
import type { ComponentProps, ReactNode } from 'react'
import { Modal, Pressable, ScrollView, Text, View } from 'react-native'
import Animated, {
  Easing,
  FadeInRight,
  FadeOutRight,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useCSSVariable } from 'uniwind'
import { typography } from '@/theme/typography'

export const ease = Easing.bezier(0.2, 0, 0, 1)
export function PreferencePress({
  children,
  ...props
}: Omit<ComponentProps<typeof Pressable>, 'children'> & { children: ReactNode }) {
  const scale = useSharedValue(1)
  const reduced = useReducedMotion()
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }))
  return (
    <Animated.View style={style}>
      <Pressable
        accessibilityRole="button"
        onPressIn={() => {
          if (!reduced) scale.set(withTiming(0.98, { duration: 75, easing: ease }))
        }}
        onPressOut={() => scale.set(withTiming(1, { duration: 110, easing: ease }))}
        {...props}
      >
        {children}
      </Pressable>
    </Animated.View>
  )
}

export function PreferenceTool({ label, onPress, close = false }: { label: string; onPress(): void; close?: boolean }) {
  const color = useCSSVariable('--foreground') as string
  return (
    <PreferencePress accessibilityLabel={label} onPress={onPress} className="size-11 items-center justify-center">
      <View className="size-9 items-center justify-center rounded-full bg-moneta-panel active:bg-moneta-elevated">
        <MaterialIcons accessible={false} name={close ? 'close' : 'arrow-back'} size={19} color={color} />
      </View>
    </PreferencePress>
  )
}

export function PreferenceFrame({
  title,
  onBack,
  children,
  footer,
  backward = false,
}: {
  title: string
  onBack(): void
  children: ReactNode
  footer?: ReactNode
  backward?: boolean
}) {
  const reduced = useReducedMotion()
  return (
    <Animated.View
      className="flex-1 bg-background"
      entering={
        reduced
          ? undefined
          : FadeInRight.withInitialValues({ transform: [{ translateX: backward ? -16 : 16 }] })
              .duration(backward ? 180 : 220)
              .easing(ease)
      }
      exiting={reduced ? undefined : FadeOutRight.duration(180).easing(ease)}
    >
      <View className="min-h-[58px] flex-row items-center px-4">
        <PreferenceTool label="Back" onPress={onBack} />
        <Text className="flex-1 text-center text-foreground" style={typography.section} accessibilityRole="header">
          {title}
        </Text>
        <View className="w-11" />
      </View>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: 16 }}
      >
        {children}
      </ScrollView>
      {footer ? <View className="px-5 pb-1">{footer}</View> : null}
    </Animated.View>
  )
}
export function SettingsPage({ title, children }: { title: string; children: ReactNode }) {
  const router = useRouter()
  const { top } = useSafeAreaInsets()
  return (
    <View className="flex-1 bg-background" style={{ paddingTop: top }}>
      <Stack.Screen options={{ headerShown: false, animation: 'none' }} />
      <PreferenceFrame title={title} onBack={() => (router.canGoBack() ? router.back() : router.replace('/jar'))}>
        {children}
      </PreferenceFrame>
    </View>
  )
}

export function PreferenceHeading({ children }: { children: ReactNode }) {
  return (
    <View className="mt-2.5 min-h-11 justify-center">
      <Text accessibilityRole="header" className="text-foreground" style={typography.ticker}>
        {children}
      </Text>
    </View>
  )
}
export function Note({ children }: { children: ReactNode }) {
  return (
    <Text className="text-moneta-secondary" style={[typography.label, { fontWeight: '400', lineHeight: 19 }]}>
      {children}
    </Text>
  )
}

export function PreferenceRow({
  title,
  detail,
  onPress,
  checked,
  accessory,
}: {
  title: string
  detail: string
  onPress(): void
  checked?: boolean
  accessory?: ReactNode
}) {
  const color = useCSSVariable('--foreground') as string
  return (
    <PreferencePress
      accessibilityRole={accessory ? 'switch' : checked === undefined ? 'button' : 'radio'}
      accessibilityState={{ checked }}
      className="min-h-[72px] flex-row items-center gap-3 rounded-2xl py-2 active:bg-default"
      onPress={onPress}
    >
      <View className="flex-1 gap-0.5">
        <Text style={typography.ticker} className="text-foreground">
          {title}
        </Text>
        <Note>{detail}</Note>
      </View>
      {accessory ??
        (checked === false ? null : (
          <MaterialIcons accessible={false} color={color} name={checked ? 'check' : 'chevron-right'} size={20} />
        ))}
    </PreferencePress>
  )
}

export function PreferenceModal({ children, onBack }: { children: ReactNode; onBack(): void }) {
  const { top, bottom } = useSafeAreaInsets()
  return (
    <Modal statusBarTranslucent navigationBarTranslucent onRequestClose={onBack}>
      <View className="flex-1 bg-background" style={{ paddingTop: top, paddingBottom: bottom }}>
        {children}
      </View>
    </Modal>
  )
}
