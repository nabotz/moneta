import { useEffect, useState } from 'react'
import { AppState, Text, View } from 'react-native'

import { isMockApi } from '@/features/api/data-access/moneta-api'
import { useBuyLedger } from '@/features/buy/data-access/buy-receipts'
import { CATALOG_QUOTE_MAX_AGE_MS, formatCents } from '@/features/buy/util/buy-values'
import { ExploreUiCompanyMark } from '@/features/explore/ui/explore-ui-company-mark'
import { typography } from '@/theme/typography'

import { useJar } from '../data-access/use-jar'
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
      {mix.rows.map(({ company, targetBps, current, after }) => (
        <View key={company.id} className="gap-2">
          <View className="flex-row items-center gap-3">
            <ExploreUiCompanyMark logoPath={company.logoPath} symbol={company.symbol} size={30} />
            <Text className="flex-1 text-foreground" style={typography.strong}>
              {company.name}
            </Text>
          </View>
          <View className="gap-1">
            <View className="flex-row gap-3" importantForAccessibility="no-hide-descendants">
              {[CURRENT_LABEL, AFTER_LABEL].map((label) => (
                <Text key={label} className="flex-1 text-muted" style={typography.label}>
                  {label}
                </Text>
              ))}
            </View>
            <View className="flex-row gap-3">
              <MixShare label={CURRENT_LABEL} {...current} targetBps={targetBps} />
              <MixShare label={AFTER_LABEL} {...after} targetBps={targetBps} estimated />
            </View>
          </View>
        </View>
      ))}
      <Text className="text-muted" style={typography.caption}>
        {assumptions} Gold marks each target share.
      </Text>
    </View>
  )
}

function MixShare({
  label,
  fraction,
  percent,
  targetBps,
  estimated = false,
}: {
  label: string
  fraction: number
  percent: number
  targetBps: number
  estimated?: boolean
}) {
  return (
    <View
      className="flex-1 gap-1"
      accessible
      accessibilityLabel={`${label}, ${percent}%, target ${formatWeightPercent(targetBps)}`}
    >
      <Text className="text-foreground" style={[typography.strong, typography.amount]}>
        {`${percent}%`}
      </Text>
      <View importantForAccessibility="no-hide-descendants" className="h-4 justify-center">
        <View className="h-1.5 bg-default">
          <View
            className={estimated ? 'h-full bg-foreground' : 'h-full bg-muted'}
            style={{ width: `${fraction * 100}%` }}
          />
        </View>
        <View
          className="absolute top-0 h-4 w-[3px] bg-moneta-action"
          style={{ left: `${targetBps / 100}%`, marginLeft: -1.5 }}
        />
      </View>
    </View>
  )
}
