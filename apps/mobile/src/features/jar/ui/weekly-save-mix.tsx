import { useEffect, useState } from 'react'
import { useIsFocused } from 'expo-router'
import { AppState, Text, useWindowDimensions, View } from 'react-native'
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated'
import { ShellUiIcon } from '@/features/shell/ui/shell-ui-icon-button'
import { balanceEase, useSystemReduceMotion } from '@/features/shell/ui/shell-ui-motion'
import { useCSSVariable } from 'uniwind'

import { isMockApi } from '@/features/api/data-access/moneta-api'
import { useBuyLedger } from '@/features/buy/data-access/buy-receipts'
import { CATALOG_QUOTE_MAX_AGE_MS, formatCents } from '@/features/buy/util/buy-values'
import { ExploreUiCompanyMark } from '@/features/explore/ui/explore-ui-company-mark'
import { typography } from '@/theme/typography'

import { useJar } from '../data-access/use-jar'
import { ringArcs } from '../util/jar-ring'
import type { JarScope } from '../util/jar-plan'
import { formatWeightPercent } from './jar-ui-format'
import { estimateWeeklySaveMix, type WeeklySaveReview } from './weekly-save-mix-model'

const CURRENT_LABEL = 'Current mix'
const AFTER_LABEL = 'After this save'

export function WeeklySaveMix({ mode, walletAddress, ...review }: JarScope & WeeklySaveReview) {
  const focused = useIsFocused()
  const ledger = useBuyLedger(walletAddress, mode)
  const jar = useJar({
    mode,
    walletAddress,
    receipts: ledger.receipts,
    pendingOccurrenceId: ledger.pending?.jarOccurrenceId,
    observeOnly: true,
    clockEnabled: false,
  })
  const { width, fontScale } = useWindowDimensions()
  const large = width / fontScale < 325
  const lightness = useCSSVariable('--moneta-ring-lightness')
  const [now, setNow] = useState(Date.now)
  const updatedAt = jar.catalog.find((asset) => asset.id === review.assetId)?.quote?.updatedAt
  useEffect(() => {
    if (isMockApi || !focused) return
    const tick = () => setNow(Date.now())
    const clock = setInterval(tick, 60_000)
    const subscription = AppState.addEventListener('change', (status) => {
      if (status === 'active') tick()
    })
    const expiresAt = Date.parse(updatedAt ?? '') + CATALOG_QUOTE_MAX_AGE_MS + 1
    const delay = expiresAt - Date.now()
    const expiry = delay > 0 && delay <= CATALOG_QUOTE_MAX_AGE_MS + 60_001 ? setTimeout(tick, delay) : undefined
    return () => {
      clearInterval(clock)
      clearTimeout(expiry)
      subscription.remove()
    }
  }, [focused, updatedAt])

  const mix = estimateWeeklySaveMix(jar, { mode, walletAddress }, review, { sample: isMockApi, now })
  if (!mix) return null

  const colors = ringArcs(
    mix.rows.map(({ company, current }) => ({ assetId: company.id, weight: current.fraction || Number.EPSILON })),
    1,
    0,
    Number(lightness) || 0.74,
  )
  const amount = `$${formatCents(review.amountCents).replace(/\.00$/, '')}`
  const selected = mix.rows.find((row) => row.company.id === review.assetId)
  const targets = mix.rows.map((row) => `${formatWeightPercent(row.targetBps)} ${row.company.name}`).join(' and ')
  const assumptions =
    mode === 'mainnet'
      ? 'Estimate at current prices, before fees and price impact.'
      : isMockApi
        ? 'Demo estimate using sample prices.'
        : 'Demo estimate at current prices.'

  return (
    <View className="gap-4">
      <View className="gap-1">
        <Text accessibilityRole="header" className="text-foreground" style={[typography.title, typography.amount]}>
          {`Why this ${amount}?`}
        </Text>
        <Text className="text-muted" style={typography.body}>
          {`Your Jar reserved this save for ${mix.selectedName}. ${selected ? `It brings ${mix.selectedName} from ${selected.current.percent}% to ${selected.after.percent}% of your Jar.` : ''}`}
        </Text>
      </View>
      {mix.rows.map(({ company, targetBps, current, after }, index) => (
        <View
          key={company.id}
          accessible
          accessibilityLabel={`${company.name}, ${CURRENT_LABEL} ${current.percent}%, ${AFTER_LABEL} ${after.percent}%, target ${formatWeightPercent(targetBps)}`}
          className="min-h-[42px] flex-row items-center gap-3"
        >
          <ExploreUiCompanyMark logoPath={company.logoPath} symbol={company.symbol} size={34} />
          <View className="flex-1 gap-1.5">
            <View className={large ? 'gap-1' : 'flex-row items-baseline justify-between gap-2'}>
              <Text className="shrink text-foreground" style={typography.ticker}>
                {company.name}
              </Text>
              <View className="flex-row items-center gap-2">
                <Text className="text-moneta-secondary" style={[typography.ticker, typography.amount]}>
                  {current.percent}%
                </Text>
                <ShellUiIcon name="next" size={14} />
                <Text className="text-foreground" style={[typography.ticker, typography.amount]}>
                  {after.percent}%
                </Text>
              </View>
            </View>
            <ProjectionRail
              current={current.fraction}
              after={after.fraction}
              targetBps={targetBps}
              color={colors[index].color}
            />
          </View>
        </View>
      ))}
      <Text className="text-moneta-secondary" style={typography.caption}>
        Targets are {targets}. {assumptions}
      </Text>
    </View>
  )
}

function ProjectionRail({
  current,
  after,
  targetBps,
  color,
}: {
  current: number
  after: number
  targetBps: number
  color: string
}) {
  const reduced = useSystemReduceMotion()
  const width = useSharedValue(reduced ? after : current)
  useEffect(() => {
    width.set(reduced ? after : withTiming(after, { duration: 330, easing: balanceEase }))
  }, [width, after, reduced])
  const style = useAnimatedStyle(() => ({ width: `${width.value * 100}%` as const }))
  return (
    <View className="h-3 justify-center">
      <View className="h-[5px] rounded-full bg-moneta-elevated">
        <Animated.View className="h-full rounded-full" style={[{ backgroundColor: color }, style]} />
      </View>
      <View
        className="absolute top-0 h-[11px] w-[2px] rounded-full bg-foreground"
        style={{ left: `${targetBps / 100}%`, marginLeft: -1 }}
      />
    </View>
  )
}
