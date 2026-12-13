import { useEffect, useState } from 'react'
import { AppState, Text, useWindowDimensions, View } from 'react-native'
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
  const ledger = useBuyLedger(walletAddress, mode)
  const jar = useJar({
    mode,
    walletAddress,
    receipts: ledger.receipts,
    pendingOccurrenceId: ledger.pending?.jarOccurrenceId,
    observeOnly: true,
  })
  const { width, fontScale } = useWindowDimensions()
  const large = width / fontScale < 325
  const lightness = useCSSVariable('--moneta-ring-lightness')
  const [now, setNow] = useState(Date.now)
  const updatedAt = jar.catalog.find((asset) => asset.id === review.assetId)?.quote?.updatedAt
  useEffect(() => {
    if (isMockApi) return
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
  }, [updatedAt])

  const mix = estimateWeeklySaveMix(jar, { mode, walletAddress }, review, { sample: isMockApi, now })
  if (!mix) return null

  const colors = ringArcs(
    mix.rows.map(({ company, current }) => ({ assetId: company.id, weight: current.fraction || Number.EPSILON })),
    1,
    0,
    Number(lightness) || 0.74,
  )
  const amount = `$${formatCents(review.amountCents).replace(/\.00$/, '')}`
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
          {`Your Jar reserved this save for ${mix.selectedName} based on your target mix.`}
        </Text>
      </View>
      {mix.rows.map(({ company, targetBps, current, after }, index) => (
        <View
          key={company.id}
          accessible
          accessibilityLabel={`${company.name}, ${CURRENT_LABEL} ${current.percent}%, ${AFTER_LABEL} ${after.percent}%, target ${formatWeightPercent(targetBps)}`}
          className="gap-2"
        >
          <View className={large ? 'gap-2' : 'flex-row items-center gap-2'}>
            <View className={large ? 'flex-row items-center gap-2' : 'flex-1 flex-row items-center gap-2'}>
              <ExploreUiCompanyMark logoPath={company.logoPath} symbol={company.symbol} size={34} />
              <Text className="flex-1 text-foreground" style={typography.strong}>
                {company.name}
              </Text>
            </View>
            <View className="flex-row flex-wrap items-center gap-2">
              <Text className="text-moneta-secondary" style={[typography.body, typography.amount]}>
                {current.percent}%
              </Text>
              <Text className="text-moneta-secondary" style={typography.label}>
                →
              </Text>
              <Text className="text-foreground" style={[typography.ticker, typography.amount]}>
                {after.percent}%
              </Text>
            </View>
          </View>
          <View className="h-3 justify-center">
            <View className="h-1.5 rounded-full bg-moneta-elevated">
              <View
                className="h-full rounded-full"
                style={{ backgroundColor: colors[index].color, width: `${after.fraction * 100}%` }}
              />
            </View>
            <View
              className="absolute top-0 h-3 w-[2px] rounded-full bg-foreground"
              style={{ left: `${targetBps / 100}%`, marginLeft: -1 }}
            />
          </View>
          <Text className="text-moneta-secondary" style={typography.caption}>
            Target {formatWeightPercent(targetBps)}
          </Text>
        </View>
      ))}
      <Text className="text-muted" style={typography.caption}>
        {assumptions} Ticks mark each target share.
      </Text>
    </View>
  )
}
