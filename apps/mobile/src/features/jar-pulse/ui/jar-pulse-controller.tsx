import { DEFAULT_PRICE_ALERT_SETTINGS } from '@moneta/shared'
import { useQueryClient } from '@tanstack/react-query'
import { createContext, type PropsWithChildren, useCallback, useEffect, useMemo, useRef } from 'react'
import { AppState, Platform } from 'react-native'
import { useBuyLedger } from '@/features/buy/data-access/buy-receipts'
import { modeForCluster } from '@/features/buy/util/buy-values'
import { useAppCluster } from '@/features/cluster/data-access/cluster-provider'
import { useJar } from '@/features/jar/data-access/use-jar'
import { useMonetaWallet } from '@/features/wallet/data-access/use-moneta-wallet'
import { catalogResumeQueryFilters } from '@/features/api/data-access/use-moneta-api'
import { publishPulseContext, refreshJarPulse, type PulseContext } from '../data-access/pulse-runtime'
import { AFTER_TRANSITION_DELAY_MS, mergeJarPulseRefreshForce, shouldRefreshJarPulse } from '../util/resume-refresh'
import { buildWidgetPayload } from '../util/widget-payload'
import { exploreHighlights } from '@/features/explore/util/explore-highlights'

// Reuse this observer for Explore. Never mount a second wallet or recap query there.
export const JarSummaryContext = createContext<{
  address: string
  demo: boolean
  totalCents: number | null
  loading: boolean
  stale: boolean
  save?: { status: 'ready' | 'review' | 'confirmed'; cents: number }
  weeklyCents?: number
  weekday: number
} | null>(null)

export function JarPulseController({ children }: PropsWithChildren) {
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
  const lastPulseRefreshAt = useRef<number | undefined>(undefined)
  const pendingPulseRefresh = useRef<{ force: boolean; cancel: () => void } | undefined>(undefined)
  const refreshPulse = useCallback((force: boolean) => {
    const startedAt = Date.now()
    if (!force && !shouldRefreshJarPulse(lastPulseRefreshAt.current, startedAt)) return
    lastPulseRefreshAt.current = startedAt
    void refreshJarPulse().catch(() => undefined)
  }, [])
  const schedulePulseRefresh = useCallback((force: boolean) => {
    const pending = pendingPulseRefresh.current
    if (pending) {
      pending.force = mergeJarPulseRefreshForce(pending.force, force)
      return
    }
    const scheduled: { force: boolean; cancel: () => void } = { force, cancel: () => {} }
    const task = setTimeout(() => {
      if (pendingPulseRefresh.current !== scheduled) return
      pendingPulseRefresh.current = undefined
      refreshPulse(scheduled.force)
    }, AFTER_TRANSITION_DELAY_MS)
    scheduled.cancel = () => clearTimeout(task)
    pendingPulseRefresh.current = scheduled
  }, [refreshPulse])
  useEffect(
    () => () => {
      pendingPulseRefresh.current?.cancel()
      pendingPulseRefresh.current = undefined
    },
    [],
  )
  const now = new Date()
  const hasPlan = Boolean(mode && jar.nextSave && jar.plan.targets.length)
  const next = jar.nextSave
  const watched = hasPlan
    ? jar.plan.targets.map(({ assetId }) => ({
        assetId,
        name: jar.catalog.find((item) => item.id === assetId)?.name ?? assetId,
      }))
    : []
  const catalogIndex = useMemo(() => new Map(jar.catalog.map((item) => [item.id, item])), [jar.catalog])
  const movers = useMemo(() => exploreHighlights(jar.catalog), [jar.catalog])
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
      movers,
      catalogIndex,
      plan: hasPlan && mode && jar.nextSave ? { mode, nextSave: jar.nextSave, targets: jar.plan.targets } : undefined,
      stale: jar.catalogStatus !== 'ready',
      now,
    }),
  } satisfies PulseContext)

  useEffect(() => {
    if (Platform.OS !== 'android' || jar.catalogStatus === 'loading') return
    const task = setTimeout(() => {
      void publishPulseContext(JSON.parse(context) as PulseContext).catch(() => undefined)
    }, AFTER_TRANSITION_DELAY_MS)
    return () => clearTimeout(task)
  }, [context, jar.catalogStatus])

  useEffect(() => {
    if (Platform.OS !== 'android') return
    const listener = AppState.addEventListener('change', (status) => {
      if (status !== 'active') return
      void queryClient.refetchQueries(catalogResumeQueryFilters)
      schedulePulseRefresh(false)
    })
    return () => listener.remove()
  }, [queryClient, schedulePulseRefresh])

  useEffect(() => {
    if (lastPurchase && previousPurchase.current !== lastPurchase) {
      void queryClient.refetchQueries(catalogResumeQueryFilters)
      schedulePulseRefresh(true)
    }
    previousPurchase.current = lastPurchase
  }, [lastPurchase, queryClient, schedulePulseRefresh])
  const summary =
    address && mode
      ? {
          address,
          demo: mode === 'demo',
          totalCents: (jar.demoPortfolio ?? jar.valuation).totalCents,
          loading: jar.catalogStatus === 'loading' || (mode === 'mainnet' && jar.valuation.status === 'loading'),
          stale: jar.valuation.status === 'stale-holdings' || jar.catalogStatus === 'stale-catalog',
          save: !hasPlan
            ? undefined
            : next?.status === 'confirmed'
              ? { status: next.status, cents: next.receipt.amountCents }
              : next?.status === 'ready' || next?.status === 'review'
                ? { status: next.status, cents: next.amountCents }
                : undefined,
          weeklyCents: hasPlan ? jar.plan.weeklyCents : undefined,
          weekday: jar.plan.weekday,
        }
      : null
  return <JarSummaryContext.Provider value={summary}>{children}</JarSummaryContext.Provider>
}
