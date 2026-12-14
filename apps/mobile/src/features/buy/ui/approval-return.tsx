import { Stack, useRouter } from 'expo-router'
import { type PropsWithChildren, type ReactNode, useState } from 'react'
import { ScrollView, Text, View } from 'react-native'
import Animated, { useReducedMotion } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Svg, { Path } from 'react-native-svg'

import { Attribution } from '@/features/api/ui/attribution'
import { useTheme } from '@/features/shell/data-access/use-theme'
import { enterBack, enterBody, enterFooter, WalletAction } from '@/features/wallet/ui/wallet-action'
import { typography } from '@/theme/typography'

export function ApprovalFrame({
  title,
  art,
  children,
  footer,
  attributed,
  opening,
  back,
}: PropsWithChildren<{
  title: string
  art: ReactNode
  footer: ReactNode
  attributed?: boolean
  opening?: boolean
  back?: boolean
}>) {
  const { top, bottom } = useSafeAreaInsets()
  const reduced = useReducedMotion()
  return (
    <View className="flex-1 bg-background" style={{ paddingTop: top, paddingBottom: bottom }}>
      <Stack.Screen options={{ headerShown: false }} />
      <Animated.View className="flex-1" entering={reduced ? undefined : back ? enterBack : enterBody}>
        <ScrollView
          contentContainerStyle={{
            flexGrow: 1,
            justifyContent: 'center',
            alignItems: 'center',
            paddingHorizontal: 34,
            paddingVertical: 16,
          }}
        >
          {art}
          <Text
            accessibilityRole="header"
            accessibilityLiveRegion="polite"
            className="text-center text-foreground"
            style={[
              typography.title,
              { fontSize: 21, lineHeight: 30, letterSpacing: -0.4, marginTop: 22, opacity: opening ? 0 : 1 },
            ]}
          >
            {title}
          </Text>
          {children}
        </ScrollView>
      </Animated.View>
      <Animated.View entering={reduced ? undefined : enterFooter} className="gap-1 px-5 pb-1">
        {attributed ? (
          <View className="self-center">
            <Attribution />
          </View>
        ) : null}
        {footer}
      </Animated.View>
    </View>
  )
}

export function ApprovalReturn({
  declined,
  description,
  onReview,
}: {
  declined: boolean
  description: string
  onReview: () => void
}) {
  const { foregroundColor } = useTheme()
  const router = useRouter()
  const [showCancel, setShowCancel] = useState(false)
  return (
    <ApprovalFrame
      title={declined ? 'Signature declined' : 'Check your wallet'}
      attributed={!declined}
      art={
        <Svg width={48} height={48} viewBox="0 0 24 24">
          <Path
            d="M20 8V6H5a2 2 0 0 1 0-4h12v4M3 4v15q0 2 2 2h15v-5m1-5h-5a2 2 0 0 0 0 5h5z"
            fill="none"
            stroke={foregroundColor}
            strokeWidth={1.85}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Svg>
      }
      footer={
        declined ? (
          <>
            <WalletAction label="Review purchase" onPress={onReview} />
            <WalletAction secondary label="Return to Jar" onPress={() => router.replace('/jar')} />
          </>
        ) : (
          <WalletAction
            secondary
            label={showCancel ? 'Show request' : 'Cancel in wallet'}
            onPress={() => setShowCancel(!showCancel)}
          />
        )
      }
    >
      <Text
        accessibilityLiveRegion="polite"
        className="text-center text-moneta-secondary"
        style={[typography.body, { fontSize: 14, lineHeight: 21, marginTop: 10, marginBottom: 16 }]}
      >
        {declined
          ? 'No purchase was recorded. Review the amount before trying again.'
          : showCancel
            ? 'Open your wallet and decline the request before signing. Return here to review the purchase.'
            : description}
      </Text>
    </ApprovalFrame>
  )
}
