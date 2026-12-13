import { DEFAULT_PRICE_ALERT_SETTINGS } from '@moneta/shared'
import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef } from 'react'
import { AppState, Platform } from 'react-native'
import { useBuyLedger } from '@/features/buy/data-access/buy-receipts'
import { modeForCluster } from '@/features/buy/util/buy-values'
import { useAppCluster } from '@/features/cluster/data-access/cluster-provider'
import { useJar } from '@/features/jar/data-access/use-jar'
import { useMonetaWallet } from '@/features/wallet/data-access/use-moneta-wallet'
import { publishPulseContext, refreshJarPulse, type PulseContext } from '../data-access/pulse-runtime'
import { buildWidgetPayload } from '../util/widget-payload'

export function JarPulseController() {
  const { cluster } = useAppCluster()
  const { account } = useMonetaWallet()
  const mode = modeForCluster(cluster.id)
  const address = mode ? account?.address : undefined
  const ledger = useBuyLedger(address, mode)
  const lastPurchase = ledger.receipts[0]?.intentId
  const previousPurchase = useRef(lastPurchase)
  const jar = useJar({
    walletAddress: address,
    mode: mode ?? 'demo',
    receipts: ledger.receipts,
    pendingOccurrenceId: ledger.pending?.jarOccurrenceId,
    observeOnly: true,
  })
  const queryClient = useQueryClient()
  const now = new Date()
  const hasPlan = Boolean(mode && jar.nextSave && jar.plan.targets.length)
  const next = jar.nextSave
  const watched = hasPlan
    ? jar.plan.targets.map(({ assetId }) => ({
        assetId,
        name: jar.catalog.find((item) => item.id === assetId)?.name ?? assetId,
      }))
    : []
  const context = JSON.stringify({
    scopeKey: address && mode ? `${mode}:${address}` : 'no-jar',
    connected: Boolean(address && mode),
    mode,
    settings: hasPlan ? (jar.plan.priceAlerts ?? DEFAULT_PRICE_ALERT_SETTINGS) : undefined,
    watched,
    saveWeek: hasPlan ? next?.week : undefined,
    weekly:
      hasPlan && jar.plan.reminderEnabled
        ? {
            weekday: jar.plan.weekday,
            assetId: next?.status === 'ready' || next?.status === 'review' ? next.assetId : undefined,
          }
        : undefined,
    widget: buildWidgetPayload({
      items: jar.catalog,
      plan: hasPlan && mode && jar.nextSave ? { mode, nextSave: jar.nextSave, targets: jar.plan.targets } : undefined,
      stale: jar.catalogStatus !== 'ready',
      now,
    }),
  } satisfies PulseContext)

  useEffect(() => {
    if (Platform.OS !== 'android' || jar.catalogStatus === 'loading') return
    void publishPulseContext(JSON.parse(context) as PulseContext).catch(() => undefined)
  }, [context, jar.catalogStatus])

  useEffect(() => {
    if (Platform.OS !== 'android') return
    const listener = AppState.addEventListener('change', (status) => {
      if (status !== 'active') return
      void queryClient.invalidateQueries({ queryKey: ['moneta', 'catalog'] })
      void refreshJarPulse().catch(() => undefined)
    })
    return () => listener.remove()
  }, [queryClient])

  useEffect(() => {
    if (lastPurchase && previousPurchase.current !== lastPurchase) {
      void queryClient.invalidateQueries({ queryKey: ['moneta', 'catalog'] })
      void refreshJarPulse().catch(() => undefined)
    }
    previousPurchase.current = lastPurchase
  }, [lastPurchase, queryClient])
  return null
}
