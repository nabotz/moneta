import MaterialIcons from '@expo/vector-icons/MaterialIcons'
import { Link } from 'expo-router'
import { useContext, useState } from 'react'
import { Image, Pressable, Text, useWindowDimensions, View } from 'react-native'

import { JarSummaryContext } from '@/features/jar-pulse/ui/jar-pulse-controller'
import { formatCents, WEEKDAY_LABELS } from '@/features/jar/ui/jar-ui-format'
import { useTheme } from '@/features/shell/data-access/use-theme'
import { ShellUiMoney } from '@/features/shell/ui/shell-ui-money'
import { ellipsify } from '@/features/wallet/util/ellipsify'
import { typography } from '@/theme/typography'

export function ExploreJarSummary() {
  const summary = useContext(JarSummaryContext)
  const [hidden, setHidden] = useState(false)
  const { foregroundColor } = useTheme()
  const { width, fontScale } = useWindowDimensions()
  if (!summary) return null
  const { address, demo, loading, stale, totalCents, weeklyCents, weekday } = summary
  const total = totalCents === null ? null : formatCents(totalCents)
  const compact = (total?.length ?? 6) * 30 * fontScale > width - 48
  return (
    <View className="mb-4 gap-1">
      <View className="mb-1 flex-row items-center gap-3">
        <Link href="/jar" asChild>
          <Pressable
            accessibilityRole="button"
            accessibilityHint="Open Jar"
            className="min-h-12 flex-1 flex-row items-center gap-3"
          >
            <Image
              accessible={false}
              source={require('@/assets/images/icon.png')}
              style={{ width: 42, height: 42, borderRadius: 21 }}
            />
            <View className="flex-1">
              <Text className="text-moneta-secondary" style={typography.caption}>
                {demo ? 'Demo wallet' : 'Mainnet wallet'}
              </Text>
              <Text className="text-foreground" style={typography.ticker}>
                {ellipsify(address, 5)}
              </Text>
            </View>
          </Pressable>
        </Link>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={hidden ? 'Show balance' : 'Hide balance'}
          className="size-12 items-center justify-center rounded-full bg-moneta-panel active:bg-moneta-elevated"
          onPress={() => setHidden(!hidden)}
        >
          <MaterialIcons name={hidden ? 'visibility-off' : 'visibility'} size={20} color={foregroundColor} />
        </Pressable>
      </View>
      <Link href="/jar" asChild>
        <Pressable accessibilityRole="button" accessibilityHint="Open Jar" className="min-h-12 items-start">
          <Text style={typography.label} className="text-moneta-secondary">
            {demo ? 'Simulated Jar balance' : 'Jar balance'}
            {stale ? ' (cached)' : ''}
          </Text>
          {hidden || loading || total === null ? (
            <Text className="text-foreground" style={typography.title}>
              {hidden ? '••••••' : loading ? 'Loading balance' : 'Balance unavailable'}
            </Text>
          ) : (
            <ShellUiMoney value={total} style={compact ? typography.quote : typography.balance} />
          )}
          {weeklyCents && !hidden ? (
            <Text className="mt-1 text-moneta-secondary" style={typography.label}>
              {formatCents(weeklyCents)} weekly on {WEEKDAY_LABELS[weekday]}
            </Text>
          ) : null}
        </Pressable>
      </Link>
    </View>
  )
}
