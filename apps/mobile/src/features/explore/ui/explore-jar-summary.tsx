import { useStore } from '@nanostores/react'
import { useRouter } from 'expo-router'
import { useContext } from 'react'
import { Image, Pressable, Text, useWindowDimensions, View } from 'react-native'
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated'
import { useCSSVariable } from 'uniwind'

import { JarSummaryContext } from '@/features/jar-pulse/ui/jar-pulse-controller'
import { formatCents, WEEKDAY_SHORT_LABELS } from '@/features/jar/ui/jar-ui-format'
import { balanceHidden, toggleBalance } from '@/features/shell/data-access/balance-privacy'
import { ShellUiIcon, ShellUiIconButton } from '@/features/shell/ui/shell-ui-icon-button'
import { ShellUiMoney } from '@/features/shell/ui/shell-ui-money'
import { useSystemReduceMotion } from '@/features/shell/ui/shell-ui-motion'
import { ellipsify } from '@/features/wallet/util/ellipsify'
import { typography } from '@/theme/typography'

export function ExploreAccount({ onSearch, scroll }: { onSearch(): void; scroll: SharedValue<number> }) {
  const summary = useContext(JarSummaryContext)
  const router = useRouter()
  const { width, fontScale } = useWindowDimensions()
  const reduced = useSystemReduceMotion()
  const header = useAnimatedStyle(() => ({ transform: [{ translateY: reduced ? 0 : -6 * scroll.value }] }))
  const owner = useAnimatedStyle(() => ({ transform: [{ scale: reduced ? 1 : 1 - 0.12 * scroll.value }] }))
  const length = Math.min(6, Math.max(3, Math.floor((width - 145) / fontScale / 22)))
  return (
    <Animated.View style={[{ minHeight: 62 }, header]} className="ml-5 mr-4 flex-row items-center gap-1">
      <Animated.View style={[{ flex: 1, transformOrigin: 'left center' }, owner]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={summary ? 'Open wallet' : 'Open Jar'}
          className="min-h-11 flex-row items-center gap-3 rounded-xl active:bg-moneta-panel"
          onPress={() => router.navigate(summary ? '/settings/wallet' : '/jar')}
        >
          <Image
            accessible={false}
            source={require('@/assets/images/icon.png')}
            style={{ width: 42, height: 42, borderRadius: 21 }}
          />
          <View className="flex-1">
            {summary ? (
              <Text className="text-moneta-secondary" style={typography.caption}>
                {summary.demo ? 'Demo wallet' : 'Mainnet wallet'}
              </Text>
            ) : null}
            <Text
              className="text-foreground"
              style={summary ? [typography.ticker, { fontWeight: '500' }] : typography.bar}
            >
              {summary ? ellipsify(summary.address, length).replace('...', '…') : 'moneta'}
            </Text>
          </View>
        </Pressable>
      </Animated.View>
      <ShellUiIconButton name="search" label="Search companies" onPress={onSearch} />
    </Animated.View>
  )
}

export function ExploreJarSummary() {
  const summary = useContext(JarSummaryContext)
  const hidden = useStore(balanceHidden)
  const router = useRouter()
  const { width, fontScale } = useWindowDimensions()
  const color = useCSSVariable('--moneta-link') as string
  if (!summary) return null
  const { demo, loading, stale, totalCents, weeklyCents, weekday, save } = summary
  const total = totalCents === null ? null : formatCents(totalCents)
  const maxSize = (width - 136) / (fontScale * (hidden ? 6 : (total?.length ?? 6)) * 0.6)
  const amountStyle = maxSize >= 48 ? typography.balance : maxSize >= 40 ? typography.hero : typography.quote
  const openJar = () => router.navigate('/jar')
  const day = WEEKDAY_SHORT_LABELS[weekday]
  const hint =
    save?.status === 'confirmed'
      ? `Saved ${formatCents(save.cents)} this week`
      : save?.status === 'review'
        ? `Continue ${formatCents(save.cents)} save`
        : save?.status === 'ready'
          ? `Next save on ${day}, ${formatCents(save.cents)}`
          : weeklyCents
            ? `${formatCents(weeklyCents)} weekly on ${day}`
            : null
  return (
    <View className="pt-1">
      <Text style={typography.compact} className="text-moneta-secondary">
        {demo ? 'Simulated Jar balance' : 'Jar balance'}
        {stale ? ' (cached)' : ''}
      </Text>
      <View className="flex-row items-center gap-1">
        <Pressable
          accessibilityRole="button"
          accessibilityHint="Open Jar"
          className="min-h-11 shrink justify-center rounded-xl active:bg-moneta-panel"
          onPress={openJar}
        >
          {hidden || loading || total === null ? (
            <Text className="text-foreground" style={hidden ? amountStyle : typography.strong}>
              {hidden ? '••••••' : loading ? 'Loading balance' : 'Balance unavailable'}
            </Text>
          ) : (
            <ShellUiMoney value={total} style={amountStyle} />
          )}
        </Pressable>
        <ShellUiIconButton
          name={hidden ? 'conceal' : 'view'}
          label={hidden ? 'Show balance' : 'Hide balance'}
          variant="plain"
          onPress={toggleBalance}
        />
        <View className="flex-1" />
        <ShellUiIconButton
          name="plus"
          variant="filled"
          label="Edit Jar plan"
          onPress={() => router.navigate({ pathname: '/jar', params: { editPlan: 'mix', from: 'explore' } })}
        />
      </View>
      {hint && !hidden ? (
        <Pressable
          accessibilityRole="button"
          accessibilityHint={save?.status === 'ready' || save?.status === 'review' ? 'Review weekly save' : 'Open Jar'}
          className="min-h-11 max-w-full justify-center self-start"
          onPress={() => {
            if (save?.status === 'ready' || save?.status === 'review') {
              router.navigate({ pathname: '/jar', params: { reviewSave: demo ? 'demo' : 'mainnet', from: 'explore' } })
            } else {
              openJar()
            }
          }}
        >
          <View className="flex-row items-center gap-1.5 rounded-full bg-moneta-panel px-2.5 py-1.5">
            <ShellUiIcon name="clock" size={14} color={color} />
            <Text className="shrink text-foreground" style={[typography.tag, typography.amount]}>
              {hint}
            </Text>
          </View>
        </Pressable>
      ) : null}
    </View>
  )
}
